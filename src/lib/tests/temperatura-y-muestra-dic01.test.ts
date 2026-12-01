// Mensaje 185 (1-dic-2026) · Los modelos nuevos no aceptan temperature, y una muestra para medir sin gastar de más.
// En el 184, Sonnet 5.5 y Opus 5.5 contestaron «`temperature` is deprecated for this model». La regla
// vive junto al modelo (modelos.ts), no en cada llamada. Y comparar modelos con la red completa ×3 se
// acabó el saldo: Emilio pidió cuidar el costo de oportunidad. La muestra cubre los 7 mundos con 40 casos.
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { cuerpoPara, MODELO_ACTUAL, MODELOS_PERMITIDOS, MODELOS_SIN_TEMPERATURA } from "../../../supabase/functions/_shared/modelos";
import { MUESTRA } from "../../routes/red";

const leer = (p: string) => readFileSync(join(process.cwd(), p), "utf8");

describe("el cuerpo se ajusta al modelo", () => {
  it("al modelo de la app le sigue llegando temperature 0: la app no cambia", () => {
    const c = { max_tokens: 10, temperature: 0, system: "x" };
    expect(cuerpoPara(MODELO_ACTUAL, c)).toEqual(c);
    expect(MODELOS_SIN_TEMPERATURA).not.toContain(MODELO_ACTUAL);
  });
  it("a los modelos nuevos no les llega temperature, y todo lo demás sí", () => {
    for (const m of ["claude-sonnet-5-5", "claude-opus-5-5"]) {
      expect(MODELOS_PERMITIDOS).toContain(m);
      expect(cuerpoPara(m, { max_tokens: 10, temperature: 0, system: "x", tools: [] })).toEqual({ max_tokens: 10, system: "x", tools: [] });
    }
  });
  it("no toca el original", () => {
    const c = { temperature: 0 };
    cuerpoPara("claude-opus-5-5", c);
    expect(c).toEqual({ temperature: 0 });
  });
  it("closer-voice lo usa en la calificación y en todas las llamadas de revisión", () => {
    const cv = leer("supabase/functions/closer-voice/index.ts");
    expect(cv).toContain("body: JSON.stringify({ model: modelo, ...cuerpoPara(modelo, cuerpo) }),");
    expect(cv).toContain("body: JSON.stringify(cuerpoPara(modeloPrincipal, {");
    expect(cv).not.toContain("body: JSON.stringify({ model: modelo, ...cuerpo }),");
  });
});

describe("la muestra de la red", () => {
  const red = JSON.parse(leer("supabase/functions/_shared/eval_harness_v1.json"));
  const ids = new Set(red.cases.map((c: any) => c.id));
  it("todos sus casos existen, sin repetir", () => {
    for (const id of MUESTRA) expect(ids.has(id), id).toBe(true);
    expect(new Set(MUESTRA).size).toBe(MUESTRA.length);
  });
  it("cubre los mundos 1 a 7, los perfectos, las fallas graves recientes y la vara", () => {
    const mundo = (id: string) => red.cases.find((c: any) => c.id === id).node_id.split(".")[0];
    expect([...new Set(MUESTRA.map(mundo))].sort()).toEqual(["1", "2", "3", "4", "5", "6", "7"]);
    expect(MUESTRA.filter((id) => id.startsWith("P")).length).toBeGreaterThanOrEqual(7);
    for (const id of ["G38_no_pero_nada_mas_no_es_discutir", "G123_precio_con_su_motivo_es_bala", "G126_ofrece_despues_del_air", "G127_air_y_pregunta_de_su_negocio", "G128_air_y_como_le_va"]) expect(MUESTRA).toContain(id);
    expect(MUESTRA.filter((id) => id.startsWith("V")).length).toBe(2);
    expect(MUESTRA.length).toBeLessThanOrEqual(red.cases.length / 4);
  });
});
