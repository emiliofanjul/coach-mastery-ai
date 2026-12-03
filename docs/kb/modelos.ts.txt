// EL MODELO DE CADA AGENTE, Y CÓMO SE LE HABLA, EN UN SOLO LUGAR.
//
// Mensaje 184 (30-nov-2026): el modelo de cada agente vive aquí, y la red puede
// pedir otro para una corrida sin tocar la app.
//
// Mensaje 186 (1-dic-2026): claude-sonnet-4-5 se retiró el 30-nov y la app dejó
// de calificar. Toda la app pasa a claude-sonnet-5-5: la práctica, el Director,
// la recomendación al manager, el Pitch Builder, el chat del coach y el
// onboarding. Los modelos nuevos cambiaron cómo se les habla (guía oficial de
// migración a Sonnet 5.5):
//   · no aceptan temperature, top_p ni top_k;
//   · no aceptan forzar la herramienta (tool_choice «tool» o «any»). Mensaje
//     190: donde se forzaba una sola herramienta, ahora se pide su objeto como
//     salida estructurada (output_config.format), que el modelo no puede
//     saltarse; se lee con entradaDeHerramienta;
//   · no aceptan empezarles la respuesta (prefill);
//   · piensan antes de contestar por omisión, y ese pensamiento cuenta contra
//     max_tokens y llega como bloques antes del texto.
// Todo eso se resuelve aquí (cuerpoPara y textoDe), no en cada llamada: así
// cada agente sigue pidiendo lo mismo y el modelo se puede cambiar en un lugar.
// Sin imports: funciona en Deno y en Node (la app también lo importa).

/** El modelo de toda la app. */
export const MODELO_ACTUAL = "claude-sonnet-5-5";

/** Los únicos modelos que la red puede pedir. Cualquier otro valor se ignora. */
export const MODELOS_PERMITIDOS = ["claude-sonnet-5-5", "claude-opus-5-5"] as const;

/**
 * Los agentes, por lo que hacen:
 *  · conversacion: el cliente simulado, la demostración y la respuesta de las disputas;
 *  · evaluador: la calificación de la práctica;
 *  · revision: el juez, el auditor, la vara, el aviso de alcance y las llamadas cortas;
 *  · director: el que decide cuándo cortar;
 *  · coach_manager: la recomendación para el manager;
 *  · pitch: el generador, el chat y el auditor del Pitch Builder;
 *  · coach_chat: el chat del coach;
 *  · onboarding: las preguntas del alta de la empresa.
 */
export type Agente = "conversacion" | "evaluador" | "revision" | "director" | "coach_manager" | "pitch" | "coach_chat" | "onboarding";

export const MODELO_DE: Record<Agente, string> = {
  conversacion: MODELO_ACTUAL,
  evaluador: MODELO_ACTUAL,
  revision: MODELO_ACTUAL,
  director: MODELO_ACTUAL,
  coach_manager: MODELO_ACTUAL,
  pitch: MODELO_ACTUAL,
  coach_chat: MODELO_ACTUAL,
  onboarding: MODELO_ACTUAL,
};

/** Los modelos con la API nueva (sin temperatura, sin herramienta forzada, sin prefill, piensan por omisión). */
export const MODELOS_API_NUEVA: readonly string[] = ["claude-sonnet-5-5", "claude-opus-5-5"];

/** Lo que se le agrega a max_tokens en los modelos nuevos: el mismo texto sale en unos 30% más tokens. */
export const MARGEN_DE_TOKENS = 1.3;

/**
 * Mensaje 187: cómo piensa cada modelo nuevo. Cada uno acepta cosas distintas
 * (guías oficiales de migración):
 *  · Sonnet 5.5 acepta «between_tools», que apaga el pensamiento por delante:
 *    contesta como la app trabajaba antes.
 *  · Opus 5.5 SIEMPRE piensa: rechaza «between_tools» y «disabled» con 400.
 *    Se omite el campo (es lo mismo que «adaptive») y se le da espacio: el
 *    pensamiento cuenta contra max_tokens.
 */
export const PENSAMIENTO: Record<string, { thinking: { type: string } | null; tokensDePensamiento: number }> = {
  "claude-sonnet-5-5": { thinking: { type: "between_tools" }, tokensDePensamiento: 0 },
  "claude-opus-5-5": { thinking: null, tokensDePensamiento: 8000 },
};

type Sistema = string | { type: string; text: string; [k: string]: unknown }[] | undefined;

/** Agrega una instrucción al final del sistema, sea texto o bloques (sin tocar los bloques cacheados). */
function conInstruccion(system: Sistema, instruccion: string): Sistema {
  if (Array.isArray(system)) return [...system, { type: "text", text: instruccion }];
  if (typeof system === "string" && system.trim()) return `${system}\n\n${instruccion}`;
  return instruccion;
}

/**
 * El cuerpo de una llamada, ajustado a lo que acepta el modelo. No toca el
 * original. Al modelo de la API vieja le llega igual que siempre.
 */
export function cuerpoPara<T extends Record<string, unknown>>(modelo: string, cuerpo: T): T {
  if (!MODELOS_API_NUEVA.includes(modelo)) return cuerpo;
  const { temperature: _t, top_p: _p, top_k: _k, ...resto } = cuerpo as Record<string, unknown>;
  const out: Record<string, unknown> = { ...resto };
  // La herramienta ya no se puede forzar.
  const tc = out.tool_choice as { type?: string; name?: string } | undefined;
  if (tc && (tc.type === "tool" || tc.type === "any")) {
    const herramientas = Array.isArray(out.tools) ? (out.tools as { name?: string; input_schema?: unknown }[]) : [];
    const nombre = tc.type === "tool" ? tc.name : herramientas[0]?.name;
    const unica = herramientas.length === 1 && herramientas[0]?.name === nombre ? herramientas[0] : null;
    if (unica && unica.input_schema && typeof unica.input_schema === "object") {
      // Mensaje 190: pedírsela en el sistema no bastaba. En las muestras del
      // 188 y del 189 el juez a veces contestó sin la herramienta, dos veces
      // seguidas, y la calificación se quedó sin juez. Ahora la respuesta ES el
      // objeto de la herramienta, como salida estructurada: el modelo solo
      // puede escribir algo que cumpla su esquema.
      delete out.tools;
      delete out.tool_choice;
      const previo = out.output_config && typeof out.output_config === "object" ? (out.output_config as Record<string, unknown>) : {};
      out.output_config = { ...previo, format: { type: "json_schema", schema: esquemaEstricto(unica.input_schema) } };
      out.system = conInstruccion(out.system as Sistema, `En esta llamada no hay herramientas: tu respuesta es el objeto JSON que le pasarías a «${nombre}», y nada más.`);
    } else {
      out.tool_choice = { type: "auto" };
      out.system = conInstruccion(out.system as Sistema, `Contesta SIEMPRE llamando a la herramienta «${nombre ?? "la herramienta"}», una sola vez y sin escribir texto aparte.`);
    }
  }
  // Sin pensamiento por delante donde el modelo lo permite (Sonnet 5.5), como
  // trabajaba la app. Donde no (Opus 5.5), se deja pensar y se le da espacio.
  const p = PENSAMIENTO[modelo] ?? { thinking: null, tokensDePensamiento: 8000 };
  if (out.thinking === undefined && p.thinking) out.thinking = p.thinking;
  if (typeof out.max_tokens === "number") out.max_tokens = Math.ceil((out.max_tokens as number) * MARGEN_DE_TOKENS) + p.tokensDePensamiento;
  return out as T;
}

/** El texto de una respuesta: todos los bloques de texto, en orden (puede venir pensamiento antes). */
export function textoDe(respuesta: unknown): string {
  const bloques = (respuesta as { content?: unknown })?.content;
  if (!Array.isArray(bloques)) return "";
  return bloques
    .filter((b: any) => b?.type === "text" && typeof b.text === "string")
    .map((b: any) => b.text as string)
    .join("");
}

/**
 * Mensaje 190: lo que la salida estructurada no acepta (guía oficial: «JSON
 * Schema limitations»). Si un esquema lo trae, la API contesta 400.
 */
const NO_ACEPTA = new Set(["minimum", "maximum", "exclusiveMinimum", "exclusiveMaximum", "multipleOf", "minLength", "maxLength", "maxItems", "not"]);

/**
 * El esquema de una herramienta, como lo acepta la salida estructurada: todo
 * objeto con additionalProperties false, sin límites de números ni de largo
 * (esos los sigue revisando el código que lee la respuesta), y oneOf como anyOf.
 * No toca el original.
 */
export function esquemaEstricto(esquema: unknown): unknown {
  if (Array.isArray(esquema)) return esquema.map(esquemaEstricto);
  if (!esquema || typeof esquema !== "object") return esquema;
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(esquema as Record<string, unknown>)) {
    if (NO_ACEPTA.has(k)) continue;
    if (k === "minItems" && typeof v === "number" && v > 1) continue;
    if (k === "properties" && v && typeof v === "object" && !Array.isArray(v)) {
      out.properties = Object.fromEntries(Object.entries(v as Record<string, unknown>).map(([nombre, e]) => [nombre, esquemaEstricto(e)]));
      continue;
    }
    out[k === "oneOf" ? "anyOf" : k] = esquemaEstricto(v);
  }
  if (out.type === "object" || out.properties !== undefined) out.additionalProperties = false;
  return out;
}

/**
 * Mensaje 190: lo que el modelo le pasó a una herramienta. Llega como bloque de
 * herramienta (modelos viejos, o una llamada que no se forzó) o como el objeto
 * JSON del texto (la salida estructurada de cuerpoPara). null si no hay objeto:
 * por ejemplo, si se negó o se cortó por max_tokens.
 */
export function entradaDeHerramienta(respuesta: unknown, nombre: string): Record<string, any> | null {
  const bloques = (respuesta as { content?: unknown })?.content;
  if (Array.isArray(bloques)) {
    const uso = bloques.find((b: any) => b?.type === "tool_use" && b?.name === nombre) as { input?: unknown } | undefined;
    if (uso && uso.input && typeof uso.input === "object" && !Array.isArray(uso.input)) return uso.input as Record<string, any>;
  }
  const t = textoDe(respuesta).replace(/```json|```/g, "");
  const i = t.indexOf("{");
  const j = t.lastIndexOf("}");
  if (i < 0 || j <= i) return null;
  try {
    const o = JSON.parse(t.slice(i, j + 1));
    return o && typeof o === "object" && !Array.isArray(o) ? (o as Record<string, any>) : null;
  } catch (_e) {
    return null;
  }
}

/** Lo que pidió la red para una corrida: null = el de la app. */
export interface ModelosDePrueba {
  evaluador: string | null;
  revision: string | null;
}

export const SIN_PRUEBA: ModelosDePrueba = { evaluador: null, revision: null };

const permitido = (x: unknown): string | null =>
  typeof x === "string" && (MODELOS_PERMITIDOS as readonly string[]).includes(x.trim()) ? x.trim() : null;

/**
 * Los modelos de prueba de una petición. Solo cuentan si llama la red (llave de
 * servicio) y si son de la lista. «modelo_de_prueba» vale para el evaluador y la
 * revisión; «modelo_evaluador_de_prueba», si viene, cambia solo el evaluador.
 */
export function modelosDePrueba(body: unknown, esServicio: boolean): ModelosDePrueba {
  if (!esServicio || !body || typeof body !== "object") return SIN_PRUEBA;
  const b = body as Record<string, unknown>;
  const todos = permitido(b.modelo_de_prueba);
  const evaluador = permitido(b.modelo_evaluador_de_prueba) ?? todos;
  return { evaluador, revision: todos };
}

/** El modelo de un agente en esta petición. */
export function modeloPara(agente: Agente, prueba: ModelosDePrueba = SIN_PRUEBA): string {
  if (agente === "evaluador" && prueba.evaluador) return prueba.evaluador;
  if (agente === "revision" && prueba.revision) return prueba.revision;
  return MODELO_DE[agente];
}
