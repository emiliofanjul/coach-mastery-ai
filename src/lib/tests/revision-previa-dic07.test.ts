// Mensaje 192 (7-dic-2026) · La segunda mirada.
//
// G124 (2.1) y G31 (3.10): el vendedor cometió pitch prematuro, el evaluador lo
// escribió en su análisis del turno, pero en una de tres corridas no marcó la
// falla y la nota salió en 100 y en 93 en lugar de 30. El juez solo revisaba lo
// que el evaluador acusaba: lo que el evaluador no veía, nadie lo veía. Ahora,
// antes de calificar, el mismo juez aplica la prueba de CADA falla del nodo; el
// evaluador escribe sabiendo lo que decidió, y el código asegura que se cumpla.
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { PROMPT_JUEZ, armarEntradaJuez, acusacionesConPrueba, type Juicio } from "../../../supabase/functions/_shared/juez_pruebas";
import { fallasARevisar, resumirRevision, bloqueRevisionPrevia, aplicarRevisionPrevia } from "../../../supabase/functions/_shared/revision_previa";
import { ensenanzaDe } from "../../../supabase/functions/_shared/medida_red";
import { armarReporte } from "../red-reporte";

const leer = (p: string) => readFileSync(join(process.cwd(), p), "utf8");

const PITCH = "opening.pitch_prematuro";
const guion = () => ({
  success_criteria: [{ id: "story.historia_breve", regla_resumen: "Historia breve. LA PRUEBA: ¿dijo quién es y a qué viene?" }],
  failure_criteria: [
    { id: PITCH, severity: "critical", regla_resumen: "Pitch prematuro. LA PRUEBA: ¿alguna frase del vendedor pregunta por su operación o le ofrece algo antes de tiempo?", contexto_nodo: "En el 2.1, la historia breve no pregunta por la operación." },
    { id: "story.curriculum", severity: "major", regla_resumen: "Currículum. LA PRUEBA: ¿enumera años, logros o clientes en lugar de contar a qué viene?" },
    { id: "story.sin_prueba", severity: "minor", regla_resumen: "Una falla vieja sin prueba escrita." },
    { id: PITCH, severity: "critical", regla_resumen: "Repetida. LA PRUEBA: ¿?" },
  ],
});
const conversacion = [
  { role: "user", content: "Buenas tardes, soy Juan, de Lubricantes del Norte. ¿Usted cómo le hace con los aceites?" },
  { role: "assistant", content: "Pues los compro con el de siempre." },
];
const confirma: Juicio = { id: PITCH, tipo: "falla", conducta: "reprueba", razon: "Sí: en su presentación ya le pregunta por su operación.", citas: [{ turno: 1, quien: "vendedor", dijo: "¿Usted cómo le hace con los aceites?" }] };
const pasa: Juicio = { id: "story.curriculum", tipo: "falla", conducta: "pasa", razon: "No enumera logros.", citas: [{ turno: 1, quien: "vendedor", dijo: "soy Juan, de Lubricantes del Norte" }] };

describe("qué revisa la segunda mirada: cada falla del nodo con prueba", () => {
  it("todas las que traen LA PRUEBA, una vez cada una; las que no, las sigue decidiendo el evaluador", () => {
    const r = fallasARevisar(guion());
    expect(r.map((a) => a.id)).toEqual([PITCH, "story.curriculum"]);
    expect(r.every((a) => a.revision === true && a.tipo === "falla")).toBe(true);
    expect(fallasARevisar({})).toEqual([]);
  });
  it("el juez sabe que nadie la ha señalado: no hay frase del evaluador", () => {
    const e = JSON.parse(armarEntradaJuez(fallasARevisar(guion()), conversacion));
    expect(e.acusaciones[0].nadie_la_ha_senalado).toContain("¿alguna frase del vendedor comete este error?");
    expect(e.acusaciones[0]).not.toHaveProperty("frase_que_cito_el_evaluador");
    expect(e.acusaciones[0].en_este_nodo).toBe("En el 2.1, la historia breve no pregunta por la operación.");
  });
  it("es el mismo juez, con la misma regla para reprobar", () => {
    expect(PROMPT_JUEZ).toContain("Si una acusación trae «nadie_la_ha_senalado», nadie acusó todavía");
    expect(PROMPT_JUEZ).toContain("3. Si la regla describe un ERROR (una falla), el vendedor REPRUEBA solo si una de sus frases comete ese error.");
  });
});

describe("solo cuenta lo que se puede comprobar", () => {
  const revisadas = fallasARevisar(guion());
  it("una falla se confirma con una frase del vendedor que sí está en ese turno", () => {
    const r = resumirRevision(revisadas, [confirma, pasa], conversacion);
    expect(r.confirmadas).toEqual([{ id: PITCH, citas: confirma.citas, razon: confirma.razon }]);
    expect(r.no_cometidas).toEqual(["story.curriculum"]);
    expect(r.sin_comprobar).toEqual([]);
  });
  it("sin citas, con una cita que no está, o citando solo al cliente: no se decide nada", () => {
    const sinCitas = { ...confirma, citas: [] };
    const inventada = { ...confirma, citas: [{ turno: 1, quien: "vendedor", dijo: "le puedo dar mejor precio que nadie" }] };
    const delCliente = { ...confirma, citas: [{ turno: 2, quien: "cliente", dijo: "los compro con el de siempre" }] };
    const pasaMal = { ...pasa, citas: [{ turno: 2, quien: "vendedor", dijo: "soy Juan, de Lubricantes del Norte" }] };
    for (const j of [sinCitas, inventada, delCliente]) {
      expect(resumirRevision(revisadas, [j], conversacion)).toEqual({ confirmadas: [], no_cometidas: [], sin_comprobar: [PITCH] });
    }
    expect(resumirRevision(revisadas, [pasaMal], conversacion).sin_comprobar).toEqual(["story.curriculum"]);
    expect(resumirRevision(revisadas, [{ ...confirma, conducta: "no_aplica" }], conversacion)).toEqual({ confirmadas: [], no_cometidas: [], sin_comprobar: [] });
  });
});

describe("el evaluador escribe sabiendo lo que decidió el juez", () => {
  it("le dice qué falla sí cometió, con la frase, y cuáles no", () => {
    const b = bloqueRevisionPrevia(resumirRevision(fallasARevisar(guion()), [confirma, pasa], conversacion));
    expect(b).toContain("Es un hecho: no lo contradigas.");
    expect(b).toContain(`- ${PITCH}: turno 1, el vendedor dijo «¿Usted cómo le hace con los aceites?». Sí: en su presentación ya le pregunta por su operación.`);
    expect(b).toContain("que tu misión y tus observaciones vayan de acuerdo con ellas");
    expect(b).toContain("Fallas que el vendedor NO cometió: no las marques ni las menciones como error: story.curriculum.");
  });
  it("si no decidió nada, no le dice nada", () => {
    expect(bloqueRevisionPrevia({ confirmadas: [], no_cometidas: [], sin_comprobar: ["x"] })).toBe("");
  });
});

describe("el código asegura que la evaluación diga lo que decidió el juez", () => {
  const rev = () => resumirRevision(fallasARevisar(guion()), [confirma, pasa], conversacion);
  it("G124: la falla confirmada queda marcada aunque el evaluador no la marcó, con la frase y la razón del juez", () => {
    const ev: any = { flags_detected: [], evidencia_flags: [] };
    const r = aplicarRevisionPrevia(ev, rev());
    expect(r.agregadas).toEqual([PITCH]);
    expect(ev.flags_detected).toEqual([PITCH]);
    expect(ev.evidencia_flags).toEqual([{ id: PITCH, cita: "¿Usted cómo le hace con los aceites?", error: confirma.razon, mejora: "", ejemplo: "" }]);
  });
  it("si el evaluador ya la marcó y la explicó, su explicación se queda", () => {
    const propia = { id: PITCH, cita: "¿Usted cómo le hace...?", error: "Preguntaste por su operación en tu presentación.", mejora: "Primero di a qué vienes.", ejemplo: "Vengo a ..." };
    const ev: any = { flags_detected: [PITCH], evidencia_flags: [propia] };
    expect(aplicarRevisionPrevia(ev, rev()).agregadas).toEqual([]);
    expect(ev.evidencia_flags).toEqual([propia]);
  });
  it("la que el juez vio que no se cometió sale; si la puso un hecho, se queda para el juez de después", () => {
    const ev: any = { flags_detected: ["story.curriculum"], evidencia_flags: [{ id: "story.curriculum", error: "e" }] };
    const r = aplicarRevisionPrevia(ev, rev());
    expect(r.quitadas.map((q) => q.id)).toEqual(["story.curriculum"]);
    expect(ev.flags_detected).toEqual([PITCH]);
    expect(ev.evidencia_flags.map((e: any) => e.id)).toEqual([PITCH]);
    const porHecho: any = { flags_detected: ["story.curriculum"], evidencia_flags: [] };
    expect(aplicarRevisionPrevia(porHecho, rev(), ["story.curriculum"]).quitadas).toEqual([]);
    expect(porHecho.flags_detected).toContain("story.curriculum");
  });
  it("el juez de las acusaciones no vuelve a juzgar las que ya confirmó", () => {
    const ev: any = { flags_detected: [PITCH, "story.curriculum"], evidencia_flags: [] };
    expect(acusacionesConPrueba(ev, guion(), [], [PITCH]).map((a) => a.id)).toEqual(["story.curriculum"]);
    expect(acusacionesConPrueba(ev, guion()).map((a) => a.id)).toEqual([PITCH, "story.curriculum"]);
  });
});

describe("closer-voice: la segunda mirada va antes del evaluador", () => {
  const voz = leer("supabase/functions/closer-voice/index.ts");
  it("corre antes de llamar al evaluador, con su propia fase, y el evaluador recibe lo que decidió", () => {
    const mirada = voz.indexOf("const porRevisar = fallasARevisar(practice_script);");
    const evaluador = voz.indexOf("const claudeRes = await fetch(\"https://api.anthropic.com/v1/messages\"");
    expect(mirada).toBeGreaterThan(0);
    expect(mirada).toBeLessThan(evaluador);
    // Mensaje 193: la llamada pasa por pedirJuicios, con su fase.
    expect(voz).toContain('const juicios = await pedirJuicios(porRevisar, "juez_previo");');
    expect(voz).toContain('content: `conversation_history:\\n${JSON.stringify(fullHistory, null, 2)}${bloquePrevio ? `\\n\\n${bloquePrevio}` : ""}`,');
  });
  it("se aplica después de los hechos y antes del juez de las acusaciones; el auditor sabe qué se quitó", () => {
    const hechos = voz.indexOf("const fallasPorNo = fallasPorHechoDeLosNo(evaluation, practice_script, fullHistory);");
    const aplica = voz.indexOf("aplicarRevisionPrevia(evaluation, revisionPrevia, [...fallasPorHecho, ...fallasPorNo])");
    const acusa = voz.indexOf("const acusaciones = acusacionesConPrueba(");
    expect(hechos).toBeGreaterThan(0);
    expect(aplica).toBeGreaterThan(hechos);
    expect(acusa).toBeGreaterThan(aplica);
    expect(voz).toContain("Promise.all([juzgar(), auditar(previa.quitadas)])");
    expect(voz).toContain("segunda_mirada: segundaMirada };");
  });
  it("falla abierta: sin respuesta del juez, se califica como antes", () => {
    expect(voz).toContain("segundaMirada.error = true;");
    expect(voz).toContain(": { agregadas: [] as string[], quitadas: [] as { id: string; tipo: string; razon?: string }[] };");
  });
});

describe("la red mide la segunda mirada", () => {
  it("ensenanzaDe la cuenta solo si hubo fallas que revisar", () => {
    expect(ensenanzaDe({ segunda_mirada: { revisadas: 0 } })).not.toHaveProperty("mirada_confirmadas");
    expect(ensenanzaDe({ segunda_mirada: { revisadas: 3, confirmadas: 1, agregadas: 1, quitadas: 0, error: true } })).toMatchObject({ mirada_confirmadas: 1, mirada_agregadas: 1, mirada_quitadas: 0, mirada_error: 1 });
  });
  it("el reporte dice cuántas fallas cometidas vio, cuántas no marcó el evaluador y cuántas marcó de más", () => {
    const e = { auditor: 0, filtros: 0, vara_corrigio: 0, vara_quito: 0, revisados: 2, mirada_confirmadas: 2, mirada_agregadas: 1, mirada_quitadas: 1, mirada_error: 0 };
    const res = { a: [{ status: "pass" as const, score: 30, reasons: [], veredictos: [], ensenanza: e }] };
    const txt = armarReporte("v", [{ id: "a", node_id: "2.1", mundo: 2, descripcion: "" }], 1, res, [2]);
    // Mensaje 193: la línea dice también cuántas no confirmó el segundo voto.
    expect(txt).toContain("   segunda mirada: 1 casos · 2 fallas cometidas · el segundo voto no confirmó 0 · el evaluador no marcó 1 · marcó de más 1 · sin juez 0");
  });
});
