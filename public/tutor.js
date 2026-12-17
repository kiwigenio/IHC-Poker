import {
  evaluarMano,
  compararManos,
  generarManoPorTipo,
  validarYEnriquecerBloques,
} from './poker.js';

const TIPOS_MANO = [
  { clave: 'escalera real', tipo: 'escalera real', label: 'Escalera real' },
  { clave: 'escalera color', tipo: 'escalera color', label: 'Escalera color' },
  { clave: 'full house', tipo: 'full', label: 'Full house' },
  { clave: 'doble pareja', tipo: 'doble pareja', label: 'Doble pareja' },
  { clave: 'dos parejas', tipo: 'doble pareja', label: 'Doble pareja' },
  { clave: 'carta alta', tipo: 'carta alta', label: 'Carta alta' },
  { clave: 'cuatro iguales', tipo: 'poker', label: 'Póker' },
  { clave: 'poker', tipo: 'poker', label: 'Póker' },
  { clave: 'póker', tipo: 'poker', label: 'Póker' },
  { clave: 'full', tipo: 'full', label: 'Full house' },
  { clave: 'escalera', tipo: 'escalera', label: 'Escalera' },
  { clave: 'color', tipo: 'color', label: 'Color' },
  { clave: 'trio', tipo: 'trio', label: 'Trío' },
  { clave: 'trío', tipo: 'trio', label: 'Trío' },
  { clave: 'pareja', tipo: 'pareja', label: 'Pareja' },
  { clave: 'par', tipo: 'pareja', label: 'Pareja' },
];

const ORDEN_MANOS = [
  'carta alta',
  'pareja',
  'doble pareja',
  'trio',
  'escalera',
  'color',
  'full',
  'poker',
  'escalera color',
  'escalera real',
];

const EXPLICACIONES_MANO = {
  'carta alta':
    'No hay combinación formada. Si nadie tiene pareja o mejor, gana quien tenga la carta de mayor valor.',
  pareja:
    'Dos cartas comparten el mismo valor. Las otras tres acompañan y solo sirven para desempatar si otra persona también tiene pareja.',
  'doble pareja':
    'Dos pares de valores distintos en la misma mano. Si ambos tienen doble pareja, gana quien tenga el par más alto.',
  trio:
    'Tres cartas del mismo valor. Es más fuerte que la doble pareja porque reunir tres iguales ocurre con mucha menos frecuencia.',
  escalera:
    'Cinco cartas en orden consecutivo sin importar el palo (por ejemplo, 5-6-7-8-9). El As puede ir abajo (A-2-3-4-5) o arriba (10-J-Q-K-A).',
  color:
    'Cinco cartas del mismo palo (todas picas, corazones, diamantes o tréboles), sin necesidad de estar en orden.',
  full:
    'Combina un trío y una pareja en las mismas cinco cartas. Si empatan en full, decide el valor del trío.',
  poker:
    'Cuatro cartas del mismo valor. Solo es superado por escalera color o escalera real.',
  'escalera color':
    'Cinco cartas consecutivas y del mismo palo (por ejemplo, 5-6-7-8-9 de corazones). Solo la supera la escalera real.',
  'escalera real':
    'La mejor mano posible del póker: 10, J, Q, K y A todos del mismo palo.',
};

let ultimoParPractica = -1;

function normalizar(texto) {
  return String(texto || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

function extraerTextoEntreComillas(texto) {
  const m = String(texto || '').match(/[«"]([^»"]{2,90})[»"]/);
  return m ? m[1] : '';
}

function sincronizarCapas(data) {
  const bloques = Array.isArray(data?.bloques) ? data.bloques : [];
  return {
    ...data,
    capas: {
      teoria: bloques.some((b) => b?.tipo === 'concepto'),
      explorar: bloques.some((b) => b?.tipo === 'escena' || b?.tipo === 'comparacion' || b?.tipo === 'secuencia'),
      practica: bloques.some((b) => b?.tipo === 'practica'),
    },
  };
}

function validarSeguro(data) {
  const base = sincronizarCapas(data);
  const bloques = (base.bloques || []).map((b) => {
    const esVisualCartas = b?.tipo === 'escena' || b?.tipo === 'comparacion';
    const esPracticaCon5Cartas =
      b?.tipo === 'practica' &&
      Array.isArray(b.cartasA) &&
      b.cartasA.length === 5 &&
      Array.isArray(b.cartasB) &&
      b.cartasB.length === 5;
    if (!esVisualCartas && !esPracticaCon5Cartas) return b;
    try {
      const validado = validarYEnriquecerBloques({ ...base, bloques: [b] });
      return validado?.bloques?.[0] || b;
    } catch {
      return b;
    }
  });
  return sincronizarCapas({ ...base, bloques });
}

function pideSoloTexto(texto) {
  const t = normalizar(texto);
  return /(solo (?:en )?texto|en texto|sin cartas|sin visual|sin grafico|sin dibujos?|sin imagen|solo explicam|dime en palabras|en palabras)/.test(
    t
  );
}


function pideVisual(texto) {
  const t = normalizar(texto);
  return /(ejemplo visual|con cartas|muestram|ensenam|ver con|verlo|en la mesa|como se ve|paso a paso|con un ejemplo)/.test(t);
}

function detectarManosMencionadas(texto) {
  let restante = normalizar(texto);
  const encontradas = [];
  const usadas = new Set();

  for (const item of TIPOS_MANO) {
    const claveNorm = normalizar(item.clave);
    const re = new RegExp(`\\b${claveNorm}\\b`, 'i');
    const match = re.exec(restante);
    if (match) {
      if (!usadas.has(item.tipo)) {
        usadas.add(item.tipo);
        encontradas.push({ index: match.index, item });
      }
      restante =
        restante.slice(0, match.index) +
        ' '.repeat(match[0].length) +
        restante.slice(match.index + match[0].length);
    }
  }

  return encontradas.sort((a, b) => a.index - b.index).map((e) => e.item);
}

function detectarTemaEnTexto(texto) {
  const t = normalizar(texto);
  if (!t) return null;

  // Quitamos el nombre del juego para que "draw" no dispare falsamente "descarte"
  const tSinJuego = t
    .replace(/\b(?:five|5)\s*-?\s*card\s*-?\s*draw\b/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (
    /(historia|origen|donde viene|quien invento|cuando nacio|cuando se creo|por que se llama|siglo|texas hold|diferencia con texas|variante)/.test(
      t
    )
  ) {
    return { tipo: 'historia' };
  }

  if (
    /\bque es\s+(?:el\s+)?(?:five|5)\s*-?\s*card\s*-?\s*draw\b/.test(t) ||
    /(nunca he jugado|desde cero|de que trata|en que consiste|objetivo|como se juega|reglas generales|reglas basicas|reglas del juego|cuales son las reglas|que es el poker)/.test(
      tSinJuego
    )
  ) {
    return { tipo: 'concepto_inicial' };
  }

  if (/(farol|bluff|mentir|engana|fingir)/.test(tSinJuego)) {
    return { tipo: 'farol' };
  }
  if (/(pozo|bote|\bpot\b|\bante\b|\bciegas?\b|apuesta inicial)/.test(tSinJuego)) {
    return { tipo: 'pozo_ciegas' };
  }
  if (/(cuantos jugadores|cuantas personas|cuantas cartas|mazo|baraja|comodin|joker|comunitari)/.test(tSinJuego)) {
    return { tipo: 'jugadores_mazo' };
  }
  if (/(consejo|\btip\b|error comun|errores|recomiend|equivoc)/.test(tSinJuego)) {
    return { tipo: 'consejos' };
  }
  if (/(descart|cambi|conservar|quedarme|\bdraw\b|stand pat|ninguna carta)/.test(tSinJuego)) {
    return {
      tipo: 'descarte',
      standPat: /(conservar las cinco|quedarme con las 5|sin cambiar|stand pat|no cambiar ninguna)/.test(tSinJuego),
    };
  }
  if (/(empate|desempat|kicker|misma pareja|misma mano|misma jugada|manos iguales)/.test(tSinJuego)) {
    return { tipo: 'empate' };
  }
  if (/igual/.test(tSinJuego) && /sub/.test(tSinJuego)) {
    return { tipo: 'igualar_subir' };
  }
  if (/(retir|fold|abandon|sin mostrar)/.test(tSinJuego)) {
    return { tipo: 'retirarse' };
  }
  if (/(apuest|turno|ronda|pasar|igualar|subir|ficha)/.test(tSinJuego)) {
    return { tipo: 'apuestas' };
  }

  const manos = detectarManosMencionadas(tSinJuego);
  if (manos.length >= 2) {
    return { tipo: 'comparacion_manos', m1: manos[0], m2: manos[1] };
  }
  if (manos.length === 1) {
    return { tipo: 'una_mano', m: manos[0] };
  }

  return null;
}


function detectarTemaDeNodo(nodoActivo) {
  if (!nodoActivo) return { tipo: 'concepto_inicial' };
  const textoNodo = `${nodoActivo.titulo || ''} ${nodoActivo.resumenNodo || ''}`;
  const temaTitulo = detectarTemaEnTexto(textoNodo);
  if (temaTitulo) return temaTitulo;

  if (nodoActivo.intencion === 'practica') {
    const q = nodoActivo.bloques?.[0]?.pregunta || '';
    const temaQ = detectarTemaEnTexto(q);
    return temaQ || { tipo: 'practica' };
  }
  if (nodoActivo.intencion === 'secuencia') {
    return { tipo: 'apuestas' };
  }
  return { tipo: 'concepto_inicial' };
}

function labelPorTipo(tipo) {
  return TIPOS_MANO.find((x) => x.tipo === tipo)?.label || 'Escalera';
}

/* =========================================================
 * Respuestas de solo texto (teoría pura: CERO cartas)
 * ========================================================= */
function respuestaSoloTextoConcepto({ titulo, resumenNodo, subtitulo, texto, clave, sugerencias }) {
  return {
    titulo,
    etiqueta: 'Concepto',
    resumenNodo,
    intencion: 'concepto',
    bloques: [
      {
        tipo: 'concepto',
        titulo: subtitulo || titulo,
        texto,
        clave: clave || '',
      },
    ],
    sugerencias: sugerencias || [
      '¿Cómo funciona una ronda de apuestas?',
      '¿Cuándo conviene cambiar cartas en el descarte?',
      'Ponme un caso práctico',
    ],
  };
}

function respuestaConceptoInicial(simple = false, conVisual = false) {
  if (simple) {
    return respuestaSoloTextoConcepto({
      titulo: 'Qué es Five Card Draw',
      resumenNodo: 'Idea rápida en una línea',
      subtitulo: 'Five Card Draw en simple',
      texto:
        'Recibes 5 cartas que solo tú ves. Puedes apostar, cambiar una vez las cartas que no te sirvan y volver a apostar.\nAl final gana quien tenga la mejor combinación o quien quede solo si los demás se retiran.',
      clave: '5 cartas privadas → 1 cambio opcional → mejor mano o último jugador.',
      sugerencias: [
        'Muéstrame un ejemplo visual sobre esto',
        '¿Qué combinaciones existen?',
        'Ponme un caso práctico',
      ],
    });
  }

  if (conVisual) {
    return {
      titulo: 'Objetivo y fases',
      etiqueta: 'Secuencia',
      resumenNodo: 'Las 4 fases de una mano',
      intencion: 'secuencia',
      bloques: [
        {
          tipo: 'concepto',
          titulo: 'Cómo avanza una mano de inicio a fin',
          texto:
            'No hay cartas en el centro de la mesa: juegas únicamente con tus 5 cartas privadas en cuatro fases cortas.',
          clave: 'Reparto → Apuesta 1 → Descarte → Apuesta final.',
        },
        {
          tipo: 'secuencia',
          titulo: 'Fases de la ronda',
          pasos: [
            { actor: 'Fase 1 · Reparto', accion: '5 cartas', detalle: 'Cada persona recibe 5 cartas boca abajo.', fichas: 0, estado: 'normal' },
            { actor: 'Fase 2 · Apuesta 1', accion: 'Decides', detalle: 'Pasas, apuestas, igualas, subes o te retiras.', fichas: 1, estado: 'normal' },
            { actor: 'Fase 3 · Descarte', accion: '0 a 5 cartas', detalle: 'Cambias las cartas que no te sirven por otras nuevas del mazo.', fichas: 0, estado: 'activo' },
            { actor: 'Fase 4 · Final', accion: 'Se muestra', detalle: 'Tras la última apuesta, quienes siguen muestran sus manos.', fichas: 0, estado: 'activo' },
          ],
          conclusion: 'Si alguien apuesta y todos los demás se retiran, no hace falta mostrar cartas.',
        },
      ],
      sugerencias: [
        'Explícame el descarte con un ejemplo',
        'Compara trío con doble pareja',
        'Ponme un caso práctico',
      ],
    };
  }

  return respuestaSoloTextoConcepto({
    titulo: 'Qué es Five Card Draw',
    resumenNodo: 'Reglas básicas en texto claro',
    subtitulo: 'De qué trata Five Card Draw',
    texto:
      'Es la versión más directa del póker: cada jugador recibe cinco cartas privadas (sin cartas compartidas en la mesa).\nPrimero hay una ronda de apuestas, luego cada persona puede cambiar una sola vez entre 0 y 5 cartas (el descarte), y finalmente hay una segunda ronda de apuestas. Gana quien arme la mejor combinación o quien se quede como único jugador activo si los demás se retiran.',
    clave: 'Todo gira en torno a tus 5 cartas privadas y a una sola oportunidad de cambiarlas.',
    sugerencias: [
      'Muéstrame las 4 fases paso a paso',
      'Compara un trío con una doble pareja',
      '¿Cuándo conviene cambiar cartas en el descarte?',
    ],
  });
}

function respuestaHistoria(simple = false, conVisual = false) {
  if (conVisual) {
    return {
      titulo: 'Origen e historia',
      etiqueta: 'Secuencia',
      resumenNodo: 'De dónde nace el Five Card Draw',
      intencion: 'secuencia',
      bloques: [
        {
          tipo: 'secuencia',
          titulo: 'Evolución resumida de Five Card Draw',
          pasos: [
            { actor: 'Siglo XIX · EE. UU.', accion: '5 cartas', detalle: 'Surge a partir del póker clásico en los barcos del río Misisipi con cinco cartas privadas.', fichas: 0, estado: 'normal' },
            { actor: 'Regla del cambio', accion: 'Nace el «draw»', detalle: 'Se agrega la opción de descartar y pedir cartas nuevas, dando nombre a la variante.', fichas: 0, estado: 'activo' },
            { actor: 'Siglo XX', accion: 'El más popular', detalle: 'Durante décadas fue la versión más jugada en mesas caseras y películas clásicas.', fichas: 0, estado: 'normal' },
            { actor: 'Actualidad', accion: 'Base para aprender', detalle: 'Aunque Texas Hold’em domina los torneos, Five Card Draw sigue siendo ideal para empezar.', fichas: 0, estado: 'activo' },
          ],
          conclusion: 'Su gran ventaja frente a otras variantes es que solo necesitas entender tus propias 5 cartas.',
        },
      ],
      sugerencias: [
        '¿En qué se diferencia de Texas Hold’em?',
        'Nunca he jugado, ¿de qué trata?',
        'Ponme un caso práctico',
      ],
    };
  }

  return respuestaSoloTextoConcepto({
    titulo: 'Origen e historia',
    resumenNodo: 'Historia de Five Card Draw',
    subtitulo: 'De dónde viene Five Card Draw',
    texto: simple
      ? 'Nació en Estados Unidos en el siglo XIX como una forma más emocionante de jugar con 5 cartas: se añadió la opción de cambiar («draw») las que no servían. Fue el póker más popular en casa durante casi todo el siglo XX.'
      : 'Five Card Draw se consolidó en Estados Unidos durante el siglo XIX, evolucionando de las primeras partidas de póker de cinco cartas jugadas en el río Misisipi. Su gran aporte fue la regla del «draw» (pedir o cambiar cartas), que permitió mejorar una mano mala a mitad de la ronda.\nDurante gran parte del siglo XX fue la variante más jugada en reuniones familiares y en el cine. Hoy Texas Hold’em es más común en torneos televisados, pero Five Card Draw sigue siendo la mejor puerta de entrada porque no tiene cartas comunitarias.',
    clave: 'Se llama «Draw» precisamente por la acción de pedir cartas nuevas al descartar.',
    sugerencias: [
      '¿Cuántos jugadores y cartas se usan?',
      'Nunca he jugado, ¿de qué trata?',
      'Ponme un caso práctico',
    ],
  });
}

function respuestaFarol(simple = false, conVisual = false) {
  if (conVisual) {
    return {
      titulo: 'Qué es un farol',
      etiqueta: 'Secuencia',
      resumenNodo: 'Ejemplo de farol paso a paso',
      intencion: 'secuencia',
      bloques: [
        {
          tipo: 'secuencia',
          titulo: 'Ejemplo sencillo de un farol',
          pasos: [
            { actor: 'Descarte · Tú', accion: 'Cambias 0 cartas', detalle: 'Aunque solo tienes carta alta, no cambias nada para aparentar una mano muy fuerte.', fichas: 0, estado: 'activo' },
            { actor: 'Apuesta · Tú', accion: 'Apuestas 3', detalle: 'Haces una apuesta firme pese a no tener buena jugada.', fichas: 3, estado: 'activo' },
            { actor: 'Turno · Rival', accion: 'Se retira', detalle: 'El rival cree que tienes escalera o color y prefiere no arriesgar más fichas.', fichas: 0, estado: 'fuera' },
          ],
          conclusion: 'Ganas las fichas sin mostrar cartas, aunque es arriesgado si el rival decide igualar.',
        },
      ],
      sugerencias: [
        '¿Qué pasa cuando alguien se retira?',
        '¿Qué es el pozo?',
        'Ponme un caso práctico',
      ],
    };
  }

  return respuestaSoloTextoConcepto({
    titulo: 'Qué es un farol',
    resumenNodo: 'Aparentar una mano fuerte',
    subtitulo: 'El farol (bluff) explicado fácil',
    texto: simple
      ? 'Un farol es apostar con seguridad aunque tengas malas cartas para que los demás piensen que vas ganando y se retiren.'
      : 'Un farol (o bluff) consiste en apostar o subir como si tuvieras una combinación fuerte cuando en realidad tu mano es débil. El objetivo no es ganar al mostrar las cartas, sino convencer a los rivales de que se retiren antes del final.\nSi estás empezando, úsalo con poca frecuencia: si el rival decide igualar y llegar al final, tendrás que mostrar tus cartas y perderás las fichas apostadas.',
    clave: 'Un farol solo funciona si el otro jugador se retira.',
    sugerencias: [
      'Muéstrame un ejemplo paso a paso de un farol',
      '¿Qué pasa si todos se retiran?',
      'Ponme un caso práctico',
    ],
  });
}

function respuestaPozoCiegas(simple = false) {
  return respuestaSoloTextoConcepto({
    titulo: 'El pozo y la apuesta inicial',
    resumenNodo: 'Dónde se acumulan las fichas',
    subtitulo: 'Qué es el pozo y cómo empieza',
    texto: simple
      ? 'El pozo es el montón de fichas en el centro de la mesa. Antes de repartir cartas, todos suelen poner una ficha pequeña para empezar a jugar por algo.'
      : 'El pozo (o bote) es la suma de todas las fichas que los jugadores van poniendo durante la mano. Quien gana la ronda se lleva el pozo completo.\nEn Five Card Draw lo más común en partidas caseras es usar un «ante» (una apuesta inicial pequeña y obligatoria para todos antes de recibir cartas). Así siempre hay fichas en juego desde el principio.',
    clave: 'Todos aportan al pozo al apostar; al final se lo lleva una sola persona (salvo empate exacto).',
    sugerencias: [
      '¿Cómo funciona una ronda de apuestas?',
      '¿Qué pasa si hay empate?',
      'Ponme un caso práctico',
    ],
  });
}

function respuestaJugadoresMazo(simple = false) {
  return respuestaSoloTextoConcepto({
    titulo: 'Jugadores y baraja',
    resumenNodo: 'Mazo de 52 cartas y participantes',
    subtitulo: 'Cuántos juegan y qué mazo se usa',
    texto: simple
      ? 'Se usa una baraja inglesa normal de 52 cartas (sin comodines) y normalmente juegan entre 2 y 5 personas.'
      : 'Se juega con una baraja inglesa estándar de 52 cartas sin comodines, dividida en 4 palos (picas ♠, corazones ♥, diamantes ♦ y tréboles ♣).\nSuelen participar entre 2 y 5 o 6 jugadores. El límite importa porque si 6 personas cambian 4 o 5 cartas cada una, pueden agotarse las cartas del mazo (si ocurre, se barajan los descartes sin incluir los tuyos del turno actual).',
    clave: '52 cartas sin comodines, sin cartas en el centro y hasta unos 5–6 jugadores.',
    sugerencias: [
      'Nunca he jugado, ¿de qué trata?',
      '¿Cuándo conviene cambiar cartas en el descarte?',
      'Compara un trío con una doble pareja',
    ],
  });
}

function respuestaConsejos(simple = false) {
  return respuestaSoloTextoConcepto({
    titulo: 'Consejos para empezar',
    resumenNodo: 'Errores comunes al aprender',
    subtitulo: simple ? '3 reglas rápidas para empezar bien' : 'Consejos prácticos para tus primeras manos',
    texto: simple
      ? '1) Quédate con las cartas que ya forman pareja o mejor.\n2) Si no tienes nada, retírate si alguien apuesta fuerte.\n3) No intentes hacer faroles todo el tiempo.'
      : '1) Protege lo que ya tienes: si tienes pareja, casi siempre conserva la pareja y cambia las otras tres cartas.\n2) No persigas manos improbables cuando la apuesta es alta: retirarte a tiempo ahorra fichas para la siguiente mano.\n3) Observa cuántas cartas cambian los demás: cambiar 3 suele sugerir una pareja; cambiar 1 puede ser proyecto de color, escalera o doble pareja; cambiar 0 suele significar una mano fuerte (o un farol).',
    clave: 'Al empezar, el mayor progreso viene de saber cuándo retirarse y qué cartas conservar.',
    sugerencias: [
      '¿Cuándo conviene cambiar cartas en el descarte?',
      '¿Qué es un farol?',
      'Ponme un caso práctico',
    ],
  });
}

function respuestaRetirarse(simple = false, conVisual = false) {
  if (!conVisual) {
    return respuestaSoloTextoConcepto({
      titulo: 'Qué pasa al retirarse',
      resumenNodo: 'Ganar sin mostrar las cartas',
      subtitulo: simple ? 'Retirarse en simple' : 'Qué significa retirarse (fold)',
      texto: simple
        ? 'Al retirarte sales de la mano actual: pierdes solo lo que ya apostaste, pero no pones ni una ficha más. Si todos se retiran y queda una persona, esa gana sin enseñar sus cartas.'
        : 'Retirarse consiste en entregar tus cartas boca abajo y salir de la mano actual. Pierdes únicamente las fichas que ya habías puesto antes, pero evitas seguir arriesgando más.\nSi todos los rivales se retiran y solo queda una persona activa, esa persona gana el pozo automáticamente sin estar obligada a mostrar sus cartas.',
      clave: 'No siempre gana la mejor mano: también gana quien permanece solo en juego.',
      sugerencias: [
        'Muéstrame las dos formas de terminar una mano',
        '¿Cómo funciona una ronda de apuestas?',
        'Ponme un caso práctico',
      ],
    });
  }

  return {
    titulo: 'Qué pasa al retirarse',
    etiqueta: 'Secuencia',
    resumenNodo: 'Dos formas de terminar una mano',
    intencion: 'secuencia',
    bloques: [
      {
        tipo: 'secuencia',
        titulo: 'Dos formas de terminar una mano',
        pasos: [
          {
            actor: 'Final 1 · Por retiro',
            accion: 'Queda 1 persona',
            detalle: 'Nadie tiene que mostrar cartas. La única persona activa se lleva el pozo.',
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
        conclusion: 'Por eso las apuestas importan tanto como el valor real de tus cartas.',
      },
    ],
    sugerencias: [
      '¿Qué es un farol?',
      '¿Cómo funciona el descarte?',
      'Ponme un caso práctico',
    ],
  };
}

/* =========================================================
 * Respuestas visuales (escena, comparación o secuencia)
 * ========================================================= */
function respuestaComparacion(m1, m2, simple = false, cartasPrevias = []) {
  let cartasA = generarManoPorTipo(m1.tipo);
  let cartasB = generarManoPorTipo(m2.tipo, cartasA);

  if (cartasPrevias.length) {
    const firmaPrev = cartasPrevias.join(',');
    for (let i = 0; i < 4; i++) {
      if (`${cartasA.join(',')},${cartasB.join(',')}` !== firmaPrev) break;
      cartasA = generarManoPorTipo(m1.tipo);
      cartasB = generarManoPorTipo(m2.tipo, cartasA);
    }
  }

  const { evalA, evalB, ganador } = compararManos(cartasA, cartasB);
  const texto = simple
    ? `Mira solo las cartas con ✓: ${evalA.nombre} vs. ${evalB.nombre}. Gana la combinación menos frecuente.`
    : 'En póker, las combinaciones menos probables tienen mayor valor. Las cartas resaltadas en verde son las que realmente forman la combinación y deciden el resultado.';

  return {
    titulo: `${m1.label} vs. ${m2.label}`,
    etiqueta: 'Comparación',
    resumenNodo: `${m1.label} frente a ${m2.label}`,
    intencion: 'comparacion',
    bloques: [
      {
        tipo: 'concepto',
        titulo: `${m1.label} frente a ${m2.label}`,
        texto,
        clave: simple
          ? 'Más rara = más fuerte. Solo si empatan en tipo miras los números.'
          : 'Primero importa el tipo de combinación; solo si empatan se comparan los valores.',
      },
      {
        tipo: 'comparacion',
        titulo: 'Contraste directo',
        izquierda: { etiqueta: evalA.nombre, cartas: cartasA, resaltarIndices: evalA.indicesClave },
        derecha: { etiqueta: evalB.nombre, cartas: cartasB, resaltarIndices: evalB.indicesClave },
        ganador,
      },
    ],
    sugerencias: [
      'Dame otro ejemplo distinto',
      '¿Qué pasa si hay empate?',
      'Ponme un caso práctico',
    ],
  };
}

function respuestaUnaMano(m, simple = false, cartasPrevias = [], soloTexto = false) {
  const explicacion = simple
    ? `Solo mira si tienes las cartas que arman ${m.label.toLowerCase()}. Las demás acompañan.`
    : EXPLICACIONES_MANO[m.tipo] || 'Observa las cartas que forman la combinación.';

  if (soloTexto) {
    return respuestaSoloTextoConcepto({
      titulo: m.label,
      resumenNodo: `Definición de ${m.label.toLowerCase()}`,
      subtitulo: `Qué es: ${m.label}`,
      texto: explicacion,
      clave: `Si necesitas ver un ejemplo en mesa, pide «muéstrame ${m.label.toLowerCase()}».`,
      sugerencias: [
        `Muéstrame un ejemplo visual de ${m.label.toLowerCase()}`,
        `¿Qué le gana a ${m.label.toLowerCase()}?`,
        'Ponme un caso práctico',
      ],
    });
  }

  let cartas = generarManoPorTipo(m.tipo);
  if (cartasPrevias.length) {
    const firmaPrev = cartasPrevias.join(',');
    for (let i = 0; i < 4; i++) {
      if (cartas.join(',') !== firmaPrev) break;
      cartas = generarManoPorTipo(m.tipo);
    }
  }
  const ev = evaluarMano(cartas);

  return {
    titulo: m.label,
    etiqueta: 'Escena',
    resumenNodo: `Ejemplo de ${m.label.toLowerCase()}`,
    intencion: 'escena',
    bloques: [
      {
        tipo: 'concepto',
        titulo: `Cómo reconocer: ${m.label}`,
        texto: explicacion,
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

function respuestaApuestas(variante = 0, simple = false, soloTexto = false) {
  if (soloTexto) {
    return respuestaSoloTextoConcepto({
      titulo: 'Ronda de apuestas',
      resumenNodo: 'Opciones disponibles en tu turno',
      subtitulo: 'Cómo funciona una ronda de apuestas',
      texto: simple
        ? 'Si nadie apostó, pasas (gratis) o apuestas. Si alguien ya apostó, igualas (mismo monto), subes (más fichas) o te retiras.'
        : 'En una ronda de apuestas cada persona responde a la cantidad actual en la mesa. Si nadie puso fichas todavía, puedes pasar (ceder el turno gratis) o apostar.\nSi ya hay una apuesta activa, debes igualar esa cantidad para seguir, subirla para aumentar la presión o retirarte para no arriesgar más. La ronda termina cuando todos los activos pusieron lo mismo o queda una sola persona.',
      clave: 'Sin apuesta previa: pasar o apostar. Con apuesta activa: igualar, subir o retirarse.',
      sugerencias: [
        'Muéstrame una ronda de apuestas paso a paso',
        '¿Qué diferencia hay entre igualar y subir?',
        'Ponme un caso práctico',
      ],
    });
  }

  if (simple) {
    return {
      titulo: 'Ronda de apuestas',
      etiqueta: 'Secuencia',
      resumenNodo: 'Opciones básicas en tu turno',
      intencion: 'secuencia',
      bloques: [
        {
          tipo: 'concepto',
          titulo: 'Tu turno de apuesta en simple',
          texto:
            'Si nadie puso fichas todavía, puedes pasar (gratis) o apostar. Si ya hay fichas en juego, eliges entre igualar (mismo precio), subir (más fichas) o retirarte.',
          clave: 'Gratis: pasar o apostar. Con apuesta activa: igualar, subir o salir.',
        },
        {
          tipo: 'secuencia',
          titulo: 'Las 3 decisiones clave',
          pasos: [
            { actor: 'Sin apuesta previa', accion: 'Pasar', detalle: 'Cedes el turno sin poner fichas.', fichas: 0, estado: 'normal' },
            { actor: 'Con apuesta previa', accion: 'Igualar', detalle: 'Pones la misma cantidad para seguir en la mano.', fichas: 2, estado: 'activo' },
            { actor: 'Si no te conviene', accion: 'Retirarte', detalle: 'Entregas tus cartas y no arriesgas más fichas.', fichas: 0, estado: 'fuera' },
          ],
          conclusion: 'La ronda termina cuando todos los activos pusieron la misma cantidad.',
        },
      ],
      sugerencias: [
        '¿Qué diferencia hay entre igualar y subir?',
        'Dame otro ejemplo de ronda',
        'Ponme un caso práctico',
      ],
    };
  }

  const escenarios = [
    {
      titulo: 'Recorrido paso a paso',
      resumen: 'Pasar, apostar, igualar, subir y retirarse',
      pasos: [
        { actor: 'Turno 1 · Mateo', accion: 'Pasa', detalle: 'Nadie ha puesto fichas todavía. Pasar significa ceder el turno sin apostar.', fichas: 0, estado: 'normal' },
        { actor: 'Turno 2 · Ana', accion: 'Apuesta 1', detalle: 'Abre la ronda colocando 1 ficha. Ahora los demás deben cubrir al menos 1 ficha para seguir.', fichas: 1, estado: 'normal' },
        { actor: 'Turno 3 · Lucía', accion: 'Sube a 2', detalle: 'Aumenta la apuesta total a 2 fichas. Quien quiera continuar tendrá que igualar a 2.', fichas: 2, estado: 'activo' },
        { actor: 'Turno 4 · Mateo', accion: 'Se retira', detalle: 'Decide no cubrir la subida. Entrega sus cartas y queda fuera de esta mano.', fichas: 0, estado: 'fuera' },
        { actor: 'Turno 5 · Ana', accion: 'Iguala a 2', detalle: 'Como ya había puesto 1 ficha, añade 1 más para alcanzar las 2 fichas actuales. La ronda se cierra.', fichas: 2, estado: 'activo' },
      ],
      conclusion: 'La ronda termina cuando quienes siguen en juego aportaron la misma cantidad o solo queda una persona.',
    },
    {
      titulo: 'Ejemplo: ronda sin apuestas (todos pasan)',
      resumen: 'Pasar en cadena cierra la ronda gratis',
      pasos: [
        { actor: 'Turno 1 · Diego', accion: 'Pasa', detalle: 'Su mano aún es floja y prefiere no arriesgar fichas todavía.', fichas: 0, estado: 'normal' },
        { actor: 'Turno 2 · Sofía', accion: 'Pasa', detalle: 'Tampoco quiere apostar; deja la decisión al siguiente jugador.', fichas: 0, estado: 'normal' },
        { actor: 'Turno 3 · Luis', accion: 'Pasa', detalle: 'Como todos pasaron, la ronda se cierra sin costo y pasan directo al descarte.', fichas: 0, estado: 'activo' },
      ],
      conclusion: 'No es obligatorio apostar en cada ronda si nadie abre la acción.',
    },
    {
      titulo: 'Ejemplo: todos se retiran ante una apuesta',
      resumen: 'Ganar el pozo sin mostrar cartas',
      pasos: [
        { actor: 'Turno 1 · Sofía', accion: 'Apuesta 3', detalle: 'Abre fuerte con 3 fichas tras el descarte.', fichas: 3, estado: 'activo' },
        { actor: 'Turno 2 · Diego', accion: 'Se retira', detalle: 'No mejoró su mano y prefiere no pagar las 3 fichas.', fichas: 0, estado: 'fuera' },
        { actor: 'Turno 3 · Luis', accion: 'Se retira', detalle: 'Tampoco iguala. Solo Sofía queda activa en la mano.', fichas: 0, estado: 'fuera' },
      ],
      conclusion: 'Sofía gana automáticamente las fichas de la mesa sin necesidad de enseñar sus cartas.',
    },
  ];

  const esc = escenarios[variante % escenarios.length];
  return {
    titulo: 'Ronda de apuestas',
    etiqueta: 'Secuencia',
    resumenNodo: esc.resumen,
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
        titulo: esc.titulo,
        pasos: esc.pasos,
        conclusion: esc.conclusion,
      },
    ],
    sugerencias: [
      '¿Qué diferencia hay entre igualar y subir?',
      'Dame otro ejemplo de ronda',
      'Ponme un caso práctico',
    ],
  };
}

function respuestaIgualarVsSubir(variante = 0, simple = false, soloTexto = false) {
  const base = [2, 3, 5][variante % 3];
  const subida = base * 2;
  if (soloTexto) {
    return respuestaSoloTextoConcepto({
      titulo: 'Igualar vs. Subir',
      resumenNodo: 'Cubrir la apuesta frente a aumentarla',
      subtitulo: 'Diferencia entre igualar y subir',
      texto: simple
        ? `Igualar es poner solo lo que ya pidió otro (por ejemplo, ${base}). Subir es poner eso y agregar más (${subida}).`
        : `Ambas acciones te mantienen dentro de la mano, pero cambian el costo para los demás: si alguien apostó ${base}, igualar es poner ${base} y seguir sin presionar. Subir es cubrir esas ${base} y agregar más fichas (por ejemplo, llevarlo a ${subida}), obligando al resto a igualar, subir otra vez o retirarse.`,
      clave: 'Igualar = seguir al precio actual. Subir = aumentar el precio.',
      sugerencias: [
        'Muéstrame un ejemplo paso a paso',
        '¿Cómo funciona una ronda completa?',
        'Ponme un caso práctico',
      ],
    });
  }

  return {
    titulo: 'Igualar vs. Subir',
    etiqueta: 'Secuencia',
    resumenNodo: 'Cubrir la apuesta frente a aumentarla',
    intencion: 'secuencia',
    bloques: [
      {
        tipo: 'concepto',
        titulo: 'Diferencia entre igualar y subir',
        texto: simple
          ? `Igualar es pagar solo lo que ya pidió otro (${base}). Subir es pagar eso y además agregar más fichas (${subida}).`
          : 'Ambas acciones te mantienen dentro de la mano, pero cambian el costo para los demás: igualar solo empata la apuesta actual; subir obliga al resto a pagar más si quieren continuar.',
        clave: 'Igualar = seguir al precio actual. Subir = aumentar el precio.',
      },
      {
        tipo: 'secuencia',
        titulo: `Ejemplo con una apuesta previa de ${base} fichas`,
        pasos: [
          { actor: 'Opción A · Igualar', accion: `Pones ${base} fichas`, detalle: 'Alcanzas exactamente lo que apostó el turno anterior sin presionar al resto.', fichas: base, estado: 'normal' },
          { actor: 'Opción B · Subir', accion: `Pones ${subida} fichas`, detalle: `Cubres las ${base} actuales y agregas ${subida - base} más. Los demás deben igualar a ${subida}, subir o retirarse.`, fichas: subida, estado: 'activo' },
        ],
        conclusion: 'Si no quieres pagar ninguna cantidad, la tercera opción disponible es retirarse.',
      },
    ],
    sugerencias: [
      '¿Cómo funciona una ronda completa?',
      'Dame otro ejemplo',
      'Ponme un caso práctico',
    ],
  };
}

function respuestaDescarte(variante = 0, simple = false, standPat = false, soloTexto = false) {
  if (soloTexto) {
    return respuestaSoloTextoConcepto({
      titulo: 'El descarte',
      resumenNodo: 'Cómo funciona el cambio de cartas',
      subtitulo: standPat ? 'Sí, puedes no cambiar ninguna carta' : 'Cómo funciona el descarte',
      texto: standPat
        ? 'El cambio de cartas es completamente opcional. Si ya tienes una jugada armada de 5 cartas (como escalera, color o full house), te quedas igual («stand pat») para no arruinarla.'
        : simple
          ? 'Te quedas con las cartas que ya te sirven y cambias solo las que sobran (de 0 a 5). Luego recibes la misma cantidad de cartas nuevas.'
          : 'Después de la primera ronda de apuestas, cada jugador activo puede descartar entre 0 y 5 cartas para recibir esa misma cantidad desde el mazo.\nComo regla práctica para empezar, conserva siempre lo que ya forma pareja o proyecto cercano (4 del mismo palo o 4 seguidas) y cambia las cartas sueltas.',
      clave: 'Puedes cambiar entre 0 y 5 cartas una sola vez por mano.',
      sugerencias: [
        'Muéstrame un ejemplo visual del descarte',
        '¿Puedo conservar las cinco cartas?',
        'Ponme un caso práctico',
      ],
    });
  }

  const escenarios = [
    {
      titulo: 'Antes y después de cambiar 3 cartas',
      resumen: 'Conservar pareja y buscar trío',
      antes: ['K♣', 'K♦', '9♠', '7♥', '4♣'],
      resaltarAntes: [0, 1],
      descartadas: [2, 3, 4],
      notaAntes: 'Conservas K♣ y K♦; descartas 9♠, 7♥ y 4♣.',
      despues: ['K♣', 'K♦', 'K♥', 'Q♠', '3♦'],
      resaltarDespues: [0, 1, 2],
      nuevas: [2, 3, 4],
      notaDespues: 'Llegan K♥, Q♠ y 3♦: la mano mejora de pareja a trío.',
      conclusion: 'Conservas lo que ya vale (la pareja de K) y cambias las tres sueltas para intentar subir de categoría.',
    },
    {
      titulo: 'Antes y después de cambiar 1 carta (proyecto de color)',
      resumen: 'Buscar la quinta carta del mismo palo',
      antes: ['A♥', 'J♥', '8♥', '4♥', '9♣'],
      resaltarAntes: [0, 1, 2, 3],
      descartadas: [4],
      notaAntes: 'Tienes 4 corazones; solo cambias el 9♣ de otro palo.',
      despues: ['A♥', 'J♥', '8♥', '4♥', '2♥'],
      resaltarDespues: [0, 1, 2, 3, 4],
      nuevas: [4],
      notaDespues: 'Llega 2♥ y completas Color de corazones.',
      conclusion: 'Cuando estás a una sola carta de una mano fuerte como Color, suele convenir cambiar únicamente la que estorba.',
    },
    {
      titulo: 'Antes y después de cambiar 1 carta (mejorar doble pareja)',
      resumen: 'Conservar dos pares y buscar full house',
      antes: ['Q♠', 'Q♥', '6♦', '6♣', '2♠'],
      resaltarAntes: [0, 1, 2, 3],
      descartadas: [4],
      notaAntes: 'Conservas tus dos parejas (Q y 6); descartas 2♠.',
      despues: ['Q♠', 'Q♥', '6♦', '6♣', 'Q♦'],
      resaltarDespues: [0, 1, 2, 3, 4],
      nuevas: [4],
      notaDespues: 'Llega Q♦ y la doble pareja se convierte en Full house.',
      conclusion: 'Si ya tienes doble pareja, solo cambias la quinta carta suelta para buscar full house.',
    },
    {
      titulo: 'Antes y después de cambiar 1 carta (proyecto de escalera)',
      resumen: 'Completar cinco cartas consecutivas',
      antes: ['5♠', '6♦', '7♣', '8♥', 'K♠'],
      resaltarAntes: [0, 1, 2, 3],
      descartadas: [4],
      notaAntes: 'Tienes 5-6-7-8 seguidas; cambias solo K♠.',
      despues: ['5♠', '6♦', '7♣', '8♥', '9♦'],
      resaltarDespues: [0, 1, 2, 3, 4],
      nuevas: [4],
      notaDespues: 'Llega 9♦ y cierras Escalera (5 al 9).',
      conclusion: 'Mantienes las cartas en secuencia y reemplazas la que rompe el orden.',
    },
    {
      titulo: 'Antes y después de cambiar 4 cartas',
      resumen: 'Conservar la carta más alta',
      antes: ['A♠', '10♦', '7♣', '4♥', '2♠'],
      resaltarAntes: [0],
      descartadas: [1, 2, 3, 4],
      notaAntes: 'Sin combinación formada: conservas A♠ y cambias 10♦, 7♣, 4♥ y 2♠.',
      despues: ['A♠', 'A♥', 'Q♣', '8♦', '3♣'],
      resaltarDespues: [0, 1],
      nuevas: [1, 2, 3, 4],
      notaDespues: 'Llegan A♥, Q♣, 8♦ y 3♣: formas pareja de Ases.',
      conclusion: 'Cuando no hay pareja ni proyecto claro, normalmente se conserva la carta más alta y se renuevan las otras cuatro.',
    },
  ];

  if (standPat) {
    const mano = ['9♥', '10♦', 'J♣', 'Q♠', 'K♥'];
    return {
      titulo: 'El descarte',
      etiqueta: 'Comparación',
      resumenNodo: 'Conservar las cinco cartas (stand pat)',
      intencion: 'comparacion',
      bloques: [
        {
          tipo: 'concepto',
          titulo: 'Sí, puedes conservar las cinco cartas',
          texto:
            'El cambio es opcional. Si ya tienes una mano hecha de 5 cartas (como escalera, color o full house), te quedas igual («stand pat») para no arruinarla.',
          clave: 'Cambiar 0 cartas es totalmente válido y además no da pistas de que busques algo.',
        },
        {
          tipo: 'comparacion',
          titulo: 'Ejemplo: no cambiar ninguna carta',
          izquierda: { etiqueta: 'Antes · Escalera', cartas: mano, resaltarIndices: [0, 1, 2, 3, 4], descartadasIndices: [], nota: 'Ya tienes 9-10-J-Q-K. No descartas ninguna.' },
          derecha: { etiqueta: 'Después · Escalera', cartas: mano, resaltarIndices: [0, 1, 2, 3, 4], nuevasIndices: [], nota: 'Mantienes exactamente tu escalera lista para la apuesta final.' },
          conclusion: 'Si cambias una sola carta en una escalera hecha, perderías la combinación.',
        },
      ],
      sugerencias: [
        'Dame otro ejemplo de descarte',
        '¿Qué pasa si todos se retiran?',
        'Ponme un caso práctico',
      ],
    };
  }

  const esc = escenarios[variante % escenarios.length];
  const evalAntes = evaluarMano(esc.antes);
  const evalDespues = evaluarMano(esc.despues);
  const labelAntes =
    evalAntes.categoria === 1 && esc.resaltarAntes.length === 4
      ? 'Antes · Proyecto'
      : `Antes · ${evalAntes.nombre.replace(/\s*\(.+\)/, '')}`;

  return {
    titulo: 'El descarte',
    etiqueta: 'Comparación',
    resumenNodo: esc.resumen,
    intencion: 'comparacion',
    bloques: [
      {
        tipo: 'concepto',
        titulo: simple ? 'El descarte en simple' : 'Cómo funciona el cambio de cartas',
        texto: simple
          ? 'Te quedas con las cartas que ya sirven y cambias solo las que no ayudan (de 0 a 5). Luego recibes la misma cantidad de cartas nuevas del mazo.'
          : 'Después de la primera ronda de apuestas, cada jugador activo puede descartar entre 0 y 5 cartas para recibir la misma cantidad desde el mazo. No es obligatorio cambiar.',
        clave: simple
          ? 'Guarda lo bueno → cambia lo que sobra.'
          : 'Sueles conservar lo que ya forma combinación y cambiar las cartas sueltas.',
      },
      {
        tipo: 'comparacion',
        titulo: esc.titulo,
        izquierda: { etiqueta: labelAntes, cartas: esc.antes, resaltarIndices: esc.resaltarAntes, descartadasIndices: esc.descartadas, nota: esc.notaAntes },
        derecha: { etiqueta: `Después · ${evalDespues.nombre.replace(/\s*\(.+\)/, '')}`, cartas: esc.despues, resaltarIndices: esc.resaltarDespues, nuevasIndices: esc.nuevas, nota: esc.notaDespues },
        conclusion: esc.conclusion,
      },
    ],
    sugerencias: [
      '¿Puedo conservar las cinco cartas?',
      'Dame otro ejemplo de descarte',
      'Ponme un caso práctico',
    ],
  };
}

function respuestaEmpate(variante = 0, simple = false, soloTexto = false) {
  if (soloTexto) {
    return respuestaSoloTextoConcepto({
      titulo: 'Cómo se desempata',
      resumenNodo: 'Se compara hacia abajo carta por carta',
      subtitulo: 'Cuando dos manos tienen la misma jugada',
      texto: simple
        ? 'Si ambos tienen el mismo tipo de mano, gana quien tenga la carta principal más alta; si siguen iguales, se compara la siguiente carta suelta más alta.'
        : 'Primero se compara el valor principal de la combinación (por ejemplo, pareja de Reyes vence a pareja de Reinas).\nSi siguen empatados, entra en juego la carta suelta más alta que acompaña la mano (conocida como «kicker»). Si las cinco cartas tienen exactamente los mismos valores, el pozo se divide en partes iguales.',
      clave: 'El desempate va de la carta más importante hacia la más baja.',
      sugerencias: [
        'Muéstrame un ejemplo visual de desempate',
        '¿Qué pasa en el descarte?',
        'Ponme un caso práctico',
      ],
    });
  }

  const escenarios = [
    {
      titulo: 'Misma pareja, distinta carta alta',
      resumen: 'Carta acompañante (kicker)',
      labelA: 'Pareja de K con A',
      cartasA: ['K♣', 'K♦', 'A♠', '7♥', '4♣'],
      labelB: 'Pareja de K con Q',
      cartasB: ['K♥', 'K♠', 'Q♦', '9♣', '3♠'],
      texto: 'Ambas manos tienen pareja de reyes (K). Como empatan en el par, decide la carta suelta más alta: el As supera a la Reina.',
    },
    {
      titulo: 'Doble pareja: decide el segundo par',
      resumen: 'Compara par alto, luego par bajo',
      labelA: 'Doble pareja J y 9',
      cartasA: ['J♠', 'J♥', '9♦', '9♣', '3♠'],
      labelB: 'Doble pareja J y 5',
      cartasB: ['J♦', 'J♣', '5♠', '5♥', 'A♦'],
      texto: 'Ambas empatan en el par alto (J), así que se compara el segundo par: 9 supera a 5, aunque la otra mano tenga un As suelto.',
    },
    {
      titulo: 'Misma doble pareja, decide el kicker',
      resumen: 'Quinta carta suelta desempata',
      labelA: 'Doble pareja 10 y 4 (K)',
      cartasA: ['10♠', '10♥', '4♦', '4♣', 'K♠'],
      labelB: 'Doble pareja 10 y 4 (8)',
      cartasB: ['10♦', '10♣', '4♠', '4♥', '8♦'],
      texto: 'Coinciden tanto en el par de 10 como en el par de 4. La quinta carta decide: K gana a 8.',
    },
    {
      titulo: 'Empate en carta alta (ambas con As)',
      resumen: 'Se comparan una por una hacia abajo',
      labelA: 'Carta alta A-Q',
      cartasA: ['A♠', 'Q♦', '9♣', '6♥', '3♠'],
      labelB: 'Carta alta A-J',
      cartasB: ['A♥', 'J♠', '10♦', '7♣', '2♥'],
      texto: 'Nadie formó combinación y ambas empiezan con As. Se revisa la segunda carta más alta: Q supera a J.',
    },
  ];

  const esc = escenarios[variante % escenarios.length];
  return {
    titulo: 'Cómo se desempata',
    etiqueta: 'Comparación',
    resumenNodo: esc.resumen,
    intencion: 'comparacion',
    bloques: [
      {
        tipo: 'concepto',
        titulo: simple ? 'Desempate en simple' : 'Cuando ambas manos tienen la misma combinación',
        texto: simple
          ? 'Si ambos tienen la misma jugada, ganas si tus cartas clave o tu siguiente carta más alta superan a las suyas.'
          : esc.texto,
        clave: 'El desempate va de la carta más importante hacia la más baja.',
      },
      {
        tipo: 'comparacion',
        titulo: esc.titulo,
        izquierda: { etiqueta: esc.labelA, cartas: esc.cartasA, resaltarIndices: [0, 1, 2] },
        derecha: { etiqueta: esc.labelB, cartas: esc.cartasB, resaltarIndices: [0, 1, 2] },
      },
    ],
    sugerencias: [
      'Dame otro ejemplo de desempate',
      '¿Qué pasa en el descarte?',
      'Ponme un caso práctico',
    ],
  };
}

/* =========================================================
 * Práctica (solo usa cartas cuando la pregunta las necesita)
 * ========================================================= */
function respuestaPracticaComparacion(t1, t2, tituloCustom = null) {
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
    titulo: tituloCustom || `Práctica: ${evalIzq.nombre} vs. ${evalDer.nombre}`,
    etiqueta: 'Práctica',
    resumenNodo: 'Elige la mano ganadora',
    intencion: 'practica',
    bloques: [
      {
        tipo: 'practica',
        titulo: 'Comprobación rápida',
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
      '¿Por qué esa respuesta es correcta?',
      'Explícame el descarte en texto',
    ],
  };
}

function respuestaPracticaSoloTexto({ titulo, resumenNodo, pregunta, opciones, indiceCorrecto, explicacion, sugerencias }) {
  return {
    titulo,
    etiqueta: 'Práctica',
    resumenNodo,
    intencion: 'practica',
    bloques: [
      {
        tipo: 'practica',
        titulo: 'Pregunta rápida',
        pregunta,
        cartasA: [],
        cartasB: [],
        opciones,
        indiceCorrecto,
        explicacion,
      },
    ],
    sugerencias: sugerencias || [
      'Dame otro caso de práctica',
      '¿Por qué esa respuesta es correcta?',
      '¿Cómo funciona el descarte?',
    ],
  };
}

function respuestaPractica(tema = null, variante = 0) {
  if (tema?.tipo === 'historia') {
    return respuestaPracticaSoloTexto({
      titulo: 'Práctica: Origen e historia',
      resumenNodo: 'Por qué se llama Draw',
      pregunta: '¿Qué característica le da el nombre «Draw» a Five Card Draw?',
      opciones: [
        'La opción de descartar cartas y pedir otras nuevas',
        'Que todas las cartas se ponen boca arriba en el centro',
        'Que siempre termina en empate',
      ],
      indiceCorrecto: 0,
      explicacion: '«Draw» significa pedir o robar cartas: después de la primera apuesta puedes cambiar entre 0 y 5 cartas del mazo.',
    });
  }

  if (tema?.tipo === 'farol') {
    return respuestaPracticaSoloTexto({
      titulo: 'Práctica: El farol',
      resumenNodo: 'Cuándo funciona un farol',
      pregunta: 'Haces un farol apostando fuerte con una mano débil. ¿Qué tiene que pasar para que ganes el pozo?',
      opciones: [
        'Que todos los demás se retiren',
        'Que alguien te iguale para ver tus cartas',
        'Que pidas exactamente 3 cartas en el descarte',
      ],
      indiceCorrecto: 0,
      explicacion: 'Un farol solo gana si logras que el resto se retire; si alguien iguala y se muestran las cartas, tu mano débil perderá.',
    });
  }

  if (tema?.tipo === 'pozo_ciegas') {
    return respuestaPracticaSoloTexto({
      titulo: 'Práctica: El pozo',
      resumenNodo: 'Propósito del ante inicial',
      pregunta: '¿Para qué sirve poner un «ante» (apuesta inicial pequeña) antes de repartir las cartas?',
      opciones: [
        'Para que el pozo tenga fichas desde el inicio de la mano',
        'Para poder cambiar más de 5 cartas',
        'Para ver las cartas de otro jugador',
      ],
      indiceCorrecto: 0,
      explicacion: 'El ante crea el pozo inicial antes del reparto para que siempre exista algo en juego.',
    });
  }

  if (tema?.tipo === 'jugadores_mazo') {
    return respuestaPracticaSoloTexto({
      titulo: 'Práctica: Jugadores y baraja',
      resumenNodo: 'Cartas que componen el mazo',
      pregunta: 'En Five Card Draw estándar, ¿cuántas cartas tiene la baraja y cuántas cartas comunitarias hay en la mesa?',
      opciones: [
        '52 cartas y 0 cartas comunitarias',
        '54 cartas (con comodines) y 5 comunitarias',
        '40 cartas y 3 comunitarias',
      ],
      indiceCorrecto: 0,
      explicacion: 'Se usa una baraja inglesa de 52 cartas sin comodines y todas las cartas son privadas (ninguna compartida en el centro).',
    });
  }

  if (tema?.tipo === 'consejos' || tema?.tipo === 'concepto_inicial') {
    const qs = [
      {
        pregunta: 'En Five Card Draw, ¿cuántas veces puedes cambiar cartas (descartar) en una misma mano?',
        opciones: ['Una sola vez, entre 0 y 5 cartas', 'Tantas veces como quieras', 'Nunca, juegas con lo que toca'],
        explicacion: 'Solo existe una ronda de descarte por mano, ubicada entre la primera y la segunda ronda de apuestas.',
      },
      {
        pregunta: 'Al terminar la última ronda de apuestas, ¿quién gana la mano si siguen dos jugadores activos?',
        opciones: [
          'Quien tenga la mejor combinación de 5 cartas',
          'Quien haya cambiado más cartas',
          'Quien haya apostado primero',
        ],
        explicacion: 'Si quedan dos o más jugadores tras la apuesta final, muestran sus cartas y gana la mano más fuerte.',
      },
    ];
    const q = qs[variante % qs.length];
    return respuestaPracticaSoloTexto({
      titulo: 'Práctica: Reglas básicas',
      resumenNodo: 'Comprobación rápida del juego',
      pregunta: q.pregunta,
      opciones: q.opciones,
      indiceCorrecto: 0,
      explicacion: q.explicacion,
    });
  }

  if (tema?.tipo === 'apuestas') {
    const qs = [
      {
        pregunta: 'Ya hay una apuesta de 2 fichas en la mesa. Quieres seguir jugando sin aumentar el precio. ¿Qué haces?',
        opciones: ['Igualar (poner 2 fichas)', 'Subir (poner más de 2)', 'Pasar (sin poner fichas)'],
        explicacion: 'No puedes pasar cuando alguien ya apostó. Igualar te permite continuar poniendo exactamente las 2 fichas actuales.',
      },
      {
        pregunta: 'Es el primer turno de la ronda y nadie ha puesto fichas aún. ¿Qué acciones están permitidas?',
        opciones: ['Pasar o apostar', 'Solo igualar o retirarse', 'Solo subir'],
        explicacion: 'Sin apuesta previa en la mesa, solo puedes pasar gratis o abrir la ronda apostando.',
      },
    ];
    const q = qs[variante % qs.length];
    return respuestaPracticaSoloTexto({
      titulo: 'Práctica: Ronda de apuestas',
      resumenNodo: 'Decisión en turno de apuesta',
      pregunta: q.pregunta,
      opciones: q.opciones,
      indiceCorrecto: 0,
      explicacion: q.explicacion,
    });
  }

  if (tema?.tipo === 'igualar_subir') {
    return respuestaPracticaSoloTexto({
      titulo: 'Práctica: Igualar vs. Subir',
      resumenNodo: 'Distinguir igualar y subir',
      pregunta: 'Ana apostó 2 fichas. Si en tu turno colocas 4 fichas (las 2 actuales más 2 extra), ¿qué acción realizaste?',
      opciones: ['Subir', 'Igualar', 'Pasar'],
      indiceCorrecto: 0,
      explicacion: 'Cubriste las 2 fichas previas y además agregaste 2 más, obligando al resto a igualar a 4, volver a subir o retirarse.',
    });
  }

  if (tema?.tipo === 'retirarse') {
    return respuestaPracticaSoloTexto({
      titulo: 'Práctica: Retirarse',
      resumenNodo: 'Qué ocurre cuando todos se retiran',
      pregunta: 'En una mano de 3 personas, Sofía apuesta 3 fichas y las otras dos se retiran. ¿Cómo termina la mano?',
      opciones: [
        'Sofía gana el pozo sin mostrar sus cartas',
        'Todas deben mostrar sus cartas igual',
        'Se reparten las fichas en partes iguales',
      ],
      indiceCorrecto: 0,
      explicacion: 'Al quedarse como única jugadora activa, Sofía gana automáticamente el pozo sin enseñar su mano.',
    });
  }

  if (tema?.tipo === 'descarte') {
    const preguntas = [
      {
        titulo: 'Práctica: El descarte',
        pregunta: 'Tienes esta mano antes del descarte. ¿Cuál es la jugada más habitual?',
        labelA: 'Pareja actual',
        cartasA: ['K♣', 'K♦'],
        labelB: 'Cartas sueltas',
        cartasB: ['9♠', '7♥', '4♣'],
        opciones: ['Conservar la pareja y cambiar 3', 'Cambiar las 5 cartas', 'Cambiar solo la pareja de K'],
        indiceCorrecto: 0,
        explicacion: 'Conservas tus dos Reyes y reemplazas las 3 cartas sueltas para intentar formar doble pareja, trío, full o póker.',
      },
      {
        titulo: 'Práctica: El descarte',
        pregunta: 'Tienes 4 corazones y 1 trébol. ¿Qué decisión te acerca más a formar Color?',
        labelA: '4 corazones',
        cartasA: ['A♥', 'J♥', '8♥', '4♥'],
        labelB: 'Otro palo',
        cartasB: ['9♣'],
        opciones: ['Conservar los 4 corazones y cambiar 1', 'Cambiar 3 corazones', 'Descartar las 5 cartas'],
        indiceCorrecto: 0,
        explicacion: 'Con solo cambiar el 9♣ te das la oportunidad de sacar cualquier otro corazón y completar Color.',
      },
      {
        titulo: 'Práctica: El descarte',
        pregunta: 'Ya tienes una Escalera formada. ¿Te conviene cambiar cartas?',
        labelA: 'Tu mano actual',
        cartasA: ['5♠', '6♦', '7♣', '8♥', '9♠'],
        labelB: '',
        cartasB: [],
        opciones: ['Conservar las 5 cartas (cambiar 0)', 'Cambiar 2 cartas al azar', 'Cambiar las 3 cartas más bajas'],
        indiceCorrecto: 0,
        explicacion: 'En Five Card Draw el descarte es opcional. Si ya armaste una Escalera, conviene quedarte igual para no romperla.',
      },
    ];
    const p = preguntas[variante % preguntas.length];
    return {
      titulo: p.titulo,
      etiqueta: 'Práctica',
      resumenNodo: 'Decisión en el cambio de cartas',
      intencion: 'practica',
      bloques: [{ tipo: 'practica', titulo: 'Caso práctico de descarte', ...p }],
      sugerencias: [
        'Dame otro caso de práctica',
        '¿Por qué esa respuesta es correcta?',
        'Explícame el descarte en texto',
      ],
    };
  }

  if (tema?.tipo === 'empate') {
    const sets = [
      {
        cartasA: ['Q♣', 'Q♦', 'A♠', '6♥', '3♣'],
        cartasB: ['Q♥', 'Q♠', '10♦', '8♣', '2♠'],
        explicacion: 'Ambas tienen pareja de reinas (Q), pero Mano A desempata con un As (A) frente al 10 de Mano B.',
      },
      {
        cartasA: ['9♠', '9♥', '4♦', '4♣', 'K♠'],
        cartasB: ['9♦', '9♣', '4♠', '4♥', '7♦'],
        explicacion: 'Ambas tienen la misma doble pareja (9 y 4), así que decide la quinta carta (kicker): K supera a 7.',
      },
    ];
    const s = sets[variante % sets.length];
    const invertir = Math.random() > 0.5;
    const explicacion = invertir
      ? s.explicacion.replace(/Mano (A|B)/g, (_, x) => (x === 'A' ? 'Mano B' : 'Mano A'))
      : s.explicacion;

    return {
      titulo: 'Práctica: Desempate',
      etiqueta: 'Práctica',
      resumenNodo: 'Decidir por carta alta (kicker)',
      intencion: 'practica',
      bloques: [
        {
          tipo: 'practica',
          titulo: 'Comprobación de desempate',
          pregunta: 'Ambas manos tienen la misma categoría. ¿Cuál gana por desempate?',
          cartasA: invertir ? s.cartasB : s.cartasA,
          cartasB: invertir ? s.cartasA : s.cartasB,
          labelA: 'Mano A',
          labelB: 'Mano B',
          opciones: ['Gana Mano A', 'Gana Mano B'],
          indiceCorrecto: invertir ? 1 : 0,
          explicacion,
        },
      ],
      sugerencias: [
        'Dame otro caso de práctica',
        '¿Por qué esa respuesta es correcta?',
        'Explícame el desempate en texto',
      ],
    };
  }

  if (tema?.tipo === 'comparacion_manos') {
    return respuestaPracticaComparacion(tema.m1.tipo, tema.m2.tipo, `Práctica: ${tema.m1.label} vs. ${tema.m2.label}`);
  }

  if (tema?.tipo === 'una_mano') {
    const idx = ORDEN_MANOS.indexOf(tema.m.tipo);
    const vecinoTipo = idx < ORDEN_MANOS.length - 1 ? ORDEN_MANOS[idx + 1] : ORDEN_MANOS[idx - 1];
    return respuestaPracticaComparacion(tema.m.tipo, vecinoTipo, `Práctica: ${tema.m.label} vs. ${labelPorTipo(vecinoTipo)}`);
  }

  const pares = [
    ['pareja', 'trio'],
    ['doble pareja', 'trio'],
    ['pareja', 'doble pareja'],
    ['trio', 'escalera'],
    ['escalera', 'color'],
  ];
  let idxPar = Math.floor(Math.random() * pares.length);
  if (pares.length > 1 && idxPar === ultimoParPractica) {
    idxPar = (idxPar + 1 + Math.floor(Math.random() * (pares.length - 1))) % pares.length;
  }
  ultimoParPractica = idxPar;
  const [t1, t2] = pares[idxPar];
  return respuestaPracticaComparacion(t1, t2);
}

/* =========================================================
 * Seguimiento contextual («¿por qué?» / «no entendí»)
 * ========================================================= */
function respuestaPorQueContextual(nodoActivo, soloTexto = false) {
  const b = nodoActivo?.bloques?.[0];
  if (b?.tipo === 'practica') {
    const tieneDosManos = b.cartasA?.length === 5 && b.cartasB?.length === 5;
    if (tieneDosManos && !soloTexto) {
      const comp = compararManos(b.cartasA, b.cartasB);
      return {
        titulo: `Explicación: ${comp.evalA.nombre} vs. ${comp.evalB.nombre}`,
        etiqueta: 'Comparación',
        resumenNodo: 'Por qué ganó esa mano',
        intencion: 'comparacion',
        bloques: [
          {
            tipo: 'concepto',
            titulo: 'Por qué esa es la respuesta correcta',
            texto: b.explicacion || 'En póker, la combinación menos probable siempre vence a una más común.',
            clave: 'Las cartas marcadas con ✓ son las que deciden el resultado.',
          },
          {
            tipo: 'comparacion',
            titulo: 'Contraste directo',
            izquierda: { etiqueta: comp.evalA.nombre, cartas: b.cartasA, resaltarIndices: comp.evalA.indicesClave },
            derecha: { etiqueta: comp.evalB.nombre, cartas: b.cartasB, resaltarIndices: comp.evalB.indicesClave },
            ganador: comp.ganador,
          },
        ],
        sugerencias: ['Ponme otro caso práctico', '¿Qué pasa si hay empate?', '¿Qué es Five Card Draw?'],
      };
    }

    const estado =
      nodoActivo.practicaCorrecta === false
        ? 'No te preocupes si fallaste esa: es normal al empezar. '
        : nodoActivo.practicaCorrecta === true
          ? '¡Bien resuelto! '
          : '';
    const temaLimpio = String(nodoActivo.titulo || 'este tema')
      .replace(/^(pr[aá]ctica|explicaci[oó]n)\s*:\s*/i, '')
      .trim();

    return respuestaSoloTextoConcepto({
      titulo: 'Explicación de la respuesta',
      resumenNodo: 'Por qué aplica esa regla',
      subtitulo: 'Por qué esa opción es la correcta',
      texto: `${estado}${b.explicacion || 'Esa opción sigue la regla directa de Five Card Draw.'}`,
      clave: 'Puedes volver a probar con otro caso o hacer otra pregunta sobre este punto.',
      sugerencias: [
        'Ponme otro caso práctico',
        `Repasar ${temaLimpio.toLowerCase()} en simple`,
        '¿Qué pasa si hay empate?',
      ],
    });
  }

  return null;
}

function extraerCartasPrevias(nodoActivo) {
  const cartas = [];
  for (const b of nodoActivo?.bloques || []) {
    if (Array.isArray(b.cartas)) cartas.push(...b.cartas);
    if (Array.isArray(b.izquierda?.cartas)) cartas.push(...b.izquierda.cartas);
    if (Array.isArray(b.derecha?.cartas)) cartas.push(...b.derecha.cartas);
  }
  return cartas;
}

function generarPorTema(tema, { variante = 0, simple = false, cartasPrevias = [], soloTexto = false, conVisual = false } = {}) {
  switch (tema?.tipo) {
    case 'historia':
      return respuestaHistoria(simple, conVisual && !soloTexto);
    case 'farol':
      return respuestaFarol(simple, conVisual && !soloTexto);
    case 'pozo_ciegas':
      return respuestaPozoCiegas(simple);
    case 'jugadores_mazo':
      return respuestaJugadoresMazo(simple);
    case 'consejos':
      return respuestaConsejos(simple);
    case 'descarte':
      return respuestaDescarte(variante, simple, Boolean(tema.standPat), soloTexto);
    case 'empate':
      return respuestaEmpate(variante, simple, soloTexto);
    case 'igualar_subir':
      return respuestaIgualarVsSubir(variante, simple, soloTexto);
    case 'retirarse':
      return respuestaRetirarse(simple, conVisual && !soloTexto);
    case 'apuestas':
      return respuestaApuestas(variante, simple, soloTexto);
    case 'comparacion_manos':
      if (soloTexto) {
        const ganadora =
          ORDEN_MANOS.indexOf(tema.m1.tipo) >= ORDEN_MANOS.indexOf(tema.m2.tipo)
            ? tema.m1.label
            : tema.m2.label;
        return respuestaSoloTextoConcepto({
          titulo: `${tema.m1.label} vs. ${tema.m2.label}`,
          resumenNodo: `${tema.m1.label} frente a ${tema.m2.label}`,
          subtitulo: `${tema.m1.label} frente a ${tema.m2.label}`,
          texto: `${tema.m1.label}: ${EXPLICACIONES_MANO[tema.m1.tipo]}\n${tema.m2.label}: ${EXPLICACIONES_MANO[tema.m2.tipo]}\nEntre las dos, gana la combinación menos frecuente: ${ganadora}.`,
          clave: 'Cuanto más difícil de conseguir sea una mano, más vale.',
          sugerencias: [
            `Muéstrame un ejemplo visual de ${tema.m1.label} vs. ${tema.m2.label}`,
            '¿Qué pasa si hay empate?',
            'Ponme un caso práctico',
          ],
        });
      }
      return respuestaComparacion(tema.m1, tema.m2, simple, cartasPrevias);
    case 'una_mano':
      return respuestaUnaMano(tema.m, simple, cartasPrevias, soloTexto);
    case 'practica':
      return respuestaPractica(null, variante);
    case 'concepto_inicial':
    default:
      return respuestaConceptoInicial(simple, conVisual && !soloTexto);
  }
}

export function interpretarLocal(mensaje, nodoActivo) {
  const t = normalizar(mensaje);
  const textoEntreComillas = extraerTextoEntreComillas(mensaje);
  const temaCitado = textoEntreComillas ? detectarTemaEnTexto(textoEntreComillas) : null;
  const temaActivo = detectarTemaDeNodo(nodoActivo);
  const variante = (nodoActivo?.actualizaciones || 0) + 1;
  const cartasPrevias = extraerCartasPrevias(nodoActivo);
  const soloTexto = pideSoloTexto(t);
  const conVisual = pideVisual(t) && !soloTexto;

  // 1) Preguntas tipo «¿por qué?» / «no entendí» tras una práctica
  if (/(por que|no entendi|estuvo mal|me equivoque|correcta o incorrecta)/.test(t) && nodoActivo?.intencion === 'practica') {
    const exp = respuestaPorQueContextual(nodoActivo, soloTexto);
    if (exp) return validarSeguro({ ...exp, accionNodo: 'nuevo' });
  }

  // 2) Pedir «solo texto» sobre el nodo actual
  if (soloTexto && nodoActivo && !detectarTemaEnTexto(t)) {
    return validarSeguro({
      ...generarPorTema(temaActivo, { variante: 0, simple: false, soloTexto: true, conVisual: false }),
      accionNodo: 'nuevo',
    });
  }

  // 3) Pedir «más simple» (actualiza en el sitio si mantiene el tema)
  if (/(mas simple|mas facil|mas sencillo|resum|en pocas palabras|explicamelo simple|en otras palabras)/.test(t)) {
    const tema = temaCitado || temaActivo;
    if (tema?.tipo === 'practica' && nodoActivo?.bloques?.[0]?.tipo === 'practica') {
      const b = nodoActivo.bloques[0];
      return validarSeguro({
        titulo: nodoActivo.titulo,
        etiqueta: 'Práctica',
        resumenNodo: 'Versión más clara',
        intencion: 'practica',
        accionNodo: 'actualizar',
        bloques: [
          {
            ...b,
            pregunta: `${b.pregunta.replace(/\s*\(Pista:.*\)$/, '')} (Pista: piensa en cuál es la regla más básica.)`,
          },
        ],
        sugerencias: nodoActivo.sugerencias || ['Dame otro caso de práctica', '¿Por qué esa respuesta es correcta?'],
      });
    }
    return validarSeguro({
      ...generarPorTema(tema, {
        variante: 0,
        simple: true,
        cartasPrevias,
        soloTexto: soloTexto || (!conVisual && nodoActivo?.capas?.teoria && !nodoActivo?.capas?.explorar),
        conVisual,
      }),
      accionNodo: 'actualizar',
    });
  }

  // 4) Pedir explícitamente «ver con un ejemplo» sobre el nodo actual -> crea nodo visual hijo
  if (conVisual && nodoActivo && !/(practic|prueba|reto|quiz)/.test(t) && !detectarTemaEnTexto(t.replace(textoEntreComillas, ''))) {
    const tema = temaCitado || temaActivo;
    return validarSeguro({
      ...generarPorTema(tema, { variante, simple: false, cartasPrevias, soloTexto: false, conVisual: true }),
      accionNodo: 'nuevo',
    });
  }

  // 5) «Otro ejemplo» / «otro caso» sobre el nodo actual
  if (
    /(otro ejemplo|otro caso|otra vez|distinto|nuevo ejemplo|otra practica|cambialo|cambia el ejemplo)/.test(t) &&
    nodoActivo
  ) {
    if (nodoActivo.intencion === 'practica') {
      const temaPractica = temaCitado || detectarTemaDeNodo(nodoActivo);
      return validarSeguro({
        ...respuestaPractica(temaPractica, variante),
        accionNodo: 'actualizar',
      });
    }
    const tema = temaCitado || temaActivo;
    return validarSeguro({
      ...generarPorTema(tema, {
        variante,
        simple: false,
        cartasPrevias,
        soloTexto,
        conVisual: conVisual || Boolean(nodoActivo?.capas?.explorar),
      }),
      accionNodo: 'actualizar',
    });
  }

  // 6) Solicitud explícita de práctica -> siempre crea un nodo hijo nuevo para respetar el flujo
  if (/(practic|prueba|reto|evalua|test|ejercicio|quiz|caso practico)/.test(t)) {
    if (/comparando dos manos/.test(t)) {
      return validarSeguro({ ...respuestaPractica(null, variante), accionNodo: 'nuevo' });
    }
    const temaResto = detectarTemaEnTexto(
      textoEntreComillas || mensaje.replace(/(practic\w*|prueba|reto|evalua\w*|test|ejercicio|quiz|caso practico)/gi, '')
    );
    return validarSeguro({
      ...respuestaPractica(temaCitado || temaResto || temaActivo, variante),
      accionNodo: 'nuevo',
    });
  }

  // 7) Temas teóricos / conceptuales directos (solo texto salvo que pidan visual)
  const temaDirecto = detectarTemaEnTexto(t);
  if (temaDirecto) {
    if (temaDirecto.tipo === 'comparacion_manos') {
      return validarSeguro(
        soloTexto
          ? respuestaSoloTextoConcepto({
              titulo: `${temaDirecto.m1.label} vs. ${temaDirecto.m2.label}`,
              resumenNodo: `${temaDirecto.m1.label} frente a ${temaDirecto.m2.label}`,
              subtitulo: `${temaDirecto.m1.label} frente a ${temaDirecto.m2.label}`,
              texto: `${temaDirecto.m1.label}: ${EXPLICACIONES_MANO[temaDirecto.m1.tipo]}\n${temaDirecto.m2.label}: ${EXPLICACIONES_MANO[temaDirecto.m2.tipo]}\nEntre las dos, gana la combinación menos frecuente: ${
                ORDEN_MANOS.indexOf(temaDirecto.m1.tipo) >= ORDEN_MANOS.indexOf(temaDirecto.m2.tipo)
                  ? temaDirecto.m1.label
                  : temaDirecto.m2.label
              }.`,
              clave: 'Cuanto más difícil de conseguir sea una mano, más vale.',
              sugerencias: [
                `Muéstrame un ejemplo visual de ${temaDirecto.m1.label} vs. ${temaDirecto.m2.label}`,
                '¿Qué pasa si hay empate?',
                'Ponme un caso práctico',
              ],
            })
          : respuestaComparacion(temaDirecto.m1, temaDirecto.m2, false)
      );
    }

    if (temaDirecto.tipo === 'una_mano') {
      if (/(que le gana|supera)/.test(t)) {
        const idx = ORDEN_MANOS.indexOf(temaDirecto.m.tipo);
        if (idx === ORDEN_MANOS.length - 1) {
          return validarSeguro(respuestaUnaMano(temaDirecto.m, false, [], soloTexto));
        }
        const superiorTipo = ORDEN_MANOS[idx + 1];
        const mSup = { tipo: superiorTipo, label: labelPorTipo(superiorTipo) };
        return validarSeguro(
          soloTexto
            ? generarPorTema({ tipo: 'comparacion_manos', m1: temaDirecto.m, m2: mSup }, { soloTexto: true })
            : respuestaComparacion(temaDirecto.m, mSup, false)
        );
      }
      return validarSeguro(respuestaUnaMano(temaDirecto.m, false, [], soloTexto));
    }

    return validarSeguro(
      generarPorTema(temaDirecto, {
        variante: 0,
        simple: false,
        cartasPrevias,
        soloTexto,
        conVisual,
      })
    );
  }

  // 8) Fallback puro en texto (SIN cartas de relleno)
  return validarSeguro(
    respuestaSoloTextoConcepto({
      titulo: mensaje.trim().slice(0, 32) || 'Explorar Five Card Draw',
      resumenNodo: 'Orientación rápida en texto',
      subtitulo: `Sobre «${mensaje.trim()}»`,
      texto:
        'Para ayudarte mejor sin llenar la pantalla de información que no necesitas, puedes preguntarme cualquier duda de reglas o historia (te respondo en texto), pedirme comparar dos manos o ver el descarte (con cartas), o pedirme un caso práctico cuando quieras probar lo aprendido.',
      clave: 'Solo escribe tu duda con tus propias palabras y la pantalla se adaptará a lo que pides.',
      sugerencias: [
        'Nunca he jugado, ¿de qué trata Five Card Draw?',
        'Compara un trío con una doble pareja',
        '¿Cuándo conviene cambiar cartas en el descarte?',
      ],
    })
  );
}

export async function interpretarEntrada({ mensaje, nodoActivo, rutaActiva, temasVistos }) {
  let motivoFallback = null;
  try {
    const res = await fetch('/api/interpretar', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mensaje,
        nodoActivo: nodoActivo
          ? {
              titulo: nodoActivo.titulo,
              resumenNodo: nodoActivo.resumenNodo,
              intencion: nodoActivo.intencion,
              capas: nodoActivo.capas,
              respuestaBreve: nodoActivo.respuestaBreve,
              practicaCorrecta: nodoActivo.practicaCorrecta,
            }
          : null,
        rutaActiva: Array.isArray(rutaActiva) ? rutaActiva : [],
        temasVistos: Array.isArray(temasVistos) ? temasVistos : [],
      }),
    });
    if (res.ok) {
      const json = await res.json();
      if (json.ok && json.data && Array.isArray(json.data.bloques)) {
        return {
          proveedor: json.proveedor,
          model: json.model || null,
          motivoFallback: null,
          data: validarSeguro(json.data),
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
    model: null,
    motivoFallback,
    data: interpretarLocal(mensaje, nodoActivo),
  };
}
