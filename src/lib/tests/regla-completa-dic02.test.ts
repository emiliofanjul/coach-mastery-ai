// Mensaje 188 (2-dic-2026) · La regla llega completa, e igual, a todos los agentes.
// Auditoría de raíz: el auditor de textos y «lo que viene después» recibían cada regla cortada a 260
// letras y cada falla a 300; 110 de 155 reglas perdían su final (LA PRUEBA y las excepciones). Con
// Sonnet 5.5 el auditor reescribió entre el 68% y el 75% de los textos del coach (red del 187).
import { describe, it, expect } from "vitest";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { LARGO_REGLA, reglaCompleta } from "../../../supabase/functions/_shared/regla_completa";
import { LARGO_REGLA_JUEZ } from "../../../supabase/functions/_shared/juez_pruebas";
import { armarEntradaAuditor } from "../../../supabase/functions/_shared/auditar_coaching";

const leer = (p: string) => readFileSync(join(process.cwd(), p), "utf8");
const reglas: any[] = JSON.parse(leer("docs/kb/reglas.json"));
const R = new Map(reglas.map((r) => [r.id, r]));
const nodos: any[] = JSON.parse(leer("docs/kb/nodos_snapshot.json"));
const archivos = (dir: string): string[] => readdirSync(join(process.cwd(), dir)).flatMap((f) => {
  const p = `${dir}/${f}`;
  return statSync(join(process.cwd(), p)).isDirectory() ? archivos(p) : p.endsWith(".ts") ? [p] : [];
});

describe("ninguna regla se corta", () => {
  it("toda regla cabe entera", () => {
    for (const r of reglas) {
      expect(r.resumen.length, r.id).toBeLessThanOrEqual(LARGO_REGLA);
      expect(reglaCompleta(r.resumen)).toBe(r.resumen.trim());
    }
  });
  it("toda falla y todo criterio resuelto (regla + «En este nodo») cabe entero", () => {
    for (const n of nodos) {
      const ps = n.practice_script ?? {};
      for (const c of [...(ps.success_criteria ?? []), ...(ps.failure_criteria ?? [])]) {
        const resuelta = `${R.get(c.regla_id)?.resumen ?? ""} — En este nodo: ${c.description ?? ""}`;
        expect(resuelta.length, `${n.id} ${c.id}`).toBeLessThanOrEqual(LARGO_REGLA);
      }
    }
  });
  it("el juez, la vara, el auditor y lo que viene después usan el mismo tope", () => {
    expect(LARGO_REGLA_JUEZ).toBe(LARGO_REGLA);
  });
});

describe("el auditor lee la regla completa", () => {
  it("recibe hasta el final de pitch prematuro: «un bloqueo no es contestarte»", () => {
    const pitch = R.get("opening.pitch_prematuro");
    expect(pitch.resumen.length).toBeGreaterThan(260);
    const entrada = JSON.parse(armarEntradaAuditor({
      paso: 2,
      fallas: [{ id: "pitch_prematuro", severity: "critical", description: `${pitch.resumen} — En este nodo: algo del nodo` }],
      reglas: [{ id: pitch.id, resumen: pitch.resumen }],
      textos: [],
    }));
    expect(entrada.reglas_del_paso[0].resumen).toBe(pitch.resumen);
    expect(entrada.reglas_del_paso[0].resumen).toContain("no es contestarte");
    expect(entrada.fallas_del_nodo[0].descripcion).toContain("— En este nodo: algo del nodo");
  });
});

describe("nadie vuelve a cortar una regla por su lado", () => {
  it("ningún archivo de funciones corta un resumen o una descripción con un número suelto", () => {
    const cortes = archivos("supabase/functions").flatMap((p) =>
      leer(p).split("\n").filter((l) => /(resumen|description|descripcion)[^;]*\.slice\(0,\s*\d+\)/.test(l)).map((l) => `${p}: ${l.trim()}`));
    expect(cortes).toEqual([]);
  });
  it("closer-voice arma lo que viene después con la regla completa", () => {
    expect(leer("supabase/functions/closer-voice/index.ts")).toContain(".map((r: any) => ({ id: String(r.id), resumen: reglaCompleta(r.resumen) }));");
  });
});
