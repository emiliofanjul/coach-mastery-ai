// Mensaje 191 (7-dic-2026) · Nada con huecos de dato llega al vendedor.
//
// En la muestra del 190, un ejemplo del 7.2 decía «le sale a [precio regular]
// la cubeta… le bajo a [primer precio]». La guía para escribir ya pedía ejemplos
// completos (189), pero la vara no ve huecos: reprueba lo que comete una falla
// del nodo, y un hueco no comete ninguna. Ahora el código los busca con el mismo
// detector de la red (guia.ts), el corrector cambia solo el hueco, y el código
// comprueba que lo demás quedó igual. Si no, el texto no sale.
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { HUECO_DE_DATO, EJEMPLO_COMPLETO, tieneHueco } from "../../../supabase/functions/_shared/guia";
import { PROMPT_HUECOS, HERRAMIENTA_HUECOS, textosConHueco, rellenoValido, rellenarHuecos, armarEntradaHuecos } from "../../../supabase/functions/_shared/huecos";
import { MISION_DE_RESPALDO } from "../../../supabase/functions/_shared/auditar_coaching";
import { MODELO_ACTUAL, cuerpoPara } from "../../../supabase/functions/_shared/modelos";
import { ensenanzaDe } from "../../../supabase/functions/_shared/medida_red";
import { armarReporte, sumarEnsenanza } from "../red-reporte";

const leer = (p: string) => readFileSync(join(process.cwd(), p), "utf8");
const respuesta = (o: unknown) => ({ content: [{ type: "text", text: JSON.stringify(o) }], stop_reason: "end_turn" });

describe("qué es un hueco: un solo detector, para la app y para la red", () => {
  it("reconoce los huecos de dato, también con una palabra antes", () => {
    for (const t of ["le sale a [precio regular] la cubeta", "le bajo a [primer precio]", "soy de [empresa/sector]", "[nombre del cliente], buenas", "el [producto] que más se mueve", "le llega el [día de entrega]", "[su nombre]"]) {
      expect(tieneHueco(t), t).toBe(true);
    }
  });
  it("las acotaciones no son huecos (decisión de Emilio, sept-2026)", () => {
    for (const t of ["[pausa] ¿Y cómo le ha ido?", "[le muestra el producto] Mire este", "[el cliente responde]", "[diagnóstico] ok", "sin corchetes"]) {
      expect(tieneHueco(t), t).toBe(false);
    }
  });
  it("la red usa el mismo detector: ya no tiene uno propio", () => {
    const runner = leer("supabase/functions/harness-runner/index.ts");
    expect(runner).toContain('import { HUECO_DE_DATO } from "../_shared/guia.ts";');
    expect(runner).not.toMatch(/const HUECO_DE_DATO = /);
    expect(HUECO_DE_DATO.flags).not.toContain("g");
  });
  it("el corrector recibe la misma regla con que se escribe", () => {
    expect(PROMPT_HUECOS).toContain(EJEMPLO_COMPLETO);
    expect(PROMPT_HUECOS).toContain("Cambia SOLO los huecos de dato entre corchetes");
  });
});

describe("qué se revisa: todo lo que el vendedor va a leer", () => {
  it("ejemplos y mejoras de observaciones y fallas, la misión y lo que viene después", () => {
    const ev = {
      observations: [{ error: "e", mejora: "Dile el [precio] completo.", ejemplo: "Le sale en [precio regular]." }, { mejora: "bien", ejemplo: "sin hueco, ¿cómo le va?" }],
      evidencia_flags: [{ error: "e", mejora: "ok", ejemplo: "Soy de [empresa]." }],
      mision: "Practica con el [producto] estrella.",
      siguiente_nivel: [{ observacion: "o", ejemplo: "Llévese [cantidad] cajas." }],
    };
    expect(textosConHueco(ev).map((t) => t.id)).toEqual(["obs0.mejora", "obs0.ejemplo", "fal0.ejemplo", "mision", "sig0.ejemplo"]);
  });
});

describe("el relleno solo puede cambiar el hueco", () => {
  const original = "El 15W40 normalmente le sale a [precio regular] la cubeta. Por ser cliente nuevo le bajo a [primer precio], [pausa] ¿le parece?";
  it("pasa si solo cambió los huecos", () => {
    expect(rellenoValido(original, "El 15W40 normalmente le sale a 1,450 pesos la cubeta. Por ser cliente nuevo le bajo a 1,320, [pausa] ¿le parece?")).toBe(true);
  });
  it("no pasa si cambió algo fuera del hueco, si dejó un hueco o si metió algo largo", () => {
    expect(rellenoValido(original, "El 15W40 le sale a 1,450 pesos la cubeta. Por ser cliente nuevo le bajo a 1,320, [pausa] ¿le parece?")).toBe(false);
    expect(rellenoValido(original, "El 15W40 normalmente le sale a 1,450 pesos la cubeta. Por ser cliente nuevo le bajo a [primer precio], [pausa] ¿le parece?")).toBe(false);
    expect(rellenoValido(original, `El 15W40 normalmente le sale a ${"x".repeat(81)} la cubeta. Por ser cliente nuevo le bajo a 1,320, [pausa] ¿le parece?`)).toBe(false);
    expect(rellenoValido(original, "El 15W40 normalmente le sale a 1,450 pesos la cubeta. Por ser cliente nuevo le bajo a 1,320, ¿le parece?")).toBe(false);
    expect(rellenoValido(original, "")).toBe(false);
    expect(rellenoValido(original, null)).toBe(false);
  });
  it("los espacios no cuentan, y el nombre que no se sabe se puede cambiar por «oiga»", () => {
    expect(rellenoValido("[nombre del cliente], le traigo  esto.", "Oiga, le traigo esto.")).toBe(true);
  });
});

describe("rellenarHuecos", () => {
  const ev = () => ({
    observations: [{ error: "e", mejora: "ok", ejemplo: "Le sale en [precio regular], ¿se la dejo?" }, { error: "e", mejora: "ok", ejemplo: "Soy de [empresa], ¿cómo le va?" }],
    mision: "Practica con el [producto] estrella.",
    siguiente_nivel: [{ observacion: "o", ejemplo: "Llévese [cantidad] cajas." }],
  });
  it("sin huecos no llama al corrector", async () => {
    let llamadas = 0;
    const r = await rellenarHuecos({ ev: { observations: [{ ejemplo: "¿Cómo le va?" }] }, empresa: "", conversacion: [], llamar: async () => { llamadas++; return null; } });
    expect(llamadas).toBe(0);
    expect(r).toEqual({ con_hueco: 0, rellenados: 0, quitados: 0, detalle: [] });
  });
  it("lo que se rellenó bien sale; lo que cambió de más no sale", async () => {
    const e = ev();
    const r = await rellenarHuecos({
      ev: e, empresa: "DALFAN: lubricantes", conversacion: [{ role: "user", content: "Hola" }],
      llamar: async () => respuesta({ rellenos: [
        { id: "obs0.ejemplo", texto: "Le sale en 1,450 pesos, ¿se la dejo?" },
        { id: "obs1.ejemplo", texto: "Soy de DALFAN, ¿cómo le va hoy?" },
        { id: "mision", texto: "Practica con el aceite 15W40 estrella." },
      ] }),
    });
    expect(r).toMatchObject({ con_hueco: 4, rellenados: 2, quitados: 2 });
    expect(r.detalle[0]).toEqual({ id: "obs0.ejemplo", antes: "Le sale en [precio regular], ¿se la dejo?", despues: "Le sale en 1,450 pesos, ¿se la dejo?" });
    expect(r.detalle[1]).toEqual({ id: "obs1.ejemplo", antes: "Soy de [empresa], ¿cómo le va?", despues: null });
    expect(e.observations[0].ejemplo).toBe("Le sale en 1,450 pesos, ¿se la dejo?");
    expect(e.observations[1].ejemplo).toBe("");
    expect(e.mision).toBe("Practica con el aceite 15W40 estrella.");
    expect(e.siguiente_nivel).toEqual([]);
  });
  it("si el corrector no contesta (dos intentos), nada con huecos sale; la misión vuelve a la de respaldo", async () => {
    const e = ev();
    let llamadas = 0;
    const r = await rellenarHuecos({ ev: e, empresa: "", conversacion: [], llamar: async () => { llamadas++; throw new Error("modelo HTTP 529"); } });
    expect(llamadas).toBe(2);
    expect(r).toMatchObject({ con_hueco: 4, rellenados: 0, quitados: 4, error: true });
    expect(e.observations.map((o) => o.ejemplo)).toEqual(["", ""]);
    expect(e.mision).toBe(MISION_DE_RESPALDO);
    expect(textosConHueco(e)).toEqual([]);
  });
  it("la entrada lleva la empresa, la conversación y los textos", () => {
    const x = JSON.parse(armarEntradaHuecos({ empresa: "DALFAN", conversacion: [{ role: "user", content: "Hola" }, { role: "assistant", content: "Buenas" }], textos: [{ id: "a", texto: "[precio]" }] }));
    expect(x.empresa_del_vendedor).toBe("DALFAN");
    expect(x.conversacion).toEqual([{ turno: 1, quien: "vendedor", dijo: "Hola" }, { turno: 2, quien: "cliente", dijo: "Buenas" }]);
    expect(x.textos).toEqual([{ id: "a", texto: "[precio]" }]);
  });
  it("el corrector contesta con salida estructurada (mensaje 190)", () => {
    const c = cuerpoPara(MODELO_ACTUAL, { max_tokens: 1500, system: PROMPT_HUECOS, messages: [], tools: [HERRAMIENTA_HUECOS], tool_choice: { type: "tool", name: HERRAMIENTA_HUECOS.name } }) as Record<string, any>;
    expect(c.tools).toBeUndefined();
    expect(c.output_config.format.type).toBe("json_schema");
    expect(c.output_config.format.schema.properties.rellenos.items.additionalProperties).toBe(false);
  });
});

describe("closer-voice: los huecos se rellenan al final, con lo que de verdad sale", () => {
  const voz = leer("supabase/functions/closer-voice/index.ts");
  it("después de la vara y antes de guardar la auditoría, con su fase en llm_calls", () => {
    const vara = voz.indexOf("const vara = await pasarPorLaVara({\n          ev: evaluation,");
    const huecos = voz.indexOf("const huecos = await rellenarHuecos({");
    const guarda = voz.indexOf("(evaluation as any).auditoria = auditoria;", huecos);
    expect(vara).toBeGreaterThan(0);
    expect(huecos).toBeGreaterThan(vara);
    expect(guarda).toBeGreaterThan(huecos);
    expect(voz).toContain('}, "huecos", quienHuecos),');
    expect(voz).toContain("tool_choice: { type: \"tool\", name: HERRAMIENTA_HUECOS.name },");
    // En la evaluación solo conteos; el antes y el después, al registro.
    expect(voz).toContain("auditoria.huecos = { ...conteosHuecos, latencia_ms: Date.now() - tHuecos };");
  });
});

describe("la red cuenta los huecos", () => {
  it("ensenanzaDe los suma solo si hubo", () => {
    expect(ensenanzaDe({ vara: { revisados: 3 } })).not.toHaveProperty("huecos_rellenados");
    expect(ensenanzaDe({ vara: { revisados: 3 }, huecos: { con_hueco: 2, rellenados: 1, quitados: 1 } })).toMatchObject({ huecos_rellenados: 1, huecos_quitados: 1 });
  });
  it("el reporte los dice cuando hubo", () => {
    const e = { auditor: 0, filtros: 0, vara_corrigio: 0, vara_quito: 0, revisados: 4 };
    const res = { a: [{ status: "pass" as const, score: 100, reasons: [], veredictos: [], ensenanza: { ...e, huecos_rellenados: 2, huecos_quitados: 1 } }] };
    const casos = [{ id: "a", node_id: "7.2", mundo: 7, descripcion: "" }];
    expect(armarReporte("v", casos, 1, res, [7])).toContain("vara quitó 0 · huecos rellenados 2 · huecos quitados 1");
    expect(sumarEnsenanza(res.a)).toMatchObject({ huecos_rellenados: 2, huecos_quitados: 1 });
    const sin = { a: [{ status: "pass" as const, score: 100, reasons: [], veredictos: [], ensenanza: e }] };
    expect(armarReporte("v", casos, 1, sin, [7])).not.toContain("huecos");
  });
});
