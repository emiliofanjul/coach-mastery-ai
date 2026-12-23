import { LARGO_REGLA } from "./regla_completa.ts";
import { entradaDeHerramienta } from "./modelos.ts";

// EL JUEZ DE LAS PRUEBAS (mensaje 95, 16-oct-2026).
//
// Algunas reglas se escriben como PRUEBA («LA PRUEBA: ¿la frase le da al
// cliente la opción de decir que no?»). El evaluador revisa toda la práctica
// de un jalón y a veces no aplica la prueba: en el G38 marcó «pide permiso
// otra vez» citando «claro, claro» —el vendedor ACEPTANDO el bloqueo— y dejó
// AIR en parcial. El Director ya no se equivoca así porque sus cortes se
// verifican (critica.ts); esto es lo mismo para el evaluador.
//
// Cada acusación del evaluador cuya regla trae «LA PRUEBA» —una falla
// marcada, o un criterio en parcial / no_cumple— pasa por un juez que solo
// aplica esa prueba a lo que dijo el vendedor, en orden. Si la acusación no
// se sostiene, el código la quita. El juez solo revisa acusaciones: nunca
// agrega fallas ni baja un criterio. Si el juez falla, todo se queda como lo
// dejó el evaluador (Emilio: "no queremos estar parchando, queremos
// arreglarlo de raíz").
//
// Mensaje 192 (7-dic-2026): el mismo juez hace también la SEGUNDA MIRADA
// (revision_previa.ts). Antes de que el evaluador califique, aplica la prueba
// de CADA falla del nodo, aunque nadie la haya señalado, y el evaluador escribe
// sabiendo lo que ya decidió. Así una falla cometida no se escapa porque el
// evaluador no la vio (G31, G124), y una no cometida no se marca.

export interface Acusacion {
  /** id de la falla o del criterio */
  id: string;
  tipo: "falla" | "criterio";
  /** la regla completa, con su prueba */
  regla: string;
  /** cómo se aplica la regla en este nodo */
  en_este_nodo: string;
  /** lo que el evaluador señaló: la frase citada (falla) o la pieza que falta (criterio) */
  senalado: string;
  /** Mensaje 192: nadie la ha señalado; el juez revisa si el vendedor la cometió (segunda mirada). */
  revision?: boolean;
}

/**
 * El juez contesta UNA sola pregunta, igual para fallas y criterios: lo que
 * hizo el vendedor, ¿pasa o reprueba la prueba? El código decide qué hacer.
 * (Mensaje 96: con «¿se sostiene la acusación?» la polaridad cambiaba entre
 * fallas y criterios, y en una corrida del G38 aceptó «claro, claro» para una
 * y lo rechazó para la otra.)
 */
/** Mensaje 121: la frase en que se apoya el juez, con su turno. */
export interface Cita { turno: number; quien: string; dijo: string }
export interface Juicio { id: string; tipo: string; conducta: "pasa" | "reprueba" | "no_aplica"; razon?: string; citas?: Cita[] }

export const tienePrueba = (s: unknown): s is string => typeof s === "string" && s.includes("LA PRUEBA");

/** Las acusaciones del evaluador que tienen una prueba escrita en su regla. */
/**
 * Mensaje 115: «decididosPorHecho» son criterios que ya decidió un hecho
 * (criteriosPorHechoDePregunta). No van al juez: un juicio no contradice un hecho.
 */
export function acusacionesConPrueba(ev: any, ps: any, decididosPorHecho: string[] = [], fallasYaJuzgadas: string[] = []): Acusacion[] {
  const out: Acusacion[] = [];
  const fallas: any[] = Array.isArray(ps?.failure_criteria) ? ps.failure_criteria : [];
  const evidencia: any[] = Array.isArray(ev?.evidencia_flags) ? ev.evidencia_flags : [];
  for (const id of Array.isArray(ev?.flags_detected) ? ev.flags_detected : []) {
    // Mensaje 192: la que el juez ya confirmó en la segunda mirada no se juzga dos veces.
    if (fallasYaJuzgadas.includes(id)) continue;
    const f = fallas.find((x) => x?.id === id);
    const regla = f?.regla_resumen ?? f?.description;
    if (!tienePrueba(regla)) continue;
    const e = evidencia.find((x) => x?.id === id);
    out.push({ id, tipo: "falla", regla, en_este_nodo: String(f?.contexto_nodo ?? ""), senalado: String(e?.cita ?? "") });
  }
  const criterios: any[] = Array.isArray(ps?.success_criteria) ? ps.success_criteria : [];
  for (const v of Array.isArray(ev?.veredictos_criterios) ? ev.veredictos_criterios : []) {
    if (v?.nivel !== "parcial" && v?.nivel !== "no_cumple") continue;
    // Las escaleras miden calidad por escalones: no son una prueba de sí o no.
    if (v?.escalon !== undefined && v?.escalon !== null) continue;
    if (decididosPorHecho.includes(String(v?.criterio_id))) continue;
    const c = criterios.find((x) => x?.id === v?.criterio_id);
    const regla = c?.regla_resumen ?? c?.description;
    if (!tienePrueba(regla)) continue;
    out.push({ id: String(v.criterio_id), tipo: "criterio", regla, en_este_nodo: String(c?.contexto_nodo ?? ""), senalado: String(v?.falta ?? "") });
  }
  return out;
}

export const PROMPT_JUEZ = `Eres el juez de las pruebas de Closer, una app que entrena vendedores de campo. Un evaluador ya calificó una práctica y acusó al vendedor de algo. Cada acusación viene con su regla, y esa regla trae LA PRUEBA: la pregunta que decide si la acusación es cierta.

Tu único trabajo es aplicar LA PRUEBA, tal como está escrita, a lo que el vendedor dijo en la conversación, en orden, y decir si lo que hizo el vendedor PASA o REPRUEBA la prueba.
1. LA PRUEBA ES EL ALCANCE. Los ejemplos de la regla ilustran, no delimitan. No agregues requisitos que la prueba no escribe, ni quites los que sí escribe.
2. Juzga lo que la frase HACE en ese momento de la plática, no palabras sueltas. Lee qué dijo el cliente justo antes y qué sigue después.
3. Si la regla describe un ERROR (una falla), el vendedor REPRUEBA solo si una de sus frases comete ese error. Si ninguna lo comete, PASA.
4. Si la regla describe lo que hay que HACER (un criterio), el vendedor PASA si hizo todo lo que la prueba pide. REPRUEBA solo si falta una pieza que la prueba pide. Si la regla dice cuándo el criterio es no_aplica, y eso es lo que pasó en la conversación, la conducta es "no_aplica": no pasa ni reprueba, porque hoy no había cómo demostrarlo. "no_aplica" es solo para criterios.
5. Lo que dijo el evaluador es una pista y puede estar equivocado: compruébalo en la conversación. "En este nodo" dice cómo se aplica la regla aquí; si choca con la prueba, manda la prueba.
6. Sé coherente: la misma frase no puede contar como bien hecha para una regla y como mal hecha para otra que pide lo mismo.
7. Solo juzgas lo que recibes. No buscas otras fallas ni opinas de lo demás. Si una acusación trae «nadie_la_ha_senalado», nadie acusó todavía: aplica su prueba a toda la conversación igual que a las demás. El vendedor REPRUEBA solo si una de sus frases comete el error; si ninguna lo comete, PASA.
8. CITA ANTES DE DECIDIR. En "citas" copia, LETRA POR LETRA y en el orden de la conversación, las frases que deciden la prueba, cada una con su número de "turno" y "quien" la dijo, tal como vienen en la conversación. Si la prueba pregunta qué hizo el vendedor DESPUÉS de algo (después de una respuesta vaga, de un «no», de la señal), cita las dos cosas: lo que pasó y el turno que siguió. Si la prueba depende de que algo NO pasó, cita los turnos donde habría tenido que pasar. Decide solo con lo que citaste: si una frase no está en la conversación, no existe.

Para cada acusación: primero "citas"; luego "respuesta", en menos de 30 palabras: la respuesta a la pregunta de la prueba con base en esas citas. Después "conducta": "pasa", "reprueba" o, solo en un criterio cuya regla lo prevé, "no_aplica". Entrega todo con la herramienta "juicios", uno por acusación, con su mismo "id" y "tipo".`;

export const HERRAMIENTA_JUICIOS = {
  name: "juicios",
  description: "Entrega el juicio de cada acusación: si lo que hizo el vendedor pasa o reprueba la prueba de su regla.",
  input_schema: {
    type: "object",
    properties: {
      juicios: {
        type: "array",
        items: {
          type: "object",
          properties: {
            id: { type: "string" },
            tipo: { type: "string", enum: ["falla", "criterio"] },
            citas: {
              type: "array",
              items: {
                type: "object",
                properties: { turno: { type: "integer" }, quien: { type: "string", enum: ["vendedor", "cliente"] }, dijo: { type: "string" } },
                required: ["turno", "quien", "dijo"],
              },
            },
            respuesta: { type: "string" },
            conducta: { type: "string", enum: ["pasa", "reprueba", "no_aplica"] },
          },
          required: ["id", "tipo", "citas", "respuesta", "conducta"],
        },
      },
    },
    required: ["juicios"],
  },
} as const;

/**
 * Cuánto de la regla recibe el juez. Mensaje 106: era 1200 y cortaba en
 * silencio las reglas largas (opening.especificidad ya pasaba de 1200, y el
 * hueco, con su prueba en orden, pasa de 1400): el juez juzgaba sin el final
 * de la prueba. Una prueba verifica que todas las reglas quepan.
 */
// Mensaje 188: es el mismo tope para todos los agentes (regla_completa.ts).
export const LARGO_REGLA_JUEZ = LARGO_REGLA;

/**
 * Mensaje 130 (3-nov-2026): cuánto puede escribir el juez. Antes era un tope
 * fijo de 2000 tokens. Con cinco acusaciones, cada una con sus citas letra por
 * letra, la respuesta se cortaba a la mitad, el juez «no entregaba juicios»
 * dos veces y se quedaba lo del evaluador (G105: preguntas_capas y dolor_real
 * en parcial, la falla espejo sin quitar, nota 18). El tope crece con las
 * acusaciones. Solo se paga lo que de verdad escribe.
 */
export const TOPE_MAXIMO_JUEZ = 8000;
export function presupuestoJuez(acusaciones: number): number {
  return Math.min(TOPE_MAXIMO_JUEZ, 1200 + 900 * Math.max(1, Math.floor(acusaciones)));
}

export function armarEntradaJuez(acusaciones: Acusacion[], conversacion: { role?: string; content?: unknown }[]): string {
  return JSON.stringify({
    conversacion: (Array.isArray(conversacion) ? conversacion : []).slice(-40).map((t, i) => ({
      turno: i + 1,
      quien: t?.role === "user" ? "vendedor" : "cliente",
      dijo: String(t?.content ?? "").slice(0, 700),
    })),
    acusaciones: acusaciones.map((a) => ({
      id: a.id,
      tipo: a.tipo,
      regla: a.regla.slice(0, LARGO_REGLA_JUEZ),
      en_este_nodo: a.en_este_nodo.slice(0, 600),
      // Lo que dijo el evaluador: una pista, que puede estar equivocada.
      // Mensaje 192: en la segunda mirada nadie la ha señalado.
      ...(a.revision
        ? { nadie_la_ha_senalado: "Revisa toda la conversación: ¿alguna frase del vendedor comete este error?" }
        : { [a.tipo === "falla" ? "frase_que_cito_el_evaluador" : "lo_que_el_evaluador_dice_que_falta"]: a.senalado.slice(0, 300) }),
    })),
  });
}

/** Saca los juicios de la respuesta de la API (mensaje 190: salida estructurada, o la herramienta). */
export function juiciosDeRespuesta(respuesta: any): Juicio[] | null {
  const lista = entradaDeHerramienta(respuesta, HERRAMIENTA_JUICIOS.name)?.juicios;
  if (!Array.isArray(lista)) return null;
  return lista.filter((j: any) => j && typeof j.id === "string" && (j.conducta === "pasa" || j.conducta === "reprueba" || j.conducta === "no_aplica"))
    .map((j: any) => {
      const out: Juicio = { id: j.id, tipo: String(j.tipo ?? ""), conducta: j.conducta, razon: typeof j.respuesta === "string" ? j.respuesta.slice(0, 300) : undefined };
      if (Array.isArray(j.citas)) out.citas = j.citas.filter((c: any) => c && Number.isFinite(Number(c.turno)) && typeof c.dijo === "string")
        .map((c: any) => ({ turno: Number(c.turno), quien: String(c.quien ?? ""), dijo: String(c.dijo) }));
      return out;
    });
}

/**
 * Quita de la evaluación las acusaciones que no se sostienen: aquellas donde
 * lo que hizo el vendedor PASA la prueba. Sin juicio, la acusación se queda.
 * Una falla quitada sale de flags_detected y de evidencia_flags. Un criterio
 * quitado pasa a "cumple" y salen sus observaciones.
 *
 * Mensaje 105: un criterio cuya regla dice cuándo es no_aplica («si lo buscó
 * bien y no apareció ningún hueco, el criterio es no_aplica») no cabía en
 * pasa/reprueba: sin hueco, la prueba «¿quedó al descubierto un hueco?»
 * reprueba, y el juez confirmaba el no_cumple que la regla prohíbe. Ahora el
 * juez puede contestar "no_aplica", y el criterio sale de la cuenta. En una
 * falla, "no_aplica" no existe: se ignora y la acusación se queda.
 */
export function aplicarJuicios(ev: any, acusaciones: Acusacion[], juicios: Juicio[]): { id: string; tipo: string; razon?: string }[] {
  const quitadas: { id: string; tipo: string; razon?: string }[] = [];
  for (const a of acusaciones) {
    const j = juicios.find((x) => x.id === a.id && x.tipo === a.tipo);
    if (!j) continue;
    if (j.conducta === "no_aplica") {
      if (a.tipo !== "criterio") continue;
      for (const v of Array.isArray(ev.veredictos_criterios) ? ev.veredictos_criterios : []) {
        if (v?.criterio_id === a.id) { v.nivel = "no_aplica"; delete v.falta; }
      }
      if (Array.isArray(ev.observations)) ev.observations = ev.observations.filter((o: any) => o?.criterio_id !== a.id);
      quitadas.push({ id: a.id, tipo: a.tipo, razon: j.razon });
      continue;
    }
    if (j.conducta !== "pasa") continue;
    if (a.tipo === "falla") {
      ev.flags_detected = (ev.flags_detected ?? []).filter((f: string) => f !== a.id);
      if (Array.isArray(ev.evidencia_flags)) ev.evidencia_flags = ev.evidencia_flags.filter((e: any) => e?.id !== a.id);
    } else {
      for (const v of Array.isArray(ev.veredictos_criterios) ? ev.veredictos_criterios : []) {
        if (v?.criterio_id === a.id) { v.nivel = "cumple"; delete v.falta; }
      }
      if (Array.isArray(ev.observations)) ev.observations = ev.observations.filter((o: any) => o?.criterio_id !== a.id);
    }
    quitadas.push({ id: a.id, tipo: a.tipo, razon: j.razon });
  }
  return quitadas;
}

// LAS CITAS SE COMPRUEBAN (mensaje 121, 2-nov-2026).
//
// G42: el vendedor da opciones concretas justo después de la respuesta vaga
// («¿Como anticongelante, grasas o aditivos?»), y el juez dijo, tres de tres
// veces, que «ante respuestas vagas no siguió con opciones». Antes, en el G04 y
// el G26, leyó el orden de las frases al revés. Un juicio que se apoya en una
// frase que no está donde dice no vale. Ahora el juez cita, con su turno, las
// frases en que se apoya, y el código revisa que cada cita esté en ese turno y
// lo haya dicho quien dice. Si una cita no está, el juicio se descarta y queda
// lo que dijo el evaluador.

const normaliza = (s: string) => String(s ?? "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-zñ0-9 ]+/g, " ").replace(/\s+/g, " ").trim();

/** ¿La cita está en ese turno? Basta con que casi todas sus palabras estén ahí (el juez puede omitir signos o una palabra). */
export function citaEnConversacion(c: Cita, conversacion: { role?: string; content?: unknown }[]): boolean {
  const lista = (Array.isArray(conversacion) ? conversacion : []).slice(-40);
  const t = lista[Number(c?.turno) - 1];
  if (!t) return false;
  const quien = t.role === "user" ? "vendedor" : "cliente";
  if (c.quien && c.quien !== quien) return false;
  const texto = " " + normaliza(String(t.content ?? "")) + " ";
  const palabras = normaliza(c.dijo).split(" ").filter((w) => w.length >= 3);
  if (palabras.length === 0) return false;
  const estan = palabras.filter((w) => texto.includes(" " + w + " ") || texto.includes(w)).length;
  return estan / palabras.length >= 0.8;
}

/**
 * Separa los juicios que se apoyan en citas que sí están de los que no. Sin
 * citas, el juicio no se puede comprobar: se descarta. Mensaje 122: un
 * «reprueba» no cambia nada (la acusación se queda igual), así que no se
 * revisa ni se reporta como descartado.
 */
export function juiciosConCitasValidas(juicios: Juicio[], conversacion: { role?: string; content?: unknown }[]): { validos: Juicio[]; descartados: { id: string; tipo: string; razon: string }[] } {
  const validos: Juicio[] = [], descartados: { id: string; tipo: string; razon: string }[] = [];
  for (const j of juicios) {
    if (j.conducta === "reprueba") { validos.push(j); continue; }
    const citas = Array.isArray(j.citas) ? j.citas : [];
    const malas = citas.filter((c) => !citaEnConversacion(c, conversacion));
    if (citas.length === 0) descartados.push({ id: j.id, tipo: j.tipo, razon: "sin citas" });
    else if (malas.length > 0) descartados.push({ id: j.id, tipo: j.tipo, razon: "cita que no está en ese turno: " + malas.map((m) => `turno ${m.turno} «${m.dijo.slice(0, 80)}»`).join(" | ") });
    else validos.push(j);
  }
  return { validos, descartados };
}
