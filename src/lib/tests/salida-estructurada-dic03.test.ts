// Mensaje 190 (3-dic-2026) · Los revisores ya no pueden contestar sin su formato.
//
// Desde el 186, Sonnet 5.5 no acepta forzar la herramienta: se le pedía en el
// sistema que la usara. En las muestras del 188 y del 189 el juez a veces
// contestó sin ella dos veces seguidas («el juez no entregó juicios») y la
// calificación se quedó sin juez: 3 de 120 casos en el 188 y 2 de 120 en el
// 189, con unos 10 reintentos por muestra. La guía oficial ofrece la salida
// estructurada (output_config.format): el modelo solo puede escribir un objeto
// que cumpla el esquema. Se resuelve en un solo lugar, cuerpoPara, para el
// juez, la vara, el auditor y el aviso de alcance; y los cuatro leen la
// respuesta con la misma función, entradaDeHerramienta.
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { MODELO_ACTUAL, cuerpoPara, esquemaEstricto, entradaDeHerramienta } from "../../../supabase/functions/_shared/modelos";
import { HERRAMIENTA_JUICIOS, juiciosDeRespuesta } from "../../../supabase/functions/_shared/juez_pruebas";
import { HERRAMIENTA_VARA, revisionesDeRespuesta } from "../../../supabase/functions/_shared/vara_ejemplos";
import { HERRAMIENTA_VEREDICTOS, veredictosDeRespuesta } from "../../../supabase/functions/_shared/auditar_coaching";
import { HERRAMIENTA_ALCANCE, alcanceDeRespuesta } from "../../../supabase/functions/_shared/alcance";

const leer = (p: string) => readFileSync(join(process.cwd(), p), "utf8");
const HERRAMIENTAS = [HERRAMIENTA_JUICIOS, HERRAMIENTA_VARA, HERRAMIENTA_VEREDICTOS, HERRAMIENTA_ALCANCE];

/** Recorre un esquema y junta lo que la salida estructurada no acepta. */
function problemas(e: any, ruta = "$"): string[] {
  if (Array.isArray(e)) return e.flatMap((x, i) => problemas(x, `${ruta}[${i}]`));
  if (!e || typeof e !== "object") return [];
  const out: string[] = [];
  for (const k of ["minimum", "maximum", "exclusiveMinimum", "exclusiveMaximum", "multipleOf", "minLength", "maxLength", "maxItems", "not", "oneOf"]) if (k in e) out.push(`${ruta}.${k}`);
  if (typeof e.minItems === "number" && e.minItems > 1) out.push(`${ruta}.minItems`);
  if ((e.type === "object" || e.properties) && e.additionalProperties !== false) out.push(`${ruta}: falta additionalProperties false`);
  for (const [k, v] of Object.entries(e)) {
    if (k === "properties" && v && typeof v === "object") for (const [n, s] of Object.entries(v as object)) out.push(...problemas(s, `${ruta}.${n}`));
    else if (k !== "enum" && k !== "required") out.push(...problemas(v, `${ruta}.${k}`));
  }
  return out;
}

/** Parámetros opcionales de un esquema (la guía permite 24 por llamada). */
function opcionales(e: any): number {
  if (Array.isArray(e)) return e.reduce((n, x) => n + opcionales(x), 0);
  if (!e || typeof e !== "object") return 0;
  let n = 0;
  if (e.properties) {
    const req = new Set(Array.isArray(e.required) ? e.required : []);
    n += Object.keys(e.properties).filter((k) => !req.has(k)).length;
    n += Object.values(e.properties).reduce((m: number, s) => m + opcionales(s), 0);
  }
  if (e.items) n += opcionales(e.items);
  return n;
}

describe("los cuatro revisores contestan con salida estructurada", () => {
  for (const h of HERRAMIENTAS) {
    it(`«${h.name}»: la llamada lleva su esquema como formato, sin herramienta que el modelo pueda saltarse`, () => {
      const c = cuerpoPara(MODELO_ACTUAL, { max_tokens: 100, temperature: 0, system: "S", messages: [], tools: [h], tool_choice: { type: "tool", name: h.name } }) as Record<string, any>;
      expect(c.tools).toBeUndefined();
      expect(c.tool_choice).toBeUndefined();
      expect(c.temperature).toBeUndefined();
      expect(c.output_config).toEqual({ format: { type: "json_schema", schema: esquemaEstricto(h.input_schema) } });
      expect(c.thinking).toEqual({ type: "between_tools" });
      expect(problemas(c.output_config.format.schema)).toEqual([]);
      expect(opcionales(c.output_config.format.schema)).toBeLessThanOrEqual(24);
    });
  }
  it("el esquema de la herramienta no se toca: el código sigue revisando los límites (el paso del aviso, de 2 a 6)", () => {
    expect((HERRAMIENTA_ALCANCE.input_schema.properties.paso as any).minimum).toBe(2);
    expect((esquemaEstricto(HERRAMIENTA_ALCANCE.input_schema) as any).properties.paso).toEqual({ type: "integer" });
    expect(leer("supabase/functions/_shared/alcance.ts")).toContain("if (!Number.isInteger(paso) || paso <= pasoNodo || paso > 6) return null;");
  });
  it("un nombre de propiedad que se llama como una palabra del esquema no se borra", () => {
    const e = esquemaEstricto({ type: "object", properties: { maximum: { type: "string" }, oneOf: { type: "string" } }, required: ["maximum"] }) as any;
    expect(Object.keys(e.properties)).toEqual(["maximum", "oneOf"]);
    expect(e.additionalProperties).toBe(false);
  });
  it("Opus 5.5 también: piensa, y la salida sigue siendo el esquema", () => {
    const c = cuerpoPara("claude-opus-5-5", { max_tokens: 100, tools: [HERRAMIENTA_JUICIOS], tool_choice: { type: "tool", name: "juicios" } }) as Record<string, any>;
    expect(c.output_config.format.type).toBe("json_schema");
    expect(c.thinking).toBeUndefined();
  });
  it("un output_config que ya traía la llamada se conserva", () => {
    const c = cuerpoPara(MODELO_ACTUAL, { output_config: { effort: "medium" }, tools: [HERRAMIENTA_VARA], tool_choice: { type: "tool", name: "revisiones" } }) as Record<string, any>;
    expect(c.output_config.effort).toBe("medium");
    expect(c.output_config.format.type).toBe("json_schema");
  });
});

describe("los cuatro leen la respuesta igual: del texto estructurado o de la herramienta", () => {
  const conPensamiento = (o: unknown) => ({ content: [{ type: "thinking", thinking: "" }, { type: "text", text: JSON.stringify(o) }], stop_reason: "end_turn" });
  const juicio = { id: "opening.pitch_prematuro", tipo: "falla", citas: [{ turno: 3, quien: "vendedor", dijo: "le puedo dar mejor precio" }], respuesta: "Sí: ofreció precio.", conducta: "reprueba" };
  it("el juez", () => {
    expect(juiciosDeRespuesta(conPensamiento({ juicios: [juicio] }))?.[0]).toMatchObject({ id: juicio.id, conducta: "reprueba" });
    expect(juiciosDeRespuesta({ content: [{ type: "tool_use", name: "juicios", input: { juicios: [juicio] } }] })?.[0].id).toBe(juicio.id);
  });
  it("la vara", () => {
    const r = { id: "obs0.ejemplo", frase: "f", respuesta: "r", conducta: "pasa" };
    expect(revisionesDeRespuesta(conPensamiento({ revisiones: [r] }))?.[0]).toMatchObject({ id: "obs0.ejemplo", conducta: "pasa" });
  });
  it("el auditor", () => {
    expect(veredictosDeRespuesta(conPensamiento({ veredictos: [{ id: "mision", ok: true }] }))).toEqual([{ id: "mision", ok: true }]);
  });
  it("el aviso de alcance (se_paso false: sin aviso)", () => {
    expect(alcanceDeRespuesta(conPensamiento({ se_paso: false }), 2, [], [])).toBeNull();
  });
  it("si se negó, se cortó o no trae objeto, no hay respuesta: cada revisor sigue con su reintento", () => {
    expect(entradaDeHerramienta({ content: [{ type: "text", text: "No puedo ayudar con eso." }], stop_reason: "refusal" }, "juicios")).toBeNull();
    expect(entradaDeHerramienta({ content: [{ type: "text", text: '{"juicios": [{"id": "a"' }], stop_reason: "max_tokens" }, "juicios")).toBeNull();
    expect(entradaDeHerramienta({ content: [{ type: "text", text: "[1,2]" }] }, "juicios")).toBeNull();
    expect(entradaDeHerramienta(null, "juicios")).toBeNull();
    expect(juiciosDeRespuesta({ content: [{ type: "text", text: "No puedo." }] })).toBeNull();
  });
  it("nadie más busca el bloque de herramienta por su cuenta: una sola lectura", () => {
    for (const p of ["juez_pruebas", "vara_ejemplos", "auditar_coaching", "alcance"]) {
      const s = leer(`supabase/functions/_shared/${p}.ts`);
      expect(s, p).toContain("entradaDeHerramienta(respuesta,");
      expect(s, p).not.toContain('b?.type === "tool_use"');
    }
  });
});

describe("cuando la API rechaza o el modelo se niega, el registro dice por qué", () => {
  const voz = leer("supabase/functions/closer-voice/index.ts");
  it("un error de la API trae su motivo", () => {
    expect(voz).toContain("if (!r.ok) throw new Error(`modelo HTTP ${r.status}: ${(await r.text().catch(() => \"\")).slice(0, 300)}`);");
  });
  it("una negativa queda en el registro", () => {
    expect(voz).toContain('if (j?.stop_reason === "refusal") console.warn("[closer-voice] el modelo se negó a contestar"');
  });
});
