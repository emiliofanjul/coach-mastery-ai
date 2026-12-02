// LA REGLA LLEGA COMPLETA, E IGUAL, A TODOS LOS AGENTES (mensaje 188, 2-dic-2026).
//
// La auditoría de raíz (30-nov) encontró que la misma regla llegaba en versiones
// distintas según quién la leyera: el juez y la vara la recibían completa, pero
// el auditor de textos y «lo que viene después» la recibían cortada a 260 letras
// (y cada falla a 300). 110 de 155 reglas perdían su final, que es donde casi
// siempre están LA PRUEBA y las excepciones (por ejemplo, «un bloqueo no es
// contestarte» en pitch prematuro). Con Sonnet 5.5, el auditor reescribió entre
// el 68% y el 75% de los textos del coach (red del 187), leyendo reglas cortadas.
//
// Ahora todos leen la regla por aquí. El tope solo existe para que un texto
// roto no llene la llamada: una prueba verifica que TODA regla y TODA falla
// resuelta (regla + «En este nodo») quepa entera, así que en la práctica nadie
// corta nada. Si algún día una regla no cabe, la prueba falla antes de llegar
// a los vendedores.
// Sin imports: funciona en Deno y en Node.

/** Lo más largo que se le pasa a un agente de una regla o de una falla resuelta. */
export const LARGO_REGLA = 2400;

/** La regla (o la falla resuelta) completa, tal como está en la base. */
export function reglaCompleta(texto: unknown): string {
  const s = String(texto ?? "").trim();
  return s.length <= LARGO_REGLA ? s : s.slice(0, LARGO_REGLA);
}
