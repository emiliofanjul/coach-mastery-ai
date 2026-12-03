# Roadmap

- [x] Mensaje 189: revisión solo lectura de G31/G126; G31 corrida 3 no marcó pitch_prematuro y el juez no la descartó; «I'm sorry» no está en los datos ni el reporte guardados. La respuesta completa del harness no conserva observaciones, siguiente_nivel ni citas de fallas.
- [x] Mensaje 189: Paso 2 exacto, 1382 pruebas/113 archivos, cinco huellas previas y prueba nueva ausente.
- [x] Mensaje 189: tres funciones instaladas con editor e idénticas a las entregas; instalador una vez («Listo: 3 archivos»), prueba nueva movida a src/lib/__tests__/ por instrucción explícita, cuatro entregas locales retiradas y la quinta verificada desde la carga; 1385 pruebas/114 archivos y seis MD5 finales exactos.
- [x] Mensaje 189: solo closer-voice desplegado (SHA-256 10b781f1…), publicación solicitada y P4_1_perfecto ×3 en /red: 3 pass, notas 100/100/100, sin motivos. La red no conserva ejemplos; tres lecturas directas adicionales dieron 100, dos con precios completos sin corchetes y una sin ejemplo de precio.
- [ ] Mensaje 189: muestra 40 casos ×3 Sonnet 5.5; reporte completo, tokens por fase, tiempos y comparación con 188; detener si falta saldo.

- [x] Mensaje 188: aplicado y medido; 1382 pruebas/113 archivos, solo closer-voice desplegado y publicación solicitada; práctica 2.1 calificada con 5 en 41 s.
- [x] Mensaje 188: muestra 40 casos ×3 terminada sin falta de saldo; 117 pass/3 fail, comparación completa con 187 entregada, sin cambios posteriores.

- [x] Mensaje 187: muestra v3.50.0, 40 casos ×3 con Sonnet 5.5 terminada: 117 pass, 2 fail, 1 timeout; informe completo y consumo entregados, sin error de saldo ni nuevas modificaciones a la app.

- [x] Mensaje 181: paso 0 exacto, 1336 pruebas/108 archivos, siete MD5, prueba nueva ausente y guiones 2.0.4/1.0.5; cuatro entregas exactas.
- [x] Mensaje 181: dos archivos exactos, instalador una vez («Listo: 9 archivos»), tres SQL conservados; 1345/109 y compilación automática OK.
- [x] Mensaje 181: SQL aplicado tal cual, versiones/5 y 6 fallas/MD5 exactos; solo closer-voice y harness-runner desplegados; publicación solicitada.
- [x] Mensaje 181: red 8/10; G38=30 con pitch_prematuro y G127=30 con pitch_prematuro prohibido. Práctica temporal 2.7 lista, score 0, discute_el_bloqueo y pitch_prematuro indebido por pregunta permitida; alcance null, aviso false/1164 ms, calificación 36796 ms.
- [x] Mensaje 181: reversión por práctica mal calificada; SQL de regreso íntegro, guiones 2.0.4/4 y 1.0.5/5 sin pitch; siete MD5 previos exactos y prueba nueva retirada; 1336/108, build OK; ambas funciones anteriores redesplegadas y publicación de regreso solicitada.
- [ ] Mensaje 181: ignorar alerta crítica metas_practica con razón literal; la herramienta exige confirmación final en tarjeta. Invitaciones solo lectura, informe conservado.
- [ ] Mensaje 181: limpieza de filas del vendedor temporal bloqueada por falta de borrado de prácticas desde la app; no usar SQL ni tocar vendedores temporales anteriores.

- [x] Mensaje 176: Paso 0 exacto (1286/103, siete huellas, Cerebro 24/7, regla y seis guiones); cuatro entregas verificadas.
- [x] Mensaje 176: dos funciones instaladas con editor e idénticas byte por byte; instalador una vez, diez archivos exactos; cuatro entregas retiradas; 1295/104 y build automático OK.
- [x] Mensaje 176-B: cuatro SQL v2 y originales con MD5 exactos; reemplazos byte por byte y v2 retirados; 1295 pruebas en 104 archivos. No se repitió el instalador.
- [x] Mensaje 176-C: seis entregas con huellas exactas, tres SQL reemplazados, SQL combinado y copias retirados; prueba nueva exacta; 1295/104 y build automático OK. Instalador no repetido.
- [x] Mensaje 176: estructura aplicada y datos ejecutados; error de transcripción «vendiendoendo» corregido de inmediato antes de verificar. Resultado: Cerebro 25/7, pasos e0560347b07d86aaf154556caff1f1e1, regla y seis guiones esperados; guía 11 activas/0 retiradas, huella a95837307a4564c87ffb5a85354d36ca, permisos y RLS exactos.
- [x] Mensaje 176: solo closer-voice y harness-runner desplegados; publicación solicitada y URL responde HTTP 200. Siete casos pasan a la primera (30/100/100/100/100/0/30); resultados completos en paso6_176.json.
- [x] Mensaje 176: práctica real por pantalla con vendedor temporal, nodo 2.1, sesión 751ede3b-f6dd-453f-b2c6-e7c7658c74b9, nota 23; pitch_prematuro y curriculum. Resultado leído también en /practicas; disputa directa con su sesión responde y se lee guardada, sin LA PRUEBA ni En este nodo. Sin reversión.
- [ ] Mensaje 176: limpieza del vendedor temporal bloqueada por falta de borrado de prácticas, evaluaciones y consumo desde la app; no usar SQL ni borrar cuentas anteriores. Filas de esta prueba permanecen; comunicarlo a Emilio.

- [x] Mensaje 174: Paso 0 y cuatro entregas verificados; 1273 pruebas en 102 archivos, huellas y base exactas.
- [x] Mensaje 174: dos funciones instaladas con editor y MD5 exactos, instalador una vez: 7 archivos exactos, cuatro entregas retiradas; 1286 pruebas en 103 archivos y compilación automática OK.
- [ ] Mensaje 174: SQL íntegro y tabla de verificación; bloqueado porque el SQL entregado no incluye GRANT para ninguna de sus tres tablas públicas; se pidió archivo corregido para respetar SQL tal cual. No se ejecutó SQL.
- [ ] Mensaje 174: desplegar solo closer-voice y publicar después de aplicar y verificar el SQL; pendiente del archivo corregido.
- [ ] Mensaje 174: práctica 2.2 con vendedor de prueba, calificación guardada, pantalla y registros; pendiente de aplicación y despliegue.

- [x] Mensaje 168: Paso 0, 1183/1183 en 98 archivos, quince MD5 y base exactos; conservar harness-coherencia en src/lib/__tests__/ por confirmación de Emilio.
- [x] Mensaje 168: nueve archivos de entrega con MD5 exactos, todavía sin instalar.
- [ ] Mensaje 168: instalar en el orden solicitado, SQL íntegro, conservar espejo y doctrina_168_regresar.sql; cinco archivos solo por editor, prohibición de terminal confirmada por Emilio.
- [ ] Mensaje 168: validar 1235 pruebas y compilación, desplegar solo closer-voice y harness-runner, entregar Paso 4 con repeticiones y reversión si corresponde; no publicar.

- [x] Mensaje 165: Paso 0, 1183/1183 en 98 archivos, ocho MD5 vigentes y regla objection.vacia_el_cargador f4298c98… exactos.
- [x] Mensaje 165: Paso 1, nueve entregas exactas; cinco funciones idénticas byte por byte; instalador una vez: 6 archivos exactos; regla_165.sql tal cual con huella final 39c501676…; entregas temporales retiradas y regla_165_regresar.sql conservado.
- [x] Mensaje 165: Paso 2, 1215/1215 en 99 archivos y build automático OK; no hay un registro separado de la revisión de tipos.
- [x] Mensaje 165: Paso 3, desplegadas únicamente closer-voice y harness-runner.
- [x] Mensaje 165: Paso 4, V1 y V3 pasan; V2 falla dos veces porque el juez sigue contando la entrega de la tercera F como bala. Raw y juicios guardados en docs/kb/vara3_165.json y vara3_165_v2_repeticion.json.
- [x] Mensaje 165: Paso 5 no ejecutado por la condición de parada de V2; no se corrió la red completa.
- [x] Mensaje 165: Paso 6, sin publicar ni correr la red completa. Ocho MD5 restaurados, tres archivos nuevos eliminados, regla regresada a f4298c98…, 1183/1183 en 98 archivos y build OK; closer-voice y harness-runner redesplegadas, red viva v3.41.1 con 152 casos. Espera revisión de Emilio.

- [x] Mensaje 163: Paso 0, 1183/1183 pruebas en 98 archivos y cinco MD5 exactos; siete entregas verificadas sin instalar.
- [x] Mensaje 163: línea base v3.41.1 completa el 10-nov-2026: primera corrida 144 pass, 3 fail, 5 skipped; repeticiones G57 y P7_4 pass, G60 fail nuevamente; promedio 28623 ms. Tabla e informes guardados en docs/kb/linea_base_163.{json,md}.
- [x] Mensaje 163-B: cinco entregas exactas e instalador una vez; 1207/1207 en 99 archivos; desplegadas solo closer-voice y harness-runner en el turno anterior.
- [x] Mensaje 163: no publicar y restaurar según Paso 6. La corrida temporal anterior se perdió al reinicio; la repetición conservada encontró saldo insuficiente de Claude y seis casos con vara.error. Cinco MD5 originales exactos, dos módulos y prueba nuevos retirados; 1183/1183 en 98 archivos y build OK; desplegadas solo las dos funciones originales.
- [x] Mensaje 163: tabla disponible de 154 casos, comparación parcial, tiempos, registros recuperables y límites explícitos guardados en docs/kb/informe_163_restaurado.md y entregados como informe; respuestas parciales en docs/kb/validacion_163.json.
- [ ] Mensaje 163: validación completa y G117/G118 con ejemplos pendientes; bloqueadores: saldo insuficiente en Claude y resultados temporales originales irrecuperables. Requiere nueva corrida después de resolver saldo; no hay procesos pendientes.

- [x] Mensaje 158: Paso 0, 1164/1164 en 96 archivos, MD5 mapa y tres entregas exactos; consulta inicial completada.
- [x] Mensaje 158: SQL exacto MD5 62ef656808a61b6306403a5698df8ae5 y chequeo final sin error; consulta posterior: dos personales con bienvenida pendiente, 15 de equipo intactas; instalador una vez, tres huellas finales exactas y entregas retiradas.
- [x] Mensaje 158: 1167/1167 en 96 archivos; build automático OK; sesión Emilio en /mapa, 49 nodos y activo 4.2, sin redirección ni errores de página.
- [x] Mensaje 158: publicación solicitada para https://closerapp.ai; despliegue final aún no confirmado, escaneos antiguos advertidos. Metadatos de compartir completados en Tu negocio; tres archivos entregados conservan MD5 exactos. Revisión de tipos separada no ejecutada; compilación automática OK.
- [ ] Mensaje 158: bienvenida personal completa: Emilio prueba con cuenta nueva; no crear cuentas.

- [x] Mensaje 156: Paso 0, 1150/1150 en 95 archivos, MD5 práctica exacto y consulta personal: manager, 1 cuenta; entregas con MD5 exactos.
- [x] Mensaje 156: aplicar una vez: «Listo: 4 archivos, todos con su md5 esperado.»; cuatro MD5 finales exactos y entregas retiradas.
- [x] Mensaje 156: 1156/1156 pruebas en 96 archivos, oj typecheck sin errores y build automático OK.
- [x] Mensaje 156: sesión Emilio, práctica 4.2: demostración completa, transición y ficha real Don Héctor, turno del vendedor; sin pantalla personal ni errores de página.
- [x] Mensaje 156: publicación solicitada para closerapp.ai; disponibilidad final no confirmada. Escaneo básico nuevo: sin críticos, un aviso activo sobre descarga de archivos de marca; escaneos profundos previos desactualizados. Sin cambios de datos ni despliegue de funciones.
- [ ] Mensaje 156: pantalla personal y guardado completo: prueba de Emilio con cuenta personal nueva después de publicar; no crear cuentas.

- [x] Mensaje 155-B: Paso 0, 1149/1149 en 95 archivos y MD5 de seller exacto; dos entregas con MD5 exactos.
- [x] Mensaje 155-B: script una vez: tres archivos con MD5 exacto; entregas retiradas.
- [x] Mensaje 155-B: 1150/1150 en 95 archivos, build automático OK y oj typecheck sin errores.
- [x] Mensaje 155-B: sesión Emilio, cinco pantallas de Así funciona y regreso real al mapa; botones visibles y texto recuperable en 375x568, 390x667 y 390x844, cero errores. Bienvenida y preguntas comprobadas con respuestas GET ajustadas solo en navegador (Emilio es manager con onboarding completo); sin escrituras ni consentimiento.
- [x] Mensaje 155-B: publicación de 155 y 155-B solicitada para closerapp.ai; disponibilidad final no confirmada. Escaneo básico nuevo sin críticos; publicación advierte resultados antiguos para último commit. Metadatos de compartir obligatorios completados en otras rutas, entrega exacta intacta.

- [x] Mensaje 155: Paso 0, 1145/1145 en 94 archivos y mapa MD5 51ca697e46a08e47676e2428bdb0c165; dos entregas con MD5 exactos.
- [x] Mensaje 155: script una vez, diez archivos exactos y entregas retiradas; 1149/1149 en 95 archivos, build automático OK y oj typecheck -b --noEmit sin errores.
- [x] Mensaje 155: sesión Emilio: cinco pantallas, Saltar a Tu camino, regreso al mapa con 49 nodos y dos lecturas node_type HTTP 200; cero errores de página. Cabe en 1280x1800, 390x700 y 514x574.
- [x] Mensaje 155: problema de botones ocultos en 375x568 corregido y verificado por entrega 155-B.
- [ ] Mensaje 155: bienvenida completa, IA y globo en cuenta nueva: prueba de Emilio en iPhone.

- [x] Mensaje 154: Paso 0, 1135/1135 en 93 archivos y MD5 de práctica exacto; dos huellas de entrega exactas.
- [x] Mensaje 154: aplicar una vez los catorce archivos con huellas exactas y retirar las dos entregas.
- [x] Mensaje 154: 1145 pruebas en 94 archivos y compilación automática sin errores.
- [x] Mensaje 154: tres pantallas, regreso al mapa y acceso desde el menú comprobados con sesión Emilio en 390x700; cero errores de página.
- [x] Mensaje 154: publicación solicitada para closerapp.ai; disponibilidad final aún no confirmada. Solo información de compartir adicional a la entrega exacta; sin cambios de base de datos ni funciones.
- [ ] Mensaje 154: bienvenida completa, globo y pistas en cuenta nueva: comprobación de Emilio en iPhone tras publicar.

- [x] Mensaje 153: Paso 0, 1130/1130 en 92 archivos y MD5 de práctica exacto.
- [x] Mensaje 153: script una vez, siete archivos con MD5 exacto; entregas retiradas.
- [x] Mensaje 153: 1135/1135 en 93 archivos, build automático OK; demostración 4.2 completa en 390x700, franja estable y botón debajo, transición funciona, cero errores de página.
- [x] Mensaje 153: publicación solicitada para closerapp.ai; disponibilidad final no confirmada. Zoom del chat y camino al fallar quedan para Emilio en iPhone; no se desplegaron funciones.

- [x] Mensaje 149: Paso 0, 1104/1104 en 89 archivos; 1.0 y 3.6 exactos; tres MD5 entregados coinciden.
- [x] Mensaje 149: Paso 1, SQL íntegro en una sola ejecución mediante herramienta de datos; chequeo final pasó a la primera; consulta 1.0/3.6/4.7 exacta.
- [x] Mensaje 149: aplicar_149 una vez con dos MD5 exactos; tres entregas retiradas; 1108/1108 en 90 archivos; build OK.
- [x] Mensaje 149: sesión de Emilio, siguiente nodo 4.2 muestra «…algo para él.»; cero errores de página. Publicación solicitada; seis hallazgos profundos reportados.

- [x] Mensaje 148: Paso 0: 1098/1098 en 88 archivos y «El cuarto Boss.»; tres MD5 exactos.
- [x] Mensaje 148 B: tres MD5 exactos; partes 1/2 aplicadas a la primera; parte 3 abortó por omisión del agente en la llamada, reintento íntegro pasó. Consultas finales exactas; SQL y entregas retiradas. Se usó herramienta de datos porque no hay cambios de esquema.
- [x] Mensaje 148 B: script una vez, diez MD5 finales exactos; 1104/1104 en 89 archivos; build automático OK, comprobación separada de tipos no disponible en resultados automáticos.
- [x] Mensaje 148 B: consulta literal guardada en docs/kb/textos_mundos_y_nodos.json: 82 objetos (75 nodos, 7 mundos).
- [x] Mensaje 148 B: sesión de Emilio, teléfono 393x574: siete lemas con acentos, Repasar las tarjetas 3.0 y las dos tarjetas exactas; coach responde con nombre corto y negritas reales sin asteriscos; cero errores de página.
- [x] Mensaje 148 B: publicación solicitada para closerapp.ai; escaneo básico nuevo posterior sin hallazgos nuevos ni críticos.
- [x] Mensaje 148 B: escaneo profundo terminado y resultados recuperados: cuatro errores (avance, saltar aprendizaje, audio sin filtro, invitaciones) y dos avisos (certificado, decisiones ajenas). Sin cambios de seguridad.

- [x] Mensaje 147: Paso 0 exacto: 1082/1082 en 87 archivos, 75 nodos, columnas nuevas ausentes y tres huellas exactas.
- [x] Mensaje 147: mapa_147.sql aplicado como migración a la primera; 1.5/4.1/7.4 con nombre, nombre corto y minutos exactos; lemas de mundos entregados a Emilio; SQL retirado.
- [x] Mensaje 147: aplicar_147.mjs una vez: «Listo: 10 archivos, todos con su md5 esperado»; ambos archivos retirados; 1098/1098 en 88 archivos, tipos y build OK.
- [x] Mensaje 147: mapa verificado con sesión de Emilio: nodo siguiente naranja con play y anillo, recorrido naranja con palomitas y estrellas, candados, nombres cortos, «Mundo 4 · La Presentación», «34 de 75», coach discreto que responde, «Sigue aquí · 6 min» que abre la ventana del nodo, «Empezar» entra al nodo, completado con «Practicar otra vez» (entra a /nodo/4.1/practica) y «Repasar las tarjetas», «RETO FINAL» en dorado, sin «BOSS», menú con «Cómo funciona el mapa» que abre el tutorial, quiz 1.1 completado (3/3) con «¡Nodo completado!» y regreso al mapa. Publicación solicitada para closerapp.ai.

- [x] Mensaje 146: Paso 0: 1072/86, archivos nuevos ausentes y tres huellas exactas.
- [x] Mensaje 146: script ejecutado una vez, entregas retiradas, 1082/87 y compilación OK; verificación en app con sesión de Emilio; publicado (el 147 lo da por aplicado y publicado).
- [ ] Mensaje 146: reverso de ejemplo en iPhone después de publicar; requiere comprobación de Emilio.

- [x] Mensaje 145: Paso 0 confirmado: 1069/1069 en 85 archivos, prueba nueva ausente y huella de práctica exacta; tres entregas y 35 archivos coinciden.
- [x] Mensaje 145: script ejecutado una vez: 35 huellas finales exactas; prueba instalada exacta y tres entregas retiradas; 1072/86 pasan y build automático OK.
- [x] Mensaje 145: acceso sin burbuja, mapa con 49 nodos y activo/completados/bloqueados, menú abre/cierra (botón Dev intercepta el clic en preview; verificado disparando control real), reverso 1.2 y quiz verde/rojo verificados; práctica real por voz 1.2 llegó a score 80 y victoria con confeti naranja/dorado/blanco. Sin continuar al mapa ni modificar consentimiento; publicación solicitada al cierre.

- [x] Mensaje 144: Paso 0 exacto: 1063/1064 en 84 archivos, única falla esperada de 9 frente a 10; huellas previas y entregadas correctas, Cerebro 23 y cinco guiones vigentes exactos; vendedores sin certificado: [].
- [x] Mensaje 144: dos SQL aplicados en orden a la primera; Cerebro 23 y cinco huellas finales exactas; lista pendiente []; dos SQL retirados. Cinco entregas con MD5 exactos instaladas, snapshots exactos conservados; 1069/1069 en 85 archivos.
- [x] Mensaje 144: solo harness-runner desplegado; red viva v3.41.0 verificada; build automático OK. P7_0_perfecto falló dos veces: base 100, abre_puerta_al_no major -30, nota 70; 63217 y 62539 ms. Juicios y citas recuperados, sin cambios correctivos.
- [x] Mensaje 144-B: red v3.41.1 (MD5 5c5ec3c8…) copiada, 1069/1069 en 85 archivos; solo harness-runner desplegado; 5/5 casos a la primera; publicación solicitada; verificar_144.sql retirado.

- [x] Mensaje 142 (v2): Paso 1 con ambos SQL exactos en una ejecución cada uno, sin abortos; verificación con Cerebro v22, 3 preguntas en 6.1, nodo «Después del Sí» y tres guiones 1.1.0 con huellas exactas; tres SQL retirados.
- [x] Mensaje 142 (v2): Paso 2 con red v3.40.0 aplicada con el editor (diff acotado: versión, G99 y cinco casos nuevos) y prueba nueva en src/lib/tests; ambos MD5 exactos (a606755738afc5ecdab19a23877d401a y a8a5cb36ad0c34c7b9c710f81da821b8); originales de docs/kb retirados; 1052/1052 en 83 archivos, tipos y build OK.
- [x] Mensaje 142 (v2): Paso 3 con solo harness-runner desplegado; red viva v3.40.0 confirmada.
- [x] Mensaje 142 (v2): Paso 4 con 12/12 casos a la primera, promedio 29231 ms, ninguno sobre 90 s; publicación solicitada para closerapp.ai, despliegue final no confirmado.

- [x] Mensaje 141: estado previo vacío y ambas huellas exactas; límite aplicado mediante Storage API, 52428800 bytes y sin filtro MIME comprobados.
- [x] Mensaje 141: práctica de voz 1.2 con sesión de Emilio y consentimiento existente; WAV nuevo 383432 bytes, evento 729269ba-9aa5-407a-985a-bf8976d1812c con audio_url y sesión b19328aa-0b1e-42c9-bbd8-3dc551dcd071 comprobados. Sin reversión.
- [x] Mensaje 141: cuatro advertencias aceptadas con motivos exactos y audio resuelto; solo certificado y avance quedan activos por decisión de Emilio. Retirado solo audios_limite_141.sql; ambos deshacer conservados. Sin código ni pruebas modificados, despliegue ni publicación.

- [x] Mensaje 138: huellas previas y doce entregas coinciden; baseline 1028/1035 en 81 archivos, con siete fallas leyendo snapshots nuevos.
- [x] Mensaje 138: Emilio autorizó continuar desde el Paso 1; siete fallas esperadas por snapshots nuevos leídos por red/pruebas anteriores.
- [x] Mensaje 138: bala_contenido_138.sql ejecutado completo y chequeo final pasó (Cerebro v21).
- [x] Mensaje 138: bala_practicas_138.sql pasó en el segundo intento autorizado; primero abortó en 5.15 por «¿a poco?» añadido accidentalmente. Seis versiones y huellas exactas verificadas; Cerebro 21/principio/null; bala_contenido_138.sql no repetido.
- [x] Mensaje 138: tres SQL retirados y entregas instaladas con nueve MD5 exactos; 1041/1041 en 82 archivos. Solo harness-runner desplegado y red viva v3.39.0 comprobada con sesión de Emilio; 17/17 pasan a la primera, promedio 28604 ms, ninguna sobre 90 s. Build automático OK 15:10:09 UTC; comprobación de tipos separada no ejecutada (la ejecuta el harness).
- [x] Mensaje 138: publicación solicitada para closerapp.ai; herramienta confirmó programación, no despliegue final en vivo.

- [x] Mensaje 134: Paso 0 diferencias esperadas confirmadas por Emilio; cuatro snapshots coinciden con huellas nuevas, prueba previa con huella exacta, baseline 990/991 en 77 archivos por acentos nuevos.
- [x] Mensaje 134: SQL completo aplicado en una ejecución, verificación 19/3/3/true/4; dos SQL retirados, dos pruebas instaladas con MD5 exactos; 1002/1002 en 78 archivos.
- [x] Mensaje 134: app comprobada con sesión real de Emilio: mapa 4.12 antes de 4.11, quizzes 4.5 y 4.13 con 3 preguntas y tarjeta 4.15 #3 con título esperado; sin errores de navegador. Build automático OK a 17:22:34 y 17:23:59 UTC.
- [ ] Mensaje 134: publicación solicitada al cierre; confirmar despliegue final y chequeo de tipos separado si el registro automático no lo detalla. Sin despliegue de funciones ni corridas de red.

- [x] Mensaje 132: baseline 985/76, Cerebro v17 y seis huellas vigentes exactas; snapshots ya traen las dos huellas nuevas esperadas; nueve huellas de entrega exactas.
- [ ] Mensaje 132: ejecutar SQL protegido exacto, verificar 18/true/3/true y retirar SQL. Bloqueador: la herramienta protegida disponible recibe texto, no archivo; la regla vigente prohíbe transcribir el SQL. No SQL ejecutado ni entregas reemplazadas.
- [ ] Mensaje 132: instalar nueve entregas exactas, ejecutar 991/77; desplegar solo closer-voice y harness-runner, sin publicar.
- [ ] Mensaje 132: verificar 16 corridas solicitadas, repetir fallas una vez y reportar tabla, tiempos, juez y cliente_antes.

- [x] Mensaje 131: baseline 982/75 y huellas previas/entregadas exactas; snapshots ya traen las huellas nuevas previstas.
- [x] Mensaje 131: confirmar Cerebro v16, aplicar SQL protegido exacto y verificar 17/true/true/true; retirar ambos SQL.
- [x] Mensaje 131: instalar red y dos pruebas exactas, verificar cinco huellas y retirar copias; 985/76 pasan.
- [x] Mensaje 131: desplegar solo harness-runner; 985/76 pasan, build automático OK; red viva v3.35.0 confirmada.
- [x] Mensaje 131: G105 3/3, G106 2/2 y nueve hermanos 9/9; 14 corridas, promedio 44,336 ms y ninguna sobre 90 s.
- [x] Mensaje 131: práctica recuperada visible en Mi equipo, nodo 3.10 nota 30; disputa repetida con sesión real de Emilio (llave de servicio inaccesible), concesión ignora_pistas confirmada por juez T7–11, pitch_prematuro sostenido T13, nota prueba 131 visible. Nueva disputa 2cc1a655-ed9d-4cfe-ad1c-123eec33049e. No publicación solicitada en 131.

- [x] Mensaje 129: Paso 0, 955/71 y cinco huellas; SQL corregido aplicado exacto, verificación completa correcta, una práctica recuperada.
- [x] Mensaje 129: retirar los dos SQL después de verificar aplicación exacta y resultado.
- [x] Mensaje 129: archivo compartido evento_practica.ts creado con MD5 8b43b82c9435eb5897f5e2b13b85e71e.
- [x] Mensaje 129: cuatro archivos existentes reemplazados con editor y cinco movidos fuera de functions; diez MD5 exactos, copias retiradas, tres funciones desplegadas, 978/74 y build OK; publicación solicitada después de funciones, dominio respondió HTTP 200.
- [x] Mensaje 129: práctica recuperada consultada: evento 89941403-e19f-479d-aec8-a3a24851bf85, 17:51:35.056048 UTC, nodo 3.10, nota 30, recuperado_mensaje_129, 15 mensajes.
- [x] Mensaje 129: historial en Mi equipo, G105 tres veces y disputa completados por el 131; nota prueba 131 sustituye prueba 129 por instrucción de Emilio.
- [ ] Mensaje 129: consultar evaluación, evento/audio/rachas y fallas_app después de la próxima práctica real de Emilio (requiere que la haga).

- [x] Mensaje 127: baseline 936/69 y cinco huellas exactas.
- [x] Mensaje 127: práctica, evaluación y eventos consultados sin modificar datos; los registros del rango solicitado no están disponibles (consultas vacías de todas las fuentes), no permiten afirmar ausencia de llamadas.
- [x] Mensaje 127: tres archivos movidos con huellas exactas; 940/70 y build OK; disputa real abierta con sesión de Emilio, 14 turnos, fallas, criterios y final visibles, sin errores de navegador.
- [x] Mensaje 127: publicación solicitada en closerapp.ai; Paso 1 completo reportado, con limitación explícita de los registros históricos no disponibles. Despliegue aún sin confirmar.

- [x] Mensaje 125: baseline 915/67 y las tres huellas exactas.
- [x] Mensaje 125: dos archivos movidos con huellas exactas; 917/68 y build OK; ningún consentimiento modificado por terceros.
- [ ] Mensaje 125: publicación solicitada; aceptación y persistencia no comprobadas con usuario sin consentimiento, pues no se puede aceptar por terceros.
- [ ] Mensaje 125: en unos días consultar, solo lectura, cuántos de los nueve ya aceptaron; pendiente del tiempo solicitado y de una nueva consulta.

- [x] Mensaje 124: cuatro huellas exactas y nueve registros consultados sin nombres ni correos: todos onboarding completo; seis managers con respuestas vacías y tres vendedores con respuestas completas.
- [x] Mensaje 124: dos archivos movidos exactos, copias retiradas, 915/67 y build OK; sin llamadas de IA ni cambios a consentimientos existentes.
- [ ] Mensaje 124: publicar junto con el 123 por instrucción explícita; la pregunta 3 con vendedor real sigue sin comprobarse por no haber altas pendientes.

- [x] Mensaje 123: PASO 0 exacto, 909/66 y huellas; 9 vendedores activos con audio_consent=false (solo lectura).
- [x] Mensaje 123: cuatro archivos movidos con huellas exactas; 914/67 y build OK. Alta de vendedor: contraseña 5 caracteres, lista al tocar Crear mi cuenta y Google sin términos verificados. Práctica 7.0 con sesión real de Emilio: micrófono invita, halo activo y reducir movimiento lo desactiva.
- [ ] Mensaje 123: verificar pregunta 3 con vendedor real y publicar. Bloqueador: no hay vendedores con onboarding pendiente; Emilio es manager con onboarding completo. No modificar cuentas ni marcar consentimiento por terceros.

- [x] Mensaje 115: 799/59 y ocho huellas previas confirmadas; nueve reemplazos exactos movidos y solo closer-voice desplegado.
- [x] Mensaje 115: 808/60 y build OK; G04 2/2 con 53, pregunta en_medio y estructura parcial; evaluate y auditor registrados. Red explícita detenida en G26 tras dos fallas por estructura cumple; juicios del log y consumo de 70 llamadas recuperados.
- [ ] Mensaje 115: publicar 112–115. Bloqueado por condición de parada de Emilio: G26 falló dos veces; no ejecutar casos restantes ni publicar hasta nuevas instrucciones.

- [x] Mensaje 114: paso 0 confirmado (796/58 y ambos MD5); cinco consultas de diagnóstico ejecutadas.
- [x] Mensaje 114: reemplazos con MD5 exactos; desplegados closer-voice y harness-runner; 799/59 y build OK; G66 pasó (15) y guardó una fila evaluate.
- [x] Mensaje 114: red secuencial detenida en G04 tras dos fallas (73 fuera de 25–65); juicios del log recuperados; cinco registros de las cuatro primeras corridas y repetición confirmados. No publicado según condición de parada; resto de red no ejecutado.

- [x] Publicación de mensajes 110 y 111 solicitada para closerapp.ai por autorización de Emilio del 30-oct-2026; despliegue final no confirmado; P2_10 sin cambios y su falla aislada reportada.

- [x] Mensaje 102: paso 0 confirmado con 630/47 pruebas vigentes y huellas exactas; las copias de preparación se excluyeron del baseline.
- [x] Mensaje 102: SQL protegido aplicado y huella final 23019881cc63ef786045c08cf0a68387; tres archivos movidos con MD5 exactos; desplegado solo harness-runner v3.22.0; 635/48 pruebas pasan y build automático OK.
- [x] Mensaje 102: G41/G42 pasan cuatro veces cada uno; G32/P3_8/P3_9/P3_9b pasan una vez. Texto 1.2 termina en 30 y muestra critical; 2.7c deja responder ambos bloqueos pero falla con 50 y pide_permiso_de_nuevo; 3.9b termina en 80, descubre hueco y no marca trámite. No publicar; detenido según paso 6, sin modificar evaluador ni Director.

- [x] Mensaje 101: 622 pruebas vigentes y todas las huellas iniciales confirmadas.
- [x] Mensaje 101: SQL protegido aplicado, cinco huellas finales y reemplazos exactos verificados; solo harness-runner desplegado; 630/47 pruebas pasan.
- [x] Mensaje 101: 630/47 pruebas; G32/G41 pasan 4/4; doce casos restantes pasan; sin casos 7.3. Reportadas notas, bases, restas y juez.
- [x] Emilio: paso 4 completado y reportado; pantalla crítica no alcanzada por permiso solo voz y falta de micrófono en sandbox.
- [x] Mensaje 101: publicación de 95–101 solicitada para closerapp.ai; despliegue final aún no confirmado.
- [ ] Emilio: verificar por voz pantalla crítica 1.2 sin preguntas; 2.7c y 3.9b. Bloqueador: requiere micrófono real.

- [x] Mensaje 100: 618 pruebas y huellas confirmadas; cinco reemplazos idénticos; desplegada solo closer-voice v2.9.3.
- [x] Mensaje 100: 622/46 pruebas pasan; G12 cuatro veces con 5; G32 falla tres de cuatro; red completa 52 pasan, 1 falla (G32), 5 omitidos.
- [x] Mensaje 100: G32 resuelto por mensaje 101; pantalla crítica queda para prueba por voz de Emilio.

- [x] Mensaje 97: confirmar huellas, actualizar regla, mover archivos exactos, desplegar solo la red y ejecutar las 14 corridas; 605/605 pruebas pasan.
- [x] Mensaje 97: G40 resuelto por mensaje 99 (4/4 pasa con 30).

- [x] Copiar los dos archivos de etiquetas boss tras verificar af0aca0 y comprobar identidad byte por byte.
- [x] Verificar las pruebas y las hojas de El Diagnóstico y de un boss completado en el mapa.

- [x] Fix typecheck build errors (SectionChat.tsx was corrupt; restored previous working version).
- [ ] Identify the affected `nuevo` pitch, client type, and recorded prompt version.
- [ ] Prove why V20/V21 were bypassed or failed.
- [ ] Add V22 (no fabricated clients/locations/case counts).
- [ ] Add V23 (`nuevo` cannot imply prior interactions or recurrent-account tools).
- [ ] Harden the introduction prompt for a genuine ice breaker and conversational opening.
- [ ] Regenerate the complete `nuevo` pitch and report validation retries and section lengths.
- [ ] Verify build and final database output.

- [x] Mensaje 157: giro_157.sql tal cual (respuestas_giro, guardar_giro, bloques 1-4); 12 archivos instalados; 1164/1164 en 96; menú de equipo sin «Tu negocio», /tu-negocio redirige al mapa, práctica 4.2 igual; publicado.
- [ ] Emilio: probar pantallas de giro y «Tu negocio» con cuenta personal nueva. Bloqueador: no crear cuentas para probar.
- [x] Mensaje 162: panel «Prácticas» (/practicas) solo administradores; SQL tal cual (es_admin_plataforma, admin_practicas, admin_practica, regla de audio); 11 archivos; 1183/1183 en 98; verificado con sesión admin (tabla, audio por turnos, copiar) y sin privilegios (bloqueo en pantalla y en base); publicado.

- 164 y 165: V2 (FFF con una bala) falló dos veces en cada intento; en 165 el juez siguió contando la entrega de la tercera F como bala pese a la aclaración. Todo regresado y redesplegado, sin publicar. Espera nueva versión de Emilio.
