// Mensaje 192 · La segunda mirada: antes de calificar, el juez revisa cada falla del nodo.
// Cambia 4 archivos y crea 1 en src/. Correr UNA vez desde la raíz del proyecto:
//   node docs/kb/aplicar_192.mjs
// Antes de escribir nada revisa la huella de cada archivo. Si alguno no es el
// esperado, no cambia nada y dice cuál. Si ya está aplicado, lo dice y no toca nada.
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { createHash } from "node:crypto";
import { dirname, join } from "node:path";

const md5 = (b) => createHash("md5").update(b).digest("hex");
const raiz = process.cwd();
const plan = JSON.parse(readFileSync(join(raiz, "docs/kb/aplicar_192.json"), "utf8"));
const archivos = Object.entries(plan.archivos);

const problemas = [];
for (const [ruta, a] of archivos) {
  const p = join(raiz, ruta);
  const actual = existsSync(p) ? md5(readFileSync(p)) : null;
  if (md5(Buffer.from(a.contenido, "utf8")) !== a.despues) problemas.push(`${ruta}: el contenido entregado no tiene su md5 (${a.despues})`);
  if (actual !== a.antes && actual !== a.despues) problemas.push(`${ruta}: tiene ${actual ?? "(no existe)"}, se esperaba ${a.antes ?? "(no existe)"}`);
}
if (problemas.length) {
  console.error("No cambié nada:\n- " + problemas.join("\n- "));
  process.exit(1);
}
for (const [ruta, a] of archivos) {
  const p = join(raiz, ruta);
  mkdirSync(dirname(p), { recursive: true });
  if (!existsSync(p) || md5(readFileSync(p)) !== a.despues) writeFileSync(p, a.contenido, "utf8");
}
const mal = archivos.filter(([ruta, a]) => md5(readFileSync(join(raiz, ruta))) !== a.despues).map(([r]) => r);
if (mal.length) {
  console.error("Quedaron con md5 distinto: " + mal.join(", "));
  process.exit(1);
}
console.log(`Listo: ${archivos.length} archivos, todos con su md5 esperado.`);
