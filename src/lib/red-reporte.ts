// Reporte compacto de la red de seguridad, para pegar en la conversación.
// Solo incluye lo que hay que revisar: resumen por corrida, fallas con lo que
// decidió el evaluador, y casos cuya nota cambió entre corridas.
export type Caso = { id: string; node_id: string; mundo: number; descripcion: string };
export type Resultado = {
  status: "pass" | "fail" | "skipped" | "error";
  score: number | null;
  reasons: string[];
  veredictos: string[];
  /** Mensaje 184: el modelo que calificó. */
  modelo?: string | null;
  /** Mensaje 184: lo que las revisiones tuvieron que arreglar de lo que escribió el evaluador. */
  ensenanza?: Ensenanza | null;
};

/** Mensaje 184: cuántos textos del coach hubo que arreglar o quitar. */
export type Ensenanza = {
  auditor: number; filtros: number; vara_corrigio: number; vara_quito: number; revisados: number;
  huecos_rellenados?: number; huecos_quitados?: number;
  /** Mensaje 192: la segunda mirada. */
  mirada_confirmadas?: number; mirada_agregadas?: number; mirada_quitadas?: number; mirada_error?: number;
  /** Mensaje 193: el segundo voto no confirmó. */
  mirada_sin_segundo_voto?: number;
};

/** Mensaje 184: suma la enseñanza de varias corridas. */
export function sumarEnsenanza(rs: (Resultado | undefined)[]): Required<Ensenanza> & { casos: number; casos_con_mirada: number } {
  const t = { auditor: 0, filtros: 0, vara_corrigio: 0, vara_quito: 0, revisados: 0, huecos_rellenados: 0, huecos_quitados: 0, mirada_confirmadas: 0, mirada_agregadas: 0, mirada_quitadas: 0, mirada_error: 0, mirada_sin_segundo_voto: 0, casos: 0, casos_con_mirada: 0 };
  for (const r of rs) {
    const e = r?.ensenanza;
    if (!e) continue;
    t.casos += 1;
    t.auditor += e.auditor; t.filtros += e.filtros; t.vara_corrigio += e.vara_corrigio; t.vara_quito += e.vara_quito; t.revisados += e.revisados;
    // Mensaje 191: los huecos de dato que hubo que rellenar o quitar.
    t.huecos_rellenados += e.huecos_rellenados ?? 0; t.huecos_quitados += e.huecos_quitados ?? 0;
    // Mensaje 192: la segunda mirada.
    if (e.mirada_confirmadas !== undefined) t.casos_con_mirada += 1;
    t.mirada_confirmadas += e.mirada_confirmadas ?? 0; t.mirada_agregadas += e.mirada_agregadas ?? 0;
    t.mirada_quitadas += e.mirada_quitadas ?? 0; t.mirada_error += e.mirada_error ?? 0;
    t.mirada_sin_segundo_voto += e.mirada_sin_segundo_voto ?? 0;
  }
  return t;
}

/** Texto compacto para pegar en la conversación: solo lo que hay que revisar. */
export function armarReporte(
  version: string, casos: Caso[], corridas: number, res: Record<string, Resultado[]>, mundos: number[], modelo = "el de la app",
): string {
  const lineas: string[] = [];
  const fecha = new Date().toISOString().slice(0, 16).replace("T", " ");
  lineas.push(`RED ${version} · ${fecha} · ${casos.length} casos × ${corridas} corrida(s) · mundos ${mundos.join(",")} · modelo: ${modelo}`);
  // Mensaje 184: el modelo que de verdad calificó (lo dice cada respuesta).
  const usados = [...new Set(casos.flatMap((c) => (res[c.id] ?? []).map((r) => r?.modelo).filter((m): m is string => typeof m === "string" && m.length > 0)))];
  if (usados.length) lineas.push(`calificó: ${usados.join(", ")}`);
  for (let k = 0; k < corridas; k++) {
    const rs = casos.map((c) => res[c.id]?.[k]).filter(Boolean) as Resultado[];
    const cuenta = (s: string) => rs.filter((r) => r.status === s).length;
    lineas.push(`corrida ${k + 1}: ${cuenta("pass")} ✓ · ${cuenta("fail")} ✗ · ${cuenta("skipped")} omitidos · ${cuenta("error")} errores`);
    // Mensaje 184: la enseñanza. Cuántos textos del coach hubo que arreglar o quitar después de escritos.
    const e = sumarEnsenanza(rs);
    if (e.casos) lineas.push(`   enseñanza: ${e.revisados} textos revisados · auditor arregló ${e.auditor} · filtros quitaron ${e.filtros} · vara corrigió ${e.vara_corrigio} · vara quitó ${e.vara_quito}${e.huecos_rellenados + e.huecos_quitados > 0 ? ` · huecos rellenados ${e.huecos_rellenados} · huecos quitados ${e.huecos_quitados}` : ""}`);
    // Mensaje 192: lo que hizo la segunda mirada en esta corrida.
    if (e.casos_con_mirada) lineas.push(`   segunda mirada: ${e.casos_con_mirada} casos · ${e.mirada_confirmadas} fallas cometidas · el segundo voto no confirmó ${e.mirada_sin_segundo_voto} · el evaluador no marcó ${e.mirada_agregadas} · marcó de más ${e.mirada_quitadas} · sin juez ${e.mirada_error}`);
  }
  const notas = (c: Caso) => (res[c.id] ?? []).map((r) => (r.score ?? "—")).join("·");
  const fallas = casos.filter((c) => (res[c.id] ?? []).some((r) => r.status === "fail" || r.status === "error"));
  if (fallas.length) {
    lineas.push("", "FALLAS");
    for (const c of fallas) {
      const ult = [...(res[c.id] ?? [])].reverse().find((r) => r.status === "fail" || r.status === "error")!;
      lineas.push(`${c.id} [${c.node_id}] ${notas(c)} — ${ult.reasons.join(" | ")}`);
      if (ult.veredictos.length) lineas.push(`   decidió: ${ult.veredictos.join(" ")}`);
    }
  }
  const inestables = casos.filter((c) => {
    const s = (res[c.id] ?? []).map((r) => r.score).filter((x) => typeof x === "number");
    return s.length > 1 && new Set(s).size > 1;
  });
  if (inestables.length) {
    lineas.push("", "INESTABLES (la nota cambió entre corridas)");
    for (const c of inestables) {
      lineas.push(`${c.id} [${c.node_id}] ${notas(c)}`);
      (res[c.id] ?? []).forEach((r, k) => lineas.push(`   c${k + 1}: ${r.veredictos.join(" ") || "(sin desglose)"}`));
    }
  }
  if (!fallas.length && !inestables.length) lineas.push("", "Todo en verde y estable.");
  return lineas.join("\n");
}

