# Evaluación de PokerIA hasta el punto 4

El objetivo es observar cómo una persona principiante aprende a jugar Five Card Draw y aplica ese conocimiento en una mano con fichas ficticias. Este documento distingue la revisión técnica de las mediciones pendientes con participantes.

La referencia visual son las ocho vistas de «PokerIA interfaz.pdf». Los objetivos y las condiciones de ejecución proceden del informe del equipo. El prototipo reúne esas vistas en un espacio estable. Poker Chat empieza en el centro y después permanece debajo del lienzo. La mano de Ana se convierte en el primer nodo. Las decisiones resueltas se conservan como recordatorios conectados. El alumno puede pulsar uno para preparar una consulta. Un ejemplo solicitado añade un nodo y la siguiente consulta visual lo actualiza. En la práctica se pueden proponer conexiones por chat, ajustar las cartas y enviar el motivo antes de ejecutar la jugada.

## 1. Revisión de las guías de diseño

Los códigos R y G siguen la numeración de capítulo e ítem de «REGLAS Y GUIAS .pdf» del equipo. La tabla resume los criterios pertinentes. El estado «visible» documenta una característica comprobable del prototipo. Su utilidad para los participantes queda por evaluar.

| Criterio | Estado | Evidencia en la implementación |
|---|---|---|
| G1.2 y R1.1 · Meta y consistencia | Visible | El mapa conecta el ejemplo de Ana con las cartas propias. El usuario enlaza sus cartas con Conservar o Cambiar. Poker Chat, el campo de pregunta y la flecha de envío mantienen posición y función. |
| G2.1 y R2.1 · Proximidad | Visible | Cada mano está junto a su categoría. Las acciones muestran debajo el aporte y su efecto sobre la participación. |
| R2.4 y R2.6 · Continuidad y simetría | Visible | El indicador de avance sitúa cada fase en el recorrido. Las ramas conectan las cartas con los movimientos disponibles. Los casos de comparación alinean las cinco cartas de A con las cinco de B. |
| R2.7 · Figura y fondo | Visible | «Guía de manos» se superpone a una mesa atenuada y conserva el contexto. Esta evidencia se limita a la guía abierta. |
| G3.3 y R3.6 · Controles según el dato | Visible | Las acciones se pueden arrastrar o conectar con dos pulsaciones. Las cartas y combinaciones se seleccionan directamente. El texto libre se reserva para los motivos y las preguntas. El ejercicio limita el cambio a tres cartas. |
| G4.1 y R4.5 · Información redundante | Visible | Un visto marca las cartas elegidas. El descarte usa una cruz y borde discontinuo. En el mapa, las cartas recibidas llevan un signo +. En la práctica llevan «Nueva». |
| G5.1 y R5.1 · Avisos en contexto | Parcial | Cada nodo incorrecto muestra «! Revisar» y resalta el control. El conflicto de descarte aparece al lado de la mano. Los demás avisos comparten el pie de la actividad y enfocan el campo cuando corresponde. |
| G6.1 y G6.3 · Texto breve y familiar | Parcial | Hay ejemplos, ayudas y consignas breves. La claridad de las explicaciones generadas debe revisarse con principiantes. |
| R6.4 · Contraste | Pendiente de auditoría completa | Comprobar todos los estados, incluidos el texto secundario, la guía, el foco y las acciones desactivadas. |
| G7.1 y G7.2 · Memoria de trabajo | Visible | Se conserva la mano de práctica durante la consulta. El mapa muestra las cartas que quedarían en cada rama. |
| R8.2 y R8.4 · Progreso | Visible | El mapa cuenta las fases completadas y los tres casos resueltos. En la práctica, cada turno resuelto conserva la decisión y ofrece «Cambiar». El retiro conduce a revisión sin exigir un descarte. |
| G8.2 · Meta, ejecución y evaluación | Visible | El participante plantea su objetivo, elige una acción, la justifica y contrasta su motivo con el resultado. |
| R6.7 · Comprensión con usuarios reales | Pendiente | El estudio con participantes corresponde al punto 5. |

## 2. HTA de la interfaz

[HTA detallado y planes del equipo](HTA.md). La transcripción conserva 109 elementos, incluida la raíz, y 29 planes. La adaptación agrupa varias operaciones en una misma vista.

**0. Aprender a jugar Five Card Draw.** El plan recomendado es 1 seguido de 2. El usuario puede pedir una actividad concreta. Durante 2 puede consultar 1 y retomar la decisión pendiente.

| Rama | Acción en la interfaz | Evidencia de ejecución |
|---|---|---|
| 1.1.1–1.1.2 | Abrir la mano guiada. Contar las cartas de cada participante. | Se compara la cantidad seleccionada con cinco. La guía visual es una de las fuentes alternativas del plan 1.1.1. |
| 1.1.3–1.1.5 | Seguir turnos. Seleccionar participante, acción y cierre. Cotejar reemplazos. Seguir la ronda final. | Se validan la igualación, el cierre de ronda, la conservación de Lucía, los tres reemplazos de Ana y las tres acciones finales. |
| 1.1.6 | Distinguir el cierre con manos reveladas del retiro. | Dos selecciones de ganador y una explicación libre. El sistema verifica la presencia del motivo. El evaluador debe revisar su contenido. |
| 1.2.1–1.2.3 | Leer valores y palos. Marcar las cartas de cada jugada. Elegir su categoría. | Las cartas tienen nombre y símbolo. Se comprueban los índices marcados y la categoría de cada mano. |
| 1.2.4 | Comparar manos en tres casos. | Se contrasta el resultado con el orden de la categoría, el desempate y el empate entre palos distintos. |
| 1.3 | Reconstruir el descarte de Ana. Formular una alternativa. Explicar la mejora buscada. Contrastar la referencia. | El ejercicio rechaza repetir el mismo descarte. El usuario registra una diferencia o coincidencia. |
| 2.1 | Revisar la fase, los rivales, los cambios observables y las cinco cartas propias. | La información está visible antes de decidir. El evaluador debe comprobar si la persona puede nombrar fase y jugada sin ayuda. |
| 2.2 | Comparar aportes o descartes. Pedir orientación. Justificar la selección. | El mapa admite una rama adicional y avisa si entra en conflicto con la meta. La decisión sigue en manos de la persona. |
| 2.3.1 | Elegir una acción válida para la ronda inicial. | Con apuesta hay igualación, subida o retiro. Sin apuesta hay pase o apertura. |
| 2.3.2–2.3.4 | Mantener las cinco cartas o cambiarlas. Reevaluar la mano. Actuar en la ronda final. | Cada descarte recibe un reemplazo. La combinación se recalcula. El retiro salta a revisión. |
| 2.4 | Contrastar el resultado con la información previa. Registrar qué repetir y qué ajustar. | La revisión muestra la mano previa, la última y el motivo. Tras un retiro las cartas rivales permanecen ocultas. |

**Plan 1.** Recorrer reparto, primera ronda, descarte, segunda ronda y cierre. Resolver tres comparaciones. Proponer un descarte alternativo. El cierre completo exige las tres ramas, incluso si se accedió mediante una pregunta.

**Plan 2.** En cada turno se repiten 2.1, 2.2 y 2.3. Si aparece una duda, consultar la guía o regresar a fundamentos. Si hay retiro pasar a 2.4. En caso contrario completar el descarte y la ronda final antes de 2.4.

La tarea 1 usa la guía visual del plan 1.1.1. No incluye una videoteca ni una llamada a un experto. Los escenarios son ejemplos reproducibles, con un máximo de tres cambios en este ejercicio. Las explicaciones libres solo se comprueban por presencia. Para valorar su calidad, pedir al participante que nombre la combinación, describa qué conserva y explique qué sabía antes del resultado.

## 3. Medición del tiempo

| Tarea | Consigna neutral | Inicio del cronómetro | Cierre |
|---|---|---|---|
| 1 · Fundamentos | Aprende cómo termina una mano y explica una alternativa al descarte de Ana. | Primera entrada en una actividad de fundamentos. | Se completan el ejemplo, los tres casos y el contraste. |
| 2 · Práctica | Resuelve una mano. Explica tu elección antes del resultado y qué cambiarías la próxima vez. | Primera entrada en la práctica. | Se confirma la reflexión en revisión, incluso si hubo retiro. |

El reloj usa performance.now() en milisegundos. La calibración queda fuera del reloj. El inicio y el cierre tienen código 0. Marcar una pareja en la mano inicial es una exploración opcional anterior al cronómetro de la tarea 1. El tiempo de una pestaña oculta se excluye. Las consultas a la IA dentro de la actividad cuentan como tiempo de esa tarea, incluida la espera. Al volver a fundamentos se detiene la suma de práctica. Las etapas 2.1 y 2.2 comparten vista con 2.3 y no se les atribuyen tiempos independientes.

- **Tiempo activo** suma todas las visitas a la tarea.
- **Hasta el primer cierre** suma solo los intervalos de esa tarea antes de completarla por primera vez. Se deja vacío si la sesión termina antes.
- **Estado** permite distinguir fin e interrupción. Una rama que nunca se abrió no aparece en el resumen.
- Use una sesión por participante. Para comparar tiempos use el mismo escenario y registre por separado retiros, repeticiones y consultas. Hacer una prueba técnica antes de convocar usuarios.

## 4. Recorrido visual y evolución temporal

1. Maximizar Chrome antes de iniciar. Elegir Evaluaciones, anotar el nombre o seudónimo, registrar el consentimiento y seleccionar la modalidad. La cámara es opcional. Evitar cambios de ventana, iluminación o postura.
2. En modo ocular mirar y pulsar tres veces cada uno de los nueve objetivos. En validación mirar cinco posiciones diferentes sin hacer clic. Se descartan los primeros 750 ms de cada posición y se observan los 1350 ms siguientes.
3. Se calcula el error euclidiano en píxeles de cada predicción frente al objetivo. Se toma la mediana por objetivo y se promedian las cinco medianas. Se requieren al menos cuatro muestras por objetivo, media inferior al 13 % de la diagonal y cada mediana inferior al 22 %. Son límites operativos propuestos para el piloto. No son un estándar de precisión ni una garantía de calidad. Si falla, repetir o usar solo tiempos y clics.
4. Ejecutar las consignas sin mostrar el mapa al participante. Durante la medición se desactiva el aprendizaje automático por movimientos y clics del ratón. Cambiar el tamaño de ventana termina la sesión ocular para proteger la validez espacial.
5. Finalizar la sesión. Elegir tarea, fuente y capa. Reproducir o mover la línea temporal. Seleccionar una acción para volver a ese momento. El visor guarda la sesión en este navegador al finalizar. Se puede recuperar por nombre desde el historial y descargar una copia HTML interactiva.
6. Guardar un PNG por vista relevante. El mapa suma muestras hasta el instante seleccionado en la misma vista. La escala es relativa a esa vista. La trayectoria dibuja los últimos cinco segundos del estado actual y corta los saltos de mirada mayores de 350 ms. Los clics y las estimaciones oculares permanecen separados.

Las coordenadas se transforman al lienzo de la sesión, de 1360 × 800 o de 1060 × 944 en ventanas estrechas. La reproducción utiliza la medida registrada. El registro distingue muestras externas y cuadros sin predicción. Los mapas representan densidad de muestras, no duración exacta de fijaciones. Conviene interpretar zonas amplias, como chat, cartas y mapa. La mirada por sí sola no demuestra aprendizaje. La reproducción oculta texto privado y reconstruye estados de pantalla, sin video de la persona.

### Estado de verificación

Se probaron las dos rutas en Chrome, la consulta de fundamentos durante la práctica, el retiro, la generación local, la descarga, el mapa de clics y la reproducción. Se usaron datos sintéticos para comprobar la visualización ocular y una señal sin rostro para comprobar el rechazo de la calibración. No se obtuvieron tiempos de participantes ni evidencia de precisión ocular en personas.

### Recursos técnicos

- [WebGazer.js](https://github.com/brownhci/WebGazer) para estimar coordenadas y [heatmap.js](https://www.patrick-wied.at/static/heatmapjs/docs.html) para visualizar su distribución.
- [Qwen3 0.6B cuantizado](https://huggingface.co/unsloth/Qwen3-0.6B-GGUF) mediante [node-llama-cpp](https://node-llama-cpp.withcat.ai/guide/). La IA puede equivocarse. Las decisiones sobre las cartas se comprueban con un evaluador programado.

## Registro de decisiones movidas

El inicio ofrece dos preguntas editables. El alumno sigue una fase a la vez, compara tres casos sucesivos y propone otro descarte antes de practicar. Puede recuperar preguntas con las flechas de Poker Chat y pedir aclaraciones a partir de los nodos. La línea de tiempo distingue arrastres, clics y conexiones. El mapa de arrastres agrupa los destinos. Cada línea de la trayectoria une el origen y el destino de un arrastre, sin interpolar datos de mirada. Los registros previos conservan sus pantallas originales. Las pruebas de navegador comprueban la operación de los controles. La facilidad de uso queda pendiente de evaluación con participantes.