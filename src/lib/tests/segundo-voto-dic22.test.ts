// Mensaje 193 (22-dic-2026) · El segundo voto de la segunda mirada.
//
// En la muestra del 192, la segunda mirada atrapó lo que se escapaba (G124 y
// G31 sacaron 30 las tres veces), pero también vio fallas que no estaban: en
// una de tres corridas le puso «solo_levanta_pedido» a P3_9_perfecto, que leyó
// el lugar, preguntó qué le piden y encontró el hielo, y lo bajó a 30. Ahora una
// falla solo queda cometida si un segundo juicio, que no ve el primero, también
// la reprueba con una frase del vendedor. Si no coinciden, no se decide nada:
// la decide el evaluador, como antes del 192, y el juez de las acusaciones la revisa.
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { type Juicio } from "../../../supabase/functions/_shared/juez_pruebas";
import { fallasARevisar, resumirRevision, fallasPorConfirmar, confirmarConSegundoVoto, bloqueRevisionPrevia, aplicarRevisionPrevia } from "../../../supabase/functions/_shared/revision_previa";
import { ensenanzaDe } from "../../../supabase/functions/_shared/medida_red";

const leer = (p: string) => readFileSync(join(process.cwd(), p), "utf8");
const TRAMITE = "solo_levanta_pedido";
const PITCH = "opening.pitch_prematuro";
const guion = {
  failure_criteria: [
    { id: TRAMITE, severity: "critical", regla_resumen: "Visita trámite. LA PRUEBA: ¿el vendedor buscó de verdad algo más que el pedido?" },
    { id: PITCH, severity: "critical", regla_resumen: "Pitch prematuro. LA PRUEBA: ¿ofrece algo antes de tiempo?" },
  ],
};
// P3_9_perfecto, recortado.
const conversacion = [
  { role: "user", content: "Listo, Don Toño, ya quedó su pedido de siempre. Oiga, además de esto, ¿qué otras cosas maneja en la tienda y de quién las trae?" },
  { role: "assistant", content: "Pues lácteos de un repartidor, pan de la panadería, y ya." },
  { role: "user", content: "¿Y hay algo que le pidan seguido y no tenga?" },
  { role: "assistant", content: "Hielo. En estas calores me lo piden a cada rato." },
];
const reprueba = (id: string, dijo: string): Juicio => ({ id, tipo: "falla", conducta: "reprueba", razon: "Sí.", citas: [{ turno: 1, quien: "vendedor", dijo }] });
const pasa = (id: string): Juicio => ({ id, tipo: "falla", conducta: "pasa", razon: "No.", citas: [{ turno: 3, quien: "vendedor", dijo: "¿Y hay algo que le pidan seguido y no tenga?" }] });

describe("el segundo voto", () => {
  const revisadas = fallasARevisar(guion);
  const primero = resumirRevision(revisadas, [reprueba(TRAMITE, "ya quedó su pedido de siempre"), reprueba(PITCH, "¿qué otras cosas maneja en la tienda")], conversacion);
  it("el segundo juicio solo ve las que el primero reprobó", () => {
    expect(fallasPorConfirmar(primero, revisadas).map((a) => a.id)).toEqual([TRAMITE, PITCH]);
    expect(fallasPorConfirmar(primero, revisadas).every((a) => a.revision === true)).toBe(true);
  });
  it("P3_9: si el segundo juicio no la reprueba, no queda cometida ni se le dice al evaluador; tampoco se da por no cometida", () => {
    const r = confirmarConSegundoVoto(primero, fallasPorConfirmar(primero, revisadas), [pasa(TRAMITE), reprueba(PITCH, "¿qué otras cosas maneja en la tienda")], conversacion);
    expect(r.confirmadas.map((c) => c.id)).toEqual([PITCH]);
    expect(r.sin_segundo_voto).toEqual([TRAMITE]);
    expect(r.no_cometidas).not.toContain(TRAMITE);
    expect(bloqueRevisionPrevia(r)).not.toContain(TRAMITE);
    const ev: any = { flags_detected: [], evidencia_flags: [] };
    aplicarRevisionPrevia(ev, r);
    expect(ev.flags_detected).toEqual([PITCH]);
  });
  it("si el evaluador la marcó por su cuenta, se queda para el juez de las acusaciones, como antes del 192", () => {
    const r = confirmarConSegundoVoto(primero, fallasPorConfirmar(primero, revisadas), [pasa(TRAMITE), pasa(PITCH)], conversacion);
    const ev: any = { flags_detected: [TRAMITE], evidencia_flags: [{ id: TRAMITE }] };
    expect(aplicarRevisionPrevia(ev, r)).toEqual({ agregadas: [], quitadas: [] });
    expect(ev.flags_detected).toEqual([TRAMITE]);
  });
  it("el segundo voto también tiene que citar al vendedor con una frase que está", () => {
    const inventada = reprueba(TRAMITE, "nomás le dejo el pedido y me voy");
    const r = confirmarConSegundoVoto(primero, fallasPorConfirmar(primero, revisadas), [inventada, reprueba(PITCH, "¿qué otras cosas maneja en la tienda")], conversacion);
    expect(r.confirmadas.map((c) => c.id)).toEqual([PITCH]);
    expect(r.sin_segundo_voto).toEqual([TRAMITE]);
  });
  it("sin segundo juicio (no contestó), ninguna se confirma", () => {
    const r = confirmarConSegundoVoto(primero, fallasPorConfirmar(primero, revisadas), null, conversacion);
    expect(r.confirmadas).toEqual([]);
    expect(r.sin_segundo_voto).toEqual([TRAMITE, PITCH]);
  });
  it("las que el primero vio no cometidas no necesitan segundo voto (igual que el juez de siempre al quitar)", () => {
    const p = resumirRevision(revisadas, [pasa(TRAMITE)], conversacion);
    expect(p.no_cometidas).toEqual([TRAMITE]);
    expect(fallasPorConfirmar(p, revisadas)).toEqual([]);
  });
});

describe("closer-voice: el segundo voto va antes del evaluador, con su propia fase", () => {
  const voz = leer("supabase/functions/closer-voice/index.ts");
  it("solo cuando el primero reprobó algo, y antes de armar lo que recibe el evaluador", () => {
    const primero = voz.indexOf('const juicios = await pedirJuicios(porRevisar, "juez_previo");');
    const segundo = voz.indexOf('r = confirmarConSegundoVoto(r, porConfirmar, await pedirJuicios(porConfirmar, "juez_confirma"), fullHistory);');
    const bloque = voz.indexOf("const bloquePrevio = revisionPrevia ? bloqueRevisionPrevia(revisionPrevia) : \"\";");
    expect(primero).toBeGreaterThan(0);
    expect(segundo).toBeGreaterThan(primero);
    expect(bloque).toBeGreaterThan(segundo);
    expect(voz).toContain("if (r.confirmadas.length > 0) {");
  });
  it("la red lo cuenta", () => {
    expect(ensenanzaDe({ segunda_mirada: { revisadas: 4, confirmadas: 1, sin_segundo_voto: 2 } })).toMatchObject({ mirada_confirmadas: 1, mirada_sin_segundo_voto: 2 });
  });
});
