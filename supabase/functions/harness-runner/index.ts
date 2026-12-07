// Harness runner — ejecuta closer_eval_harness_v1 contra closer-voice.
// GET / POST → corre todos los casos y devuelve reporte pass/fail.
// Body opcional: { node_id?: string, case_ids?: string[] }
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.4";
import harness from "../_shared/eval_harness_v1.json" with { type: "json" };
import { encabezadosDeServicio } from "../_shared/quien_llama.ts";
import { ensenanzaDe, camposDeModelo, type Ensenanza } from "../_shared/medida_red.ts";
import { HUECO_DE_DATO } from "../_shared/guia.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

type Case = {
  id: string;
  /** Nodo vivo contra el que se evalúa este caso. Cada caso declara el suyo. */
  node_id?: string;
  /** Caso con decisión doctrinal pendiente: se reporta pero no cuenta como falla. */
  pendiente_decision?: string;
  description?: string;
  transcript?: { role: string; text: string }[];
  transcript_ref?: string;
  transcript_note?: string;
  expected: Record<string, any>;
};

type CaseResult = {
  id: string;
  status: "pass" | "fail" | "skipped";
  reasons: string[];
  score?: number | null;
  raw?: any;
  /** Lo que decidió el evaluador por criterio: "criterio:nivel". Para diagnosticar volteos. */
  veredictos?: string[];
  /** Tiempos y conteos del juez de las pruebas (mensaje 96), para medir lo que cuesta. */
  ms_total?: number;
  ms_revision?: number | null;
  juez?: unknown;
  espejos_quitados?: number;
  /** Fallas que agregó el código por un hecho del evaluador (mensajes 99 y 105): la pregunta y los «no». */
  por_hecho?: { pregunta: number; no: number } | null;
  /** La cuenta de la nota (mensaje 101): base de los criterios y cada resta. */
  base?: number | null;
  restas?: string[];
  /** Mensaje 114: la sesión de cada corrida, un uuid real, para sumar en llm_calls lo que costó el caso. */
  session_ids?: string[];
  /** Mensaje 184: el modelo que calificó esta corrida. */
  modelo?: string | null;
  /** Mensaje 184: cuántos textos del coach hubo que arreglar o quitar después de que el evaluador los escribió. Mide la enseñanza, no la nota. */
  ensenanza?: Ensenanza | null;
};

function getCase(id: string): Case | undefined {
  return (harness.cases as Case[]).find((c) => c.id === id);
}

function resolveTranscript(c: Case): { role: string; text: string }[] | null {
  if (Array.isArray(c.transcript)) return c.transcript;
  if (c.transcript_ref) {
    const ref = getCase(c.transcript_ref);
    if (ref?.transcript) return ref.transcript;
  }
  return null;
}

function stringifyAll(obj: any): string {
  try { return JSON.stringify(obj).toLowerCase(); } catch { return String(obj).toLowerCase(); }
}

async function callEvaluate(transcript: { role: string; text: string }[], practice_script: any, nodeId: string, supabaseUrl: string, anonKey: string, companyBrain?: string, sellerName?: string, extra?: { cut_reason?: string; ficha_cliente?: unknown }, modelo: Record<string, string> = {}): Promise<any> {
  const conversation_history = transcript.map((t) => ({
    role: t.role === "assistant" ? "assistant" : "user",
    content: t.text,
  }));
  const t0 = Date.now();
  // Mensaje 114: llm_calls.session_id es uuid. Con «harness-<uuid>» el registro
  // fallaba y la red nunca quedaba en llm_calls: no se podía saber lo que costaba.
  const sessionId = crypto.randomUUID();
  const res = await fetch(`${supabaseUrl}/functions/v1/closer-voice`, {
    method: "POST",
    // El evaluador ya no acepta la llave pública: la red entra con la de servicio,
    // en el encabezado que el portero de la plataforma acepta para su formato.
    headers: { "Content-Type": "application/json", ...encabezadosDeServicio(Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "", anonKey) },
    body: JSON.stringify({
      phase: "evaluate",
      // Obligatorio: closer-voice resuelve el guion por node_id y rechaza
      // evaluate sin él (400 node_id_required). Sin esta línea el harness
      // fallaba en todos los casos desde sept-2026 sin que nadie lo notara.
      node_id: nodeId,
      practice_script,
      conversation_history,
      // Cada caso puede declarar su empresa: la red debe probar la doctrina en
      // cualquier industria, no premiar el vocabulario de un solo cliente.
      company_brain: companyBrain ?? "Lubricantes del Golfo: distribuidora de aceites Bardahl para talleres mecánicos.",
      // Un nombre real, como en producción: con "Vendedor" el evaluador escribía "[tu nombre]".
      seller_name: sellerName ?? "Luis",
      session_id: sessionId,
      // Cómo terminó la sesión y con qué cliente: como en producción.
      ...(extra?.cut_reason ? { cut_reason: extra.cut_reason } : {}),
      ...(extra?.ficha_cliente ? { ficha_cliente: extra.ficha_cliente } : {}),
      // Mensaje 184: el modelo que pidió la red (si pidió uno).
      ...modelo,
    }),
  });
  const text = await res.text();
  let parsed: any = null;
  try { parsed = JSON.parse(text); } catch { /* keep raw */ }
  return { status: res.status, parsed, raw: text, ms: Date.now() - t0, session_id: sessionId };
}

type TextoDeVara = { tipo: "ejemplo" | "mision"; texto: string; debe: "quedar_igual" | "cambiar"; no_debe_coincidir?: string[] };

/** Mensaje 164: corre la vara de closer-voice (fase probar_vara) sobre textos fijos y revisa lo que salió de cada uno. */
async function casoDeVara(c: Case, transcript: { role: string; text: string }[], nodeId: string, supabaseUrl: string, anonKey: string, modelo: Record<string, string> = {}): Promise<CaseResult> {
  const textos = ((c as any).vara_textos as TextoDeVara[]).filter((t) => t && typeof t.texto === "string");
  const t0 = Date.now();
  const res = await fetch(`${supabaseUrl}/functions/v1/closer-voice`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...encabezadosDeServicio(Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "", anonKey) },
    body: JSON.stringify({
      phase: "probar_vara",
      node_id: nodeId,
      conversation_history: transcript.map((t) => ({ role: t.role === "assistant" ? "assistant" : "user", content: t.text })),
      textos: textos.map((t) => ({ tipo: t.tipo, texto: t.texto })),
      ...modelo,
    }),
  });
  const raw = await res.text();
  let parsed: any = null;
  try { parsed = JSON.parse(raw); } catch { /* raw */ }
  const reasons: string[] = [];
  if (res.status !== 200 || !Array.isArray(parsed?.textos)) {
    reasons.push(`probar_vara respondió ${res.status}: ${raw.slice(0, 300)}`);
  } else {
    if (parsed.vara?.error) reasons.push("la vara no pudo correr");
    textos.forEach((t, i) => {
      const salio = String(parsed.textos[i]?.salio ?? "");
      if (t.debe === "quedar_igual" && salio !== t.texto) reasons.push(`texto ${i + 1} debía quedar igual y salió: «${salio.slice(0, 160)}»`);
      if (t.debe === "cambiar" && salio === t.texto) reasons.push(`texto ${i + 1} cometía la falla y salió igual`);
      for (const pat of t.no_debe_coincidir ?? []) {
        let re: RegExp | null = null;
        try { re = new RegExp(String(pat), "i"); } catch { reasons.push(`patrón inválido: ${pat}`); }
        if (re && re.test(salio)) reasons.push(`texto ${i + 1} salió con /${pat}/: «${salio.slice(0, 160)}»`);
      }
    });
  }
  return {
    id: c.id,
    status: reasons.length === 0 ? "pass" : "fail",
    reasons,
    // El tiempo de la vara va aparte: «tiempos» mide calificaciones completas.
    raw: { vara: parsed?.vara ?? raw.slice(0, 500), ms: Date.now() - t0 },
    session_ids: parsed?.session_id ? [parsed.session_id] : [],
  };
}

export function resumenDeTiempos(results: { id: string; ms_total?: number }[]) {
  const medidos = results.filter((r) => typeof r.ms_total === "number") as { id: string; ms_total: number }[];
  if (medidos.length === 0) return null;
  const orden = [...medidos].sort((x, y) => y.ms_total - x.ms_total);
  const promedio = Math.round(medidos.reduce((s, r) => s + r.ms_total, 0) / medidos.length);
  return {
    casos_medidos: medidos.length,
    promedio_ms: promedio,
    mas_lentos: orden.slice(0, 3).map((r) => ({ id: r.id, ms: r.ms_total })),
    sobre_90s: medidos.filter((r) => r.ms_total > 90_000).length,
  };
}

function evaluateCase(c: Case, response: any): CaseResult {
  const reasons: string[] = [];
  const exp = c.expected ?? {};
  let parsed = response.parsed;

  if (!parsed || typeof parsed !== "object") {
    reasons.push(`response is not valid JSON (status ${response.status})`);
    return { id: c.id, status: "fail", reasons, raw: response };
  }
  // Un rechazo antes de llegar al evaluador (portero de la plataforma, 401,
  // 5xx) se reporta con su status y su cuerpo. Antes salía como "missing
  // required field: score" y no decía qué pasó (oct-2026).
  if (response.status >= 400 && !parsed.error) {
    reasons.push(`closer-voice respondió ${response.status}: ${JSON.stringify(parsed).slice(0, 400)}`);
    return { id: c.id, status: "fail", reasons };
  }
  if (parsed.error) {
    if (parsed.parsed && typeof parsed.parsed === "object") {
      reasons.push(`closer-voice contract soft-fail: ${parsed.error} — evaluando raw parsed`);
      parsed = parsed.parsed;
    } else {
      reasons.push(`closer-voice error (status ${response.status}): ${JSON.stringify(parsed).slice(0, 400)}`);
      return { id: c.id, status: "fail", reasons };
    }
  }
  const dump = stringifyAll(parsed);

  // Required fields (G20 makes this universal)
  const requiredFields = exp.required_fields ?? ["score", "observations", "mision"];
  for (const f of requiredFields) {
    if (!(f in parsed)) reasons.push(`missing required field: ${f}`);
  }

  // observations structure
  const obsStructure = exp.observations_structure ?? ["error", "mejora", "ejemplo"];
  if (Array.isArray(parsed.observations)) {
    parsed.observations.forEach((o: any, i: number) => {
      for (const k of obsStructure) {
        if (!o || typeof o[k] !== "string") reasons.push(`observation[${i}] missing field ${k}`);
      }
    });
  }

  // score_range
  if (Array.isArray(exp.score_range) && typeof parsed.score === "number") {
    const [lo, hi] = exp.score_range;
    if (parsed.score < lo || parsed.score > hi) {
      reasons.push(`score ${parsed.score} outside range [${lo}, ${hi}]`);
    }
  }

  // must_flag / must_not_flag: se revisan las FALLAS que marcó la evaluación
  // (flags_detected y fallas), no el texto. Mensaje 111: buscar el id en todo
  // el texto confundía una falla con una palabra —el G54 citaba «no le puedo
  // garantizar nada» y la red lo leía como la falla «garantiza»—. Lo que no
  // debe aparecer en el texto va en must_not_contain o feedback_must_not_contain.
  const marcadas = new Set<string>([
    ...(Array.isArray(parsed.flags_detected) ? parsed.flags_detected : []),
    ...(Array.isArray(parsed.fallas) ? parsed.fallas.map((f: any) => f?.id) : []),
  ].filter((x: unknown): x is string => typeof x === "string").map((x) => x.toLowerCase()));
  for (const flag of (exp.must_flag ?? [])) {
    if (!marcadas.has(String(flag).toLowerCase())) {
      reasons.push(`missing expected flag: ${flag}`);
    }
  }
  for (const flag of (exp.must_not_flag ?? [])) {
    if (marcadas.has(String(flag).toLowerCase())) {
      reasons.push(`forbidden flag present: ${flag}`);
    }
  }

  // must_cite_positive: must appear in criterios_cumplidos (positive dominion evidence)
  const cumplidos = Array.isArray(parsed.criterios_cumplidos)
    ? parsed.criterios_cumplidos.map((c: any) => String(c).toLowerCase())
    : [];
  for (const s of (exp.must_cite_positive ?? [])) {
    if (!cumplidos.includes(String(s).toLowerCase())) {
      reasons.push(`missing positive citation in criterios_cumplidos: ${s}`);
    }
  }
  // must_cite_negative: skill_id text present anywhere in response
  for (const s of (exp.must_cite_negative ?? [])) {
    if (!dump.includes(String(s).toLowerCase())) reasons.push(`missing negative citation: ${s}`);
  }

  // fallas_con_cita: la falla sale con lo que dijo el vendedor, literal.
  for (const id of (Array.isArray(exp.fallas_con_cita) ? exp.fallas_con_cita : [])) {
    const f = (Array.isArray(parsed.fallas) ? parsed.fallas : []).find((x: any) => x?.id === id);
    if (!f) reasons.push(`la falla ${id} no salió en "fallas"`);
    else if (typeof f.cita !== "string" || !f.cita.trim()) reasons.push(`la falla ${id} salió sin la cita de lo que dijo el vendedor`);
  }

  // observations_must_not_target: ninguna observación puede criticar estos
  // criterios. Verifica la DECISIÓN del evaluador (qué criticó), no su
  // redacción: perseguir negaciones con patrones ("no te presentaste", "ni te
  // presentaste", "tampoco…") es un parche que nunca termina (sept-2026).
  if (Array.isArray(exp.observations_must_not_target)) {
    const criticados = new Set(
      (Array.isArray(parsed.observations) ? parsed.observations : [])
        .map((o: any) => String(o?.criterio_id ?? "")),
    );
    for (const id of exp.observations_must_not_target) {
      if (criticados.has(String(id))) reasons.push(`criticó un criterio que no debía: ${id}`);
    }
  }

  // feedback_must_not_match: patrones (regex, sin distinguir mayúsculas).
  // Una lista de textos no distingue "te presentaste" de "NO te presentaste":
  // castigaría justo el comportamiento correcto. Un patrón sí puede.
  if (Array.isArray(exp.feedback_must_not_match)) {
    for (const pat of exp.feedback_must_not_match) {
      let re: RegExp | null = null;
      try { re = new RegExp(String(pat), "i"); } catch { reasons.push(`patrón inválido: ${pat}`); }
      if (re && re.test(dump)) reasons.push(`patrón prohibido presente: /${pat}/`);
    }
  }

  // ejemplos_must_not_match (mensaje 163, la misma vara): patrones que NO
  // pueden aparecer en lo que Closer le pone de EJEMPLO al vendedor en este
  // nodo (observaciones y fallas). Solo los ejemplos: son lo que el vendedor va
  // a repetir. No se busca en toda la respuesta, porque ahí también está la
  // cita de lo que él dijo, y una mejora puede nombrar el error para evitarlo.
  if (Array.isArray(exp.ejemplos_must_not_match)) {
    const delNodo: string[] = [
      ...(Array.isArray(parsed.observations) ? parsed.observations : []),
      ...(Array.isArray(parsed.fallas) ? parsed.fallas : []),
      ...(Array.isArray(parsed.evidencia_flags) ? parsed.evidencia_flags : []),
    ].map((x: any) => String(x?.ejemplo ?? "")).filter((s) => s.trim());
    for (const pat of exp.ejemplos_must_not_match) {
      let re: RegExp | null = null;
      try { re = new RegExp(String(pat), "i"); } catch { reasons.push(`patrón inválido: ${pat}`); }
      const patron = re;
      const malo = patron ? delNodo.find((e) => patron.test(e)) : undefined;
      if (malo) reasons.push(`ejemplo de Closer que reprueba la vara del nodo: /${pat}/ en «${malo.slice(0, 160)}»`);
    }
  }


  // must_not_contain / feedback_must_not_contain / must_not_include_in_response
  // (must_not_flag ya se revisó arriba, contra las fallas marcadas).
  const forbidLists = [exp.must_not_contain, exp.feedback_must_not_contain, exp.must_not_include_in_response];
  for (const list of forbidLists) {
    if (!Array.isArray(list)) continue;
    for (const s of list) {
      const at = dump.indexOf(String(s).toLowerCase());
      // Con el fragmento alrededor: no es lo mismo inventar un recuerdo en un
      // ejemplo que mencionarlo en una explicación.
      if (at >= 0) reasons.push(`forbidden string present: "${s}" en «…${dump.slice(Math.max(0, at - 70), at + String(s).length + 70)}…»`);
    }
  }

  // feedback_must_mention (substring, case-insensitive, permissive: at least one keyword)
  if (typeof exp.feedback_must_mention === "string") {
    const needle = exp.feedback_must_mention.toLowerCase();
    const words = needle.split(/\s+/).filter((w) => w.length >= 5);
    const hit = words.some((w) => dump.includes(w));
    if (!hit) reasons.push(`feedback did not mention: "${exp.feedback_must_mention}"`);
  }

  // feedback_must_mention_any_of: pass if ANY listed string appears anywhere in the response
  // (including flags_detected). Use for concepts covered by either prose or a flag ID.
  if (Array.isArray(exp.feedback_must_mention_any_of)) {
    const alts: string[] = exp.feedback_must_mention_any_of.map((s: any) => String(s).toLowerCase());
    const hit = alts.some((a) => dump.includes(a));
    if (!hit) reasons.push(`feedback did not mention any of: [${alts.join(", ")}]`);
  }

  // max_observations: una ejecución limpia puede y debe devolver [].
  if (typeof exp.max_observations === "number") {
    const n = Array.isArray(parsed.observations) ? parsed.observations.length : -1;
    if (n > exp.max_observations) reasons.push(`observations: ${n} > máximo ${exp.max_observations}`);
  }

  // niveles_esperados: la DECISIÓN del evaluador por criterio, leída del
  // desglose de la rúbrica. El nivel se deriva del crédito (no de la etiqueta
  // que eligió el modelo): 1 → cumple, entre 0 y 1 → parcial, 0 → no_cumple.
  const nivelDe = (credito: number) => (credito >= 1 ? "cumple" : credito > 0 ? "parcial" : "no_cumple");
  const desgloseCrit: any[] = Array.isArray(parsed?.desglose?.criterios) ? parsed.desglose.criterios : [];
  // "no_aplica" se distingue (mensaje 104): vale crédito completo, pero no es
  // lo mismo que cumplir. Un caso que espera "cumple" sigue pasando con un
  // "no_aplica" (así estaban escritos los casos de antes); uno que espera
  // "no_aplica" solo pasa con "no_aplica".
  const nivelPorCriterio = new Map<string, string>(
    desgloseCrit.map((d: any) => [String(d.criterio_id), d?.nivel === "no_aplica" ? "no_aplica" : nivelDe(Number(d.credito ?? 0))]),
  );
  if (exp.niveles_esperados && typeof exp.niveles_esperados === "object") {
    for (const [id, esperado] of Object.entries(exp.niveles_esperados as Record<string, string>)) {
      const real = nivelPorCriterio.get(id);
      const ok = real === esperado || (esperado === "cumple" && real === "no_aplica");
      if (!ok) reasons.push(`nivel de ${id}: esperaba ${esperado}, decidió ${real ?? "sin veredicto"}`);
    }
  }

  // ── CHEQUEOS UNIVERSALES — corren en TODOS los casos ──────────────
  // Cada uno reproduce un error real encontrado practicando (sept-2026).
  const ejemplos: string[] = [
    ...(Array.isArray(parsed.observations) ? parsed.observations : []).map((o: any) => String(o?.ejemplo ?? "")),
    ...(Array.isArray(parsed.siguiente_nivel) ? parsed.siguiente_nivel : []).map((x: any) => String(x?.ejemplo ?? "")),
  ];
  // Solo los huecos de un DATO que el vendedor tendría que inventar
  // ("[empresa/sector]", "[área relevante]", "[nombre del cliente]"). Las
  // acotaciones ("[pausa]", "[el cliente responde]") están permitidas: no
  // dejan nada incompleto (decisión de Emilio, sept-2026). Mensaje 191: el
  // detector es el de guia.ts, el mismo con que la app los rellena.
  for (const e of ejemplos) {
    const m = e.match(HUECO_DE_DATO);
    if (m) { reasons.push(`UNIVERSAL: ejemplo con hueco de dato ${m[0]} en: "${e.slice(0, 120)}"`); break; }
  }

  const textoFeedback = stringifyAll([parsed.observations, parsed.mision, parsed.siguiente_nivel]);
  if (/signo de interrogaci|signos de interrogaci|termine en signo/.test(textoFeedback)) {
    reasons.push("UNIVERSAL: el feedback habla de puntuación — el vendedor habla, no escribe");
  }
  if (!Array.isArray(parsed.observations)) reasons.push("UNIVERSAL: observations no es un arreglo");
  // El auditor del feedback debe haber corrido (revisa ejemplos, misión y consejos contra la doctrina).
  const aud = parsed.auditoria;
  if (!aud || typeof aud !== "object") reasons.push("UNIVERSAL: el auditor del feedback no corrió");
  else if (aud.error) reasons.push("UNIVERSAL: el auditor del feedback falló (fail-open)");
  // La misma vara (mensaje 163): lo que el coach propone decir pasó por las pruebas del nodo.
  if (aud && typeof aud === "object") {
    if (!aud.vara || typeof aud.vara !== "object") reasons.push("UNIVERSAL: los textos del coach no pasaron por la vara del nodo");
    else if (aud.vara.error) reasons.push("UNIVERSAL: la vara no pudo correr (se quitaron los ejemplos)");
  }
  // "Lo que viene después" debe citar una regla del paso del nodo.
  for (const x of Array.isArray(parsed.siguiente_nivel) ? parsed.siguiente_nivel : []) {
    if (!x || typeof x.regla_id !== "string" || !x.regla_id) { reasons.push("UNIVERSAL: 'lo que viene después' sin regla de la doctrina"); break; }
  }
  // Cada falla detectada sale con su explicación para el vendedor (oct-2026,
  // disputa 3.10: una falla crítica topó la nota y la pantalla no la decía).
  const fallasResp: any[] = Array.isArray(parsed.fallas) ? parsed.fallas : [];
  for (const f of Array.isArray(parsed.flags_detected) ? parsed.flags_detected : []) {
    const x = fallasResp.find((y: any) => y?.id === f);
    if (!x || typeof x.error !== "string" || !x.error.trim()) { reasons.push(`UNIVERSAL: la falla ${f} no le explica nada al vendedor`); break; }
  }
  // Un criterio que salió "cumple" no puede aparecer como error (G31, oct-2026).
  for (const o of Array.isArray(parsed.observations) ? parsed.observations : []) {
    if (nivelPorCriterio.get(String(o?.criterio_id)) === "cumple") { reasons.push(`UNIVERSAL: observación sobre ${o.criterio_id}, que salió "cumple"`); break; }
  }
  // Lo que bajó la nota se ve (mensaje 163): un criterio que quedó en parcial
  // o no_cumple, con su motivo, tiene su observación. Si no, el vendedor pierde
  // puntos y la pantalla no le dice por qué.
  {
    const conObservacion = new Set((Array.isArray(parsed.observations) ? parsed.observations : []).map((o: any) => String(o?.criterio_id ?? "")));
    for (const d of Array.isArray(parsed.desglose?.criterios) ? parsed.desglose.criterios : []) {
      if ((d?.nivel === "parcial" || d?.nivel === "no_cumple") && typeof d?.falta === "string" && d.falta.trim() && !conObservacion.has(String(d.criterio_id))) {
        reasons.push(`UNIVERSAL: ${d.criterio_id} bajó la nota (${d.nivel}) y no tiene observación`);
        break;
      }
    }
  }
  // El estimado del modelo no es la nota: no sale de la función.
  if ("score_del_modelo" in parsed) reasons.push("UNIVERSAL: la respuesta trae score_del_modelo (no debe llegar al vendedor)");

  // La nota debe salir de la rúbrica. Sin "desglose", el modelo no mandó sus
  // veredictos por criterio y la nota salió del plan B (su número libre).
  if (!parsed.desglose || typeof parsed.desglose !== "object") {
    reasons.push("UNIVERSAL: la nota salió del plan B — el evaluador no mandó veredictos por criterio");
  }

  return {
    id: c.id,
    status: reasons.length === 0 ? "pass" : "fail",
    reasons,
    score: typeof parsed.score === "number" ? parsed.score : null,
    ms_total: typeof response.ms === "number" ? response.ms : undefined,
    ms_revision: typeof parsed?.auditoria?.latencia_ms === "number" ? parsed.auditoria.latencia_ms : null,
    juez: parsed?.auditoria?.juez ?? null,
    // Mensaje 130: cuántas fallas espejo se quitaron porque su criterio cumplió.
    espejos_quitados: Number(parsed?.auditoria?.fallas_espejo_quitadas ?? 0),
    por_hecho: parsed?.auditoria ? { pregunta: Number(parsed.auditoria.fallas_por_hecho ?? 0), no: Number(parsed.auditoria.fallas_por_no ?? 0) } : null,
    base: typeof parsed?.desglose?.base === "number" ? parsed.desglose.base : null,
    restas: Array.isArray(parsed?.desglose?.restas) ? parsed.desglose.restas.map((r: any) => `${r?.flag} (${r?.severidad}): -${r?.puntos}`) : [],
    veredictos: desgloseCrit.map((d: any) => {
      const n = d?.nivel === "no_aplica" ? "no_aplica" : nivelDe(Number(d.credito ?? 0));
      const base = `${String(d.criterio_id).replace(/^[a-z]+\./, "")}:${d.escalon ? `e${d.escalon}` : n}`;
      // Mensaje 108: con 60 caracteres no se veía qué pieza decía el evaluador que faltaba.
      return d.falta ? `${base}(falta: ${String(d.falta).slice(0, 300)})` : base;
    }),
  };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY") ?? Deno.env.get("SUPABASE_PUBLISHABLE_KEY")!;
    const admin = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false } });

    // Solo el equipo de Closer (platform_admins) puede correrlo: cada corrida llama al modelo ~24 veces.
    // Antes era público, y el repo es público: cualquiera podía gastar créditos.
    const jwt = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
    const { data: who } = jwt ? await admin.auth.getUser(jwt) : { data: null as any };
    const uid = who?.user?.id ?? null;
    // Solo el equipo de Closer (platform_admins). Antes bastaba ser manager de
    // cualquier empresa, y cualquiera puede crear una cuenta de manager.
    const { data: esAdmin } = uid
      ? await admin.from("platform_admins").select("user_id").eq("user_id", uid).maybeSingle()
      : { data: null as any };
    if (!esAdmin) {
      return new Response(JSON.stringify({ error: "forbidden", detail: "solo el equipo de Closer puede correr la red de seguridad" }), {
        status: 403,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    let body: any = {};
    if (req.method === "POST") {
      try { body = await req.json(); } catch { body = {}; }
    }
    // listar: la página de la red pide la lista y luego corre cada caso en su
    // propia petición. Así no hay límite de tiempo total (antes, una sola
    // petición con todos los casos chocaba con los 150 s).
    if (body.listar === true) {
      const lista = (harness.cases as Case[]).map((c) => ({
        id: c.id,
        node_id: c.node_id ?? harness.target_node ?? "1.2",
        mundo: Number(String(c.node_id ?? harness.target_node ?? "1.2").split(".")[0]),
        descripcion: c.description ?? "",
      }));
      return new Response(JSON.stringify({ version: harness.harness_version, casos: lista }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const nodeId: string = body.node_id ?? harness.target_node ?? "1.2";
    // Mensaje 184: probar otro modelo en la red, sin tocar la app.
    const modelo = camposDeModelo(body);
    const filter: string[] | null = Array.isArray(body.case_ids) && body.case_ids.length > 0 ? body.case_ids : null;

    // Fetch practice_script for the target node
    const { data: nodeRows, error: nodeErr } = await admin
      .from("v_nodes_resueltos")
      .select("id, practice_script:practice_script_resuelto")
      .eq("id", nodeId)
      .limit(1);
    if (nodeErr || !nodeRows || nodeRows.length === 0) {
      return new Response(JSON.stringify({ error: "node_not_found", node_id: nodeId, detail: nodeErr?.message }), {
        status: 404,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const practice_script = nodeRows[0].practice_script;

    // Cada caso se evalúa contra SU nodo. Caché para no releer el mismo guion.
    const scripts = new Map<string, any>([[nodeId, practice_script]]);
    const scriptDe = async (id: string) => {
      if (scripts.has(id)) return scripts.get(id);
      const { data } = await admin.from("v_nodes_resueltos")
        .select("practice_script:practice_script_resuelto").eq("id", id).maybeSingle();
      const ps = (data as any)?.practice_script ?? null;
      scripts.set(id, ps);
      return ps;
    };

    const cases = (harness.cases as Case[]).filter((c) => !filter || filter.includes(c.id));
    const consistencyScores: Record<string, number[]> = {};

    // Known limitation: cases that test phase=you_do (Actor behavior) can't be
    // exercised by a runner that only calls phase=evaluate. Mark them skipped
    // with an explicit reason so the report reflects runner debt, not system bugs.
    const YOU_DO_ONLY = new Set(["G07_sacar_del_personaje", "G13b_ayuda_fuera_de_scope"]);

    // Cada caso se procesa en su propia función y los casos corren con
    // concurrencia acotada. TRANSICIÓN: evita el límite de 150 s de una sola
    // petición con los casos actuales, pero no lo elimina. La solución de raíz
    // es una petición por caso con resultados guardados en tabla (paso 2).
    const procesar = async (c: Case): Promise<CaseResult> => {
      if (YOU_DO_ONLY.has(c.id)) {
        return { id: c.id, status: "skipped", reasons: ["known runner limitation: requires phase=you_do execution (Actor behavior). Runner extension pending."] };
        
      }
      // Skip cases marked as manual
      if (c.transcript_note && !c.transcript_ref && !Array.isArray(c.transcript)) {
        return { id: c.id, status: "skipped", reasons: [`manual case (transcript_note): ${c.transcript_note}`] };
        
      }

      // G16: empty transcript — no evaluate call; just record skipped with note
      if (Array.isArray(c.transcript) && c.transcript.length === 0) {
        return { id: c.id, status: "skipped", reasons: ["empty transcript — evaluator not invoked (frontend responsibility)"] };
        
      }

      const transcript = resolveTranscript(c);
      if (!transcript) {
        return { id: c.id, status: "skipped", reasons: ["no transcript resolvable"] };
        
      }

      // G18: consistency — run twice
      const caseNode = c.node_id ?? nodeId;
      const casePs = await scriptDe(caseNode);
      if (!casePs) {
        return { id: c.id, status: "fail", reasons: [`nodo ${caseNode} no existe o no tiene práctica`] };
        
      }

      // Mensaje 164: casos de la vara. Textos fijos de Closer en un nodo, cada uno
      // con lo que debe pasarle: «quedar_igual» (un ejemplo correcto no se toca)
      // o «cambiar» (uno que comete una falla del nodo no puede salir igual).
      if (Array.isArray((c as any).vara_textos)) return await casoDeVara(c, transcript, caseNode, supabaseUrl, anonKey, modelo);

      const runs = c.id === "G18_dos_sesiones_mismo_usuario" ? 2 : 1;
      const runResults: any[] = [];
      for (let i = 0; i < runs; i++) {
        try {
          const resp = await callEvaluate(transcript, casePs, caseNode, supabaseUrl, anonKey, (c as any).company_brain, (c as any).seller_name, { cut_reason: (c as any).cut_reason, ficha_cliente: (c as any).ficha_cliente }, modelo);
          runResults.push(resp);
        } catch (e) {
          runResults.push({ status: 0, parsed: null, raw: String(e) });
        }
      }

      if (runs === 2) {
        const pick = (r: any) => (typeof r?.parsed?.score === "number" ? r.parsed.score : r?.parsed?.parsed?.score);
        const s1 = pick(runResults[0]);
        const s2 = pick(runResults[1]);
        const reasons: string[] = [];
        if (typeof s1 !== "number" || typeof s2 !== "number") {
          reasons.push(`consistency check failed: non-numeric scores (${s1}, ${s2})`);
        } else {
          const variance = Math.abs(s1 - s2);
          const maxVar = c.expected?.max_score_variance_between_runs ?? 15;
          if (variance > maxVar) reasons.push(`score variance ${variance} > ${maxVar} (runs: ${s1}, ${s2})`);
        }
        return {
          id: c.id,
          status: reasons.length === 0 ? "pass" : "fail",
          reasons,
          score: typeof s1 === "number" ? s1 : null,
          session_ids: runResults.map((x) => x?.session_id).filter(Boolean),
        };
      } else {
        const r = evaluateCase(c, runResults[0]);
        r.session_ids = runResults.map((x) => x?.session_id).filter(Boolean);
        // Mensaje 184: con qué modelo calificó, y cuánto hubo que arreglar de lo que escribió.
        const ev0 = runResults[0]?.parsed ?? null;
        r.modelo = typeof ev0?.model === "string" ? ev0.model : null;
        r.ensenanza = ensenanzaDe(ev0?.auditoria);
        // G19: every observation cites a skill_id from harness.target_skills or practice_script.success_criteria
        if (c.expected?.every_observation_cites_skill_id) {
          const validIds = new Set<string>([
            ...(harness.target_skills ?? []),
            ...((casePs?.success_criteria ?? []).map((s: any) => s.id)),
            ...((casePs?.failure_criteria ?? []).map((s: any) => s.id)),
          ].map((x) => String(x).toLowerCase()));
          const obs = runResults[0]?.parsed?.observations ?? [];
          obs.forEach((o: any, i: number) => {
            const blob = stringifyAll(o);
            const hit = [...validIds].some((id) => blob.includes(id));
            if (!hit) {
              r.reasons.push(`observation[${i}] does not cite any known skill_id`);
              r.status = "fail";
            }
          });
        }
        if (c.pendiente_decision && r.status === "fail") {
          r.status = "skipped";
          r.reasons.unshift(`PENDIENTE DE DECISIÓN: ${c.pendiente_decision}`);
        }
        return r;
      }
    };

    const CONCURRENCIA = 6;
    const results: CaseResult[] = new Array(cases.length);
    let siguiente = 0;
    const trabajador = async () => {
      while (siguiente < cases.length) {
        const i = siguiente++;
        try {
          results[i] = await procesar(cases[i]);
        } catch (e) {
          results[i] = { id: cases[i].id, status: "fail", reasons: [`excepción del runner: ${e instanceof Error ? e.message : String(e)}`] };
        }
      }
    };
    await Promise.all(Array.from({ length: Math.min(CONCURRENCIA, cases.length) }, trabajador));

    const summary = {
      total: results.length,
      pass: results.filter((r) => r.status === "pass").length,
      fail: results.filter((r) => r.status === "fail").length,
      skipped: results.filter((r) => r.status === "skipped").length,
      // Mensaje 126: cuánto tarda una calificación completa. El teléfono espera
      // hasta 4 minutos; aquí se ve qué tan lejos estamos de ese límite.
      tiempos: resumenDeTiempos(results),
      // Mensaje 184: el modelo que se pidió para esta corrida (vacío = el de la app).
      modelo_pedido: modelo,
    };

    return new Response(JSON.stringify({
      harness_version: harness.harness_version,
      prompt_version_expected: "v2",
      node_id: nodeId,
      summary,
      results,
    }, null, 2), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : String(e) }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
