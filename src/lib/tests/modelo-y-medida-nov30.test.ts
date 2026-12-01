// Mensaje 184 (30-nov-2026) · Medir mejor y poder probar un modelo nuevo, sin cambiar la app.
// La auditoría de raíz encontró: el modelo estaba escrito a mano en cada función, no había forma de
// probar otro sin cambiar lo que ven los vendedores, y la red medía la nota pero no la enseñanza.
// Emilio: «subir el modelo que usamos también va a ser muy importante». Primero se mide.
import { describe, it, expect } from "vitest";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { MODELO_ACTUAL, MODELO_DE, MODELOS_PERMITIDOS, modelosDePrueba, modeloPara, SIN_PRUEBA } from "../../../supabase/functions/_shared/modelos";
import { ensenanzaDe, camposDeModelo } from "../../../supabase/functions/_shared/medida_red";
import { armarReporte, sumarEnsenanza, type Resultado } from "../red-reporte";

const leer = (p: string) => readFileSync(join(process.cwd(), p), "utf8");
const archivos = (dir: string): string[] => readdirSync(join(process.cwd(), dir)).flatMap((f) => {
  const p = `${dir}/${f}`;
  return statSync(join(process.cwd(), p)).isDirectory() ? archivos(p) : p.endsWith(".ts") ? [p] : [];
});

describe("el modelo de cada agente, en un solo lugar", () => {
  it("todos los agentes usan el mismo modelo (mensaje 186: Sonnet 5.5, porque Sonnet 4.5 se retiró)", () => {
    expect(MODELO_ACTUAL).toBe("claude-sonnet-5-5");
    expect(Object.values(MODELO_DE).every((m) => m === MODELO_ACTUAL)).toBe(true);
  });
  it("ninguna función escribe un modelo a mano fuera de modelos.ts", () => {
    const conModelo = archivos("supabase/functions")
      .filter((p) => !p.endsWith("_shared/modelos.ts"))
      .filter((p) => /["']claude-(sonnet|opus|haiku)-/.test(leer(p)));
    expect(conModelo).toEqual([]);
  });
  it("closer-voice, el Director y la recomendación al manager leen de ahí", () => {
    expect(leer("supabase/functions/closer-voice/index.ts")).toContain('from "../_shared/modelos.ts"');
    expect(leer("supabase/functions/director/index.ts")).toContain("const DIRECTOR_MODEL = MODELO_DE.director;");
    expect(leer("supabase/functions/coach-recommendation/index.ts")).toContain("const MODEL = MODELO_DE.coach_manager;");
  });
});

describe("solo la red puede pedir otro modelo, y solo de la lista", () => {
  it("un vendedor (sin la llave de servicio) nunca cambia el modelo", () => {
    expect(modelosDePrueba({ modelo_de_prueba: "claude-opus-5-5" }, false)).toEqual(SIN_PRUEBA);
  });
  it("un modelo fuera de la lista se ignora", () => {
    expect(modelosDePrueba({ modelo_de_prueba: "gpt-5" }, true)).toEqual(SIN_PRUEBA);
    expect(modelosDePrueba({ modelo_de_prueba: 7 }, true)).toEqual(SIN_PRUEBA);
  });
  it("la red puede pedir uno para todo, y otro solo para el evaluador", () => {
    expect(modelosDePrueba({ modelo_de_prueba: "claude-sonnet-5-5" }, true)).toEqual({ evaluador: "claude-sonnet-5-5", revision: "claude-sonnet-5-5" });
    const p = modelosDePrueba({ modelo_de_prueba: "claude-sonnet-5-5", modelo_evaluador_de_prueba: "claude-opus-5-5" }, true);
    expect(modeloPara("evaluador", p)).toBe("claude-opus-5-5");
    expect(modeloPara("revision", p)).toBe("claude-sonnet-5-5");
    expect(modeloPara("conversacion", p)).toBe(MODELO_ACTUAL);
    expect(modeloPara("evaluador")).toBe(MODELO_ACTUAL);
    expect(MODELOS_PERMITIDOS).toContain("claude-opus-5-5");
  });
});

describe("closer-voice usa el modelo de la petición en cada llamada", () => {
  const cv = leer("supabase/functions/closer-voice/index.ts");
  it("lo limpia al entrar, antes de cualquier fase (también la prueba de la vara)", () => {
    const i = cv.indexOf('(body as any).modelos_de_prueba = modelosDePrueba(body, quien.tipo === "servicio");');
    expect(i).toBeGreaterThan(0);
    expect(i).toBeLessThan(cv.indexOf('if ((body as any).phase === "probar_vara")'));
  });
  it("la calificación usa el del evaluador; las revisiones, el de revisión; cada llamada queda registrada con su modelo", () => {
    expect(cv).toContain('const modeloPrincipal = modeloPara(phase === "evaluate" ? "evaluador" : "conversacion", prueba);');
    expect(cv).toContain("model: modeloPrincipal,");
    expect(cv).toContain('const modelo = modeloPara(fase === "ficha_cliente" ? "conversacion" : "revision", quien.prueba ?? SIN_PRUEBA);');
    expect(cv).toContain("model: row.model ?? MODELO_ACTUAL,");
    expect(cv).not.toContain("CLAUDE_MODEL");
  });
  it("todas las llamadas de revisión llevan el modelo de la petición", () => {
    expect(cv).not.toContain("seller_id: body.seller_id ?? null }");
    expect((cv.match(/seller_id: body\.seller_id \?\? null, prueba \}/g) ?? []).length).toBeGreaterThanOrEqual(7);
  });
});

describe("la red mide también la enseñanza", () => {
  it("cuenta lo que hubo que arreglar o quitar de lo que escribió el evaluador", () => {
    const aud = {
      corregidos: 1, descartados: 1, segunda_revision: { corregidos: 1, descartados: 0 },
      groserias_quitadas: 0, ejemplos_con_permiso_quitados: 1, recuerdos_quitados: 0,
      vara: { revisados: 6, corregidos: 2, descartados: 1, ejemplos_quitados: 0 },
    };
    expect(ensenanzaDe(aud)).toEqual({ auditor: 3, filtros: 1, vara_corrigio: 2, vara_quito: 1, revisados: 6 });
    expect(ensenanzaDe(null)).toBeNull();
  });
  it("pasa a closer-voice solo lo que pidió la red", () => {
    expect(camposDeModelo({ modelo: "claude-sonnet-5-5", modelo_evaluador: "claude-opus-5-5" })).toEqual({ modelo_de_prueba: "claude-sonnet-5-5", modelo_evaluador_de_prueba: "claude-opus-5-5" });
    expect(camposDeModelo({})).toEqual({});
  });
  it("el reporte dice con qué modelo calificó y cuánto hubo que arreglar", () => {
    const r: Resultado = { status: "pass", score: 100, reasons: [], veredictos: [], modelo: "claude-opus-5-5", ensenanza: { auditor: 1, filtros: 0, vara_corrigio: 2, vara_quito: 0, revisados: 5 } };
    const txt = armarReporte("v3.50.0", [{ id: "P2_1_perfecto", node_id: "2.1", mundo: 2, descripcion: "" }], 1, { P2_1_perfecto: [r] }, [2], "Opus 5.5 califica, Sonnet 5.5 revisa");
    expect(txt).toContain("modelo: Opus 5.5 califica, Sonnet 5.5 revisa");
    expect(txt).toContain("calificó: claude-opus-5-5");
    expect(txt).toContain("enseñanza: 5 textos revisados · auditor arregló 1 · filtros quitaron 0 · vara corrigió 2 · vara quitó 0");
    expect(sumarEnsenanza([r, undefined]).casos).toBe(1);
  });
  it("la página de la red deja escoger el modelo", () => {
    const red = leer("src/routes/red.tsx");
    expect(red).toContain('modelo_evaluador: "claude-opus-5-5"');
    expect(red).toContain("...pedido");
  });
});
