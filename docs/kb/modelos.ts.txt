// EL MODELO DE CADA AGENTE, EN UN SOLO LUGAR (mensaje 184, 30-nov-2026).
//
// Antes el modelo estaba escrito a mano en cada función. Cambiarlo era tocar
// varios archivos, y no había forma de probar uno nuevo sin cambiar la app de
// los vendedores. Ahora:
//   · MODELO_DE dice qué modelo usa cada agente en la app. Hoy todos usan el
//     mismo, el de siempre: este mensaje no cambia nada de lo que ven.
//   · La red de seguridad (y solo ella, con la llave de servicio) puede pedir
//     otro modelo para una corrida, sin tocar la app. Así se mide antes de
//     decidir (Emilio, 30-nov: «subir el modelo va a ser muy importante»).
// Sin imports: funciona en Deno y en Node.

/** El modelo que usa hoy toda la app. */
export const MODELO_ACTUAL = "claude-sonnet-4-5";

/** Los únicos modelos que la red puede pedir. Cualquier otro valor se ignora. */
export const MODELOS_PERMITIDOS = ["claude-sonnet-4-5", "claude-sonnet-5-5", "claude-opus-5-5"] as const;

/**
 * Los agentes, por lo que hacen:
 *  · conversacion: el cliente simulado, la demostración y la respuesta de las disputas;
 *  · evaluador: la calificación de la práctica;
 *  · revision: el juez, el auditor, la vara, el aviso de alcance y las llamadas cortas;
 *  · director: el que decide cuándo cortar;
 *  · coach_manager: la recomendación para el manager.
 */
export type Agente = "conversacion" | "evaluador" | "revision" | "director" | "coach_manager";

export const MODELO_DE: Record<Agente, string> = {
  conversacion: MODELO_ACTUAL,
  evaluador: MODELO_ACTUAL,
  revision: MODELO_ACTUAL,
  director: MODELO_ACTUAL,
  coach_manager: MODELO_ACTUAL,
};

/**
 * Mensaje 185: los modelos nuevos ya no aceptan «temperature» (la API contesta
 * «`temperature` is deprecated for this model»). La regla vive aquí, junto al
 * modelo, y no en cada llamada: el cuerpo se ajusta al modelo que lo va a recibir.
 */
export const MODELOS_SIN_TEMPERATURA: readonly string[] = ["claude-sonnet-5-5", "claude-opus-5-5"];

/** El cuerpo de una llamada, ajustado a lo que acepta el modelo. No toca el original. */
export function cuerpoPara<T extends Record<string, unknown>>(modelo: string, cuerpo: T): T {
  if (!MODELOS_SIN_TEMPERATURA.includes(modelo) || !("temperature" in cuerpo)) return cuerpo;
  const { temperature: _quitada, ...resto } = cuerpo;
  return resto as T;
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
