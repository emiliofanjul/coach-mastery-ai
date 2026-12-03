// El score sale SOLO de los criterios del nodo.
//
// Sept-2026, nodo 3.6 "Leer el No": el vendedor cumplió los dos criterios
// (distinguir rojo de amarrado, e investigar los límites de la restricción:
// qué cubre, qué queda fuera, hasta cuándo dura) y aun así perdió 10 puntos
// porque el evaluador estiró "preguntas por capas" hasta la capa 3 del
// Cerebro — doctrina válida, pero de otro nodo.
//
// La observación era buena. Lo que estaba mal era que costara puntos.
// Ahora ese material va a "siguiente_nivel", que no puntúa.

import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const fn = readFileSync(join(process.cwd(), "supabase/functions/closer-voice/index.ts"), "utf8");
// Mensaje 189: cómo se escribe un ejemplo vive en la guía para escribir (una sola versión).
const guia = readFileSync(join(process.cwd(), "supabase/functions/_shared/guia.ts"), "utf8");
const ui = readFileSync(join(process.cwd(), "src/routes/nodo.$nodeId.practica.tsx"), "utf8");

describe("Evaluador: alcance cerrado del criterio", () => {
  it("declara que la descripción del criterio es su alcance completo", () => {
    expect(fn).toMatch(/ALCANCE CERRADO DEL CRITERIO/);
    expect(fn).toMatch(/define su alcance COMPLETO/);
  });

  it("prohíbe extender un criterio a doctrina de otros nodos", () => {
    expect(fn).toMatch(/PROHIBIDO extender un criterio hasta doctrina de otros nodos/);
  });

  it("acota el score a los criterios del nodo y sus flags", () => {
    expect(fn).toMatch(/El score sale ÚNICAMENTE de los success_criteria del nodo y de sus flags/);
  });

  it("usa los campos de la regla para delimitar, no para ampliar", () => {
    expect(fn).toMatch(/regla_resumen/);
    expect(fn).toMatch(/cita_cerebro/);
    expect(fn).toMatch(/delimitan el alcance — no lo amplían/);
  });
});

describe("Canal 'siguiente_nivel': coaching que no castiga", () => {
  it("existe en el contrato de respuesta y en los tipos", () => {
    expect(fn).toMatch(/"siguiente_nivel":/);
    expect(fn).toMatch(/interface SiguienteNivel/);
    expect(fn).toMatch(/siguiente_nivel: SiguienteNivel\[\]/);
  });

  it("está declarado como ajeno al score, a observations y a la misión", () => {
    expect(fn).toMatch(/JAMÁS afecta el score/);
    expect(fn).toMatch(/JAMÁS va en observations ni en flags_detected ni en la mision/);
  });

  it("se sanea en el servidor y se limita a 2 (función compartida, probada aparte)", () => {
    expect(fn).toMatch(/filtrarSiguienteNivel\(/);
  });

  it("se muestra al vendedor separado de la calificación", () => {
    expect(ui).toMatch(/Lo que viene después/);
    expect(ui).toMatch(/no cuenta en tu calificación/i);
  });
});

describe("Reglas que definen una prueba", () => {
  it("el evaluador aplica la prueba a cualquier frase, esté o no en los ejemplos", () => {
    expect(fn).toMatch(/9c\. REGLAS QUE DEFINEN UNA PRUEBA/);
    expect(fn).toMatch(/LA PRUEBA ES EL ALCANCE y los ejemplos solo ilustran/);
    expect(fn).toMatch(/que un caso no esté en la lista NO lo exime/);
  });

  it("sigue prohibido inventar pruebas que la regla no escribe", () => {
    expect(fn).toMatch(/inventar una prueba que la regla no escribe/);
  });

  it("la regla 12 ya no define pitch_prematuro como lista", () => {
    expect(fn).not.toMatch(/en ningún turno del vendedor aparece un producto, marca o motivo de venta/);
  });
});

describe("Calidad no es falla (escalera de la especificidad)", () => {
  it("distingue falla (daño o ausencia) de calidad (qué tan bien se hizo)", () => {
    expect(fn).toMatch(/9d\. CALIDAD NO ES FALLA/);
    expect(fn).toMatch(/Una falla es DAÑO o AUSENCIA/);
  });
  it("prohíbe castigar dos veces el mismo hecho", () => {
    expect(fn).toMatch(/Nunca castigues dos veces el mismo hecho/);
  });
  it("una pregunta de cortesía no dispara sin_pregunta", () => {
    expect(fn).toMatch(/"¿cómo está\?" ES una pregunta: está en el escalón 1, no dispara "sin_pregunta"/);
  });
  it("el evaluador corre con temperatura 0; el Actor no", () => {
    expect(fn).toMatch(/\.\.\.\(phase === "evaluate" \? \{ temperature: 0 \} : \{\}\)/);
  });
});

describe("Nunca inventar hechos del cliente", () => {
  it("prohíbe inventar datos del cliente en ejemplos y siguiente_nivel", () => {
    expect(fn).toMatch(/6c\. NUNCA INVENTES HECHOS DEL CLIENTE/);
    expect(fn).toMatch(/Si no está ahí, no existe/);
  });
  it("es recurrente SOLO si la ficha de la práctica lo dice, y solo con sus hechos", () => {
    expect(fn).toMatch(/lo es SOLO si la sección "CLIENTE DE ESTA PRÁCTICA" lo dice/);
  });
});

describe("Acotaciones permitidas, huecos de datos no", () => {
  it("las acotaciones entre corchetes están explícitamente permitidas", () => {
    expect(guia).toMatch(/Las acotaciones como «\[pausa\]» sí se valen/);
    expect(fn).not.toMatch(/PROHIBIDAS también las acotaciones/);
  });
});

describe("La reacción del cliente confirma, nunca condena", () => {
  it("existe como principio general del evaluador", () => {
    expect(fn).toMatch(/9e\. LA REACCIÓN DEL CLIENTE CONFIRMA, NUNCA CONDENA/);
    expect(fn).toMatch(/Calificas la EJECUCIÓN del vendedor, no el resultado/);
  });
  it("una pregunta sin respuesta sigue siendo pregunta", () => {
    expect(fn).toMatch(/la respuesta confirma, su ausencia no condena/);
  });
});

describe("Si el contexto del nodo contradice la regla, manda la regla", () => {
  it("la precedencia está escrita", () => {
    expect(fn).toMatch(/MANDA LA REGLA: el contexto ilustra cómo se ve el criterio en este escenario/);
    expect(fn).toMatch(/Si la regla dice explícitamente que algo NO cae en el criterio, no cae/);
  });
});

describe("La rúbrica: el modelo decide por criterio, el código suma", () => {
  it("el prompt ya no le pide al modelo calcular la nota final", () => {
    expect(fn).toMatch(/Tú NO calculas el score final/);
    expect(fn).toMatch(/"veredictos_criterios"/);
  });
  it("no quedan anclas numéricas de la apertura en el prompt general", () => {
    expect(fn).not.toMatch(/SCE completo — saludo/);
    expect(fn).not.toMatch(/disculpa_inicial/);
    expect(fn).not.toMatch(/Cada flag major resta 25-40/);
  });
});

describe("Los niveles se deciden por piezas, no por impresión", () => {
  it("parcial exige una pieza que la descripción nombra", () => {
    expect(fn).toMatch(/Los niveles se deciden por PIEZAS, nunca por impresión/);
    expect(fn).toMatch(/si no puedes señalar una pieza que la descripción pida y que no esté, es "cumple"/);
    expect(fn).not.toMatch(/lo intentó y lo hizo a medias/);
  });
  it("una lista de opciones no tiene punto medio", () => {
    expect(fn).toMatch(/una lista de opciones no tiene punto medio/);
  });
  it("el contrato pide qué falta", () => {
    expect(fn).toMatch(/"falta": "<SOLO si es parcial o no_cumple/);
  });
});

describe("Criterios condicionados a una situación o a una reacción", () => {
  it("si la situación no se presentó, el criterio es no_aplica (sale de la cuenta)", () => {
    expect(fn).toMatch(/y esa situación NO se presentó en la conversación, no hay pieza faltante: el criterio es "no_aplica"/);
  });
  it("una reacción del cliente 'máxima' confirma, no es requisito", () => {
    expect(fn).toMatch(/esa reacción confirma, pero no es requisito para cumplir/);
  });
  it("nunca inventar una falta del vendedor", () => {
    expect(fn).toMatch(/Nunca atribuyas al vendedor una falta que no esté en el transcript/);
  });
});

describe("Veredictos siempre", () => {
  it("aunque no haya intento de venta, manda veredictos (todos no_cumple)", () => {
    expect(fn).toMatch(/Devuélvelos SIEMPRE, aunque no haya ningún intento de venta/);
  });
});

describe("Escaleras y nombres faltantes", () => {
  it("en una escalera, no_cumple es solo cuando no hay ninguna observación ni pregunta", () => {
    expect(fn).toMatch(/En una escalera, "no_cumple" es SOLO cuando no hay ninguna observación ni pregunta/);
  });
  it("si falta un nombre, el ejemplo se escribe sin él", () => {
    // Mensaje 189: lo del cliente no se inventa; si no sabes su nombre, no lo nombres.
    expect(guia).toMatch(/si no sabes su nombre, no lo nombres/);
    expect(guia).toMatch(/nada de «\[precio\]», «\[producto\]» ni «\[empresa\]»/);
  });
});

describe("Auditor del feedback y lenguaje (sept-2026)", () => {
  it("cada evaluación pasa por el auditor antes de salir", () => {
    // Desde el 16-oct-2026 los veredictos llegan por herramienta (llamarAuditor).
    // Desde el mensaje 96 corre junto al juez de las pruebas y aplica sus veredictos después.
    expect(fn).toMatch(/const r = aplicarAuditoria\(evaluation, primera\.veredictos\);/);
    expect(fn).toMatch(/\(evaluation as any\)\.auditoria = auditoria;/);
  });
  it("Closer nunca dice groserías, y si se le escapa una, se reescribe", () => {
    expect(fn).toMatch(/LENGUAJE: NUNCA dices groserías/);
    expect(fn).toMatch(/if \(contieneGroserias\(closerResponse\.message\)\)/);
  });
  it("si el vendedor las usa, se le aconseja citando la regla", () => {
    expect(fn).toMatch(/regla_id: "mindset\.sin_groserias"/);
  });
});

describe("El auditor es confiable (sept-2026)", () => {
  it("reintenta hasta tres veces y, si no puede, falla cerrado", () => {
    expect(fn).toMatch(/for \(let intento = 1; intento <= 3; intento\+\+\)/);
    expect(fn).toMatch(/if \(!auditorOk\) \{/);
    expect(fn).toMatch(/fallaCerrada\(evaluation\);/);
  });
  it("recibe la conversación, y el filtro de groserías corre pase lo que pase", () => {
    expect(fn).toMatch(/conversacion: fullHistory,/);
    expect(fn).toMatch(/auditoria\.groserias_quitadas = sanearGroseriasEvaluacion\(evaluation, MISION_DE_RESPALDO\);/);
  });
});

describe("Las Reglas de los No (sept-2026; mensaje 119: dos en toda la visita, también en el cierre)", () => {
  it("el evaluador las aplica: salir bien al llegar a la racha no es falta", () => {
    expect(fn).toMatch(/REGLAS DE LOS NO \(doctrina, flow\.dos_no_seguidos y objections\.regla_de_los_no\)/);
    expect(fn).toContain("en cualquier momento de la visita, también en el cierre, DOS «no» seguidos son la señal de salir");
  });
  it("el cliente simulado no da un tercer 'no' salvo que sea rojo por diseño", () => {
    expect(fn).toMatch(/Un cliente con prisa u ocupado NO es rojo\./);
  });
  it("la réplica acepta una respuesta en prosa", () => {
    expect(fn).toMatch(/if \(phase === "replica" && text\.trim\(\)\) \{/);
  });
});

describe("Disputa concedida del 3.9 (oct-2026): el corte del Director no es falta", () => {
  it("con objetivo cumplido, no se exige 'más de lo mismo'", () => {
    expect(fn).toMatch(/NADA que el corte le impidió hacer es falta/);
  });
  it("lo que el corte impidió es no_aplica", () => {
    expect(fn).toMatch(/\(c\) el DIRECTOR cortó la sesión antes de que apareciera/);
  });
  it("nunca una cantidad que el criterio no pide", () => {
    expect(fn).toMatch(/NUNCA EXIJAS UNA CANTIDAD QUE EL CRITERIO NO PIDE/);
  });
  it("la réplica es coherente: si concede, no defiende el veredicto", () => {
    expect(fn).toMatch(/no lo defiendas en la misma respuesta/);
  });
});

describe("La pregunta que cierra se juzga por función (oct-2026)", () => {
  it("en voz, sin signos, sigue siendo pregunta", () => {
    expect(fn).toMatch(/Esto vale también para "la pregunta que CIERRE el turno"/);
  });
});

