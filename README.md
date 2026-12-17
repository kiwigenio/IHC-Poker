# PokerIA · Aprendizaje y evaluación de Five Card Draw

## Abrir desde VS Code

Abre la carpeta IMPLEMENTACION en VS Code. En la terminal integrada ejecuta `npm.cmd start` y abre [PokerIA en este equipo](http://localhost:4173). También puedes hacer doble clic en **Iniciar.cmd**. Si ya está en ejecución, abre el enlace directamente. Para detener un servidor iniciado en tu terminal pulsa Ctrl+C.

Usa Chrome o Edge de escritorio maximizado, preferentemente a pantalla completa antes de calibrar. El lienzo se ajusta a la ventana. En ventanas pequeñas el texto también se reduce. Abrir index.html con doble clic o Live Server omite el servidor de IA y los recursos locales.

## Probar la interfaz

Escribe tu pregunta en el centro. Puedes pulsar un ejemplo, editarlo y enviarlo con Enter. Tras la primera consulta, Poker Chat queda abajo. Al pulsar un nodo del mapa preparas una pregunta que puedes editar. El mapa usa reglas locales para interpretar las peticiones. En la práctica, «¿Qué pasa si subo mi mano?» consulta el importe de la ronda sin mover fichas. «Quiero subir» marca la propuesta para que la revises. El módulo public/tutor.js interpreta consultas frecuentes, abreviaturas y variantes de escritura según las cartas visibles y la ronda. Las respuestas sobre el ejemplo se apoyan en sus cartas. Las preguntas abiertas se envían a Qwen con una guía local de respaldo.

**Fundamentos.** Empieza por el reparto de Ana. En los ejercicios de selección, al completar las respuestas correctas se enlaza la siguiente actividad. Para enviar una explicación usa Enter o la flecha del campo. Puedes arrastrar las acciones a los turnos o pulsar primero la acción y después su destino. Tras el cierre, compara tres pares de manos. Marca las cartas, elige las categorías y explica el resultado. Propón un descarte alternativo. La aplicación verifica las selecciones y la presencia de texto. El evaluador revisa la calidad de la explicación.

**Práctica.** Al enviar la explicación del descarte alternativo aparece tu primera mano. Arrastra cada carta a Conservar o Cambiar. También puedes pulsar la carta y luego su destino. Para desconectarla pulsa la carta dos veces. Las líneas verdes con un visto representan las cartas conservadas. Las azules con una cruz representan los descartes.

Elige la acción de la ronda inicial. Escribe tu motivo y pulsa Enter o la flecha del campo para jugar. En el descarte, completa las cinco conexiones o prueba una propuesta. Puedes guardar una rama propia. Solo se revelan las cartas nuevas después de jugar. Las decisiones de turnos anteriores permiten volver a intentarlo. Reabrir un turno reinicia los que dependen de él. Tras la última apuesta o el retiro, escribe la reflexión. Los campos de texto se registran al salir del campo o pulsar Enter.

Puedes pedir «Muéstrame una pareja» o escribir cinco cartas con sus símbolos, por ejemplo «Tengo 8♥ 8♣ 9♠ J♠ K♦, ¿qué jugada tengo?». Aparecerá un ejemplo junto al ejercicio. En el turno de descarte, «Prueba cambiar dos cartas» modifica las conexiones. La jugada se ejecuta cuando envías tu justificación.

Para repasar desde la práctica escribe «Quiero repasar el desempate». Las flechas de Poker Chat recuperan mensajes anteriores.

## Registrar los puntos 3 y 4

1. Antes de empezar selecciona **Evaluaciones** y escribe el nombre o seudónimo. Iniciar una sesión restablece la actividad. Solicita el consentimiento del participante.
2. Para seguimiento ocular selecciona **Calibrar con cámara** y concede permiso a la cámara integrada. Sigue los nueve puntos. Mira los cinco siguientes sin hacer clic. Si hay problemas, revisa la luz, la cámara seleccionada y la postura antes de repetir.
3. Para comprobar tiempos y acciones sin seguimiento ocular, selecciona **Solo tiempos y clics**.
4. Completa ambas tareas, pulsa **Finalizar sesión** y elige una tarea en el visor. Mueve el control de tiempo o reproduce el recorrido. Elige la fuente de datos. **Arrastres** aparece si hubo movimientos válidos. El mapa de calor muestra destinos. La trayectoria une origen y destino con una recta durante los últimos cinco segundos de la vista. No reconstruye los movimientos intermedios del puntero. Las fuentes **Clics** y **Mirada estimada** se muestran por separado.
5. Espera la confirmación de guardado. Para recuperar una sesión, abre **Evaluaciones → Ver evaluaciones guardadas**. Busca a la persona y elige **Ver recorrido**. Puedes elegir la sesión completa, una tarea o una acción. Cada intento tiene fecha y un código propio.
6. **Guardar copia interactiva** descarga un HTML autónomo con el visor, mediciones y pantallas anonimizadas en sus campos de texto. Puedes abrirlo con doble clic, incluso sin el servidor. **Exportar** ofrece registros JSON o CSV para análisis. El JSON excluye las pantallas. **Guardar PNG** conserva el mapa en el instante elegido.

El historial se guarda al pulsar **Finalizar sesión**. Usa el mismo navegador, perfil, dirección y puerto. Los datos se conservan en IndexedDB. El modo privado y borrar los datos del sitio pueden hacer que se pierdan. Para retirar una evaluación, usa **Eliminar** en su fila y confirma. Si falla el guardado, descarga la copia interactiva antes de salir. El nombre aparece en el archivo y en el visor. Protege las copias descargadas.

Las cámaras de los participantes no se activan al entrar. La aplicación está limitada al equipo local. Ni los mensajes ni el video se envían a un proveedor de IA. Evita incluir datos personales en las consultas. Los registros descargados son responsabilidad del equipo.

## Documentos y pruebas

- [Análisis de la disposición y la simplicidad previo al mapa interactivo, puntos 6 y 7](docs/PokerIA_Puntos_6_y_7.pdf)
- [Evaluación de la interfaz, puntos 1 a 4](docs/Evaluacion.md)
- [Árbol textual con los 29 planes del informe](docs/HTA.md)
- `npm.cmd test` ejecuta pruebas del evaluador de manos y de Poker Chat. Las pruebas vigentes `pruebas-navegador/inicio.js` y `pruebas-navegador/flujo.js` son comprobaciones técnicas para Playwright CLI y se ejecutan únicamente en un navegador aislado. Los demás recorridos corresponden a versiones previas. Estas comprobaciones no sustituyen las sesiones con participantes.
- `public/app.js` controla la actividad y Poker Chat. `public/poker.js` calcula las manos. `public/archivo.js` mantiene el historial. `public/medicion.js` administra la sesión, la calibración, la línea temporal y los archivos. `servidor.mjs` sirve el proyecto y ejecuta el modelo local.

## Instalación en otra laptop Windows x64

Este equipo ya tiene instaladas las dependencias y el modelo. Para restaurarlos en otra máquina usa Node.js 22.17 o equivalente compatible y ejecuta `npm.cmd ci --omit=optional` seguido de `node modelo/instalar.mjs`. La descarga del modelo ocupa unos 397 MB. Se comprueba el SHA-256 antes de usarlo. Los binarios y el modelo quedan fuera de Git.

Se usa [Qwen3 0.6B Q4_K_M](https://huggingface.co/unsloth/Qwen3-0.6B-GGUF) mediante node-llama-cpp en CPU. El primer mensaje puede tardar en cargar. Las respuestas de este modelo pequeño pueden contener errores. Si el modelo no está operativo, el asistente se identifica como «Guía local · sin IA». La práctica continúa con las reglas programadas.