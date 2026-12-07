// LO QUE MIDE LA RED ADEMÁS DE LA NOTA (mensaje 184, 30-nov-2026).
//
// La auditoría de raíz encontró que la red mide la nota, no la enseñanza: el
// problema de los ejemplos del 2.1 lo encontró un vendedor real. Aquí, por cada
// corrida, cuántos textos del coach hubo que arreglar o quitar DESPUÉS de que el
// evaluador los escribió (auditor, filtros de palabras, vara). Mientras más
// bajo, mejor escribe el evaluador. Y el modelo que la red pide para probar.
// Sin imports: funciona en Deno y en Node.

/** lo que las capas de revisión tuvieron que hacer con los textos del evaluador. */
export type Ensenanza = {
  /** El auditor corrigió o quitó (primera y segunda vuelta). */
  auditor: number;
  /** Los filtros de palabras quitaron (groserías, permiso, recuerdos). */
  filtros: number;
  /** La vara corrigió. */
  vara_corrigio: number;
  /** La vara quitó: el vendedor se quedó sin ese ejemplo. */
  vara_quito: number;
  /** Textos que pasaron por la vara. */
  revisados: number;
  /** Mensaje 191: textos con huecos de dato que se rellenaron (solo si hubo huecos). */
  huecos_rellenados?: number;
  /** Mensaje 191: textos con huecos que no se pudieron rellenar y no salieron. */
  huecos_quitados?: number;
};

/** saca la medida de la enseñanza de la auditoría que devuelve la calificación. */
export function ensenanzaDe(aud: any): Ensenanza | null {
  if (!aud || typeof aud !== "object") return null;
  const n = (x: unknown) => (typeof x === "number" && Number.isFinite(x) ? x : 0);
  const seg = aud.segunda_revision ?? {};
  return {
    auditor: n(aud.corregidos) + n(aud.descartados) + n(seg.corregidos) + n(seg.descartados),
    filtros: n(aud.groserias_quitadas) + n(aud.ejemplos_con_permiso_quitados) + n(aud.recuerdos_quitados),
    vara_corrigio: n(aud.vara?.corregidos),
    vara_quito: n(aud.vara?.descartados) + n(aud.vara?.ejemplos_quitados),
    revisados: n(aud.vara?.revisados),
    // Mensaje 191: solo cuando hubo huecos.
    ...(aud.huecos && typeof aud.huecos === "object" ? { huecos_rellenados: n(aud.huecos.rellenados), huecos_quitados: n(aud.huecos.quitados) } : {}),
  };
}

/** lo que la red pide de modelo para esta corrida; closer-voice lo vuelve a revisar contra su lista. */
export function camposDeModelo(body: any): Record<string, string> {
  const out: Record<string, string> = {};
  if (typeof body?.modelo === "string" && body.modelo.trim()) out.modelo_de_prueba = body.modelo.trim();
  if (typeof body?.modelo_evaluador === "string" && body.modelo_evaluador.trim()) out.modelo_evaluador_de_prueba = body.modelo_evaluador.trim();
  return out;
}
