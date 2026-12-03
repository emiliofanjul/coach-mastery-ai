// Mensaje 186 (1-dic-2026) · claude-sonnet-4-5 se retiró el 30-nov y la app dejó de calificar.
// Toda la app pasa a claude-sonnet-5-5, y lo que cambió en la forma de hablarle (guía oficial de
// migración) se resuelve en un solo lugar, modelos.ts: sin temperatura, sin herramienta forzada,
// sin prefill, sin pensamiento por delante, y el texto se lee por tipo de bloque.
import { describe, it, expect } from "vitest";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { MODELO_ACTUAL, MODELO_DE, MODELOS_PERMITIDOS, MARGEN_DE_TOKENS, cuerpoPara, textoDe } from "../../../supabase/functions/_shared/modelos";

const leer = (p: string) => readFileSync(join(process.cwd(), p), "utf8");
const archivos = (dir: string): string[] => readdirSync(join(process.cwd(), dir)).flatMap((f) => {
  const p = `${dir}/${f}`;
  if (p.includes("/tests")) return [];
  return statSync(join(process.cwd(), p)).isDirectory() ? archivos(p) : /\.(ts|tsx)$/.test(p) ? [p] : [];
});

describe("toda la app usa un modelo vigente, escrito en un solo lugar", () => {
  it("el modelo retirado no aparece en ningún lado", () => {
    const todos = [...archivos("src"), ...archivos("supabase/functions")];
    expect(todos.filter((p) => leer(p).includes('"claude-sonnet-4-5"'))).toEqual([]);
    expect(MODELOS_PERMITIDOS).not.toContain("claude-sonnet-4-5" as never);
  });
  it("todos los agentes, también los de la app, leen el modelo de modelos.ts", () => {
    expect(MODELO_ACTUAL).toBe("claude-sonnet-5-5");
    expect(Object.values(MODELO_DE).every((m) => m === MODELO_ACTUAL)).toBe(true);
    const fuera = [...archivos("src"), ...archivos("supabase/functions")]
      .filter((p) => !p.endsWith("_shared/modelos.ts"))
      .filter((p) => /["']claude-(sonnet|opus|haiku)-[0-9]/.test(leer(p)) && !p.endsWith("routes/red.tsx"));
    expect(fuera).toEqual([]);
    expect(leer("src/lib/pitch-generator.server.ts")).toContain("export const PITCH_MODEL = MODELO_DE.pitch;");
    expect(leer("src/lib/pitch-chat.functions.ts")).toContain("export const PITCH_CHAT_MODEL = MODELO_DE.pitch;");
    expect(leer("src/lib/pitch-audit.server.ts")).toContain("export const PITCH_AUDIT_MODEL = MODELO_DE.pitch;");
    expect(leer("src/lib/coach-chat.functions.ts")).toContain("export const COACH_MODEL = MODELO_DE.coach_chat;");
    expect(leer("src/utils/onboarding.functions.ts")).toContain("const MODEL = MODELO_DE.onboarding;");
  });
  it("toda llamada a Claude pasa por cuerpoPara", () => {
    const llamadas = [...archivos("src"), ...archivos("supabase/functions")].filter((p) => leer(p).includes("api.anthropic.com/v1/messages"));
    expect(llamadas.length).toBeGreaterThanOrEqual(8);
    for (const p of llamadas) expect(leer(p), p).toContain("cuerpoPara(");
  });
  it("nadie lee solo el primer bloque de la respuesta", () => {
    for (const p of [...archivos("src"), ...archivos("supabase/functions")]) expect(leer(p), p).not.toMatch(/content\?\.\[0\]\?\.text|content\[0\]\.text/);
  });
});

describe("cuerpoPara: lo que cambió en la API de los modelos nuevos", () => {
  it("quita temperature, top_p y top_k", () => {
    const c = cuerpoPara(MODELO_ACTUAL, { temperature: 0, top_p: 1, top_k: 5, max_tokens: 100 }) as Record<string, unknown>;
    expect(c.temperature).toBeUndefined();
    expect(c.top_p).toBeUndefined();
    expect(c.top_k).toBeUndefined();
  });
  it("la herramienta ya no se fuerza: una sola herramienta forzada pasa a salida estructurada (mensaje 190), sin tocar los cacheados", () => {
    const tools = [{ name: "veredictos", input_schema: {} }];
    const a = cuerpoPara(MODELO_ACTUAL, { system: "Eres el juez.", tools, tool_choice: { type: "tool", name: "veredictos" } }) as Record<string, any>;
    expect(a.tool_choice).toBeUndefined();
    expect(a.tools).toBeUndefined();
    expect(a.output_config.format.type).toBe("json_schema");
    expect(a.system).toBe("Eres el juez.\n\nEn esta llamada no hay herramientas: tu respuesta es el objeto JSON que le pasarías a «veredictos», y nada más.");
    const bloques = [{ type: "text", text: "fijo", cache_control: { type: "ephemeral" } }];
    const b = cuerpoPara(MODELO_ACTUAL, { system: bloques, tools, tool_choice: { type: "any" } }) as Record<string, any>;
    expect(b.system[0]).toEqual(bloques[0]);
    expect(b.system[1].text).toContain("«veredictos»");
    expect(cuerpoPara(MODELO_ACTUAL, { tools, tool_choice: { type: "auto" } }).tool_choice).toEqual({ type: "auto" });
    // Con varias herramientas no hay una sola salida: se pide en el sistema, como en el 186.
    const dos = cuerpoPara(MODELO_ACTUAL, { system: "S", tools: [...tools, { name: "otra", input_schema: {} }], tool_choice: { type: "tool", name: "veredictos" } }) as Record<string, any>;
    expect(dos.tool_choice).toEqual({ type: "auto" });
    expect(dos.system).toContain("Contesta SIEMPRE llamando a la herramienta «veredictos»");
  });
  it("sin pensamiento por delante, salvo que se pida, y con margen de tokens", () => {
    const c = cuerpoPara(MODELO_ACTUAL, { max_tokens: 1000 }) as Record<string, any>;
    expect(c.thinking).toEqual({ type: "between_tools" });
    expect(c.max_tokens).toBe(Math.ceil(1000 * MARGEN_DE_TOKENS));
    expect((cuerpoPara(MODELO_ACTUAL, { thinking: { type: "adaptive" } }) as any).thinking).toEqual({ type: "adaptive" });
  });
  it("el texto se lee por tipo de bloque, aunque venga pensamiento antes", () => {
    expect(textoDe({ content: [{ type: "thinking", thinking: "" }, { type: "text", text: "{\"a\":" }, { type: "text", text: "1}" }] })).toBe("{\"a\":1}");
    expect(textoDe({ content: [] })).toBe("");
    expect(textoDe(null)).toBe("");
  });
  it("el onboarding ya no empieza la respuesta del modelo", () => {
    const ob = leer("src/utils/onboarding.functions.ts");
    expect(ob).not.toContain('{ role: "assistant", content: "{" }');
    expect(ob).toContain("const text: string = textoDe(json).trim();");
    expect(ob).toContain("return JSON.parse(text) as Record<string, unknown>;");
  });
});

describe("mensaje 187: cada modelo piensa distinto", () => {
  it("Sonnet 5.5 sigue sin pensamiento por delante y con el mismo margen", () => {
    const c = cuerpoPara("claude-sonnet-5-5", { max_tokens: 1000 }) as Record<string, any>;
    expect(c.thinking).toEqual({ type: "between_tools" });
    expect(c.max_tokens).toBe(1300);
  });
  it("a Opus 5.5 no se le manda between_tools (lo rechaza) y se le da espacio para pensar", () => {
    const c = cuerpoPara("claude-opus-5-5", { max_tokens: 1000, temperature: 0 }) as Record<string, any>;
    expect(c.thinking).toBeUndefined();
    expect(c.temperature).toBeUndefined();
    expect(c.max_tokens).toBe(1300 + 8000);
  });
});
