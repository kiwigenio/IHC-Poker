import { evaluarMano, compararManos, generarManoPorTipo, validarYEnriquecerBloques } from './poker.js';

const TIPOS_MANO = [
  { clave: 'escalera color', tipo: 'escalera', label: 'Escalera color' },
  { clave: 'full house', tipo: 'full', label: 'Full house' },
  { clave: 'full', tipo: 'full', label: 'Full house' },
  { clave: 'doble pareja', tipo: 'doble pareja', label: 'Doble pareja' },
  { clave: 'dos parejas', tipo: 'doble pareja', label: 'Doble pareja' },
  { clave: 'poker', tipo: 'poker', label: 'Póker' },
  { clave: 'póker', tipo: 'poker', label: 'Póker' },
  { clave: 'cuatro iguales', tipo: 'poker', label: 'Póker' },
  { clave: 'escalera', tipo: 'escalera', label: 'Escalera' },
  { clave: 'color', tipo: 'color', label: 'Color' },
  { clave: 'trio', tipo: 'trio', label: 'Trío' },
  { clave: 'trío', tipo: 'trio', label: 'Trío' },
  { clave: 'pareja', tipo: 'pareja', label: 'Pareja' },
  { clave: 'par', tipo: 'pareja', label: 'Pareja' },
];

let ultimoParPractica = -1;

function normalizar(texto) {
  return String(texto || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

function detectarManosMencionadas(tNorm) {
  const halladas = [];
  const usadas = new Set();
  for (const item of TIPOS_MANO) {
    const claveNorm = normalizar(item.clave);
    const re = new RegExp(`\\b${claveNorm}\\b`, 'i');
    if (re.test(tNorm) && !usadas.has(item.tipo)) {
      usadas.add(item.tipo);
      halladas.push(item);
    }
  }
  return halladas;
}

function respuestaConceptoInicial() {
  return {
    titulo: 'Objetivo y cartas',
    etiqueta: 'Concepto',
    resumenNodo: '5 cartas privadas y mejor mano',
    intencion: 'concepto',
    bloques: [
      {
        tipo: 'concepto',
        titulo: 'De qué trata Five Card Draw',
        texto:
          'Cada participante recibe cinco cartas privadas. A lo largo de una mano se realizan apuestas, un único cambio (descarte) de cartas y una apuesta final. Al terminar, gana quien tenga la mejor combinación o quien siga activo si los demás se retiran.',
        clave: 'Recibes 5 cartas → apuestas → cambias las que no te sirven → comparas manos.',
      },
      {
        tipo: 'escena',
        titulo: 'Tu punto de partida',
        subtitulo: '5 cartas boca abajo',
        cartas: ['A♠', 'K♥', 'Q♦', 'J♣', '10♠'],
        bocaAbajo: true,
        resaltarIndices: [],
        nota: 'Solo tú puedes ver tus cinco cartas. Nadie más las ve hasta el final si deciden mostrarlas.',
      },
    ],
    sugerencias: [
      '¿Cómo sé si tengo una pareja o un trío?',
      '¿Cómo funciona una ronda de apuestas?',
      'Explícame el descarte con un ejemplo',
    ],
  };
}

function respuestaComparacion(m1, m2) {
  const cartasA = generarManoPorTipo(m1.tipo);
  const cartasB = generarManoPorTipo(m2.tipo, cartasA);
  const { evalA, evalB, ganador } = compararManos(cartasA, cartasB);

  return {
    titulo: `${m1.label} vs. ${m2.label}`,
    etiqueta: 'Comparación',
    resumenNodo: `${m1.label} frente a ${m2.label}`,
    intencion: 'comparacion',
    bloques: [
      {
        tipo: 'concepto',
        titulo: `${m1.label} frente a ${m2.label}`,
        texto:
          'En póker, las combinaciones menos probables tienen mayor valor. Las cartas resaltadas en verde son las que realmente forman la combinación y deciden el resultado.',
        clave: 'Primero importa el tipo de combinación; solo si empatan se comparan los valores.',
      },
      {
        tipo: 'comparacion',
        titulo: 'Contraste directo',
        izquierda: {
          etiqueta: evalA.nombre,
          cartas: cartasA,
          resaltarIndices: evalA.indicesClave,
        },
        derecha: {
          etiqueta: evalB.nombre,
          cartas: cartasB,
          resaltarIndices: evalB.indicesClave,
        },
        ganador,
      },
    ],
    sugerencias: [
      'Dame otro ejemplo distinto',
      '¿Qué pasa si hay empate?',
      'Ponme a prueba comparando dos manos',
    ],
  };
}

function respuestaUnaMano(m) {
  const cartas = generarManoPorTipo(m.tipo);
  const ev = evaluarMano(cartas);
  const explicaciones = {
    pareja: 'Dos cartas comparten el mismo valor. Las otras tres acompañan y solo sirven para desempatar si otra persona también tiene pareja.',
    'doble pareja': 'Dos pares de valores distintos en la misma mano. Si ambos tienen doble pareja, gana quien tenga el par más alto.',
    trio: 'Tres cartas del mismo valor. Es más fuerte que la doble pareja porque reunir tres iguales ocurre con mucha menos frecuencia.',
    escalera: 'Cinco cartas en orden consecutivo sin importar el palo (por ejemplo, 5-6-7-8-9).',
    color: 'Cinco cartas del mismo palo (todas picas, corazones, diamantes o tréboles), sin necesidad de estar en orden.',
    full: 'Combina un trío y una pareja en las mismas cinco cartas. Si empatan en full, decide el valor del trío.',
    poker: 'Cuatro cartas del mismo valor. Solo es superado por escalera color.',
  };

  return {
    titulo: m.label,
    etiqueta: 'Escena',
    resumenNodo: `Ejemplo de ${m.label.toLowerCase()}`,
    intencion: 'escena',
    bloques: [
      {
        tipo: 'concepto',
        titulo: `Cómo reconocer: ${m.label}`,
        texto: explicaciones[m.tipo] || 'Observa las cartas resaltadas: ellas forman la combinación.',
        clave: `Las cartas marcadas con ✓ son las que definen ${m.label.toLowerCase()}.`,
      },
      {
        tipo: 'escena',
        titulo: ev.nombre,
        subtitulo: 'Cartas clave resaltadas',
        cartas,
        bocaAbajo: false,
        resaltarIndices: ev.indicesClave,
        nota: 'Puedes pedir compararla con otra mano o cambiar el ejemplo cuando quieras.',
      },
    ],
    sugerencias: [
      `¿Qué le gana a ${m.label.toLowerCase()}?`,
      'Dame otro ejemplo',
      '¿Cómo funciona el descarte?',
    ],
  };
}

function respuestaApuestas() {
  return {
    titulo: 'Ronda de apuestas',
    etiqueta: 'Secuencia',
    resumenNodo: 'Pasar, apostar, igualar, subir y retirarse',
    intencion: 'secuencia',
    bloques: [
      {
        tipo: 'concepto',
        titulo: 'Qué se puede hacer en un turno',
        texto:
          'Durante una apuesta, cada participante responde a la cantidad actual en la mesa. Puedes avanzar paso a paso por la secuencia de abajo para ver qué significa cada decisión.',
        clave: 'Si nadie apostó aún, pasas o apuestas. Si ya apostaron, igualas, subes o te retiras.',
      },
      {
        tipo: 'secuencia',
        titulo: 'Recorrido paso a paso',
        pasos: [
          {
            actor: 'Turno 1 · Mateo',
            accion: 'Pasa',
            detalle: 'Nadie ha puesto fichas todavía. Pasar significa ceder el turno sin apostar.',
            fichas: 0,
            estado: 'normal',
          },
          {
            actor: 'Turno 2 · Ana',
            accion: 'Apuesta 1',
            detalle: 'Abre la ronda colocando 1 ficha. Ahora los demás deben cubrir al menos 1 ficha para seguir.',
            fichas: 1,
            estado: 'normal',
          },
          {
            actor: 'Turno 3 · Lucía',
            accion: 'Sube a 2',
            detalle: 'Aumenta la apuesta total a 2 fichas. Quien quiera continuar tendrá que igualar a 2.',
            fichas: 2,
            estado: 'activo',
          },
          {
            actor: 'Turno 4 · Mateo',
            accion: 'Se retira',
            detalle: 'Decide no cubrir la subida. Entrega sus cartas y queda fuera de esta mano.',
            fichas: 0,
            estado: 'fuera',
          },
          {
            actor: 'Turno 5 · Ana',
            accion: 'Iguala a 2',
            detalle: 'Como ya había puesto 1 ficha, añade 1 más para alcanzar las 2 fichas actuales. La ronda se cierra.',
            fichas: 2,
            estado: 'activo',
          },
        ],
        conclusion: 'La ronda termina cuando quienes siguen en juego aportaron la misma cantidad o solo queda una persona.',
      },
    ],
    sugerencias: [
      '¿Qué diferencia hay entre igualar y subir?',
      '¿Qué pasa si todos se retiran?',
      'Ponme a practicar un turno de apuesta',
    ],
  };
}

function respuestaIgualarVsSubir() {
  return {
    titulo: 'Igualar vs. Subir',
    etiqueta: 'Comparación',
    resumenNodo: 'Cubrir la apuesta frente a aumentarla',
    intencion: 'comparacion',
    bloques: [
      {
        tipo: 'concepto',
        titulo: 'Diferencia entre igualar y subir',
        texto:
          'Ambas acciones te mantienen dentro de la mano, pero cambian el costo para los demás: igualar solo empata la apuesta actual; subir obliga al resto a pagar más si quieren continuar.',
        clave: 'Igualar = seguir al precio actual. Subir = aumentar el precio.',
      },
      {
        tipo: 'secuencia',
        titulo: 'Ejemplo con una apuesta previa de 2 fichas',
        pasos: [
          {
            actor: 'Opción A · Igualar',
            accion: 'Pones 2 fichas',
            detalle: 'Alcanzas exactamente lo que apostó el turno anterior y cierras tu parte sin presionar al resto.',
            fichas: 2,
            estado: 'normal',
          },
          {
            actor: 'Opción B · Subir',
            accion: 'Pones 4 fichas',
            detalle: 'Cubres las 2 actuales y agregas 2 más. Los demás deben igualar a 4, subir otra vez o retirarse.',
            fichas: 4,
            estado: 'activo',
          },
        ],
        conclusion: 'Si no quieres pagar ninguna cantidad, la tercera opción disponible es retirarse.',
      },
    ],
    sugerencias: [
      '¿Cómo funciona una ronda completa?',
      '¿Qué pasa en el descarte?',
      'Quiero practicar una decisión',
    ],
  };
}

function respuestaDescarte() {
  const antes = ['K♣', 'K♦', '9♠', '7♥', '4♣'];
  const despues = ['K♣', 'K♦', 'K♥', '9♦', '4♠'];
  return {
    titulo: 'El descarte',
    etiqueta: 'Comparación',
    resumenNodo: 'Cambiar cartas para mejorar la mano',
    intencion: 'comparacion',
    bloques: [
      {
        tipo: 'concepto',
        titulo: 'Cómo funciona el cambio de cartas',
        texto:
          'Después de la primera ronda de apuestas, cada jugador activo puede descartar entre 0 y 5 cartas para recibir la misma cantidad desde el mazo. No es obligatorio cambiar.',
        clave: 'Sueles conservar lo que ya forma combinación y cambiar las cartas sueltas.',
      },
      {
        tipo: 'comparacion',
        titulo: 'Antes y después de cambiar 3 cartas',
        izquierda: {
          etiqueta: 'Antes · Pareja',
          cartas: antes,
          resaltarIndices: [0, 1],
          descartadasIndices: [2, 3, 4],
          nota: 'Conservas K♣ y K♦; descartas 9, 7 y 4.',
        },
        derecha: {
          etiqueta: 'Después · Trío',
          cartas: despues,
          resaltarIndices: [0, 1, 2],
          nuevasIndices: [2, 3, 4],
          nota: 'Llega K♥ y la mano mejora de pareja a trío.',
        },
        conclusion: 'El objetivo del descarte es aumentar las probabilidades de formar una mano más fuerte antes de la apuesta final.',
      },
    ],
    sugerencias: [
      '¿Puedo conservar las cinco cartas?',
      '¿Qué pasa si se retira alguien antes de mostrar?',
      'Ponme un caso para practicar',
    ],
  };
}

function respuestaRetirarse() {
  return {
    titulo: 'Qué pasa al retirarse',
    etiqueta: 'Concepto',
    resumenNodo: 'Ganar sin mostrar las cartas',
    intencion: 'concepto',
    bloques: [
      {
        tipo: 'concepto',
        titulo: 'Retirarse cambia cómo se decide el ganador',
        texto:
          'Al retirarte entregas tus cartas y pierdes lo que ya habías apostado en esa mano, pero no arriesgas más fichas. Si todos los demás se retiran y solo queda una persona activa, esa persona gana automáticamente sin mostrar sus cartas.',
        clave: 'No siempre gana la mejor mano: también gana quien permanece en juego.',
      },
      {
        tipo: 'secuencia',
        titulo: 'Dos formas de terminar una mano',
        pasos: [
          {
            actor: 'Final 1 · Por retiro',
            accion: 'Queda 1 persona',
            detalle: 'Nadie tiene que mostrar cartas. La única persona activa se lleva las fichas.',
            fichas: 0,
            estado: 'activo',
          },
          {
            actor: 'Final 2 · Al mostrar',
            accion: 'Quedan 2 o más',
            detalle: 'Todos los activos enseñan sus 5 cartas y gana la combinación de mayor rango.',
            fichas: 0,
            estado: 'normal',
          },
        ],
        conclusion: 'Por eso las apuestas importan tanto como el valor real de las cartas.',
      },
    ],
    sugerencias: [
      'Compárame trío y doble pareja',
      '¿Cómo funciona el descarte?',
      'Ponme a prueba con una mano',
    ],
  };
}

function respuestaEmpate() {
  return {
    titulo: 'Cómo se desempata',
    etiqueta: 'Comparación',
    resumenNodo: 'Carta acompañante (kicker)',
    intencion: 'comparacion',
    bloques: [
      {
        tipo: 'concepto',
        titulo: 'Cuando ambas manos tienen la misma combinación',
        texto:
          'Primero se compara el valor principal de la combinación (por ejemplo, pareja de reyes gana a pareja de reinas). Si también coinciden en ese valor, decide la carta suelta más alta.',
        clave: 'El desempate va de la carta más importante hacia la más baja.',
      },
      {
        tipo: 'comparacion',
        titulo: 'Misma pareja, distinta carta alta',
        izquierda: {
          etiqueta: 'Pareja de K con A',
          cartas: ['K♣', 'K♦', 'A♠', '7♥', '4♣'],
          resaltarIndices: [0, 1, 2],
        },
        derecha: {
          etiqueta: 'Pareja de K con Q',
          cartas: ['K♥', 'K♠', 'Q♦', '9♣', '3♠'],
          resaltarIndices: [0, 1, 2],
        },
      },
    ],
    sugerencias: [
      'Dame otro ejemplo de comparación',
      '¿Qué pasa en el descarte?',
      'Quiero practicar comparando manos',
    ],
  };
}

function respuestaPractica() {
  const pares = [
    ['pareja', 'trio'],
    ['doble pareja', 'trio'],
    ['escalera', 'color'],
    ['color', 'full'],
    ['pareja', 'doble pareja'],
    ['trio', 'escalera'],
    ['full', 'poker'],
  ];
  let idxPar = Math.floor(Math.random() * pares.length);
  if (pares.length > 1 && idxPar === ultimoParPractica) {
    idxPar = (idxPar + 1 + Math.floor(Math.random() * (pares.length - 1))) % pares.length;
  }
  ultimoParPractica = idxPar;

  const [t1, t2] = pares[idxPar];
  const cartasA = generarManoPorTipo(t1);
  const cartasB = generarManoPorTipo(t2, cartasA);
  const { ganador, evalA, evalB } = compararManos(cartasA, cartasB);

  const invertir = Math.random() > 0.5;
  const izq = invertir ? cartasB : cartasA;
  const der = invertir ? cartasA : cartasB;
  const evalIzq = invertir ? evalB : evalA;
  const evalDer = invertir ? evalA : evalB;
  const indiceCorrecto = ganador === 'A' ? (invertir ? 1 : 0) : (invertir ? 0 : 1);

  return {
    titulo: `Práctica: ${evalIzq.nombre} vs. ${evalDer.nombre}`,
    etiqueta: 'Práctica',
    resumenNodo: 'Elige la mano ganadora',
    intencion: 'practica',
    bloques: [
      {
        tipo: 'practica',
        titulo: 'Comprobación bajo demanda',
        pregunta: 'Si ambas personas siguen en juego y muestran sus cartas, ¿qué mano gana?',
        cartasA: izq,
        cartasB: der,
        labelA: 'Mano A',
        labelB: 'Mano B',
        opciones: ['Gana Mano A', 'Gana Mano B'],
        indiceCorrecto,
        explicacion:
          indiceCorrecto === 0
            ? `Mano A forma ${evalIzq.nombre}, que supera a Mano B (${evalDer.nombre}).`
            : `Mano B forma ${evalDer.nombre}, que supera a Mano A (${evalIzq.nombre}).`,
      },
    ],
    sugerencias: [
      'Dame otro caso de práctica',
      'Explícame por qué gana esa mano',
      'Volver a aprender el descarte',
    ],
  };
}

export function interpretarLocal(mensaje, nodoActivo) {
  const t = normalizar(mensaje);

  // Otro ejemplo / variación sobre el nodo activo (antes que practica para que "otro caso de practica" mute el nodo)
  if (/(otro ejemplo|otro caso|otra pregunta|otro reto|otra vez|distinto|nuevo ejemplo|otra practica)/.test(t) && nodoActivo) {
    if (nodoActivo.intencion === 'practica') {
      return validarYEnriquecerBloques({ ...respuestaPractica(), accionNodo: 'actualizar' });
    }
    if (nodoActivo.intencion === 'comparacion') {
      const halladas = detectarManosMencionadas(normalizar(nodoActivo.titulo));
      if (halladas.length >= 2) {
        return validarYEnriquecerBloques({ ...respuestaComparacion(halladas[0], halladas[1]), accionNodo: 'actualizar' });
      }
      return validarYEnriquecerBloques({
        ...respuestaComparacion({ tipo: 'trio', label: 'Trío' }, { tipo: 'doble pareja', label: 'Doble pareja' }),
        accionNodo: 'actualizar',
      });
    }
    if (nodoActivo.intencion === 'escena') {
      const halladas = detectarManosMencionadas(normalizar(nodoActivo.titulo));
      if (halladas.length >= 1) {
        return validarYEnriquecerBloques({ ...respuestaUnaMano(halladas[0]), accionNodo: 'actualizar' });
      }
    }
  }

  // Práctica explícita
  if (/(practic|prueba|reto|evalua|test|ejercicio|quiz)/.test(t)) {
    return validarYEnriquecerBloques(respuestaPractica());
  }

  // Empate / kicker
  if (/(empate|desempat|kicker|misma pareja|iguales)/.test(t)) {
    return validarYEnriquecerBloques(respuestaEmpate());
  }

  // Retirarse / fold
  if (/(retir|fold|abandon|sin mostrar)/.test(t)) {
    return validarYEnriquecerBloques(respuestaRetirarse());
  }

  // Igualar vs subir
  if (/igual/.test(t) && /sub/.test(t)) {
    return validarYEnriquecerBloques(respuestaIgualarVsSubir());
  }

  // Descarte / cambio
  if (/(descart|cambi|conservar|quedarme|draw)/.test(t)) {
    return validarYEnriquecerBloques(respuestaDescarte());
  }

  // Apuestas / turnos
  if (/(apuest|turno|ronda|pasar|igualar|subir|ficha)/.test(t)) {
    return validarYEnriquecerBloques(respuestaApuestas());
  }

  // Manos mencionadas
  const manos = detectarManosMencionadas(t);
  if (manos.length >= 2) {
    return validarYEnriquecerBloques(respuestaComparacion(manos[0], manos[1]));
  }
  if (manos.length === 1) {
    if (/(que le gana|supera)/.test(t)) {
      const orden = ['pareja', 'doble pareja', 'trio', 'escalera', 'color', 'full', 'poker'];
      const idx = orden.indexOf(manos[0].tipo);
      const superiorTipo = orden[Math.min(idx + 1, orden.length - 1)];
      const superiorLabel = TIPOS_MANO.find((x) => x.tipo === superiorTipo)?.label || 'Escalera';
      return validarYEnriquecerBloques(respuestaComparacion(manos[0], { tipo: superiorTipo, label: superiorLabel }));
    }
    return validarYEnriquecerBloques(respuestaUnaMano(manos[0]));
  }

  // Inicio / explicación general
  if (/(nunca|cero|basico|empez|que es|de que trata|objetivo|reparto|como se juega)/.test(t)) {
    return validarYEnriquecerBloques(respuestaConceptoInicial());
  }

  // Respuesta abierta pero útil para mantener el flujo
  return validarYEnriquecerBloques({
    titulo: 'Explorar Five Card Draw',
    etiqueta: 'Concepto',
    resumenNodo: 'Punto de partida en la mesa',
    intencion: 'concepto',
    bloques: [
      {
        tipo: 'concepto',
        titulo: `Sobre: "${mensaje.trim()}"`,
        texto:
          'Puedes explorar cualquier parte de Five Card Draw en el orden que prefieras: comparar dos manos (ej. «trío vs. doble pareja»), entender las apuestas o el descarte, o pedir una práctica cuando te sientas listo.',
        clave: 'No hay un orden obligatorio: escribe exactamente lo que te da curiosidad ahora.',
      },
      {
        tipo: 'escena',
        titulo: 'Ejemplo rápido de mano',
        subtitulo: 'Carta clave resaltada',
        cartas: generarManoPorTipo('pareja'),
        bocaAbajo: false,
        resaltarIndices: [],
        nota: 'Usa las sugerencias de abajo o escribe una pregunta propia.',
      },
    ],
    sugerencias: [
      'Nunca he jugado, empieza por lo básico',
      '¿Qué diferencia hay entre trío y doble pareja?',
      'Explícame cómo funciona una ronda de apuestas',
    ],
  });
}

export async function interpretarEntrada({ mensaje, nodoActivo, historial }) {
  let motivoFallback = null;
  try {
    const res = await fetch('/api/interpretar', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mensaje,
        nodoActivo: nodoActivo
          ? { titulo: nodoActivo.titulo, resumenNodo: nodoActivo.resumenNodo, intencion: nodoActivo.intencion }
          : null,
        historial: historial.map((n) => ({ titulo: n.titulo })),
      }),
    });
    if (res.ok) {
      const json = await res.json();
      if (json.ok && json.data && Array.isArray(json.data.bloques)) {
        return {
          proveedor: json.proveedor,
          motivoFallback: null,
          data: validarYEnriquecerBloques(json.data),
        };
      }
      motivoFallback = json.reason || 'fallback';
    } else {
      motivoFallback = `HTTP ${res.status}`;
    }
  } catch (err) {
    motivoFallback = err?.message || 'sin_conexion';
  }

  return {
    proveedor: 'local',
    motivoFallback,
    data: interpretarLocal(mensaje, nodoActivo),
  };
}
