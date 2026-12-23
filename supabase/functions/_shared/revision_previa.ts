// LA SEGUNDA MIRADA (mensaje 192, 7-dic-2026).
//
// El caso: en el 2.1 (G124) el vendedor pregunta «¿usted cómo le hace con los
// aceites?» en el mismo turno en que se presenta, y en el 3.10 (G31) ofrece
// «mejor precio» a media exploración. Las dos son pitch prematuro. El evaluador
// lo escribió en su análisis del turno, pero en una de tres corridas no marcó la
// falla, y la nota salió en 93 y en 100 en lugar de 30. Es el peor error de un
// entrenador: aprobar lo que reprueba, y el vendedor aprende que lo hizo bien.
//
// La causa es de diseño. El juez revisaba solo lo que el evaluador acusaba: si
// el evaluador acusa de más, el juez lo quita; si no ve una falla, nadie la ve.
//
// Ahora, ANTES de que el evaluador califique, el mismo juez aplica la prueba de
// CADA falla del nodo que la trae, aunque nadie la haya señalado, con citas que
// el código comprueba. El evaluador recibe lo que el juez decidió como un hecho
// y escribe sabiéndolo: la misión, las observaciones y la explicación de cada
// falla van de acuerdo con lo que de verdad pasó. Después, el código asegura
// que se cumpla:
//   · una falla que el juez confirmó queda marcada, aunque el evaluador no lo
//     haya hecho (con la frase que la comete y la razón del juez);
//   · una que el juez vio que NO se cometió no se marca, salvo que la haya
//     puesto un hecho (pregunta, «no»): esas las sigue revisando el juez de
//     después, como siempre (un juicio no contradice un hecho sin revisarlo).
// Las fallas sin prueba las sigue decidiendo el evaluador.
//
// Falla abierta: si el juez no contesta, todo sigue como antes del 192.
//
// Mensaje 193 (22-dic-2026): EL SEGUNDO VOTO. En la muestra del 192, la segunda
// mirada vio fallas que no estaban: en una de tres corridas le puso
// «solo_levanta_pedido» a P3_9_perfecto (el vendedor leyó el lugar, preguntó
// qué le piden y encontró el hielo) y lo bajó a 30. Un solo juicio, sin que
// nadie hubiera acusado, a veces se equivoca. Ahora una falla solo se da por
// cometida si un segundo juicio, independiente (no ve el primero), también la
// reprueba con una frase del vendedor. Si los dos no coinciden, no se decide
// nada: la decide el evaluador, como antes del 192, y el juez de las
// acusaciones la revisa. Así la segunda mirada atrapa lo que se escapaba sin
// castigar de más.
import { tienePrueba, citaEnConversacion, type Acusacion, type Juicio, type Cita } from "./juez_pruebas.ts";

type Turno = { role?: string; content?: unknown };

/** Todas las fallas del nodo que traen LA PRUEBA, para la segunda mirada. */
export function fallasARevisar(ps: any): Acusacion[] {
  const fallas: any[] = Array.isArray(ps?.failure_criteria) ? ps.failure_criteria : [];
  const out: Acusacion[] = [];
  for (const f of fallas) {
    const regla = f?.regla_resumen ?? f?.description;
    if (typeof f?.id !== "string" || !tienePrueba(regla)) continue;
    if (out.some((a) => a.id === f.id)) continue;
    out.push({ id: f.id, tipo: "falla", regla, en_este_nodo: String(f?.contexto_nodo ?? ""), senalado: "", revision: true });
  }
  return out;
}

export interface FallaConfirmada { id: string; citas: Cita[]; razon: string }
export interface RevisionPrevia {
  /** El vendedor SÍ la cometió: el juez la reprobó con una frase suya que está en la conversación (y, desde el 193, un segundo juicio también). */
  confirmadas: FallaConfirmada[];
  /** El vendedor NO la cometió: el juez la pasó con citas que están en la conversación. */
  no_cometidas: string[];
  /** Juicios que no se pudieron comprobar (sin citas, o citas que no están): esas fallas las decide el evaluador. */
  sin_comprobar: string[];
  /** Mensaje 193: el primer juicio la reprobó y el segundo no (o no contestó): no se decide. */
  sin_segundo_voto?: string[];
}

/**
 * Lo que el juez decidió, solo con lo que se puede comprobar. En la segunda
 * mirada un «reprueba» AGREGA una falla, así que también se comprueba: tiene que
 * citar al menos una frase del vendedor que esté en ese turno.
 */
export function resumirRevision(revisadas: Acusacion[], juicios: Juicio[], conversacion: Turno[]): RevisionPrevia {
  const out: RevisionPrevia = { confirmadas: [], no_cometidas: [], sin_comprobar: [] };
  for (const a of revisadas) {
    const j = juicios.find((x) => x.id === a.id);
    if (!j || (j.conducta !== "pasa" && j.conducta !== "reprueba")) continue;
    const citas = Array.isArray(j.citas) ? j.citas : [];
    const buenas = citas.filter((c) => citaEnConversacion(c, conversacion));
    if (citas.length === 0 || buenas.length < citas.length) {
      out.sin_comprobar.push(a.id);
      continue;
    }
    if (j.conducta === "pasa") {
      out.no_cometidas.push(a.id);
      continue;
    }
    const delVendedor = buenas.filter((c) => c.quien === "vendedor");
    if (delVendedor.length === 0) {
      out.sin_comprobar.push(a.id);
      continue;
    }
    out.confirmadas.push({ id: a.id, citas: buenas, razon: String(j.razon ?? "").slice(0, 300) });
  }
  return out;
}

/** Mensaje 193: las que el primer juicio reprobó, para que un segundo juicio las vea por su cuenta. */
export function fallasPorConfirmar(r: RevisionPrevia, revisadas: Acusacion[]): Acusacion[] {
  const ids = new Set(r.confirmadas.map((c) => c.id));
  return revisadas.filter((a) => ids.has(a.id));
}

/**
 * Mensaje 193: una falla queda confirmada solo si el segundo juicio también la
 * reprueba, con una frase del vendedor que está en la conversación. Las demás
 * no se deciden (sin_segundo_voto). Sin segundo juicio, ninguna se confirma.
 */
export function confirmarConSegundoVoto(r: RevisionPrevia, porConfirmar: Acusacion[], juicios2: Juicio[] | null, conversacion: Turno[]): RevisionPrevia {
  const segundo = juicios2 ? resumirRevision(porConfirmar, juicios2, conversacion) : null;
  const siguen = new Set((segundo?.confirmadas ?? []).map((c) => c.id));
  const confirmadas = r.confirmadas.filter((c) => siguen.has(c.id));
  const sinSegundo = r.confirmadas.filter((c) => !siguen.has(c.id)).map((c) => c.id);
  return { confirmadas, no_cometidas: r.no_cometidas, sin_comprobar: r.sin_comprobar, sin_segundo_voto: sinSegundo };
}

/** Lo que el evaluador recibe, junto con la conversación. */
export function bloqueRevisionPrevia(r: RevisionPrevia): string {
  if (r.confirmadas.length === 0 && r.no_cometidas.length === 0) return "";
  const lineas = [
    "LO QUE YA DECIDIÓ EL JUEZ DE LAS PRUEBAS. Antes que tú, aplicó LA PRUEBA de cada falla de este nodo a la conversación. Es un hecho: no lo contradigas.",
  ];
  if (r.confirmadas.length > 0) {
    lineas.push("Fallas que el vendedor SÍ cometió. Márcalas en \"flags_detected\", explica cada una en \"evidencia_flags\" con la frase que la comete, y que tu misión y tus observaciones vayan de acuerdo con ellas:");
    for (const c of r.confirmadas) {
      const frase = c.citas.find((x) => x.quien === "vendedor") ?? c.citas[0];
      lineas.push(`- ${c.id}: turno ${frase?.turno}, el vendedor dijo «${String(frase?.dijo ?? "").slice(0, 300)}». ${c.razon}`);
    }
  }
  if (r.no_cometidas.length > 0) {
    lineas.push(`Fallas que el vendedor NO cometió: no las marques ni las menciones como error: ${r.no_cometidas.join(", ")}.`);
  }
  lineas.push("Las fallas que no aparecen aquí las decides tú, como siempre.");
  return lineas.join("\n");
}

export interface ResultadoRevisionPrevia {
  /** Confirmadas que el evaluador no marcó, aunque se le dijo: las marcó el código. */
  agregadas: string[];
  /** Marcadas por el evaluador que el juez vio que no se cometieron: las quitó el código. */
  quitadas: { id: string; tipo: string; razon?: string }[];
}

/**
 * Hace que la evaluación diga lo que decidió el juez. Va después de los hechos
 * (pregunta, «no») y antes del juez de las acusaciones. «puestasPorHecho» son las
 * fallas que agregó un hecho: esas no se quitan aquí.
 */
export function aplicarRevisionPrevia(ev: any, r: RevisionPrevia, puestasPorHecho: string[] = []): ResultadoRevisionPrevia {
  const out: ResultadoRevisionPrevia = { agregadas: [], quitadas: [] };
  if (!Array.isArray(ev.flags_detected)) ev.flags_detected = [];
  if (!Array.isArray(ev.evidencia_flags)) ev.evidencia_flags = [];
  for (const c of r.confirmadas) {
    if (!ev.flags_detected.includes(c.id)) {
      ev.flags_detected.push(c.id);
      out.agregadas.push(c.id);
    }
    if (!ev.evidencia_flags.some((e: any) => e?.id === c.id)) {
      const frase = c.citas.find((x) => x.quien === "vendedor") ?? c.citas[0];
      ev.evidencia_flags.push({ id: c.id, cita: String(frase?.dijo ?? "").slice(0, 300), error: c.razon, mejora: "", ejemplo: "" });
    }
  }
  for (const id of r.no_cometidas) {
    if (!ev.flags_detected.includes(id) || puestasPorHecho.includes(id)) continue;
    ev.flags_detected = ev.flags_detected.filter((f: string) => f !== id);
    ev.evidencia_flags = ev.evidencia_flags.filter((e: any) => e?.id !== id);
    out.quitadas.push({ id, tipo: "falla", razon: "el juez vio, antes de calificar, que no se cometió" });
  }
  return out;
}
