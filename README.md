# PokerIA · Aprendizaje y evaluación de Five Card Draw

## Abrir desde VS Code

Abre la carpeta IHC-Poker en VS Code. En una instalación nueva ejecuta `npm.cmd ci --omit=optional` una vez. En la terminal integrada ejecuta `npm.cmd start` y abre [PokerIA en este equipo](http://localhost:4173). También puedes hacer doble clic en **Iniciar.cmd**. Si ya está en ejecución, abre el enlace directamente. Para detener un servidor iniciado en tu terminal pulsa Ctrl+C.

Usa Chrome o Edge de escritorio maximizado, preferentemente a pantalla completa antes de calibrar. El lienzo se ajusta a la ventana. En ventanas pequeñas el texto también se reduce. Abrir index.html con doble clic o Live Server omite el servidor de IA y los recursos locales.

## Probar la interfaz

Escribe tu pregunta en el centro. Puedes pulsar un ejemplo, editarlo y enviarlo con Enter. Tras la primera consulta, Poker Chat queda abajo. Al pulsar un nodo del mapa preparas una pregunta que puedes editar. El mapa usa reglas locales para interpretar las peticiones. En la práctica, «¿Qué pasa si subo mi mano?» consulta el importe de la ronda sin mover fichas. «Quiero subir» marca la propuesta para que la revises. El módulo public/tutor.js interpreta consultas frecuentes, abreviaturas y variantes de escritura según las cartas visibles y la ronda. Las respuestas sobre el ejemplo se apoyan en sus cartas. Las preguntas abiertas se envían a Qwen con una guía local de respaldo.

**Fundamentos.** Empieza por el reparto de Ana. En los ejercicios de selección, al completar las respuestas correctas se enlaza la siguiente actividad. Para enviar una explicación usa Enter o la flecha del campo. Puedes arrastrar las acciones a los turnos o pulsar primero la acción y después su destino. Tras el cierre, compara tres pares de manos. Marca las cartas, elige las categorías y explica el resultado. Propón un descarte alternativo. La aplicación verifica las selecciones y la presencia de texto. El evaluador revisa la calidad de la explicación.

**Práctica.** Al enviar la explicación del descarte alternativo aparece tu primera mano. Arrastra cada carta a Conservar o Cambiar. También puedes pulsar la carta y luego su destino. Para desconectarla pulsa la carta dos veces. Las líneas verdes con un visto representan las cartas conservadas. Las azules con una cruz representan los descartes.

Elige la acción de la ronda inicial. Escribe tu motivo y pulsa Enter o la flecha del campo para jugar. En el descarte, completa las cinco conexiones o prueba una propuesta. Puedes guardar una rama propia. Solo se revelan las cartas nuevas después de jugar. Las decisiones de turnos anteriores permiten volver a intentarlo. Reabrir un turno reinicia los que dependen de él. Tras la última apuesta o el retiro, escribe la reflexión. Los campos de texto se registran al salir del campo o pulsar Enter.

Puedes pedir «Muéstrame una pareja» o escribir cinco cartas con sus símbolos, por ejemplo «Tengo 8♥ 8♣ 9♠ J♠ K♦, ¿qué jugada tengo?». Aparecerá un ejemplo junto al ejercicio. En el turno de descarte, «Prueba cambiar dos cartas» modifica las conexiones. La jugada se ejecuta cuando envías tu justificación.

Para repasar desde la práctica escribe «Quiero repasar el desempate». Las flechas de Poker Chat recuperan mensajes anteriores.

## Eye tracking y mapas de calor

1. Abre [PokerIA](http://localhost:4173) en Chrome o Edge. En otra laptop inicia el servidor en esa laptop y usa localhost. El acceso remoto a la cámara requiere HTTPS.
2. Pulsa **Eye tracking**, escribe el nombre o seudónimo del participante y acepta el registro. El navegador puede mostrar los nombres de las cámaras solo después del primer permiso. Si necesitas cambiar de dispositivo, pulsa **Volver** y elige otra cámara.
3. Elige **Calibrar con cámara**, concede permiso y comprueba el encuadre. Pulsa **Empezar calibración**. Sigue nueve puntos y luego tres puntos de comprobación sin hacer clic ni mover la cabeza. El error indica la distancia media en píxeles entre la mirada estimada y los objetivos de comprobación. Si es elevado, ajusta la iluminación y repite.
4. Pulsa **Iniciar sesión** y utiliza PokerIA sin cambiar la posición ni el tamaño de la ventana. Si aparece **Sin señal**, centra la cara de nuevo. Para evaluar únicamente los clics, usa **Solo clics** en el formulario inicial. Esta modalidad funciona sin cámara.
5. Pulsa **Finalizar sesión** para apagar la cámara, guardar el registro y abrir el visor. Usa **Historial** para buscar una sesión por nombre o código, abrirla o eliminarla.

### Revisar la evaluación

- Elige **Sesión completa** o un tramo del recorrido. **Fundamentos** agrupa las consultas y explicaciones. **Práctica** aparece cuando se abre un ejercicio con opciones de respuesta. El estado «Respondida» indica que se eligió una opción, independientemente de su acierto.
- Pulsa **Reproducir**, mueve la barra de tiempo o selecciona una acción a la derecha. El visor muestra la pantalla correspondiente y los puntos acumulados en ella hasta el instante elegido. Los tiempos del visor son relativos al tramo seleccionado.
- Las sesiones nuevas con cámara permiten alternar **Mirada estimada** y **Clics**. Las sesiones anteriores mantienen las fuentes y los tiempos que se registraron. Puedes elegir mapa de calor, trayectoria de los últimos cinco segundos, puntos o solo pantalla.
- **Guardar PNG** descarga el instante visible. **Exportar** descarga la sesión en JSON sin imágenes o los registros de puntos y acciones en CSV con tiempos desde el inicio de la sesión. **Guardar copia interactiva** descarga un HTML con las capturas, el nombre y los datos de la evaluación. Se puede abrir sin conexión y contiene información personal.

WebGazer.js y MediaPipe estiman la mirada en el navegador. La aplicación descarta el video y la calibración, y no solicita el micrófono. Las sesiones se conservan en IndexedDB en ese perfil, dirección y puerto. Pueden perderse si borras los datos del sitio o usas navegación privada. Las imágenes de PokerIA pueden incluir texto de la actividad. Protege las exportaciones. El seguimiento no envía datos al servidor ni al asistente de chat.

heatmap.js representa la concentración relativa de muestras por vista. El rojo indica mayor concentración. No equivale a una medida clínica ni a tiempo exacto de fijación. El JSON contiene coordenadas en píxeles de la ventana y milisegundos desde el inicio. Cada cambio del lienzo principal, guía, mapa o tamaño de ventana puede iniciar otra vista. El fondo es una captura puntual de PokerIA. Para limitar el tamaño del archivo se capturan hasta 60 vistas por sesión. Las vistas muy breves o posteriores a ese límite conservan las mediciones aunque les falte la imagen de fondo.

## Documentos y pruebas

- [Análisis de la disposición y la simplicidad previo al mapa interactivo, puntos 6 y 7](docs/PokerIA_Puntos_6_y_7.pdf)
- [Evaluación de la interfaz, puntos 1 a 4](docs/Evaluacion.md)
- [Árbol textual con los 29 planes del informe](docs/HTA.md)
- `npm.cmd run test:mirada` usa Chrome con una cámara virtual en un perfil aislado. Prueba WebGazer, calibración con entradas sintéticas, permisos, apagado de cámara, mapas, exportación e historial. Para Edge define `$env:BROWSER_CHANNEL='msedge'` en PowerShell. Verifica la precisión con participantes y cámaras físicas antes de interpretar resultados.
- `npm.cmd test` y los recorridos anteriores corresponden a otra versión de la interfaz y del evaluador de manos.
- `public/medicion.js` controla la sesión y la calibración. `public/sensor.js` gestiona WebGazer. `public/registro.js` registra acciones y capturas. `public/archivo.js` conserva las sesiones y `public/mapa-calor.js` genera el visor y las exportaciones.

## Instalación en otra laptop Windows x64

Usa Node.js 22.17 o posterior. Ejecuta `npm.cmd ci --omit=optional` en la carpeta del proyecto y después `npm.cmd start`. Si instalaste con `--ignore-scripts`, ejecuta también `npm.cmd run postinstall` antes de iniciar el servidor. Este paso copia WebGazer, MediaPipe, heatmap.js y html2canvas a `public/vendor/` desde las dependencias instaladas. El seguimiento funciona sin claves de IA.
