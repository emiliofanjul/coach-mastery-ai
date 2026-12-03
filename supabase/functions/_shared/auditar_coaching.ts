// El auditor del feedback (sept-2026).
//
// Cada ejemplo, cada misión y cada "lo que viene después" pasa por una
// revisión contra las fallas del nodo, las reglas de su paso, el orden de los
// seis pasos y las reglas universales, ANTES de llegar al vendedor. Lo que
// viola algo se corrige o se descarta, en código. Es la misma pieza que hizo
// confiable al Pitch Builder: el modelo propone, el auditor revisa, el código
// aplica. Solo importa el lenguaje de Closer, que tampoco tiene imports
// (funciona en Deno y en Node).
import { LENGUAJE_CLOSER } from "./lenguaje_closer.ts";
import { reglaCompleta } from "./regla_completa.ts";

export interface TextoAuditable { id: string; tipo: "mejora" | "ejemplo" | "mision" | "observacion_siguiente" | "ejemplo_siguiente"; texto: string; contexto?: string }
export interface VeredictoAuditor { id: string; ok: boolean; viola?: string[]; corregido?: string | null }

export const PROMPT_AUDITOR = `Eres el auditor de doctrina de Closer. Recibes textos que un coach va a mostrarle a un vendedor —cómo decir algo, una misión, consejos— y tu trabajo es verificar que cada texto cumpla la doctrina y que se entienda en una sola pasada.
Aplicas TODAS estas reglas:
1. ORDEN DE LOS PASOS: 1 Introducción (saludo + ice breaker; NO se dice quién eres ni a qué vienes), 2 Historia breve (quién eres y por qué estás ahí, en 2-3 frases, sin producto ni precio), 3 Descubrimiento (preguntas por capas; no se presenta), 4 Presentación, 5 Cierre, 6 Consolidación. Un texto que haga el trabajo de un paso POSTERIOR al del nodo, o que ponga un paso antes que otro ("di quién eres en las primeras dos frases" en la introducción), viola la doctrina.
2. FALLAS DEL NODO: un ejemplo NO puede disparar ninguna de las fallas listadas.
3. REGLAS DEL PASO: el texto no puede contradecir ninguna regla listada.
4. HECHOS DEL CLIENTE: todo dato del cliente que use un texto (un dolor, una visita anterior, una marca, una cifra) tiene que aparecer en la "conversacion" o en la "ficha_cliente". Si no aparece en ninguna, es inventado: viola "dato_inventado".
5. UNIVERSALES: nunca pedir permiso ni consentimiento ("¿me permite?", "¿le parece si…?", "¿está abierto a…?", "¿verdad?" buscando que confirme, "pausa para que confirme"); nunca pedir ni anunciar tiempo ("dos minutos", "un minutito", "un momentito", "no le quito mucho tiempo"); nunca ofrecer muestras, pruebas gratis ni "le dejo para que lo pruebe"; nunca groserías; nunca inventar hechos del cliente; nunca huecos de dato como "[empresa]"; un cierre siempre da alternativa ("¿el martes o el jueves?"), nunca pregunta abierta ("¿a qué hora le caigo?").
6. LENGUAJE: el texto tiene que cumplir el lenguaje de Closer de abajo. Si tiene una frase de más de 25 palabras, palabras de sistema o de escuela, una sigla sin su significado en español, un id interno, o hay que leerlo dos veces para entenderlo, viola "lenguaje". Al corregir por lenguaje no cambias la intención ni la doctrina: solo lo dices más simple.
${LENGUAJE_CLOSER}
7. ACUSACIONES QUE NO SE SOSTUVIERON: si la entrada trae "acusaciones_descartadas", son cosas de las que el evaluador acusó al vendedor y que un juez revisó con la prueba de su regla: el vendedor NO las hizo. Un texto que lo corrija por alguna de ellas, o que le pida hacer algo que ya hizo bien, es falso: viola "descartada". Corrígelo para que no la mencione, o deja "corregido" vacío.
Para cada texto: "ok" true o false. Si false: "viola" con los ids que viola (una falla, una regla, o "orden" / "permiso" / "descartada" / "muestra" / "groseria" / "dato_inventado" / "lenguaje"), y "corregido": una versión que cumpla TODO lo anterior conservando la intención del coach — o null si no se puede sin cambiar la intención.
Entrega tus veredictos con la herramienta "veredictos": uno por cada texto, con su "id", "ok", "viola" y "corregido" (si no se puede corregir sin cambiar la intención, deja "corregido" vacío).`;

/**
 * La respuesta del auditor llega como llamada a una herramienta con este
 * esquema: la API entrega un objeto ya armado, no texto que haya que
 * parsear. Antes era texto JSON, y un texto corregido con comillas dentro lo
 * rompía ("Expected ',' or '}'"): el auditor fallaba y el vendedor se quedaba
 * sin ejemplos (16-oct-2026, P2_7_perfecto).
 */
export const HERRAMIENTA_VEREDICTOS = {
  name: "veredictos",
  description: "Entrega el veredicto del auditor para cada texto revisado.",
  input_schema: {
    type: "object",
    properties: {
      veredictos: {
        type: "array",
        items: {
          type: "object",
          properties: {
            id: { type: "string" },
            ok: { type: "boolean" },
            viola: { type: "array", items: { type: "string" } },
            corregido: { type: "string" },
          },
          required: ["id", "ok"],
        },
      },
    },
    required: ["veredictos"],
  },
} as const;

/** Saca los veredictos de la respuesta de la API: de la herramienta o, si no vino, del texto. */
export function veredictosDeRespuesta(respuesta: any): unknown {
  const bloques = Array.isArray(respuesta?.content) ? respuesta.content : [];
  const uso = bloques.find((b: any) => b?.type === "tool_use" && b?.name === HERRAMIENTA_VEREDICTOS.name);
  if (uso && Array.isArray(uso.input?.veredictos)) return uso.input.veredictos;
  const texto = bloques.filter((b: any) => b?.type === "text").map((b: any) => b.text).join("");
  return extraerJson(texto)?.veredictos;
}

export function armarEntradaAuditor(args: { paso: number | null; fallas: { id: string; description?: string; severity?: string }[]; reglas: { id: string; resumen: string }[]; textos: TextoAuditable[]; conversacion?: { role: string; content: string }[]; ficha_cliente?: string; acusaciones_descartadas?: { id: string; tipo: string; razon?: string }[] }): string {
  return JSON.stringify({
    paso_del_nodo: args.paso,
    // Lo que el juez de las pruebas quitó (mensaje 95): ningún texto puede
    // corregir al vendedor por eso.
    ...(args.acusaciones_descartadas && args.acusaciones_descartadas.length > 0
      ? { acusaciones_descartadas: args.acusaciones_descartadas.map((a) => ({ id: a.id, tipo: a.tipo, por_que: (a.razon ?? "").slice(0, 200) })) }
      : {}),
    ficha_cliente: args.ficha_cliente ?? "",
    // Para verificar que un ejemplo no invente hechos del cliente: todo dato del
    // cliente en un ejemplo tiene que estar en esta conversación.
    conversacion: (args.conversacion ?? []).slice(-24).map((t) => ({ quien: t.role === "user" ? "vendedor" : "cliente", dijo: String(t.content ?? "").slice(0, 400) })),
    // Mensaje 188: la falla y la regla completas, igual que las lee el juez y la vara.
    fallas_del_nodo: args.fallas.map((f) => ({ id: f.id, severidad: f.severity ?? "", descripcion: reglaCompleta(f.description) })),
    reglas_del_paso: args.reglas.map((r) => ({ id: r.id, resumen: reglaCompleta(r.resumen) })),
    textos: args.textos.map((t) => ({ id: t.id, tipo: t.tipo, texto: t.texto, contexto: (t.contexto ?? "").slice(0, 200) })),
  });
}

/** Saca los textos auditables de una evaluación ya saneada. */
export function textosDeEvaluacion(ev: any): TextoAuditable[] {
  const out: TextoAuditable[] = [];
  (Array.isArray(ev?.observations) ? ev.observations : []).forEach((o: any, i: number) => {
    if (typeof o?.mejora === "string" && o.mejora.trim()) out.push({ id: `obs${i}.mejora`, tipo: "mejora", texto: o.mejora, contexto: o.error });
    if (typeof o?.ejemplo === "string" && o.ejemplo.trim()) out.push({ id: `obs${i}.ejemplo`, tipo: "ejemplo", texto: o.ejemplo, contexto: o.error });
  });
  // Lo que el vendedor ve de cada falla también se revisa (oct-2026).
  (Array.isArray(ev?.evidencia_flags) ? ev.evidencia_flags : []).forEach((f: any, i: number) => {
    if (typeof f?.mejora === "string" && f.mejora.trim()) out.push({ id: `fal${i}.mejora`, tipo: "mejora", texto: f.mejora, contexto: f.error });
    if (typeof f?.ejemplo === "string" && f.ejemplo.trim()) out.push({ id: `fal${i}.ejemplo`, tipo: "ejemplo", texto: f.ejemplo, contexto: f.error });
  });
  if (typeof ev?.mision === "string" && ev.mision.trim()) out.push({ id: "mision", tipo: "mision", texto: ev.mision });
  (Array.isArray(ev?.siguiente_nivel) ? ev.siguiente_nivel : []).forEach((s: any, i: number) => {
    if (typeof s?.observacion === "string" && s.observacion.trim()) out.push({ id: `sig${i}.observacion`, tipo: "observacion_siguiente", texto: s.observacion, contexto: s.regla_id });
    if (typeof s?.ejemplo === "string" && s.ejemplo.trim()) out.push({ id: `sig${i}.ejemplo`, tipo: "ejemplo_siguiente", texto: s.ejemplo, contexto: s.observacion });
  });
  return out;
}

export const MISION_DE_RESPALDO = "Repite este nodo aplicando exactamente lo que piden sus criterios: ahí está la mejora.";

/** Aplica los veredictos: corrige lo corregible, descarta lo demás. Modifica y devuelve la evaluación. */
export function aplicarAuditoria(ev: any, veredictos: unknown): { corregidos: number; descartados: number } {
  const lista = (Array.isArray(veredictos) ? veredictos : []) as VeredictoAuditor[];
  const porId = new Map(lista.filter((v) => v && typeof v.id === "string").map((v) => [v.id, v]));
  let corregidos = 0, descartados = 0;
  const arreglo = (id: string, actual: string): string | null => {
    const v = porId.get(id);
    if (!v || v.ok !== false) return actual;
    if (typeof v.corregido === "string" && v.corregido.trim()) { corregidos++; return v.corregido.trim(); }
    descartados++;
    return null;
  };
  (Array.isArray(ev?.observations) ? ev.observations : []).forEach((o: any, i: number) => {
    const m = arreglo(`obs${i}.mejora`, o.mejora); o.mejora = m ?? "";
    const e = arreglo(`obs${i}.ejemplo`, o.ejemplo); o.ejemplo = e ?? "";
  });
  (Array.isArray(ev?.evidencia_flags) ? ev.evidencia_flags : []).forEach((f: any, i: number) => {
    if (!f || typeof f !== "object") return;
    if (typeof f.mejora === "string") f.mejora = arreglo(`fal${i}.mejora`, f.mejora) ?? "";
    if (typeof f.ejemplo === "string") f.ejemplo = arreglo(`fal${i}.ejemplo`, f.ejemplo) ?? "";
  });
  if (typeof ev?.mision === "string") {
    const m = arreglo("mision", ev.mision);
    ev.mision = m ?? MISION_DE_RESPALDO;
  }
  if (Array.isArray(ev?.siguiente_nivel)) {
    ev.siguiente_nivel = ev.siguiente_nivel.filter((s: any, i: number) => {
      const o = arreglo(`sig${i}.observacion`, s.observacion);
      const e = arreglo(`sig${i}.ejemplo`, s.ejemplo);
      if (o === null || (e === null && s.ejemplo)) return false;
      s.observacion = o; s.ejemplo = e ?? "";
      return true;
    });
  }
  return { corregidos, descartados };
}

/** Extrae el primer objeto JSON de una respuesta, aunque venga con texto o cercas alrededor. */
export function extraerJson(crudo: string): any {
  const t = String(crudo ?? "").replace(/```json|```/g, "");
  const i = t.indexOf("{"), j = t.lastIndexOf("}");
  if (i < 0 || j <= i) throw new Error("sin JSON");
  return JSON.parse(t.slice(i, j + 1));
}

/**
 * Si el auditor no pudo correr, nada sin revisar llega al vendedor: se quitan
 * los ejemplos y "lo que viene después", y la misión cae en la de respaldo. Se
 * conservan las observaciones (qué criterio falló), que vienen de la rúbrica.
 */
export function fallaCerrada(ev: any): void {
  for (const o of Array.isArray(ev?.observations) ? ev.observations : []) o.ejemplo = "";
  for (const f of Array.isArray(ev?.evidencia_flags) ? ev.evidencia_flags : []) if (f && typeof f === "object") f.ejemplo = "";
  if (typeof ev?.mision === "string") ev.mision = MISION_DE_RESPALDO;
  if (Array.isArray(ev?.siguiente_nivel)) ev.siguiente_nivel = ev.siguiente_nivel.filter((x: any) => x?.regla_id === "mindset.sin_groserias");
}

/**
 * Red de seguridad en código, después del auditor: un ejemplo que pide o
 * anuncia tiempo, o pide permiso, no llega al vendedor (16-oct-2026: «quería
 * platicar con usted dos minutos…» pasó el auditor). Se quita el ejemplo; la
 * observación y la mejora se quedan.
 */
const PIDE_TIEMPO_O_PERMISO = /\b(dos|un par de|unos|cinco|tres)\s+minut|minutito|momentito|\bun momento\b|\bme permite\b|\ble robo\b|si no le molesta|disculpe la molestia|no le quito mucho/i;
export function pideTiempoOPermiso(texto: string): boolean {
  return PIDE_TIEMPO_O_PERMISO.test(texto);
}
export function quitarEjemplosQuePidenPermiso(ev: any): number {
  let quitados = 0;
  const limpiar = (o: any) => {
    if (o && typeof o.ejemplo === "string" && o.ejemplo && pideTiempoOPermiso(o.ejemplo)) { o.ejemplo = ""; quitados++; }
  };
  for (const o of Array.isArray(ev?.observations) ? ev.observations : []) limpiar(o);
  for (const f of Array.isArray(ev?.evidencia_flags) ? ev.evidencia_flags : []) limpiar(f);
  for (const x of Array.isArray(ev?.siguiente_nivel) ? ev.siguiente_nivel : []) limpiar(x);
  return quitados;
}
