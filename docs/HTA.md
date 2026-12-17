# Análisis jerárquico de tareas de PokerIA

Transcripción del informe del equipo. Se recuperó el número de la tarea 1 de la lista de Word y se unieron los renglones partidos. La adaptación a los controles del prototipo se detalla en [Evaluación](Evaluacion.md).


## 0. Aprender a jugar al póker Five Card Draw.


## 1. Aprender los fundamentos básicos del Five Card Draw

- **1.1** Comprender cómo se desarrolla una mano completa.
    - **1.1.1** Consultar el desarrollo de una mano completa mediante ejemplos explicados.
        - **1.1.1.1** Pedir una explicación a una persona con experiencia en el juego.
        - **1.1.1.2** Observar videos explicativos sobre el flujo de una partida.
        - **1.1.1.3** Revisar guías visuales o páginas web introductorias sobre las reglas básicas.
    - **1.1.2** Contar las cartas cerradas del reparto inicial de cada jugador.
    - **1.1.3** Seguir la primera ronda de turnos:
        - **1.1.3.1** Señalar al jugador en turno.
        - **1.1.3.2** Reconocer la acción del jugador observado.
            - **1.1.3.2.1** Nombrar el pase cuando el jugador cede su turno sin una apuesta pendiente.
            - **1.1.3.2.2** Nombrar la apuesta cuando el jugador abre la ronda de apuestas.
            - **1.1.3.2.3** Nombrar la igualación cuando el jugador cubre la apuesta vigente.
            - **1.1.3.2.4** Nombrar la subida cuando el jugador aumenta la apuesta vigente.
            - **1.1.3.2.5** Nombrar el retiro cuando el jugador abandona la mano.
        - **1.1.3.3** Indicar en qué momento termina la ronda.
    - **1.1.4** Reconocer lo que ocurre durante el descarte.
        - **1.1.4.1** Señalar qué jugadores conservan sus cinco cartas.
        - **1.1.4.2** Contar las cartas que descarta cada jugador que realiza un cambio.
        - **1.1.4.3** Cotejar la cantidad de reemplazos con la cantidad descartada por cada jugador.
    - **1.1.5** Seguir los turnos de la segunda ronda posterior al descarte
    - **1.1.6** Explicar cómo termina la mano.
        - **1.1.6.1** Señalar como ganador al único jugador que queda activo.
        - **1.1.6.2** Interpretar el cierre con manos reveladas.
            - **1.1.6.2.1** Señalar las manos que se revelan en el ejemplo.
            - **1.1.6.2.2** Comparar las manos reveladas mediante el procedimiento.
                - **1.1.6.2.2.1** Señalar las manos que se muestran.
                - **1.1.6.2.2.2** Señalar la mano ganadora si una supera a las demás.
                - **1.1.6.2.2.3** Indicar que hay empate si las mejores manos tienen el mismo valor.
        - **1.1.6.3** Explicar el motivo del resultado observado.
- **1.2** Determinar el valor de las manos.
    - **1.2.1** Leer el valor de cada carta.
    - **1.2.2** Nombrar el palo de cada carta a partir de su símbolo.
    - **1.2.3** Clasificar una mano.
        - **1.2.3.1** Buscar cartas del mismo valor.
        - **1.2.3.2** Comprobar si los valores son consecutivos cuando se evalúa una escalera.
        - **1.2.3.3** Comprobar si las cartas son del mismo palo cuando se evalúa un color.
        - **1.2.3.4** Seleccionar la jugada de mayor rango según la clasificación de manos.
        - **1.2.3.5** Señalar las cartas que forman la jugada seleccionada.
        - **1.2.3.6** Nombrar la jugada seleccionada.
    - **1.2.4** Comparar dos manos.
        - **1.2.4.1** Nombrar el tipo de jugada de cada mano.
        - **1.2.4.2** Consultar la jerarquía si las jugadas son de distinto tipo.
        - **1.2.4.3** Resolver el desempate si las jugadas son del mismo tipo.
            - **1.2.4.3.1** Consultar el criterio de desempate de la jugada.
            - **1.2.4.3.2** Cotejar los valores principales de las dos manos.
            - **1.2.4.3.3** Cotejar las cartas adicionales de desempate cuando los valores principales coincidan, si corresponde.
        - **1.2.4.4** Señalar la mano de mayor valor.
        - **1.2.4.5** Indicar el empate cuando ambas manos tengan el mismo valor.
- **1.3** Explicar una decisión de descarte observada.
    - **1.3.1** Nombrar la jugada inicial del participante.
    - **1.3.2** Reconstruir la decisión observada.
        - **1.3.2.1** Indicar cuándo el participante conservó la mano completa.
        - **1.3.2.2** Ver las cartas que conservó cuando realizó un cambio.
        - **1.3.2.3** Ver las cartas que descartó cuando realizó un cambio.
    - **1.3.3** Formular una alternativa válida para ese turno de descarte.
        - **1.3.3.1** Ver las cartas que conservaría en la alternativa.
        - **1.3.3.2** Ver las cartas que descarta en la alternativa.
    - **1.3.4** Comparar la decisión observada con la alternativa.
        - **1.3.4.1** Indicar qué se conservaría con cada opción.
        - **1.3.4.2** Expresar qué se intentaría mejorar con cada opción.
    - **1.3.5** Cotejar la explicación propia con la referencia consultada.

## 2. Practicar jugadas de Five Card Draw

- **2.1** Analizar la situación de la ronda
    - **2.1.1** Revisar el contexto actual de la ronda
    - **2.1.2** Reconocer las acciones previas de los oponentes.
        - **2.1.2.1** Nombrar la acción de ronda observada de cada oponente.
        - **2.1.2.2** Contar las cartas descartadas por cada oponente.
    - **2.1.3** Examinar las cinco cartas propias
        - **2.1.3.1** Nombrar la jugada de la mano propia
        - **2.1.3.2** Ver las cartas de la combinación
        - **2.1.3.3** Ver las cartas que podría cambiar sin perder la combinación.
    - **2.1.4** Nombrar la fase del turno actual
- **2.2** Evaluar la proxima jugada
    - **2.2.1** Plantear opciones válidas de jugada
        - **2.2.1.1** Decidir la conservación de la combinación formada
        - **2.2.1.2** Decidir la búsqueda de escalera
        - **2.2.1.3** Decidir la búsqueda de color
        - **2.2.1.4** Decidir la conservación de la carta más alta
        - **2.2.1.5** Decidir el retiro de la ronda
    - **2.2.2** Comparar el potencial de mejora de cada opción
        - **2.2.2.1** Cotejar las cartas que mantendría con cada opción de descarte.
        - **2.2.2.2** Contrastar la mejora que buscaría con cada opción de descarte.
        - **2.2.2.3** Cotejar el aporte de fichas de cada acción de apuesta.
        - **2.2.2.4** Contrastar el efecto de cada acción sobre su participación en la mano.
    - **2.2.3** Solicitar orientación sobre la jugada
    - **2.2.4** Seleccionar la opción de jugada
    - **2.2.5** Justificar la elección realizada
- **2.3** Ejecutar la decisión del turno
    - **2.3.1** Evaluar la acción de la primera ronda
        - **2.3.1.1** Pasar el turno
        - **2.3.1.2** Apostar en la ronda
        - **2.3.1.3** Igualar la apuesta
        - **2.3.1.4** Subir la apuesta
        - **2.3.1.5** Retirarse de la mano
    - **2.3.2** Evaluar la fase de descarte
        - **2.3.2.1** Conservar las cinco cartas
        - **2.3.2.2** Descartar las cartas seleccionadas
        - **2.3.2.3** Recibir las cartas de reemplazo
    - **2.3.3** Reevaluar la mano posterior al descarte
    - **2.3.4** Ejecutar la acción de la ronda final
- **2.4** Evaluar el resultado de la jugada
    - **2.4.1** Nombrar la combinación final obtenida
    - **2.4.2** Cotejar la mano final con la mano inicial
    - **2.4.3** Leer la retroalimentación de la jugada
    - **2.4.4** Contrastar la justificación con la información disponible antes del turno.
    - **2.4.5** Mencionar una decisión que repetiría en una mano similar.
    - **2.4.6** Indicar un cambio concreto para una mano similar.

# Planes de ejecución

### Plan 0. Aprender a jugar al póker Five Card Draw.

Realizar 1 y después 2. Si surge una duda durante la práctica, volver a la subtarea de 1 que la resuelve. Retomar 2 desde la decisión pendiente.

## Tarea 1. Aprender los fundamentos básicos del Five Card Draw

### Plan 1. Aprender los fundamentos básicos del Five Card Draw.

Realizar 1.1, 1.2 y 1.3 en ese orden.

### Plan 1.1. Comprender cómo se desarrolla una mano completa.

Realizar 1.1.1, 1.1.2 y 1.1.3 en ese orden.

Si la mano continúa, realizar 1.1.4 y luego 1.1.5. Para seguir la segunda ronda, reutilizar el procedimiento de 1.1.3.

Cuando termine la mano, realizar 1.1.6.

### Plan 1.1.1. Consultar el desarrollo de una mano completa mediante ejemplos explicados.

Elegir una fuente disponible entre 1.1.1.1, 1.1.1.2 y 1.1.1.3. Consultar otra fuente si el ejemplo elegido deja una duda sobre cómo se desarrolla la mano.

### Plan 1.1.3. Seguir la primera ronda de turnos.

Para cada turno que muestra el ejemplo, realizar 1.1.3.1 y luego 1.1.3.2. Finalizar al identificar el cierre de la ronda en 1.1.3.3.

### Plan 1.1.3.2. Reconocer la acción del jugador observado.

Aplicar la subtarea que corresponde a la acción mostrada. Realizar 1.1.3.2.1 para un pase, 1.1.3.2.2 para una apuesta, 1.1.3.2.3 para una igualación, 1.1.3.2.4 para una subida o 1.1.3.2.5 para un retiro.

### Plan 1.1.4. Reconocer lo que ocurre durante el descarte.

Realizar 1.1.4.1 para quienes mantienen su mano. Para cada jugador que descarta, realizar 1.1.4.2 y después 1.1.4.3 cuando el ejemplo permita observar el cambio.

### Plan 1.1.6. Explicar cómo termina la mano.

Si queda un solo jugador activo, realizar 1.1.6.1. Si el resultado se determina con varias manos reveladas, realizar 1.1.6.2.

En ambos casos, finalizar con 1.1.6.3.

### Plan 1.1.6.2. Interpretar el cierre con manos reveladas.

Realizar 1.1.6.2.1 para ubicar las manos reveladas en el ejemplo.

Continuar con 1.1.6.2.2 para determinar el resultado.

### Plan 1.1.6.2.2. Comparar las manos reveladas mediante el procedimiento.

Realizar 1.1.6.2.2.1. Comparar las manos mostradas mediante 1.2.4. Si hay más de dos, comparar cada mano adicional con la mejor hasta ese momento y llevar registro de los empates en el mayor valor.

Realizar 1.1.6.2.2.2 si una sola mano tiene el mayor valor. Realizar 1.1.6.2.2.3 si varias comparten ese valor.

### Plan 1.2. Determinar el valor de las manos.

Realizar 1.2.1 y 1.2.2 para obtener los datos de las cartas. Clasificar cada mano mediante 1.2.3. Si el ejercicio presenta dos manos, compararlas mediante 1.2.4.

### Plan 1.2.3. Clasificar una mano.

Aplicar las comprobaciones de 1.2.3.1 a 1.2.3.3.

Realizar 1.2.3.4 y después 1.2.3.5. Terminar con 1.2.3.6. Aplicar la categoría de carta alta cuando corresponda.

### Plan 1.2.4. Comparar dos manos.

Realizar 1.2.4.1. Si las jugadas son de distinto tipo, realizar 1.2.4.2. Si son del mismo tipo, realizar 1.2.4.3. Según la comparación, señalar la mano superior con 1.2.4.4 o indicar el empate con 1.2.4.5.

### Plan 1.2.4.3. Resolver el desempate si las jugadas son del mismo tipo.

Realizar 1.2.4.3.1 y después 1.2.4.3.2. Si los valores principales coinciden, realizar 1.2.4.3.3 únicamente cuando el criterio de la jugada contemple cartas adicionales.

### Plan 1.3. Explicar una decisión de descarte observada.

Realizar 1.3.1, 1.3.2, 1.3.3 y 1.3.4 en ese orden. Si la fuente explica el motivo de la decisión observada, realizar 1.3.5.

### Plan 1.3.2. Reconstruir la decisión observada.

Si el jugador mantuvo sus cinco cartas, realizar 1.3.2.1. Si realizó un descarte, realizar 1.3.2.2 y 1.3.2.3 a partir de lo que se muestra.

### Plan 1.3.3. Formular una alternativa válida para ese turno de descarte.

Formular una opción distinta de la observada que esté permitida en ese turno.

Realizar 1.3.3.1. Si la opción implica cambiar cartas, realizar 1.3.3.2.

### Plan 1.3.4. Comparar la decisión observada con la alternativa.

Realizar 1.3.4.1 y 1.3.4.2 para cada opción.

## Tarea 2. Practicar jugadas de Five Card Draw

### Plan 2. Practicar jugadas de Five Card Draw.

En cada turno propio, realizar 2.1, 2.2 y 2.3. Si la mano continúa y vuelve a corresponderle actuar, repetir el ciclo. Si la mano termina o el aprendiz se retira, realizar 2.4 con la información disponible.

### Plan 2.1. Analizar la situación de la ronda.

Realizar 2.1.1 y 2.1.4 para ubicar el turno. Realizar 2.1.2 cuando haya acciones previas observables. Después, realizar 2.1.3.

### Plan 2.1.2. Reconocer las acciones previas de los oponentes.

Si el ejemplo muestra una acción previa de apuesta, realizar 2.1.2.1. Si está disponible el número de cartas que cambió otro jugador, realizar 2.1.2.2. Aplicar las dos subtareas cuando se conozcan ambos datos.

### Plan 2.1.3. Examinar las cinco cartas propias.

Realizar 2.1.3.1. Si hay una combinación formada, realizar 2.1.3.2.

Realizar 2.1.3.3 cuando se evalúe un descarte que pueda conservar la combinación.

### Plan 2.2. Evaluar la proxima jugada.

Realizar 2.2.1. Si hay varias opciones, compararlas en 2.2.2. Si queda una duda, realizar 2.2.3 y revisar las opciones antes de continuar. Realizar 2.2.4. En la práctica guiada, justificar la elección en 2.2.5 antes de ejecutarla.

### Plan 2.2.1. Plantear opciones válidas de jugada.

En el descarte, considerar 2.2.1.1 si se puede mantener la combinación formada. Considerar 2.2.1.2 y 2.2.1.3 si las cartas permiten buscar una escalera o un color, respectivamente. Usar 2.2.1.4 cuando proceda conservar la carta más alta. Incluir la opción de conservar las cinco cartas de 2.3.2.1 si está disponible.

En una ronda de apuestas, considerar 2.2.1.5 si el retiro está disponible. Para las demás opciones de esa ronda, consultar las acciones permitidas de 2.3.1.

Llevar a 2.2.2 las opciones válidas para ese turno cuando haya más de una.

### Plan 2.2.2. Comparar el potencial de mejora de cada opción.

Si se comparan opciones de descarte, realizar 2.2.2.1 y después 2.2.2.2.

Si se comparan opciones de apuestas, realizar 2.2.2.3 y después 2.2.2.4.

### Plan 2.3. Ejecutar la decisión del turno.

En la primera ronda de apuestas, realizar 2.3.1.

En el descarte, realizar 2.3.2. Si se reciben reemplazos, realizar 2.3.3 mediante 1.2.3.

En la ronda final, realizar 2.3.4 con la acción de apuesta elegida según las alternativas de 2.3.1. Si la mano termina o el aprendiz se retira, pasar a 2.4.

### Plan 2.3.1. Evaluar la acción de la primera ronda.

Ejecutar solo la acción elegida. Realizar 2.3.1.1 si pasa, 2.3.1.2 si apuesta, 2.3.1.3 si iguala, 2.3.1.4 si sube o 2.3.1.5 si se retira.

### Plan 2.3.2. Evaluar la fase de descarte.

Si decidió conservar la mano, realizar 2.3.2.1. Si decidió cambiar cartas, realizar 2.3.2.2 y esperar los reemplazos para realizar 2.3.2.3.

### Plan 2.4. Evaluar el resultado de la jugada.

Si hay una mano final disponible, realizar 2.4.1 y luego 2.4.2. Si hay retroalimentación, realizar 2.4.3.

Realizar 2.4.4 con la información disponible antes del turno. Finalizar con 2.4.5 y 2.4.6.
