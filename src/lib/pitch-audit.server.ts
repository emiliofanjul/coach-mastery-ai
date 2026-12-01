// Auditor de secciones de pitch.
//
// El generador RECIBE los criterios de ejecución como contexto. Eso no basta:
// contexto es sugerencia, no verificación. Este módulo cierra el ciclo — lee
// una sección ya escrita y la juzga con la MISMA vara con la que el evaluador
// califica a un vendedor en ese paso.
//
// Hace dos cosas que nadie hacía:
//   1. DERIVA los skill_ids del texto (antes los declaraba el modelo generador
//      y nunca se recalculaban al editar).
//   2. VERIFICA el texto contra los failure_criteria del paso.
//
// Disciplina anti-fabricación: toda violación exige una cita LITERAL del
// texto. El código descarta las que no aparecen textualmente. Es la misma
// lección del evaluador: sin evidencia documentada, no hay veredicto.

import { MODELO_DE, cuerpoPara } from "../../supabase/functions/_shared/modelos";
import { getCriteriosEjecucion } from "@/lib/doctrina.server";
import {
  PITCH_STEPS_SPEC,
  RECURRENTE_NODE_IDS,
  buildCriteriosBlock,
} from "@/lib/pitch-generator.server";

// Mensaje 186: el modelo y cómo se le habla viven en supabase/functions/_shared/modelos.ts.
export const PITCH_AUDIT_MODEL = MODELO_DE.pitch;
export const PITCH_AUDIT_PROMPT_VERSION = "pitch-audit-v2.0.0-veredictos";

export type AuditSeverity = "critical" | "major" | "minor" | "normal";
export type AuditStatus = "limpio" | "advertencia" | "falla";

export type AuditViolation = {
  criterio_id: string;
  severity: AuditSeverity;
  evidencia: string;
  explicacion: string;
};

export type AuditResult = {
  status: AuditStatus;
  skill_ids: string[];
  violations: AuditViolation[];
  /** Criterios de ÉXITO del paso que el texto no cumple. */
  no_cumplidos: AuditViolation[];
  sin_respaldo: string[];
  descartadas: number;
  skills_descartados: string[];
  prompt_version: string;
};

const SEVERITIES: AuditSeverity[] = ["critical", "major", "minor", "normal"];

const INSTRUCCIONES = `Eres el auditor de Closer. Recibes UNA sección de un pitch ya escrita y la
juzgas con los criterios de ejecución de ese paso — los mismos con los que
Closer califica a un vendedor real.

No reescribes nada. No opinas de estilo. Solo observas y reportas.

═══ ORDEN DE TRABAJO (obligatorio, en este orden) ═══

1. LECTURA LITERAL. Extraes, frase por frase, qué hace el texto: qué afirma,
   qué pregunta, qué pide. Sin juzgar todavía.
2. VEREDICTO POR CRITERIO. Recorres TODOS los criterios que te doy —los de
   ÉXITO y los de FALLA— y emites un veredicto para CADA UNO. Ninguno se
   queda sin veredicto. No puedes omitir uno porque "no aplica claramente".
3. TÉCNICAS. Dices qué skills del catálogo están REALMENTE ejecutadas en el
   texto. No las que debería tener: las que tiene.
4. RESPALDO. Marcas toda afirmación concreta sobre el negocio (precios,
   marcas, plazos, clientes, referencias, ventajas) que NO puedas rastrear al
   cerebro de la empresa. Una afirmación que no rastrea a un dato es inventada.

═══ CÓMO SE JUZGA CADA TIPO ═══

· Criterio de ÉXITO: veredicto "ok" si el texto lo cumple, "falla" si no lo
  cumple. Aquí la falla suele ser una AUSENCIA, así que no siempre hay cita.
· Criterio de FALLA: veredicto "falla" solo si el texto lo dispara, y en ese
  caso la cita literal es OBLIGATORIA. "ok" si no lo dispara.

═══ LA DUDA SE RESUELVE CONTRA EL TEXTO ═══

Si una frase se puede leer de dos maneras y una de ellas incumple, marcas
"falla". No le des al texto el beneficio de la duda: el vendedor que lo
estudie va a ser calificado con estos mismos criterios, sin indulgencia.

Ejemplo de la trampa más común: una pregunta sobre la MERCANCÍA del cliente
(qué vende, qué le rota, qué marcas trae, qué se le mueve) NO es una pregunta
sobre el cliente. Es sondeo comercial, aunque suene amable.

═══ REGLA DURA DE EVIDENCIA ═══

Para los criterios de FALLA, "evidencia" es la cita LITERAL y EXACTA del
texto, copiada carácter por carácter. Sin cita literal se descarta.

═══ SALIDA — SOLO JSON, sin texto alrededor ═══
{
  "lectura": ["qué hace cada frase, en orden"],
  "veredictos": [
    { "criterio_id": "id exacto tal como te lo di",
      "tipo": "success" | "failure",
      "veredicto": "ok" | "falla",
      "evidencia": "cita literal (obligatoria si tipo=failure y veredicto=falla)",
      "explicacion": "qué le pasa al cliente por esto, en una frase" }
  ],
  "skill_ids": ["ids del catálogo realmente ejecutados"],
  "sin_respaldo": ["afirmaciones que no rastrean al cerebro de la empresa"]
}`;

/** Normaliza para comparar citas: sin acentos, sin puntuación suelta, espacios colapsados. */
function normalizar(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[«»"“”'‘’¿?¡!.,;:()\[\]—–-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function auditStatusOf(
  violations: AuditViolation[],
  sinRespaldo: string[],
): AuditStatus {
  if (violations.some((v) => v.severity === "critical")) return "falla";
  if (violations.length > 0 || sinRespaldo.length > 0) return "advertencia";
  return "limpio";
}

/**
 * Audita una sección. `admin` es el cliente con service_role.
 * No escribe nada: devuelve el veredicto. Quien llama decide qué persiste.
 */
export async function auditPitchSectionContent(args: {
  admin: any;
  apiKey: string;
  content: string;
  step: number;
  sectionKey: string;
  sectionKind: string;
  companyId: string;
  relationship: string;
}): Promise<AuditResult> {
  const { admin, apiKey, content } = args;

  const spec = PITCH_STEPS_SPEC.find((x) => x.step === Number(args.step));
  const extraNodes = String(args.relationship) === "recurrente" ? RECURRENTE_NODE_IDS : [];

  const [skillsRes, companyRes, criteriosWorlds, criteriosNodes] = await Promise.all([
    admin
      .from("skills")
      .select("id, code, name, short_description, category, world_id_introduced")
      .eq("status", "active")
      .order("world_id_introduced", { ascending: true }),
    admin
      .from("companies")
      .select("name, company_sales_brain")
      .eq("id", args.companyId)
      .maybeSingle(),
    getCriteriosEjecucion({ worlds: spec?.worlds ?? [] }),
    extraNodes.length ? getCriteriosEjecucion({ nodeIds: extraNodes }) : Promise.resolve([]),
  ]);

  const criterios = [...criteriosWorlds, ...criteriosNodes];
  const skillList = (skillsRes.data ?? []) as any[];
  const validSkillIds = new Set(skillList.map((s) => String(s.id)));
  // Un skill fuera del alcance del paso no es una etiqueta: es una señal de
  // que la sección se salió del paso. Se conserva, pero se puede marcar.
  const skillsBlock = skillList
    .map(
      (s) =>
        `- ${s.id} | ${s.name} | ${s.category} | Mundo ${s.world_id_introduced}${
          s.short_description ? ` | ${s.short_description}` : ""
        }`,
    )
    .join("\n");

  const brain = JSON.stringify(
    {
      empresa: (companyRes.data as any)?.name,
      brain: (companyRes.data as any)?.company_sales_brain ?? null,
    },
    null,
    2,
  ).slice(0, 12000);

  const system = `${INSTRUCCIONES}

═══ CATÁLOGO DE SKILLS (los únicos ids válidos) ═══
${skillsBlock}`;

  const user = `${buildCriteriosBlock(criterios)}

═══ CEREBRO DE LA EMPRESA (única fuente de hechos del negocio) ═══
${brain}

═══ LA SECCIÓN A AUDITAR ═══
Paso ${args.step} — ${args.sectionKey} (${args.sectionKind})
Pitch de cliente ${args.relationship}

TEXTO:
${content}`;

  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
      "Content-Type": "application/json",
    },
    body: JSON.stringify(cuerpoPara(PITCH_AUDIT_MODEL, {
      model: PITCH_AUDIT_MODEL,
      max_tokens: 2000,
      system,
      messages: [{ role: "user", content: user }],
    })),
  });
  if (!res.ok) throw new Error(`audit_model_error: ${(await res.text()).slice(0, 200)}`);

  const json: any = await res.json();
  const raw: string = (json?.content ?? [])
    .filter((b: any) => b?.type === "text")
    .map((b: any) => b.text)
    .join("")
    .trim();

  let parsed: any = null;
  try {
    const m = raw.match(/\{[\s\S]*\}/);
    parsed = m ? JSON.parse(m[0]) : null;
  } catch {
    parsed = null;
  }
  if (!parsed) throw new Error("audit_parse_error");

  // Índice de criterios del alcance, por id.
  const porId = new Map(criterios.map((c) => [c.skill_id, c]));

  const contentNorm = normalizar(content);
  let descartadas = 0;
  const violations: AuditViolation[] = [];
  const no_cumplidos: AuditViolation[] = [];
  const exitoFallado = new Set<string>();

  for (const v of Array.isArray(parsed.veredictos) ? parsed.veredictos : []) {
    const id = String(v?.criterio_id ?? "");
    const criterio = porId.get(id);
    if (!criterio) {
      descartadas++;
      continue;
    }
    if (String(v?.veredicto ?? "") !== "falla") continue;

    const evidencia = String(v?.evidencia ?? "").trim();
    const explicacion = String(v?.explicacion ?? "").trim();
    const sev = String(v?.severity ?? criterio.severity ?? "normal") as AuditSeverity;
    const item: AuditViolation = {
      criterio_id: id,
      severity: SEVERITIES.includes(sev) ? sev : "normal",
      evidencia,
      explicacion,
    };

    if (criterio.tipo === "failure") {
      // Algo que SÍ está en el texto: exige cita literal o se descarta.
      if (!evidencia || !contentNorm.includes(normalizar(evidencia))) {
        descartadas++;
        continue;
      }
      violations.push(item);
    } else {
      // Criterio de éxito no cumplido: la falla suele ser una AUSENCIA, así
      // que no se le puede exigir cita. Un criterio de éxito incumplido pesa
      // como major: es lo que el paso exige y el texto no entrega.
      no_cumplidos.push({ ...item, severity: "major" });
      exitoFallado.add(id);
    }
  }

  // Una técnica solo se etiqueta si su criterio de éxito se cumple. Si el
  // texto falla el criterio de un skill, ese skill no está ejecutado: está
  // intentado. Etiquetarlo es lo que hacía que la Historia Breve apareciera
  // con "relevancia al cliente" mientras incumplía justo ese criterio.
  const skills_descartados: string[] = [];
  const skill_ids = [
    ...new Set(
      (Array.isArray(parsed.skill_ids) ? parsed.skill_ids : [])
        .map((x: unknown) => String(x))
        .filter((x: string) => {
          if (!validSkillIds.has(x)) return false;
          if (exitoFallado.has(x)) {
            skills_descartados.push(x);
            return false;
          }
          return true;
        }),
    ),
  ] as string[];

  const sin_respaldo = (Array.isArray(parsed.sin_respaldo) ? parsed.sin_respaldo : [])
    .map((x: unknown) => String(x).trim())
    .filter(Boolean)
    .slice(0, 12);

  const todas = [...violations, ...no_cumplidos];
  return {
    status: auditStatusOf(todas, sin_respaldo),
    skill_ids,
    violations,
    no_cumplidos,
    sin_respaldo,
    descartadas,
    skills_descartados: [...new Set(skills_descartados)],
    prompt_version: PITCH_AUDIT_PROMPT_VERSION,
  };
}
