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

export function parsearCarta(texto) {
  const s = String(texto || '').trim().toUpperCase();
  const palo = PALOS.find((p) => s.includes(p)) || '♠';
  const rangoStr = s.replace(/[♠♥♦♣\s]/g, '');
  const rango = RANGOS.includes(rangoStr) ? rangoStr : '2';
  return {
    texto: `${rango}${palo}`,
    rango,
    palo,
    valor: VALOR_NUM[rango],
    roja: palo === '♥' || palo === '♦',
  };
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

export function generarManoPorTipo(tipo = 'aleatoria', excluir = []) {
  const pool = barajar(crearMazo().filter((c) => !excluir.includes(c)));

  const tomar = (rango, usados) => {
    const idx = pool.findIndex((c) => parsearCarta(c).rango === rango && !usados.includes(c));
    if (idx === -1) return null;
    const [carta] = pool.splice(idx, 1);
    usados.push(carta);
    return carta;
  };

  const completar = (usados, cantidad = 5) => {
    for (const c of pool) {
      if (usados.length >= cantidad) break;
      if (!usados.includes(c)) usados.push(c);
    }
    return usados;
  };

  const usados = [];
  if (tipo === 'pareja') {
    const r = RANGOS[Math.floor(Math.random() * RANGOS.length)];
    tomar(r, usados);
    tomar(r, usados);
    const restantes = pool.filter((c) => parsearCarta(c).rango !== r);
    const vistos = new Set([r]);
    for (const c of restantes) {
      if (usados.length >= 5) break;
      const rg = parsearCarta(c).rango;
      if (!vistos.has(rg)) {
        vistos.add(rg);
        usados.push(c);
      }
    }
    return completar(usados);
  }

  if (tipo === 'doble pareja') {
    const rs = barajar(RANGOS).slice(0, 2);
    tomar(rs[0], usados);
    tomar(rs[0], usados);
    tomar(rs[1], usados);
    tomar(rs[1], usados);
    const kicker = pool.find((c) => !rs.includes(parsearCarta(c).rango));
    if (kicker) usados.push(kicker);
    return completar(usados);
  }

  if (tipo === 'trio') {
    const r = RANGOS[Math.floor(Math.random() * RANGOS.length)];
    tomar(r, usados);
    tomar(r, usados);
    tomar(r, usados);
    const distintos = new Set([r]);
    for (const c of pool) {
      if (usados.length >= 5) break;
      const rg = parsearCarta(c).rango;
      if (!distintos.has(rg)) {
        distintos.add(rg);
        usados.push(c);
      }
    }
    return completar(usados);
  }

  if (tipo === 'escalera') {
    const start = Math.floor(Math.random() * 8); // 2..9
    const slice = RANGOS.slice(start, start + 5);
    for (let i = 0; i < slice.length; i++) {
      const c = pool.find((x) => parsearCarta(x).rango === slice[i] && (!usados.length || parsearCarta(x).palo !== parsearCarta(usados[usados.length - 1]).palo));
      if (c) usados.push(c);
    }
    return usados.length === 5 ? usados : ['5♠', '6♦', '7♣', '8♥', '9♠'];
  }

  if (tipo === 'color') {
    const palo = PALOS[Math.floor(Math.random() * PALOS.length)];
    return pool.filter((c) => parsearCarta(c).palo === palo).slice(0, 5);
  }

  if (tipo === 'full') {
    const rs = barajar(RANGOS).slice(0, 2);
    tomar(rs[0], usados);
    tomar(rs[0], usados);
    tomar(rs[0], usados);
    tomar(rs[1], usados);
    tomar(rs[1], usados);
    return completar(usados);
  }

  if (tipo === 'poker') {
    const r = RANGOS[Math.floor(Math.random() * RANGOS.length)];
    tomar(r, usados);
    tomar(r, usados);
    tomar(r, usados);
    tomar(r, usados);
    return completar(usados);
  }

  return pool.slice(0, 5);
}

export function validarYEnriquecerBloques(respuesta) {
  if (!respuesta || !Array.isArray(respuesta.bloques)) return respuesta;
  const bloques = respuesta.bloques.map((b) => {
    if (b.tipo === 'escena' && Array.isArray(b.cartas) && b.cartas.length === 5 && !b.bocaAbajo) {
      const ev = evaluarMano(b.cartas);
      return {
        ...b,
        resaltarIndices: Array.isArray(b.resaltarIndices) && b.resaltarIndices.length
          ? b.resaltarIndices
          : ev.indicesClave,
        subtitulo: b.subtitulo || ev.nombre,
      };
    }
    if (b.tipo === 'comparacion' && b.izquierda?.cartas?.length === 5 && b.derecha?.cartas?.length === 5) {
      const comp = compararManos(b.izquierda.cartas, b.derecha.cartas);
      const ganadorTexto =
        comp.ganador === 'A'
          ? `Gana ${b.izquierda.etiqueta || 'la izquierda'} (${comp.evalA.nombre} supera a ${comp.evalB.nombre}).`
          : comp.ganador === 'B'
            ? `Gana ${b.derecha.etiqueta || 'la derecha'} (${comp.evalB.nombre} supera a ${comp.evalA.nombre}).`
            : `Empate entre ambas manos (${comp.evalA.nombre}).`;
      return {
        ...b,
        izquierda: {
          ...b.izquierda,
          resaltarIndices: comp.evalA.indicesClave,
          manoDetectada: comp.evalA.nombre,
        },
        derecha: {
          ...b.derecha,
          resaltarIndices: comp.evalB.indicesClave,
          manoDetectada: comp.evalB.nombre,
        },
        ganador: comp.ganador,
        conclusion: ganadorTexto,
      };
    }
    return b;
  });
  return { ...respuesta, bloques };
}
