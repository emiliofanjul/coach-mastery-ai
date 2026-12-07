// LOS HUECOS SE RELLENAN ANTES DE QUE EL VENDEDOR LOS VEA (mensaje 191, 7-dic-2026).
//
// El caso (muestra del 190): en el 7.2 un ejemplo decía «El 15W40 normalmente
// le sale a [precio regular] la cubeta. Por ser cliente nuevo le bajo a [primer
// precio]…». Un ejemplo con huecos no enseña cómo suena la regla. La guía para
// escribir ya lo pide (EJEMPLO_COMPLETO, mensaje 189), pero quien escribe a veces
// se lo salta, y la vara no lo ve: la vara reprueba lo que comete una falla del
// nodo, y un hueco no comete ninguna.
//
// Aquí el código busca los huecos (HUECO_DE_DATO, el mismo detector de la red)
// en todo lo que el vendedor va a leer, y un corrector cambia SOLO los huecos
// por el dato completo. El código comprueba que todo lo demás quedó letra por
// letra igual: por eso lo rellenado no necesita otra vuelta por la vara (lo que
// el texto le enseña a decir no cambió). Si el relleno no sirve, o el corrector
// no contesta, ese texto no sale, como los que descarta el auditor: nada con
// huecos llega al vendedor.
//
// Imports sin más imports, o con los de _shared: funciona en Deno y en Node.
import { EJEMPLO_COMPLETO, HUECO_DE_DATO, tieneHueco } from "./guia.ts";
import { textosDeEvaluacion, aplicarAuditoria, type VeredictoAuditor } from "./auditar_coaching.ts";
import { entradaDeHerramienta } from "./modelos.ts";

type Turno = { role?: string; content?: unknown };

export const PROMPT_HUECOS = `Eres el corrector de Closer, una app que entrena vendedores de campo. Un coach escribió textos para el vendedor —ejemplos de qué decir, mejoras, una misión— y algunos traen huecos entre corchetes, como «[precio regular]» o «[producto]». Tu trabajo es llenar esos huecos.

La regla: ${EJEMPLO_COMPLETO}

Para cada texto:
1. Cambia SOLO los huecos de dato entre corchetes. Todo lo demás se queda letra por letra igual: no corrijas, no mejores, no agregues ni quites nada fuera del hueco.
2. Un dato de la empresa del vendedor (un precio, un producto, una marca, una presentación, un día de entrega, una promoción) se inventa realista para su empresa y su giro, y se dice completo: un precio lleva su cifra en pesos. Si el texto trae varios datos que van juntos (el precio de lista y el de descuento), que cuadren entre sí.
3. Un dato del cliente (su nombre, su negocio, lo que compra) sale solo de la conversación. Si no está ahí, cambia el hueco por algo que no lo necesite: si es su nombre, «oiga».
4. Las acotaciones como «[pausa]» no son huecos: se quedan como están.

Contesta con un relleno por cada texto, con su mismo id y el texto completo ya sin huecos.`;

export const HERRAMIENTA_HUECOS = {
  name: "rellenos",
  description: "Cada texto con sus huecos de dato ya llenos, y todo lo demás igual.",
  input_schema: {
    type: "object",
    properties: {
      rellenos: {
        type: "array",
        items: {
          type: "object",
          properties: {
            id: { type: "string", description: "El id del texto, tal como llegó." },
            texto: { type: "string", description: "El texto completo, con los huecos llenos y todo lo demás igual." },
          },
          required: ["id", "texto"],
        },
      },
    },
    required: ["rellenos"],
  },
} as const;

/** Lo que el vendedor va a leer y trae algún hueco de dato. */
export function textosConHueco(ev: any): { id: string; texto: string }[] {
  return textosDeEvaluacion(ev).filter((t) => tieneHueco(t.texto)).map((t) => ({ id: t.id, texto: t.texto }));
}

const escapar = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const comoSeLee = (s: string) => s.trim().replace(/\s+/g, " ");

/**
 * ¿El relleno cambió solo los huecos? Fuera de cada hueco, el texto tiene que
 * quedar igual (los espacios no cuentan), y lo que entró en su lugar es corto y
 * sin corchetes. Y ya no puede traer ningún hueco.
 */
export function rellenoValido(original: string, relleno: unknown): boolean {
  if (typeof relleno !== "string" || !relleno.trim() || tieneHueco(relleno)) return false;
  const todos = new RegExp(HUECO_DE_DATO.source, "giu");
  const partes = comoSeLee(original).split(todos);
  if (partes.length < 2) return false;
  const molde = new RegExp(`^${partes.map((p) => escapar(p).replace(/ /g, "\\s*")).join("([^\\[\\]\\n]{0,80})")}$`, "u");
  return molde.test(comoSeLee(relleno));
}

export function armarEntradaHuecos(args: { empresa: string; conversacion: Turno[]; textos: { id: string; texto: string }[] }): string {
  return JSON.stringify({
    empresa_del_vendedor: String(args.empresa ?? "").slice(0, 3000),
    conversacion: (Array.isArray(args.conversacion) ? args.conversacion : []).slice(-40).map((t, i) => ({
      turno: i + 1,
      quien: t?.role === "user" ? "vendedor" : "cliente",
      dijo: String(t?.content ?? "").slice(0, 700),
    })),
    textos: args.textos,
  });
}

/** Lo que llama al corrector: recibe la entrada y devuelve la respuesta de la API tal cual. */
export type LlamarHuecos = (entrada: string) => Promise<unknown>;

export interface ResultadoHuecos {
  con_hueco: number;
  rellenados: number;
  quitados: number;
  error?: true;
  /** Para el registro, no para la evaluación: cada texto antes y después (null = no salió). */
  detalle: { id: string; antes: string; despues: string | null }[];
}

/**
 * Rellena los huecos de la evaluación, ya como va a salir. Modifica la evaluación.
 * Dos intentos; si el corrector no contesta, los textos con hueco no salen.
 */
export async function rellenarHuecos(args: { ev: any; empresa: string; conversacion: Turno[]; llamar: LlamarHuecos; intentos?: number }): Promise<ResultadoHuecos> {
  const textos = textosConHueco(args.ev);
  const out: ResultadoHuecos = { con_hueco: textos.length, rellenados: 0, quitados: 0, detalle: [] };
  if (textos.length === 0) return out;
  const entrada = armarEntradaHuecos({ empresa: args.empresa, conversacion: args.conversacion, textos });
  let rellenos: { id?: unknown; texto?: unknown }[] | null = null;
  for (let i = 0; i < (args.intentos ?? 2) && !rellenos; i++) {
    try {
      const lista = entradaDeHerramienta(await args.llamar(entrada), HERRAMIENTA_HUECOS.name)?.rellenos;
      if (Array.isArray(lista)) rellenos = lista;
    } catch (_e) {
      // otro intento
    }
  }
  if (!rellenos) out.error = true;
  // Un veredicto por texto: el relleno si cambió solo los huecos; si no, el texto no sale.
  const veredictos: VeredictoAuditor[] = textos.map((t) => {
    const r = (rellenos ?? []).find((x) => x?.id === t.id);
    const ok = r !== undefined && rellenoValido(t.texto, r.texto);
    if (ok) out.rellenados++;
    else out.quitados++;
    out.detalle.push({ id: t.id, antes: t.texto, despues: ok ? String(r?.texto ?? "").trim() : null });
    return ok ? { id: t.id, ok: false, corregido: String(r?.texto ?? "").trim() } : { id: t.id, ok: false, corregido: null };
  });
  aplicarAuditoria(args.ev, veredictos);
  return out;
}
