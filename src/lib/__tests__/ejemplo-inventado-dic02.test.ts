// Mensaje 189 (2-dic-2026) · En la práctica se vale inventar los datos de la empresa del vendedor.
// Emilio: «Sí se vale inventar cosas… es un pitch practice, es ficticio. Lo importante es que se
// entiendan las reglas y el sistema.» En el 187, el 4.1 falló 3 de 3 con «[precio regular que tú
// manejas]»: un ejemplo con hueco no enseña el escalón de precio. Lo del cliente no se inventa.
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { EJEMPLO_COMPLETO, bloqueParaEscribir } from "../../../supabase/functions/_shared/guia";
import { PROMPT_VARA } from "../../../supabase/functions/_shared/vara_ejemplos";

const leer = (p: string) => readFileSync(join(process.cwd(), p), "utf8");

describe("una sola versión de cómo va un ejemplo", () => {
  it("sin huecos; el dato que falte de la empresa se inventa; lo del cliente, nunca", () => {
    expect(EJEMPLO_COMPLETO).toContain("sin huecos");
    expect(EJEMPLO_COMPLETO).toContain("invéntalo realista y dilo completo");
    expect(EJEMPLO_COMPLETO).toContain("Lo que no se inventa es lo del cliente");
  });
  it("la recibe quien escribe (evaluador y disputas) y quien corrige (la vara)", () => {
    expect(bloqueParaEscribir([{ clave: "en_cualquier_paso", orden: 0, titulo: "En cualquier paso", texto: "x" }])).toContain(`7. ${EJEMPLO_COMPLETO}`);
    expect(PROMPT_VARA).toContain(EJEMPLO_COMPLETO);
  });
  it("el evaluador ya no trae su propia versión: remite a la guía", () => {
    const cv = leer("supabase/functions/closer-voice/index.ts");
    expect(cv).toContain("6b. LOS EJEMPLOS VAN COMPLETOS, SIN HUECOS: sigue el punto 7 de la guía para escribir");
    expect(cv).not.toContain("redacta el ejemplo de modo que no lo necesite");
  });
});
