// Dominio matemático y utilidades de Five Card Draw (sin dependencias)

export const PALOS = ['♠', '♥', '♦', '♣'];
export const RANGOS = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
const VALOR_NUM = Object.fromEntries(RANGOS.map((r, i) => [r, i + 2]));

export const GUIA_MANOS = [
  { rango: 9, nombre: 'Escalera color', desc: 'Cinco cartas seguidas del mismo palo.', ejemplo: ['9♥', '10♥', 'J♥', 'Q♥', 'K♥'] },
  { rango: 8, nombre: 'Póker', desc: 'Cuatro cartas del mismo valor.', ejemplo: ['Q♠', 'Q♥', 'Q♦', 'Q♣', '4♠'] },
  { rango: 7, nombre: 'Full house', desc: 'Un trío junto con una pareja.', ejemplo: ['8♠', '8♥', '8♦', 'K♣', 'K♠'] },
  { rango: 6, nombre: 'Color', desc: 'Cinco cartas del mismo palo, sin orden.', ejemplo: ['2♦', '6♦', '9♦', 'J♦', 'A♦'] },
  { rango: 5, nombre: 'Escalera', desc: 'Cinco cartas seguidas de distintos palos.', ejemplo: ['5♠', '6♦', '7♣', '8♥', '9♠'] },
  { rango: 4, nombre: 'Trío', desc: 'Tres cartas del mismo valor.', ejemplo: ['K♣', 'K♦', 'K♥', '9♦', '4♠'] },
  { rango: 3, nombre: 'Doble pareja', desc: 'Dos pares de valores distintos.', ejemplo: ['J♠', 'J♥', '4♦', '4♣', 'A♠'] },
  { rango: 2, nombre: 'Pareja', desc: 'Dos cartas del mismo valor.', ejemplo: ['Q♥', 'Q♣', '7♠', '5♣', '3♦'] },
  { rango: 1, nombre: 'Carta alta', desc: 'Sin combinación; decide la carta más alta.', ejemplo: ['A♣', '10♦', '7♠', '4♥', '2♣'] },
];

const CATEGORIA_A_TIPO = {
  1: 'carta alta',
  2: 'pareja',
  3: 'doble pareja',
  4: 'trio',
  5: 'escalera',
  6: 'color',
  7: 'full',
  8: 'poker',
  9: 'escalera color',
};

const ETIQUETA_PATRONES = [
  { clave: 'escalera real', tipo: 'escalera real', categoria: 9 },
  { clave: 'escalera color', tipo: 'escalera color', categoria: 9 },
  { clave: 'full house', tipo: 'full', categoria: 7 },
  { clave: 'doble pareja', tipo: 'doble pareja', categoria: 3 },
  { clave: 'dos parejas', tipo: 'doble pareja', categoria: 3 },
  { clave: 'carta alta', tipo: 'carta alta', categoria: 1 },
  { clave: 'poker', tipo: 'poker', categoria: 8 },
  { clave: 'full', tipo: 'full', categoria: 7 },
  { clave: 'escalera', tipo: 'escalera', categoria: 5 },
  { clave: 'color', tipo: 'color', categoria: 6 },
  { clave: 'trio', tipo: 'trio', categoria: 4 },
  { clave: 'pareja', tipo: 'pareja', categoria: 2 },
];

function normalizarTexto(texto) {
  return String(texto || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

export function esFormatoCartaValido(texto) {
  const s = String(texto || '').trim().toUpperCase().replace(/\s+/g, '');
  return /^(10|[2-9JQKAT])[♠♥♦♣]$/.test(s);
}

export function parsearCarta(texto) {
  const s = String(texto || '').trim().toUpperCase();
  const palo = PALOS.find((p) => s.includes(p)) || '♠';
  let rangoStr = s.replace(/[♠♥♦♣\s]/g, '');
  if (rangoStr === 'T') rangoStr = '10';
  const rango = RANGOS.includes(rangoStr) ? rangoStr : '2';
  return {
    texto: `${rango}${palo}`,
    rango,
    palo,
    valor: VALOR_NUM[rango],
    roja: palo === '♥' || palo === '♦',
  };
}

export function normalizarCartas(cartas) {
  return Array.isArray(cartas) ? cartas.map((c) => parsearCarta(c).texto) : [];
}

export function sonCartasUnicas(cartas) {
  const norm = normalizarCartas(cartas);
  return new Set(norm).size === norm.length;
}

export function haySolapamiento(cartasA, cartasB) {
  const setA = new Set(normalizarCartas(cartasA));
  return normalizarCartas(cartasB).some((c) => setA.has(c));
}

export function esMismoValor(c1, c2) {
  return parsearCarta(c1).valor === parsearCarta(c2).valor;
}

export function crearMazo() {
  const mazo = [];
  for (const palo of PALOS) {
    for (const rango of RANGOS) {
      mazo.push(`${rango}${palo}`);
    }
  }
  return mazo;
}

export function barajar(lista) {
  const arr = [...lista];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function evaluarMano(cartasRaw) {
  if (!Array.isArray(cartasRaw) || cartasRaw.length !== 5) {
    return { categoria: 0, nombre: 'Mano incompleta', desempate: [], indicesClave: [] };
  }

  const cartas = cartasRaw.map((c, idx) => ({ ...parsearCarta(c), idx }));
  const porValor = new Map();
  for (const c of cartas) {
    if (!porValor.has(c.valor)) porValor.set(c.valor, []);
    porValor.get(c.valor).push(c);
  }

  const grupos = [...porValor.entries()].sort((a, b) => {
    if (b[1].length !== a[1].length) return b[1].length - a[1].length;
    return b[0] - a[0];
  });

  const valoresOrdenados = cartas.map((c) => c.valor).sort((a, b) => b - a);
  const todosPalosIguales = cartas.every((c) => c.palo === cartas[0].palo);

  // Detectar escalera (incluida A-2-3-4-5)
  const unicos = [...new Set(valoresOrdenados)];
  let esEscalera = false;
  let altaEscalera = 0;
  if (unicos.length === 5) {
    if (unicos[0] - unicos[4] === 4) {
      esEscalera = true;
      altaEscalera = unicos[0];
    } else if (unicos[0] === 14 && unicos[1] === 5 && unicos[2] === 4 && unicos[3] === 3 && unicos[4] === 2) {
      esEscalera = true;
      altaEscalera = 5;
    }
  }

  const desempate = grupos.map((g) => g[0]);
  const counts = grupos.map((g) => g[1].length);

  if (esEscalera && todosPalosIguales) {
    return {
      categoria: 9,
      nombre: altaEscalera === 14 ? 'Escalera real' : 'Escalera color',
      desempate: [altaEscalera],
      indicesClave: [0, 1, 2, 3, 4],
    };
  }
  if (counts[0] === 4) {
    return {
      categoria: 8,
      nombre: 'Póker',
      desempate,
      indicesClave: grupos[0][1].map((c) => c.idx),
    };
  }
  if (counts[0] === 3 && counts[1] === 2) {
    return {
      categoria: 7,
      nombre: 'Full house',
      desempate,
      indicesClave: [0, 1, 2, 3, 4],
    };
  }
  if (todosPalosIguales) {
    return {
      categoria: 6,
      nombre: 'Color',
      desempate: valoresOrdenados,
      indicesClave: [0, 1, 2, 3, 4],
    };
  }
  if (esEscalera) {
    return {
      categoria: 5,
      nombre: 'Escalera',
      desempate: [altaEscalera],
      indicesClave: [0, 1, 2, 3, 4],
    };
  }
  if (counts[0] === 3) {
    return {
      categoria: 4,
      nombre: 'Trío',
      desempate,
      indicesClave: grupos[0][1].map((c) => c.idx),
    };
  }
  if (counts[0] === 2 && counts[1] === 2) {
    return {
      categoria: 3,
      nombre: 'Doble pareja',
      desempate,
      indicesClave: [...grupos[0][1], ...grupos[1][1]].map((c) => c.idx),
    };
  }
  if (counts[0] === 2) {
    return {
      categoria: 2,
      nombre: 'Pareja',
      desempate,
      indicesClave: grupos[0][1].map((c) => c.idx),
    };
  }

  const maxCarta = cartas.reduce((best, c) => (c.valor > best.valor ? c : best), cartas[0]);
  return {
    categoria: 1,
    nombre: `Carta alta (${maxCarta.rango})`,
    desempate: valoresOrdenados,
    indicesClave: [maxCarta.idx],
  };
}

export function compararManos(cartasA, cartasB) {
  const evalA = evaluarMano(cartasA);
  const evalB = evaluarMano(cartasB);

  let ganador = 'empate';
  if (evalA.categoria !== evalB.categoria) {
    ganador = evalA.categoria > evalB.categoria ? 'A' : 'B';
  } else {
    const len = Math.max(evalA.desempate.length, evalB.desempate.length);
    for (let i = 0; i < len; i++) {
      const va = evalA.desempate[i] || 0;
      const vb = evalB.desempate[i] || 0;
      if (va !== vb) {
        ganador = va > vb ? 'A' : 'B';
        break;
      }
    }
  }
  return { ganador, evalA, evalB };
}

function agruparPorRango(pool) {
  const mapa = new Map();
  for (const r of RANGOS) mapa.set(r, []);
  for (const c of pool) {
    mapa.get(parsearCarta(c).rango).push(c);
  }
  return mapa;
}

function agruparPorPalo(pool) {
  const mapa = new Map();
  for (const p of PALOS) mapa.set(p, []);
  for (const c of pool) {
    mapa.get(parsearCarta(c).palo).push(c);
  }
  return mapa;
}

function tomarKickersDistintos(porRango, excluidosRangos, cantidad) {
  const candidatos = barajar(
    RANGOS.filter((r) => !excluidosRangos.has(r) && (porRango.get(r)?.length || 0) >= 1)
  );
  if (candidatos.length < cantidad) return null;
  const elegidos = [];
  for (let i = 0; i < cantidad; i++) {
    elegidos.push(porRango.get(candidatos[i])[0]);
  }
  return elegidos;
}

function generarEscalera(pool, porRango, modo = 'normal') {
  const secuencias = [];
  if (modo === 'real') {
    secuencias.push(['10', 'J', 'Q', 'K', 'A']);
  } else if (modo === 'color') {
    secuencias.push(['A', '2', '3', '4', '5']);
    for (let i = 0; i <= 7; i++) secuencias.push(RANGOS.slice(i, i + 5)); // hasta 9-10-J-Q-K
  } else {
    secuencias.push(['A', '2', '3', '4', '5']);
    for (let i = 0; i <= 8; i++) secuencias.push(RANGOS.slice(i, i + 5)); // hasta 10-J-Q-K-A
  }

  const seqs = barajar(secuencias);

  if (modo === 'real' || modo === 'color') {
    const poolSet = new Set(pool);
    for (const palo of barajar(PALOS)) {
      for (const seq of seqs) {
        const mano = seq.map((r) => `${r}${palo}`);
        if (mano.every((c) => poolSet.has(c))) return mano;
      }
    }
    return null;
  }

  for (const seq of seqs) {
    if (!seq.every((r) => (porRango.get(r)?.length || 0) >= 1)) continue;
    for (let intento = 0; intento < 12; intento++) {
      const mano = seq.map((r) => {
        const opciones = porRango.get(r);
        return opciones[Math.floor(Math.random() * opciones.length)];
      });
      if (evaluarMano(mano).categoria === 5) return mano;
    }
  }
  return null;
}

function normalizarTipoMano(tipo) {
  const t = normalizarTexto(tipo).trim();
  if (t === 'trío' || t === 'trio') return 'trio';
  if (t === 'poker' || t === 'cuatro iguales') return 'poker';
  if (t === 'full house' || t === 'full') return 'full';
  if (t === 'dos parejas' || t === 'doble pareja') return 'doble pareja';
  if (t === 'escalera real') return 'escalera real';
  if (t === 'escalera color') return 'escalera color';
  if (t === 'escalera') return 'escalera';
  if (t === 'color') return 'color';
  if (t === 'pareja' || t === 'par') return 'pareja';
  if (t === 'carta alta') return 'carta alta';
  return 'aleatoria';
}

export function generarManoPorTipo(tipo = 'aleatoria', excluir = []) {
  const tipoNorm = normalizarTipoMano(tipo);
  const exclSet = new Set(normalizarCartas(excluir));
  const pool = barajar(crearMazo().filter((c) => !exclSet.has(c)));
  const porRango = agruparPorRango(pool);
  const porPalo = agruparPorPalo(pool);

  const rangosConMin = (min) =>
    barajar(RANGOS.filter((r) => (porRango.get(r)?.length || 0) >= min));

  if (tipoNorm === 'pareja') {
    const elegibles = rangosConMin(2);
    for (const r of elegibles) {
      const par = porRango.get(r).slice(0, 2);
      const kickers = tomarKickersDistintos(porRango, new Set([r]), 3);
      if (kickers) {
        const mano = [...par, ...kickers];
        if (evaluarMano(mano).categoria === 2) return mano;
      }
    }
  }

  if (tipoNorm === 'doble pareja') {
    const elegibles = rangosConMin(2);
    if (elegibles.length >= 2) {
      const [r1, r2] = elegibles;
      const base = [...porRango.get(r1).slice(0, 2), ...porRango.get(r2).slice(0, 2)];
      const kicker = tomarKickersDistintos(porRango, new Set([r1, r2]), 1);
      if (kicker) {
        const mano = [...base, ...kicker];
        if (evaluarMano(mano).categoria === 3) return mano;
      }
    }
  }

  if (tipoNorm === 'trio') {
    const elegibles = rangosConMin(3);
    for (const r of elegibles) {
      const trio = porRango.get(r).slice(0, 3);
      const kickers = tomarKickersDistintos(porRango, new Set([r]), 2);
      if (kickers) {
        const mano = [...trio, ...kickers];
        if (evaluarMano(mano).categoria === 4) return mano;
      }
    }
  }

  if (tipoNorm === 'full') {
    const tríos = rangosConMin(3);
    for (const r3 of tríos) {
      const pares = rangosConMin(2).filter((r) => r !== r3);
      if (pares.length) {
        const mano = [...porRango.get(r3).slice(0, 3), ...porRango.get(pares[0]).slice(0, 2)];
        if (evaluarMano(mano).categoria === 7) return mano;
      }
    }
  }

  if (tipoNorm === 'poker') {
    const elegibles = rangosConMin(4);
    for (const r of elegibles) {
      const quad = porRango.get(r).slice(0, 4);
      const kicker = tomarKickersDistintos(porRango, new Set([r]), 1);
      if (kicker) {
        const mano = [...quad, ...kicker];
        if (evaluarMano(mano).categoria === 8) return mano;
      }
    }
  }

  if (tipoNorm === 'color') {
    const palosElegibles = barajar(PALOS.filter((p) => (porPalo.get(p)?.length || 0) >= 5));
    for (const p of palosElegibles) {
      for (let intento = 0; intento < 25; intento++) {
        const mano = barajar(porPalo.get(p)).slice(0, 5);
        if (evaluarMano(mano).categoria === 6) return mano;
      }
    }
  }

  if (tipoNorm === 'escalera') {
    const mano = generarEscalera(pool, porRango, 'normal');
    if (mano) return mano;
  }

  if (tipoNorm === 'escalera color') {
    const mano = generarEscalera(pool, porRango, 'color');
    if (mano) return mano;
  }

  if (tipoNorm === 'escalera real') {
    const mano = generarEscalera(pool, porRango, 'real');
    if (mano) return mano;
  }

  if (tipoNorm === 'carta alta') {
    for (let intento = 0; intento < 30; intento++) {
      const mano = tomarKickersDistintos(porRango, new Set(), 5);
      if (mano && evaluarMano(mano).categoria === 1) return mano;
    }
  }

  return pool.slice(0, 5);
}

function detectarPatronEnEtiqueta(etiqueta) {
  const norm = normalizarTexto(etiqueta);
  for (const p of ETIQUETA_PATRONES) {
    const re = new RegExp(`\\b${p.clave}\\b`, 'i');
    if (re.test(norm)) return p;
  }
  return null;
}

function asegurarManoValida(cartasRaw, etiqueta, excluir = []) {
  const formatoOk =
    Array.isArray(cartasRaw) &&
    cartasRaw.length === 5 &&
    cartasRaw.every(esFormatoCartaValido);

  if (formatoOk) {
    const norm = normalizarCartas(cartasRaw);
    if (sonCartasUnicas(norm) && !haySolapamiento(norm, excluir)) {
      return { cartas: norm, reparada: false };
    }
  }

  const patron = detectarPatronEnEtiqueta(etiqueta);
  const tipoObjetivo = patron
    ? patron.tipo
    : formatoOk
      ? CATEGORIA_A_TIPO[evaluarMano(cartasRaw).categoria] || 'aleatoria'
      : 'aleatoria';

  return {
    cartas: generarManoPorTipo(tipoObjetivo, excluir),
    reparada: true,
  };
}

function sincronizarEtiqueta(etiqueta, ev) {
  if (!etiqueta) return ev.nombre;
  const patron = detectarPatronEnEtiqueta(etiqueta);
  if (patron && patron.categoria !== ev.categoria) {
    return ev.nombre;
  }
  return etiqueta;
}

function repararBloqueDescarte(b) {
  const izqRaw = b.izquierda?.cartas || [];
  const derRaw = b.derecha?.cartas || [];
  const descartadas = Array.isArray(b.izquierda?.descartadasIndices)
    ? b.izquierda.descartadasIndices
    : [];
  const nuevas = Array.isArray(b.derecha?.nuevasIndices) ? b.derecha.nuevasIndices : [];

  const antes = normalizarCartas(izqRaw);
  const despues = normalizarCartas(derRaw);
  if (antes.length !== 5 || despues.length !== 5) return b;

  // Garantizar que ninguna carta de "antes" se duplique
  const usadosAntes = new Set();
  const mazoLibre = () => barajar(crearMazo().filter((c) => !usadosAntes.has(c) && !despues.includes(c)));
  for (let i = 0; i < 5; i++) {
    if (!esFormatoCartaValido(izqRaw[i]) || usadosAntes.has(antes[i])) {
      antes[i] = mazoLibre()[0] || antes[i];
    }
    usadosAntes.add(antes[i]);
  }

  // Garantizar que las descartadas nunca reaparezcan como cartas nuevas
  const setDescartadas = new Set(descartadas.map((idx) => antes[idx]).filter(Boolean));
  const setNuevasIdx = new Set(nuevas);
  const usadosDespues = new Set();

  for (let i = 0; i < 5; i++) {
    const chocaConDescartada = setNuevasIdx.has(i) && (setDescartadas.has(despues[i]) || usadosAntes.has(despues[i]));
    if (!esFormatoCartaValido(derRaw[i]) || usadosDespues.has(despues[i]) || chocaConDescartada) {
      const reemplazo = barajar(
        crearMazo().filter(
          (c) => !usadosAntes.has(c) && !usadosDespues.has(c) && !setDescartadas.has(c) && !despues.includes(c)
        )
      )[0];
      if (reemplazo) despues[i] = reemplazo;
    }
    usadosDespues.add(despues[i]);
  }

  const evalAntes = evaluarMano(antes);
  const evalDespues = evaluarMano(despues);
  const { ganador: _ignorado, ...resto } = b;

  return {
    ...resto,
    izquierda: {
      ...b.izquierda,
      cartas: antes,
      resaltarIndices: Array.isArray(b.izquierda?.resaltarIndices)
        ? b.izquierda.resaltarIndices
        : evalAntes.indicesClave,
      manoDetectada: evalAntes.nombre,
    },
    derecha: {
      ...b.derecha,
      cartas: despues,
      resaltarIndices: Array.isArray(b.derecha?.resaltarIndices)
        ? b.derecha.resaltarIndices
        : evalDespues.indicesClave,
      manoDetectada: evalDespues.nombre,
    },
    conclusion:
      b.conclusion || `Tras cambiar cartas, la mano pasa de ${evalAntes.nombre} a ${evalDespues.nombre}.`,
  };
}

export function validarYEnriquecerBloques(respuesta) {
  if (!respuesta || !Array.isArray(respuesta.bloques)) return respuesta;

  const bloques = respuesta.bloques.map((b) => {
    if (!b || typeof b !== 'object') return b;

    // 1. Escena individual
    if (b.tipo === 'escena' && Array.isArray(b.cartas) && b.cartas.length === 5) {
      if (b.bocaAbajo) return { ...b, cartas: normalizarCartas(b.cartas) };
      const { cartas } = asegurarManoValida(b.cartas, b.subtitulo || b.titulo, []);
      const ev = evaluarMano(cartas);
      return {
        ...b,
        cartas,
        resaltarIndices: b.resaltarManual
          ? b.resaltarIndices || ev.indicesClave
          : ev.indicesClave,
        subtitulo: b.subtitulo || ev.nombre,
      };
    }

    // 2. Comparación (antes/después de descarte vs. contraste entre dos manos)
    if (
      b.tipo === 'comparacion' &&
      Array.isArray(b.izquierda?.cartas) &&
      Array.isArray(b.derecha?.cartas)
    ) {
      const esAntesDespues =
        Array.isArray(b.izquierda?.descartadasIndices) ||
        Array.isArray(b.derecha?.nuevasIndices);

      if (esAntesDespues) {
        return repararBloqueDescarte(b);
      }

      if (b.izquierda.cartas.length === 5 && b.derecha.cartas.length === 5) {
        const resA = asegurarManoValida(b.izquierda.cartas, b.izquierda.etiqueta, []);
        const resB = asegurarManoValida(b.derecha.cartas, b.derecha.etiqueta, resA.cartas);
        const comp = compararManos(resA.cartas, resB.cartas);

        const labelA = sincronizarEtiqueta(b.izquierda.etiqueta, comp.evalA);
        const labelB = sincronizarEtiqueta(b.derecha.etiqueta, comp.evalB);

        const ganadorTexto =
          comp.ganador === 'A'
            ? `Gana ${labelA} (${comp.evalA.nombre} supera a ${comp.evalB.nombre}).`
            : comp.ganador === 'B'
              ? `Gana ${labelB} (${comp.evalB.nombre} supera a ${comp.evalA.nombre}).`
              : `Empate entre ambas manos (${comp.evalA.nombre}).`;

        return {
          ...b,
          izquierda: {
            ...b.izquierda,
            etiqueta: labelA,
            cartas: resA.cartas,
            resaltarIndices: comp.evalA.indicesClave,
            manoDetectada: comp.evalA.nombre,
          },
          derecha: {
            ...b.derecha,
            etiqueta: labelB,
            cartas: resB.cartas,
            resaltarIndices: comp.evalB.indicesClave,
            manoDetectada: comp.evalB.nombre,
          },
          ganador: comp.ganador,
          conclusion: ganadorTexto,
        };
      }
    }

    // 3. Práctica (garantizar manos sin duplicados y respuesta exacta en retos A vs B)
    if (b.tipo === 'practica' && Array.isArray(b.cartasA) && Array.isArray(b.cartasB)) {
      const sonDosManosCompletas = b.cartasA.length === 5 && b.cartasB.length === 5;
      if (!sonDosManosCompletas) {
        return {
          ...b,
          cartasA: normalizarCartas(b.cartasA),
          cartasB: normalizarCartas(b.cartasB),
        };
      }

      const resA = asegurarManoValida(b.cartasA, b.labelA, []);
      const resB = asegurarManoValida(b.cartasB, b.labelB, resA.cartas);
      const esQuizGanadorAB =
        Array.isArray(b.opciones) &&
        b.opciones.length === 2 &&
        /^gana\s+(mano\s*)?a\b/i.test(b.opciones[0].trim()) &&
        /^gana\s+(mano\s*)?b\b/i.test(b.opciones[1].trim());

      if (esQuizGanadorAB) {
        const comp = compararManos(resA.cartas, resB.cartas);
        if (comp.ganador === 'A' || comp.ganador === 'B') {
          const indiceCorrecto = comp.ganador === 'A' ? 0 : 1;
          const explicacion =
            indiceCorrecto === 0
              ? `Mano A forma ${comp.evalA.nombre}, que supera a Mano B (${comp.evalB.nombre}).`
              : `Mano B forma ${comp.evalB.nombre}, que supera a Mano A (${comp.evalA.nombre}).`;
          return {
            ...b,
            cartasA: resA.cartas,
            cartasB: resB.cartas,
            indiceCorrecto,
            explicacion,
          };
        }
      }

      return { ...b, cartasA: resA.cartas, cartasB: resB.cartas };
    }

    return b;
  });

  return { ...respuesta, bloques };
}
