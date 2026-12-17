import { GUIA_MANOS, parsearCarta } from './poker.js';
import { interpretarEntrada } from './tutor.js';

const LANE_COLORS = ['#0b6b50', '#2563eb', '#7c3aed', '#d97706', '#0f766e', '#db2777'];
const TIPO_COLORS = {
  concepto: '#0b6b50',
  comparacion: '#2563eb',
  secuencia: '#d97706',
  escena: '#0f766e',
  practica: '#7c3aed',
};

const PLACEHOLDER_DEFAULT = 'Escribe tu duda, una comparación o pide un caso práctico...';

const state = {
  // nodo: { id, num, parentId, titulo, etiqueta, resumenNodo, intencion, capas, consulta, respuestaBreve, practicaCorrecta, proveedor, motivoFallback, bloques, sugerencias, pasoActivo, practicaRespuesta, actualizaciones }
  nodos: [],
  nextNum: 1,
  nodoActivoId: null,
  modoNuevaRaiz: false,
  vistaGrafo: 'arbol', // 'arbol' | 'mapa'
  mapaModalAbierto: false,
  cargando: false,
  preguntaEnCurso: '',
  panelWidth: null,
  miniMap: { tx: 16, ty: 16, scale: 0.72 },
  fullMap: { tx: 40, ty: 40, scale: 1 },
  temasVistos: [], // memoria invisible de la sesión
};

const els = {
  workspace: document.getElementById('workspace'),
  graphPanel: document.getElementById('graph-panel'),
  panelResizer: document.getElementById('panel-resizer'),
  modoIndicador: document.getElementById('modo-indicador'),
  graphCount: document.getElementById('graph-count'),
  graphLegend: document.getElementById('graph-legend'),
  tabArbol: document.getElementById('tab-arbol'),
  tabMapa: document.getElementById('tab-mapa'),
  btnExpandirMapa: document.getElementById('btn-expandir-mapa'),
  btnNuevaRaizPanel: document.getElementById('btn-nueva-raiz-panel'),
  graphTreeView: document.getElementById('graph-tree-view'),
  graphMapView: document.getElementById('graph-map-view'),
  miniMapViewport: document.getElementById('mini-map-viewport'),
  miniMapStage: document.getElementById('mini-map-stage'),
  btnMapZoomOut: document.getElementById('btn-map-zoom-out'),
  btnMapZoomIn: document.getElementById('btn-map-zoom-in'),
  btnMapFit: document.getElementById('btn-map-fit'),
  mapaModal: document.getElementById('mapa-modal'),
  mapaModalCount: document.getElementById('mapa-modal-count'),
  fullMapViewport: document.getElementById('full-map-viewport'),
  fullMapStage: document.getElementById('full-map-stage'),
  btnModalZoomOut: document.getElementById('btn-modal-zoom-out'),
  btnModalZoomIn: document.getElementById('btn-modal-zoom-in'),
  btnModalFit: document.getElementById('btn-modal-fit'),
  btnModalNuevaRaiz: document.getElementById('btn-modal-nueva-raiz'),
  btnCerrarMapa: document.getElementById('btn-cerrar-mapa'),
  canvas: document.getElementById('canvas'),
  contextBar: document.getElementById('context-bar'),
  sugerencias: document.getElementById('sugerencias'),
  form: document.getElementById('prompt-form'),
  input: document.getElementById('prompt-input'),
  btnEnviar: document.getElementById('btn-enviar'),
  btnReiniciar: document.getElementById('btn-reiniciar'),
  btnGuia: document.getElementById('btn-guia'),
  btnCerrarGuia: document.getElementById('btn-cerrar-guia'),
  guiaBackdrop: document.getElementById('guia-backdrop'),
  guiaContenido: document.getElementById('guia-contenido'),
};

function nodoActivo() {
  return state.nodos.find((n) => n.id === state.nodoActivoId) || null;
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function normalizarClave(str) {
  return String(str || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

function registrarTemaVisto(titulo) {
  const limpio = String(titulo || '').trim();
  if (!limpio) return;
  if (!state.temasVistos.includes(limpio)) {
    state.temasVistos.push(limpio);
    if (state.temasVistos.length > 15) state.temasVistos.shift();
  }
}

function derivarCapasDeBloques(bloques = []) {
  const list = Array.isArray(bloques) ? bloques : [];
  return {
    teoria: list.some((b) => b?.tipo === 'concepto'),
    explorar: list.some((b) => b?.tipo === 'escena' || b?.tipo === 'comparacion' || b?.tipo === 'secuencia'),
    practica: list.some((b) => b?.tipo === 'practica'),
  };
}

function resumirBloquesTexto(bloques = []) {
  const partes = [];
  for (const b of bloques || []) {
    if (b.tipo === 'concepto' && b.texto) {
      partes.push(String(b.texto).replace(/\s+/g, ' ').trim());
    } else if (b.tipo === 'practica' && b.pregunta) {
      const cartas = [
        b.cartasA?.length ? `Mano A [${b.cartasA.join(' ')}]` : '',
        b.cartasB?.length ? `Mano B [${b.cartasB.join(' ')}]` : '',
      ]
        .filter(Boolean)
        .join(', ');
      partes.push(`Pregunta: ${String(b.pregunta).replace(/\s+/g, ' ').trim()}${cartas ? ` (${cartas})` : ''}`);
    } else if (b.tipo === 'comparacion') {
      const izq = b.izquierda?.cartas?.length ? `${b.izquierda.etiqueta || 'A'} [${b.izquierda.cartas.join(' ')}]` : '';
      const der = b.derecha?.cartas?.length ? `${b.derecha.etiqueta || 'B'} [${b.derecha.cartas.join(' ')}]` : '';
      partes.push([izq && der ? `Comparación: ${izq} vs ${der}` : '', b.conclusion || ''].filter(Boolean).join('. '));
    } else if (b.tipo === 'secuencia' && b.conclusion) {
      partes.push(String(b.conclusion).replace(/\s+/g, ' ').trim());
    } else if (b.tipo === 'escena') {
      const cartas = b.cartas?.length ? `Escena [${b.cartas.join(' ')}]` : '';
      partes.push([cartas, b.nota || ''].filter(Boolean).join('. '));
    }
  }
  const unido = partes.join(' | ');
  return unido.length > 420 ? `${unido.slice(0, 417)}...` : unido;
}

function rutaDelNodo(nodoId, maxItems = 8) {
  const porId = new Map(state.nodos.map((n) => [n.id, n]));
  const vistos = new Set();
  const camino = [];
  let cur = nodoId ? porId.get(nodoId) : null;
  while (cur && !vistos.has(cur.id)) {
    vistos.add(cur.id);
    camino.push(cur);
    cur = cur.parentId ? porId.get(cur.parentId) : null;
  }
  camino.reverse();
  return camino.slice(-maxItems).map((n) => ({
    num: n.num,
    titulo: n.titulo,
    intencion: n.intencion,
    capas: n.capas || derivarCapasDeBloques(n.bloques),
    consulta: n.consulta || '',
    respuestaBreve: n.respuestaBreve || '',
    practicaCorrecta: typeof n.practicaCorrecta === 'boolean' ? n.practicaCorrecta : null,
  }));
}

function colorDeTipo(etiqueta) {
  const k = normalizarClave(etiqueta);
  if (k.includes('compar')) return TIPO_COLORS.comparacion;
  if (k.includes('secuen')) return TIPO_COLORS.secuencia;
  if (k.includes('escena')) return TIPO_COLORS.escena;
  if (k.includes('pract')) return TIPO_COLORS.practica;
  return TIPO_COLORS.concepto;
}

function colorDeCarril(lane) {
  return LANE_COLORS[Math.max(0, lane) % LANE_COLORS.length];
}

function ancestrosDelActivo() {
  const set = new Set();
  const porId = new Map(state.nodos.map((n) => [n.id, n]));
  let cur = porId.get(state.nodoActivoId);
  while (cur && !set.has(cur.id)) {
    set.add(cur.id);
    cur = cur.parentId ? porId.get(cur.parentId) : null;
  }
  return set;
}

function tieneBifurcaciones() {
  const count = new Map();
  let raices = 0;
  const ids = new Set(state.nodos.map((n) => n.id));
  for (const n of state.nodos) {
    if (n.parentId && ids.has(n.parentId)) {
      count.set(n.parentId, (count.get(n.parentId) || 0) + 1);
      if (count.get(n.parentId) > 1) return true;
    } else {
      raices += 1;
      if (raices > 1) return true;
    }
  }
  return false;
}

/* =========================================================
 * Estructura de grafo con carriles sin cruces (Git-Graph)
 * ========================================================= */
function calcularEstructuraArbol() {
  const porId = new Map(state.nodos.map((n) => [n.id, n]));
  const hijos = new Map();
  const raices = [];

  for (const n of state.nodos) {
    if (n.parentId && porId.has(n.parentId)) {
      if (!hijos.has(n.parentId)) hijos.set(n.parentId, []);
      hijos.get(n.parentId).push(n);
    } else {
      raices.push(n);
    }
  }

  const rows = [];
  const visitar = (nodo, depth, rootIdx) => {
    rows.push({
      nodo,
      depth,
      rootIdx,
      esNuevaRaiz: depth === 0 && rootIdx > 0,
      lane: 0,
      isFork: false,
      parentNum: nodo.parentId && porId.has(nodo.parentId) ? porId.get(nodo.parentId).num : null,
      cantHijos: (hijos.get(nodo.id) || []).length,
    });
    const list = hijos.get(nodo.id) || [];
    for (const h of list) visitar(h, depth + 1, rootIdx);
  };

  raices.forEach((r, idx) => visitar(r, 0, idx));

  const rowIdxPorId = new Map(rows.map((r, idx) => [r.nodo.id, idx]));
  const ocupados = new Map();

  const carrilLibre = (lane, lo, hi) => {
    const arr = ocupados.get(lane) || [];
    for (const [a, b] of arr) {
      if (!(hi < a || lo > b)) return false;
    }
    return true;
  };

  const ocuparCarril = (lane, lo, hi) => {
    if (!ocupados.has(lane)) ocupados.set(lane, []);
    ocupados.get(lane).push([lo, hi]);
  };

  const edges = [];
  rows.forEach((r, rIdx) => {
    const pid = r.nodo.parentId;
    if (pid && rowIdxPorId.has(pid)) {
      const pIdx = rowIdxPorId.get(pid);
      const p = rows[pIdx];
      const listaHijos = hijos.get(pid) || [];
      const esPrimerHijo = listaHijos[0]?.id === r.nodo.id;

      if (esPrimerHijo && carrilLibre(p.lane, pIdx + 1, rIdx)) {
        r.lane = p.lane;
        r.isFork = false;
        ocuparCarril(r.lane, pIdx + 1, rIdx);
      } else {
        let lane = p.lane + 1;
        while (!carrilLibre(lane, pIdx + 1, rIdx)) lane += 1;
        r.lane = lane;
        r.isFork = true;
        ocuparCarril(lane, pIdx + 1, rIdx);
      }

      edges.push({
        fromIdx: pIdx,
        toIdx: rIdx,
        fromId: p.nodo.id,
        toId: r.nodo.id,
        fromLane: p.lane,
        toLane: r.lane,
        isFork: r.isFork,
      });
    } else {
      let lane = 0;
      while (!carrilLibre(lane, rIdx, rIdx)) lane += 1;
      r.lane = lane;
      ocuparCarril(lane, rIdx, rIdx);
    }
  });

  const maxLane = rows.reduce((m, r) => Math.max(m, r.lane), 0);
  return { rows, edges, maxLane };
}

/* =========================================================
 * Render vista Árbol (con conectores SVG precisos)
 * ========================================================= */
let treeResizeObserver = null;

function dibujarConectoresArbol(wrapEl, svgEl, rows, edges) {
  const wrapRect = wrapEl.getBoundingClientRect();
  const h = Math.max(wrapEl.scrollHeight, wrapRect.height);
  const w = Math.max(wrapEl.scrollWidth, wrapRect.width);
  svgEl.setAttribute('width', String(w));
  svgEl.setAttribute('height', String(h));
  svgEl.setAttribute('viewBox', `0 0 ${w} ${h}`);

  const dotEls = wrapEl.querySelectorAll('.tree-dot');
  const centros = [];
  dotEls.forEach((dot) => {
    const r = dot.getBoundingClientRect();
    centros.push({
      x: r.left - wrapRect.left + r.width / 2,
      y: r.top - wrapRect.top + r.height / 2,
    });
  });

  const enRuta = ancestrosDelActivo();
  const hayRamas = tieneBifurcaciones();

  const paths = edges
    .map((e) => {
      const p1 = centros[e.fromIdx];
      const p2 = centros[e.toIdx];
      if (!p1 || !p2) return '';

      const x1 = p1.x;
      const y1 = p1.y;
      const x2 = p2.x;
      const y2 = p2.y;
      let d;
      if (Math.abs(x1 - x2) < 1) {
        d = `M ${x1.toFixed(1)} ${y1.toFixed(1)} L ${x2.toFixed(1)} ${y2.toFixed(1)}`;
      } else {
        const bend = Math.min(36, Math.max(20, (y2 - y1) * 0.42));
        d = `M ${x1.toFixed(1)} ${y1.toFixed(1)} C ${x1.toFixed(1)} ${(y1 + bend * 0.62).toFixed(1)}, ${x2.toFixed(1)} ${(y1 + bend * 0.25).toFixed(1)}, ${x2.toFixed(1)} ${(y1 + bend).toFixed(1)} L ${x2.toFixed(1)} ${y2.toFixed(1)}`;
      }

      const edgeActivo = enRuta.has(e.fromId) && enRuta.has(e.toId);
      const color = e.isFork ? colorDeCarril(e.toLane) : colorDeCarril(e.fromLane);
      const strokeW = edgeActivo ? 2.8 : 2.1;
      const opacity = !hayRamas ? 0.78 : edgeActivo ? 0.95 : 0.34;
      return `<path d="${d}" fill="none" stroke="${color}" stroke-width="${strokeW}" stroke-linecap="round" opacity="${opacity}" />`;
    })
    .join('');

  svgEl.innerHTML = paths;
}

function renderVistaArbol() {
  if (state.nodos.length === 0) {
    els.graphTreeView.innerHTML = `
      <p class="graph-empty">
        Los temas que explores aparecerán aquí conectados como un árbol visual. Si vuelves a un nodo previo (o pulsas <strong>⑂</strong>) y preguntas algo nuevo, verás salir una rama con su propio carril y color.
      </p>
    `;
    return;
  }

  const { rows, edges, maxLane } = calcularEstructuraArbol();
  const laneStep = 22;
  const laneOffset = 14;
  const railWidth = laneOffset * 2 + maxLane * laneStep;
  const enRuta = ancestrosDelActivo();
  const hayRamas = tieneBifurcaciones();

  const itemsHtml = rows
    .map((r) => {
      const n = r.nodo;
      const isActive = n.id === state.nodoActivoId;
      const inPath = enRuta.has(n.id);
      const laneColor = colorDeCarril(r.lane);
      const tipoColor = colorDeTipo(n.etiqueta);
      const dotLeft = laneOffset + r.lane * laneStep;

      const rowClasses = ['tree-row'];
      if (isActive) rowClasses.push('activo');
      if (inPath) rowClasses.push('en-ruta');
      if (hayRamas && !inPath) rowClasses.push('atenuado');

      const cardClasses = ['nodo-card'];
      if (isActive) cardClasses.push('activo');
      if (n.actualizaciones > 0) cardClasses.push('mutado');

      const divider = r.esNuevaRaiz ? `<div class="tree-root-divider">Tema independiente</div>` : '';
      const branchPill =
        r.isFork && r.parentNum != null
          ? `<span class="nodo-parent-pill" style="--lane-color:${laneColor}">↳ de #${r.parentNum}</span>`
          : '';
      const forkCountPill =
        r.cantHijos > 1
          ? `<span class="nodo-parent-pill" style="--lane-color:${laneColor}" title="Tiene ${r.cantHijos} salidas">${r.cantHijos} ramas</span>`
          : '';
      const updBadge = n.actualizaciones > 0 ? `<em class="nodo-tag-upd">×${n.actualizaciones + 1}</em>` : '';

      return `
        ${divider}
        <div class="${rowClasses.join(' ')}" data-nodo-id="${escapeHtml(n.id)}">
          <div class="tree-rail-cell" style="width:${railWidth}px">
            <button
              type="button"
              class="tree-dot"
              style="left:${dotLeft}px; --lane-color:${laneColor}"
              data-select-id="${escapeHtml(n.id)}"
              title="Ir al nodo #${n.num}"
              aria-label="Nodo ${n.num}: ${escapeHtml(n.titulo)}"
            >${n.num}</button>
          </div>
          <div
            class="${cardClasses.join(' ')}"
            style="--tipo-color:${tipoColor}; --lane-color:${laneColor}"
            role="button"
            tabindex="0"
            data-select-id="${escapeHtml(n.id)}"
          >
            <div class="nodo-head">
              <div class="nodo-badges">
                <span class="nodo-tipo">${escapeHtml(n.etiqueta || 'Idea')}</span>
                ${branchPill}
                ${forkCountPill}
              </div>
              <div class="nodo-right-meta">
                ${updBadge}
                <button
                  type="button"
                  class="btn-ramificar"
                  data-branch-id="${escapeHtml(n.id)}"
                  title="Ramificar una pregunta nueva desde #${n.num}"
                  aria-label="Ramificar desde nodo ${n.num}"
                >⑂</button>
              </div>
            </div>
            <div class="nodo-titulo">${escapeHtml(n.titulo)}</div>
            <div class="nodo-resumen">${escapeHtml(n.resumenNodo || '')}</div>
          </div>
        </div>
      `;
    })
    .join('');

  els.graphTreeView.innerHTML = `
    <div class="tree-wrap" id="tree-wrap">
      <svg class="tree-svg" id="tree-svg" aria-hidden="true"></svg>
      ${itemsHtml}
    </div>
  `;

  const wrapEl = document.getElementById('tree-wrap');
  const svgEl = document.getElementById('tree-svg');

  els.graphTreeView.querySelectorAll('[data-select-id]').forEach((el) => {
    el.addEventListener('click', (e) => {
      if (e.target.closest('[data-branch-id]')) return;
      seleccionarNodo(el.dataset.selectId);
    });
    el.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        seleccionarNodo(el.dataset.selectId);
      }
    });
  });

  els.graphTreeView.querySelectorAll('[data-branch-id]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      iniciarRamaDesde(btn.dataset.branchId);
    });
  });

  requestAnimationFrame(() => dibujarConectoresArbol(wrapEl, svgEl, rows, edges));

  if (treeResizeObserver) treeResizeObserver.disconnect();
  treeResizeObserver = new ResizeObserver(() => {
    if (wrapEl.isConnected && svgEl.isConnected) {
      dibujarConectoresArbol(wrapEl, svgEl, rows, edges);
    }
  });
  treeResizeObserver.observe(wrapEl);
}

/* =========================================================
 * Render vista Mapa 2D (árbol ordenado sin solapamientos)
 * ========================================================= */
function calcularLayoutMapa2D() {
  const CARD_W = 204;
  const CARD_H = 88;
  const GAP_X = 28;
  const ROOT_GAP = 64;
  const GAP_Y = 58;
  const PAD = 32;

  const porId = new Map(state.nodos.map((n) => [n.id, n]));
  const hijos = new Map();
  const raices = [];

  for (const n of state.nodos) {
    if (n.parentId && porId.has(n.parentId)) {
      if (!hijos.has(n.parentId)) hijos.set(n.parentId, []);
      hijos.get(n.parentId).push(n);
    } else {
      raices.push(n);
    }
  }

  const widthMap = new Map();
  const medir = (id) => {
    const ch = hijos.get(id) || [];
    if (!ch.length) {
      widthMap.set(id, CARD_W);
      return CARD_W;
    }
    const sum = ch.reduce((acc, c) => acc + medir(c.id), 0) + (ch.length - 1) * GAP_X;
    const w = Math.max(CARD_W, sum);
    widthMap.set(id, w);
    return w;
  };
  raices.forEach((r) => medir(r.id));

  const posMap = new Map();
  let maxX = 0;
  let maxY = 0;

  const posicionar = (id, leftX, depth) => {
    const subW = widthMap.get(id);
    const ch = hijos.get(id) || [];
    const y = PAD + depth * (CARD_H + GAP_Y);
    let cx;
    if (!ch.length) {
      cx = leftX + subW / 2;
    } else {
      const totalCh = ch.reduce((acc, c) => acc + widthMap.get(c.id), 0) + (ch.length - 1) * GAP_X;
      let cursor = leftX + (subW > totalCh ? (subW - totalCh) / 2 : 0);
      const centers = [];
      for (const c of ch) {
        centers.push(posicionar(c.id, cursor, depth + 1));
        cursor += widthMap.get(c.id) + GAP_X;
      }
      cx = (centers[0] + centers[centers.length - 1]) / 2;
    }
    const x = cx - CARD_W / 2;
    posMap.set(id, { x, y, cx, topY: y, bottomY: y + CARD_H, depth, cantHijos: ch.length });
    maxX = Math.max(maxX, x + CARD_W);
    maxY = Math.max(maxY, y + CARD_H);
    return cx;
  };

  let curX = PAD;
  raices.forEach((r) => {
    posicionar(r.id, curX, 0);
    curX += widthMap.get(r.id) + ROOT_GAP;
  });

  const edges = [];
  for (const n of state.nodos) {
    if (n.parentId && posMap.has(n.parentId)) {
      const pNode = porId.get(n.parentId);
      const pPos = posMap.get(n.parentId);
      const cPos = posMap.get(n.id);
      const ch = hijos.get(n.parentId) || [];
      const childOrder = ch.findIndex((x) => x.id === n.id);
      edges.push({
        fromId: n.parentId,
        toId: n.id,
        pPos,
        cPos,
        color: LANE_COLORS[childOrder % LANE_COLORS.length],
        parentNum: pNode.num,
      });
    }
  }

  return {
    posMap,
    edges,
    porId,
    worldW: Math.max(CARD_W + PAD * 2, maxX + PAD),
    worldH: Math.max(CARD_H + PAD * 2, maxY + PAD),
    CARD_W,
    CARD_H,
  };
}

function aplicarTransform(stageEl, viewState) {
  stageEl.style.transform = `translate(${viewState.tx}px, ${viewState.ty}px) scale(${viewState.scale})`;
}

function ajustarMapa(viewportEl, stageEl, viewState, worldW, worldH) {
  const rect = viewportEl.getBoundingClientRect();
  if (rect.width < 10 || rect.height < 10) return;
  const pad = 24;
  const s = Math.min(1.08, (rect.width - pad * 2) / worldW, (rect.height - pad * 2) / worldH);
  viewState.scale = Math.max(0.32, Math.min(1.2, s));
  viewState.tx = (rect.width - worldW * viewState.scale) / 2;
  viewState.ty = Math.max(16, (rect.height - worldH * viewState.scale) / 2);
  aplicarTransform(stageEl, viewState);
}

function renderMapaEn(viewportEl, stageEl, viewState, autoFit = false) {
  if (state.nodos.length === 0) {
    stageEl.style.width = '100%';
    stageEl.style.height = '100%';
    stageEl.style.transform = 'none';
    stageEl.innerHTML = `<div style="padding:24px; max-width:340px;"><p class="graph-empty">Aún no hay nodos en el mapa. Haz una pregunta abajo para crear el primer nodo.</p></div>`;
    return;
  }

  const { posMap, edges, porId, worldW, worldH } = calcularLayoutMapa2D();
  const enRuta = ancestrosDelActivo();
  const hayRamas = tieneBifurcaciones();

  stageEl.style.width = `${worldW}px`;
  stageEl.style.height = `${worldH}px`;

  const svgEdges = edges
    .map((e) => {
      const { pPos, cPos } = e;
      const midY = (pPos.bottomY + cPos.topY) / 2;
      const d = `M ${pPos.cx} ${pPos.bottomY} C ${pPos.cx} ${midY}, ${cPos.cx} ${midY}, ${cPos.cx} ${cPos.topY}`;
      const activo = enRuta.has(e.fromId) && enRuta.has(e.toId);
      const color = activo ? '#0b6b50' : e.color;
      const strokeW = activo ? 3 : 2;
      const opacity = !hayRamas ? 0.8 : activo ? 0.96 : 0.34;
      return `
        <path d="${d}" fill="none" stroke="${color}" stroke-width="${strokeW}" stroke-linecap="round" opacity="${opacity}" />
        <circle cx="${pPos.cx}" cy="${pPos.bottomY}" r="3.5" fill="${color}" opacity="${opacity}" />
        <circle cx="${cPos.cx}" cy="${cPos.topY}" r="3.5" fill="${color}" opacity="${opacity}" />
      `;
    })
    .join('');

  const nodesHtml = state.nodos
    .map((n) => {
      const pos = posMap.get(n.id);
      if (!pos) return '';
      const isActive = n.id === state.nodoActivoId;
      const inPath = enRuta.has(n.id);
      const tipoColor = colorDeTipo(n.etiqueta);
      const classes = ['map-node'];
      if (isActive) classes.push('activo');
      if (inPath) classes.push('en-ruta');
      if (hayRamas && !inPath) classes.push('atenuado');

      const parent = n.parentId && porId.has(n.parentId) ? porId.get(n.parentId) : null;
      const updBadge = n.actualizaciones > 0 ? `<em class="nodo-tag-upd">×${n.actualizaciones + 1}</em>` : '';
      const branchMeta = pos.cantHijos > 1 ? `<span class="map-node-branch">${pos.cantHijos} ramas</span>` : '';

      return `
        <div
          class="${classes.join(' ')}"
          style="left:${pos.x}px; top:${pos.y}px; --tipo-color:${tipoColor}"
          role="button"
          tabindex="0"
          data-map-select="${escapeHtml(n.id)}"
        >
          <div class="nodo-head">
            <div class="nodo-badges">
              <span class="nodo-tipo">${escapeHtml(n.etiqueta || 'Idea')}</span>
              <span class="map-node-num">#${n.num}</span>
              ${branchMeta}
            </div>
            <div class="nodo-right-meta">
              ${updBadge}
              <button
                type="button"
                class="btn-ramificar"
                data-map-branch="${escapeHtml(n.id)}"
                title="Ramificar desde #${n.num}"
              >⑂</button>
            </div>
          </div>
          <div class="nodo-titulo">${escapeHtml(n.titulo)}</div>
          <div class="nodo-resumen">${escapeHtml(parent ? `↳ de #${parent.num} · ` : '')}${escapeHtml(n.resumenNodo || '')}</div>
        </div>
      `;
    })
    .join('');

  stageEl.innerHTML = `
    <svg class="map-svg" width="${worldW}" height="${worldH}" viewBox="0 0 ${worldW} ${worldH}" aria-hidden="true">
      ${svgEdges}
    </svg>
    ${nodesHtml}
  `;

  stageEl.querySelectorAll('[data-map-select]').forEach((el) => {
    el.addEventListener('click', (e) => {
      if (e.target.closest('[data-map-branch]')) return;
      seleccionarNodo(el.dataset.mapSelect);
    });
    el.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        seleccionarNodo(el.dataset.mapSelect);
      }
    });
  });

  stageEl.querySelectorAll('[data-map-branch]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (state.mapaModalAbierto) cerrarModalMapa();
      iniciarRamaDesde(btn.dataset.mapBranch);
    });
  });

  if (autoFit) {
    requestAnimationFrame(() => ajustarMapa(viewportEl, stageEl, viewState, worldW, worldH));
  } else {
    aplicarTransform(stageEl, viewState);
  }
}

function conectarPanYZoom(viewportEl, stageEl, viewState) {
  let arrastrando = false;
  let startX = 0;
  let startY = 0;
  let origTx = 0;
  let origTy = 0;

  viewportEl.addEventListener('pointerdown', (e) => {
    if (e.target.closest('.map-node') || e.target.closest('button')) return;
    arrastrando = true;
    startX = e.clientX;
    startY = e.clientY;
    origTx = viewState.tx;
    origTy = viewState.ty;
    viewportEl.classList.add('arrastrando');
    viewportEl.setPointerCapture(e.pointerId);
  });

  viewportEl.addEventListener('pointermove', (e) => {
    if (!arrastrando) return;
    viewState.tx = origTx + (e.clientX - startX);
    viewState.ty = origTy + (e.clientY - startY);
    aplicarTransform(stageEl, viewState);
  });

  const terminar = () => {
    arrastrando = false;
    viewportEl.classList.remove('arrastrando');
  };
  viewportEl.addEventListener('pointerup', terminar);
  viewportEl.addEventListener('pointercancel', terminar);

  viewportEl.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      const factor = e.deltaY < 0 ? 1.1 : 0.9;
      zoomEnCentro(viewportEl, stageEl, viewState, factor);
    },
    { passive: false }
  );
}

function zoomEnCentro(viewportEl, stageEl, viewState, factor) {
  const rect = viewportEl.getBoundingClientRect();
  const cx = rect.width / 2;
  const cy = rect.height / 2;
  const oldScale = viewState.scale;
  const newScale = Math.max(0.3, Math.min(1.6, oldScale * factor));
  const ratio = newScale / oldScale;
  viewState.tx = cx - (cx - viewState.tx) * ratio;
  viewState.ty = cy - (cy - viewState.ty) * ratio;
  viewState.scale = newScale;
  aplicarTransform(stageEl, viewState);
}

function renderGrafo(autoFitMapa = false) {
  const total = state.nodos.length;
  const label = total === 1 ? '1 nodo' : `${total} nodos`;
  els.graphCount.textContent = label;
  els.mapaModalCount.textContent = label;

  els.graphLegend.classList.toggle('oculto', total === 0);
  els.btnNuevaRaizPanel.classList.toggle('activo', state.modoNuevaRaiz);
  els.btnNuevaRaizPanel.textContent = state.modoNuevaRaiz ? '✓ Raíz lista' : '+ Raíz';

  const enArbol = state.vistaGrafo === 'arbol';
  els.tabArbol.classList.toggle('activo', enArbol);
  els.tabArbol.setAttribute('aria-selected', String(enArbol));
  els.tabMapa.classList.toggle('activo', !enArbol);
  els.tabMapa.setAttribute('aria-selected', String(!enArbol));

  els.graphTreeView.classList.toggle('oculto', !enArbol);
  els.graphMapView.classList.toggle('oculto', enArbol);

  if (enArbol) {
    renderVistaArbol();
  } else {
    renderMapaEn(els.miniMapViewport, els.miniMapStage, state.miniMap, autoFitMapa);
  }

  if (state.mapaModalAbierto) {
    renderMapaEn(els.fullMapViewport, els.fullMapStage, state.fullMap, autoFitMapa);
  }
}

function seleccionarNodo(id) {
  state.nodoActivoId = id;
  state.modoNuevaRaiz = false;
  render(false);
}

function iniciarRamaDesde(id) {
  state.nodoActivoId = id;
  state.modoNuevaRaiz = false;
  const target = nodoActivo();
  render(false);
  if (target) {
    els.input.placeholder = `Nueva pregunta ramificando desde #${target.num} (${target.titulo})...`;
    els.input.focus();
  }
}

function alternarNuevaRaiz(forzar = null) {
  state.modoNuevaRaiz = forzar === null ? !state.modoNuevaRaiz : forzar;
  if (state.modoNuevaRaiz) {
    els.input.placeholder = 'Escribe un tema nuevo independiente (iniciará una nueva raíz)...';
    els.input.focus();
  } else {
    els.input.placeholder = PLACEHOLDER_DEFAULT;
  }
  render(false);
}

function abrirModalMapa() {
  state.mapaModalAbierto = true;
  els.mapaModal.classList.remove('oculto');
  renderMapaEn(els.fullMapViewport, els.fullMapStage, state.fullMap, true);
}

function cerrarModalMapa() {
  state.mapaModalAbierto = false;
  els.mapaModal.classList.add('oculto');
}

/* =========================================================
 * Render del lienzo principal y bloques
 * ========================================================= */
function renderParrafosTexto(texto) {
  const parrafos = String(texto || '')
    .split(/\n+/)
    .map((p) => p.trim())
    .filter(Boolean);
  if (!parrafos.length) return '';
  return parrafos
    .map((p) => {
      const html = escapeHtml(p).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
      return `<p class="bloque-texto">${html}</p>`;
    })
    .join('');
}


function renderCarta(cartaStr, opts = {}) {
  const {
    mini = false,
    bocaAbajo = false,
    clave = false,
    descartada = false,
    nueva = false,
    interactiva = false,
    dataAttrs = '',
  } = opts;

  if (bocaAbajo) {
    return `<div class="carta dorso${mini ? ' mini' : ''}${interactiva ? ' interactiva' : ''}" ${dataAttrs} aria-label="Carta boca abajo">♠</div>`;
  }
  const c = parsearCarta(cartaStr);
  const clases = [
    'carta',
    c.roja ? 'roja' : 'negra',
    mini ? 'mini' : '',
    clave ? 'clave' : '',
    descartada ? 'descartada' : '',
    interactiva ? 'interactiva' : '',
  ]
    .filter(Boolean)
    .join(' ');

  let badge = '';
  if (descartada) badge = '<span class="carta-badge warn" title="Se descarta">×</span>';
  else if (nueva) badge = '<span class="carta-badge nueva">Nueva</span>';
  else if (clave && !mini) badge = '<span class="carta-badge" title="Carta clave">✓</span>';

  return `
    <div class="${clases}" ${dataAttrs} aria-label="${escapeHtml(c.texto)}">
      ${badge}
      <span class="carta-rango">${escapeHtml(c.rango)}</span>
      <span class="carta-palo">${escapeHtml(c.palo)}</span>
    </div>
  `;
}

function renderCartasRow(cartas, opciones = {}) {
  const {
    bocaAbajo = false,
    resaltarIndices = [],
    descartadasIndices = [],
    nuevasIndices = [],
    mini = false,
    bloqueIdx = -1,
    interactiva = false,
  } = opciones;

  return `<div class="cartas-row">${cartas
    .map((c, idx) =>
      renderCarta(c, {
        mini,
        bocaAbajo,
        clave: resaltarIndices.includes(idx),
        descartada: descartadasIndices.includes(idx),
        nueva: nuevasIndices.includes(idx),
        interactiva,
        dataAttrs: interactiva ? `data-bloque-idx="${bloqueIdx}" data-carta-idx="${idx}"` : '',
      })
    )
    .join('')}</div>`;
}

function renderBienvenida() {
  els.canvas.innerHTML = `
    <div class="welcome">
      <h1 class="welcome-title">♠ Explora Five Card Draw</h1>
      <p class="welcome-sub">
        Escribe cualquier pregunta o situación en la barra de abajo. El lienzo se reorganiza según lo que necesites ver, y tu recorrido crece a la izquierda en modo <strong>Árbol</strong> o <strong>Mapa</strong>.
      </p>
      <div class="welcome-grid">
        <button class="welcome-chip" data-prompt="Nunca he jugado, ¿de qué trata Five Card Draw?">
          <span>Empezar</span>
          Nunca he jugado, ¿de qué trata Five Card Draw?
        </button>
        <button class="welcome-chip" data-prompt="Compara un trío con una doble pareja">
          <span>Comparar</span>
          ¿Qué diferencia hay entre un trío y una doble pareja?
        </button>
        <button class="welcome-chip" data-prompt="Explícame cómo funciona una ronda de apuestas">
          <span>Visualizar turnos</span>
          ¿Cómo funciona una ronda de apuestas paso a paso?
        </button>
        <button class="welcome-chip" data-prompt="¿Cuándo conviene cambiar cartas en el descarte?">
          <span>Descarte</span>
          ¿Cuándo conviene cambiar cartas en el descarte?
        </button>
      </div>
    </div>
  `;

  els.canvas.querySelectorAll('.welcome-chip').forEach((btn) => {
    btn.addEventListener('click', () => enviarMensaje(btn.dataset.prompt));
  });
}

function renderBloque(bloque, bloqueIdx, nodo) {
  if (bloque.tipo === 'concepto') {
    return `
      <article class="bloque">
        <div class="bloque-head">
          <h2 class="bloque-titulo">${escapeHtml(bloque.titulo)}</h2>
        </div>
        ${renderParrafosTexto(bloque.texto)}
        ${bloque.clave ? `<div class="idea-clave">${escapeHtml(bloque.clave)}</div>` : ''}
      </article>
    `;
  }

  if (bloque.tipo === 'escena') {
    return `
      <article class="bloque">
        <div class="bloque-head">
          <h2 class="bloque-titulo">${escapeHtml(bloque.titulo || 'Escena en mesa')}</h2>
          ${bloque.subtitulo ? `<span class="bloque-sub">${escapeHtml(bloque.subtitulo)}</span>` : ''}
        </div>
        <div class="mesa">
          ${renderCartasRow(bloque.cartas || [], {
            bocaAbajo: Boolean(bloque.bocaAbajo),
            resaltarIndices: bloque.resaltarIndices || [],
            bloqueIdx,
            interactiva: true,
          })}
          ${bloque.nota ? `<p class="mesa-nota">${escapeHtml(bloque.nota)}</p>` : ''}
          <p class="mesa-nota" style="font-size:12px;">Tip: haz clic en cualquier carta para voltearla o marcarla.</p>
        </div>
      </article>
    `;
  }

  if (bloque.tipo === 'comparacion') {
    const izq = bloque.izquierda || { cartas: [] };
    const der = bloque.derecha || { cartas: [] };
    return `
      <article class="bloque">
        <div class="bloque-head">
          <h2 class="bloque-titulo">${escapeHtml(bloque.titulo || 'Comparación')}</h2>
        </div>
        <div class="comp-grid">
          <div class="comp-col${bloque.ganador === 'A' ? ' ganadora' : ''}">
            <div class="comp-label">${escapeHtml(izq.etiqueta || 'Opción A')}</div>
            ${renderCartasRow(izq.cartas || [], {
              resaltarIndices: izq.resaltarIndices || [],
              descartadasIndices: izq.descartadasIndices || [],
              nuevasIndices: izq.nuevasIndices || [],
            })}
            ${izq.nota ? `<p class="mesa-nota">${escapeHtml(izq.nota)}</p>` : ''}
          </div>
          <div class="comp-col${bloque.ganador === 'B' ? ' ganadora' : ''}">
            <div class="comp-label">${escapeHtml(der.etiqueta || 'Opción B')}</div>
            ${renderCartasRow(der.cartas || [], {
              resaltarIndices: der.resaltarIndices || [],
              descartadasIndices: der.descartadasIndices || [],
              nuevasIndices: der.nuevasIndices || [],
            })}
            ${der.nota ? `<p class="mesa-nota">${escapeHtml(der.nota)}</p>` : ''}
          </div>
        </div>
        ${bloque.conclusion ? `<p class="comp-conclusion">${escapeHtml(bloque.conclusion)}</p>` : ''}
      </article>
    `;
  }

  if (bloque.tipo === 'secuencia') {
    const pasos = Array.isArray(bloque.pasos) ? bloque.pasos : [];
    const activo = typeof nodo.pasoActivo === 'number' ? nodo.pasoActivo : -1;
    return `
      <article class="bloque">
        <div class="bloque-head">
          <h2 class="bloque-titulo">${escapeHtml(bloque.titulo || 'Secuencia')}</h2>
          <span class="bloque-sub">${pasos.length} pasos</span>
        </div>
        <div class="seq-steps">
          ${pasos
            .map((p, idx) => {
              const esActivo = idx === activo;
              const esFuera = p.estado === 'fuera';
              return `
                <div class="seq-step${esActivo ? ' activo' : ''}${esFuera ? ' fuera' : ''}" data-step-idx="${idx}">
                  <div class="seq-actor">${escapeHtml(p.actor)}</div>
                  <div class="seq-accion">${escapeHtml(p.accion)}</div>
                  <div class="seq-detalle">${escapeHtml(p.detalle)}</div>
                </div>
              `;
            })
            .join('')}
        </div>
        <div class="seq-controls">
          <span class="seq-conclusion">${escapeHtml(bloque.conclusion || '')}</span>
          <div>
            <button type="button" class="btn-outline" data-seq-nav="prev">← Anterior</button>
            <button type="button" class="btn-outline" data-seq-nav="next">Siguiente →</button>
          </div>
        </div>
      </article>
    `;
  }

  if (bloque.tipo === 'practica') {
    const sel = nodo.practicaRespuesta;
    const tieneCartasA = Array.isArray(bloque.cartasA) && bloque.cartasA.length > 0;
    const tieneCartasB = Array.isArray(bloque.cartasB) && bloque.cartasB.length > 0;
    const hayCartas = tieneCartasA || tieneCartasB;
    const gridStyle = tieneCartasA && tieneCartasB ? '' : ' style="grid-template-columns:1fr;"';

    const cartasHtml = hayCartas
      ? `
        <div class="comp-grid"${gridStyle}>
          ${
            tieneCartasA
              ? `<div class="comp-col">
                   <div class="comp-label">${escapeHtml(bloque.labelA || 'Mano A')}</div>
                   ${renderCartasRow(bloque.cartasA)}
                 </div>`
              : ''
          }
          ${
            tieneCartasB
              ? `<div class="comp-col">
                   <div class="comp-label">${escapeHtml(bloque.labelB || 'Mano B')}</div>
                   ${renderCartasRow(bloque.cartasB)}
                 </div>`
              : ''
          }
        </div>
      `
      : '';

    return `
      <article class="bloque">
        <div class="bloque-head">
          <h2 class="bloque-titulo">${escapeHtml(bloque.titulo || 'Comprobación rápida')}</h2>
        </div>
        <p class="practica-pregunta">${escapeHtml(bloque.pregunta)}</p>
        ${cartasHtml}
        <div class="practica-opciones">
          ${(bloque.opciones || [])
            .map((op, idx) => {
              let cls = 'btn-opcion';
              if (typeof sel === 'number') {
                if (typeof bloque.indiceCorrecto === 'number' && idx === bloque.indiceCorrecto) {
                  cls += ' correcta';
                } else if (idx === sel) {
                  cls += ' incorrecta';
                }
              }
              return `<button type="button" class="${cls}" data-opcion-idx="${idx}">${escapeHtml(op)}</button>`;
            })
            .join('')}
        </div>
        ${
          typeof sel === 'number'
            ? `<div class="practica-feedback">${escapeHtml(bloque.explicacion || '')}</div>`
            : ''
        }
      </article>
    `;
  }

  return '';
}

function renderContextBar() {
  const actual = nodoActivo();
  if (state.nodos.length === 0) {
    els.contextBar.classList.add('oculto');
    return;
  }

  els.contextBar.classList.remove('oculto');
  if (state.modoNuevaRaiz) {
    els.contextBar.classList.add('modo-raiz');
    els.contextBar.innerHTML = `
      <span>Iniciando un <strong>nuevo tema raíz</strong> (sin conexión con nodos previos)</span>
      <button type="button" class="context-action" id="btn-cancelar-raiz">Cancelar</button>
    `;
    document.getElementById('btn-cancelar-raiz')?.addEventListener('click', () => alternarNuevaRaiz(false));
  } else if (actual) {
    els.contextBar.classList.remove('modo-raiz');
    els.contextBar.innerHTML = `
      <span>Conectando desde <strong>#${actual.num} · ${escapeHtml(actual.titulo)}</strong></span>
      <button type="button" class="context-action" id="btn-activar-raiz">+ Nuevo tema raíz</button>
    `;
    document.getElementById('btn-activar-raiz')?.addEventListener('click', () => alternarNuevaRaiz(true));
  }
}

function renderSugerencias(lista) {
  const sugerencias = Array.isArray(lista) ? lista.slice(0, 3) : [];
  els.sugerencias.innerHTML = sugerencias
    .map((s) => `<button type="button" class="sug-btn" data-prompt="${escapeHtml(s)}">↗ ${escapeHtml(s)}</button>`)
    .join('');

  els.sugerencias.querySelectorAll('.sug-btn').forEach((btn) => {
    btn.addEventListener('click', () => enviarMensaje(btn.dataset.prompt));
  });
}

function getThinkingLabel(pregunta = '') {
  const t = String(pregunta).toLowerCase();
  if (/(compar|vs|mejor|gana)/.test(t)) return 'Comparando manos y reglas...';
  if (/(practic|reto|caso|pregunta|prueba)/.test(t)) return 'Preparando un caso práctico...';
  if (/(cambi|descart)/.test(t)) return 'Evaluando qué cartas conviene cambiar...';
  if (/(simple|fácil|resum)/.test(t)) return 'Simplificando la explicación...';
  return 'Preparando tu respuesta...';
}

function setCanvasLoading(isLoading, texto = 'Analizando tu pregunta...') {
  let bar = document.getElementById('ai-thinking-bar');
  if (isLoading) {
    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'ai-thinking-bar';
      bar.className = 'ai-thinking-bar';
      els.canvas.parentNode.insertBefore(bar, els.canvas);
    }
    bar.innerHTML = `<span class="ai-spinner"></span><span>${escapeHtml(texto)}</span>`;
    els.canvas.classList.add('is-loading');
  } else {
    els.canvas.classList.remove('is-loading');
    if (bar) bar.remove();
  }
}

function attachQuickActions(cardEl, nodo) {
  if (!cardEl || !nodo || cardEl.querySelector('.block-quick-actions')) return;
  const capas = nodo.capas || derivarCapasDeBloques(nodo.bloques);
  const titulo =
    String(nodo.titulo || 'este tema')
      .replace(/^(pr[aá]ctica|explicaci[oó]n)\s*:\s*/i, '')
      .trim() || 'este tema';

  let actions;
  if (capas.practica) {
    const yaRespondio = typeof nodo.practicaRespuesta === 'number';
    actions = [
      { label: 'Más simple', prompt: `Explícame "${titulo}" de forma más simple` },
      { label: 'Otro caso', prompt: `Dame otro caso de práctica sobre "${titulo}"` },
      yaRespondio
        ? { label: '¿Por qué?', prompt: 'Explícame por qué esa respuesta es correcta o incorrecta' }
        : { label: 'Repasar la regla', prompt: `Explícame la teoría de "${titulo}" en texto` },
    ];
  } else if (capas.explorar) {
    actions = [
      { label: 'Más simple', prompt: `Explícame "${titulo}" de forma más simple` },
      { label: 'Otro ejemplo', prompt: `Dame otro ejemplo diferente sobre "${titulo}"` },
      { label: 'Practicar esto', prompt: `Ponme un caso práctico sobre "${titulo}"` },
    ];
  } else {
    actions = [
      { label: 'Más simple', prompt: `Explícame "${titulo}" de forma más simple` },
      { label: 'Ver caso paso a paso', prompt: `Dame un ejemplo concreto y sencillo sobre "${titulo}"` },
      { label: 'Practicar esto', prompt: `Ponme un caso práctico sobre "${titulo}"` },
    ];
  }


  const row = document.createElement('div');
  row.className = 'block-quick-actions';

  actions.forEach(({ label, prompt }) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'quick-action-btn';
    btn.textContent = label;
    btn.addEventListener('click', () => enviarMensaje(prompt));
    row.appendChild(btn);
  });

  cardEl.appendChild(row);
}

function markBlocksAsMutated() {
  els.canvas.querySelectorAll('.bloque').forEach((el) => {
    el.classList.remove('is-mutated');
    void el.offsetWidth;
    el.classList.add('is-mutated');
  });
}

function render(autoFitMapa = false) {
  renderGrafo(autoFitMapa);
  renderContextBar();

  if (state.cargando) {
    setCanvasLoading(true, getThinkingLabel(state.preguntaEnCurso));
    return;
  }
  setCanvasLoading(false);

  const actual = nodoActivo();
  if (!actual) {
    renderBienvenida();
    renderSugerencias([]);
    return;
  }

  const fallbackTitle = actual.motivoFallback ? `Motivo: ${actual.motivoFallback}` : 'Sin API key configurada';
  const echoHtml = actual.consulta
    ? `<div class="query-echo">
         <span><strong>#${actual.num}</strong> · Explorando: <strong>«${escapeHtml(actual.consulta)}»</strong></span>
         ${
           actual.proveedor === 'local'
             ? `<span class="query-fallback" title="${escapeHtml(fallbackTitle)}">Respaldo local</span>`
             : ''
         }
       </div>`
    : '';

  const bloquesHtml = (actual.bloques || []).map((b, i) => renderBloque(b, i, actual)).join('');
  els.canvas.innerHTML = `${echoHtml}<div class="canvas-stack">${bloquesHtml}</div>`;
  renderSugerencias(actual.sugerencias);

  const bloqueEls = els.canvas.querySelectorAll('.bloque');
  if (bloqueEls.length > 0) {
    attachQuickActions(bloqueEls[bloqueEls.length - 1], actual);
  }

  // Interacción con cartas en escena
  els.canvas.querySelectorAll('[data-bloque-idx][data-carta-idx]').forEach((cardEl) => {
    cardEl.addEventListener('click', () => {
      const bIdx = Number(cardEl.dataset.bloqueIdx);
      const cIdx = Number(cardEl.dataset.cartaIdx);
      const bloque = actual.bloques?.[bIdx];
      if (!bloque) return;
      if (bloque.bocaAbajo) {
        bloque.bocaAbajo = false;
      } else {
        const arr = Array.isArray(bloque.resaltarIndices) ? [...bloque.resaltarIndices] : [];
        const pos = arr.indexOf(cIdx);
        if (pos >= 0) arr.splice(pos, 1);
        else arr.push(cIdx);
        bloque.resaltarIndices = arr;
      }
      render(false);
    });
  });

  // Controles de secuencia
  const seqBlock = (actual.bloques || []).find((b) => b.tipo === 'secuencia');
  if (seqBlock) {
    const max = seqBlock.pasos.length - 1;
    els.canvas.querySelectorAll('[data-seq-nav]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const cur = typeof actual.pasoActivo === 'number' ? actual.pasoActivo : 0;
        actual.pasoActivo = btn.dataset.seqNav === 'next' ? Math.min(cur + 1, max) : Math.max(cur - 1, 0);
        render(false);
      });
    });
    els.canvas.querySelectorAll('[data-step-idx]').forEach((row) => {
      row.addEventListener('click', () => {
        actual.pasoActivo = Number(row.dataset.stepIdx);
        render(false);
      });
    });
  }

  // Controles de práctica: guarda el resultado en el nodo para el contexto del siguiente turno
  const practicaBlock = (actual.bloques || []).find((b) => b.tipo === 'practica');
  els.canvas.querySelectorAll('[data-opcion-idx]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const elegida = Number(btn.dataset.opcionIdx);
      actual.practicaRespuesta = elegida;
      if (practicaBlock) {
        const opcionTexto = practicaBlock.opciones?.[elegida] || '';
        const esCorrecta =
          typeof practicaBlock.indiceCorrecto === 'number' ? elegida === practicaBlock.indiceCorrecto : null;
        actual.practicaCorrecta = esCorrecta;
        const estadoTxt = esCorrecta === null ? 'respondida' : esCorrecta ? 'acertó' : 'falló';
        const detalleCartas = [
          practicaBlock.cartasA?.length ? `Mano A [${practicaBlock.cartasA.join(' ')}]` : '',
          practicaBlock.cartasB?.length ? `Mano B [${practicaBlock.cartasB.join(' ')}]` : '',
        ]
          .filter(Boolean)
          .join(', ');
        const correctaTxt =
          typeof practicaBlock.indiceCorrecto === 'number'
            ? ` | Correcta: «${practicaBlock.opciones?.[practicaBlock.indiceCorrecto] || ''}»`
            : '';
        actual.respuestaBreve = `Pregunta: ${practicaBlock.pregunta}${
          detalleCartas ? ` (${detalleCartas})` : ''
        } | El usuario eligió «${opcionTexto}» (${estadoTxt})${correctaTxt}.`;
      }
      render(false);
    });
  });
}

function renderGuiaManos() {
  els.guiaContenido.innerHTML = GUIA_MANOS.map(
    (m) => `
    <div class="guia-fila">
      <div class="guia-nombre">${escapeHtml(m.nombre)}</div>
      <div class="guia-desc">${escapeHtml(m.desc)}</div>
      <div class="guia-cartas">${m.ejemplo.map((c) => renderCarta(c, { mini: true })).join('')}</div>
    </div>
  `
  ).join('');
}

function esVariacionLocal(mensaje) {
  return /(otro ejemplo|otro caso|otra vez|ejemplo distinto|nuevo ejemplo|otra pr[aá]ctica|m[aá]s simple|c[aá]mbialo|cambia el ejemplo|mismo tema|en otras palabras)/i.test(
    mensaje
  );
}

function ajustarAlturaInput() {
  els.input.style.height = 'auto';
  const next = Math.min(110, Math.max(42, els.input.scrollHeight));
  els.input.style.height = `${next}px`;
  els.input.style.overflowY = els.input.scrollHeight > 110 ? 'auto' : 'hidden';
}

function actualizarIndicador(proveedor, model = null) {
  if (proveedor === 'gemini') els.modoIndicador.textContent = 'IA · Gemini';
  else if (proveedor === 'openai') els.modoIndicador.textContent = 'IA · OpenAI';
  else if (proveedor === 'ollama') els.modoIndicador.textContent = 'IA · Ollama';
  else els.modoIndicador.textContent = 'Respaldo local';
  els.modoIndicador.title = model ? `Modelo activo: ${model}` : '';
}

async function enviarMensaje(textoRaw) {
  const mensaje = String(textoRaw || '').trim();
  if (!mensaje || state.cargando) return;

  els.input.value = '';
  ajustarAlturaInput();
  els.btnEnviar.disabled = true;
  state.cargando = true;
  state.preguntaEnCurso = mensaje;
  render(false);

  const actualPrevio = nodoActivo();
  const crearComoRaiz = state.modoNuevaRaiz;
  const rutaActiva = crearComoRaiz || !actualPrevio ? [] : rutaDelNodo(actualPrevio.id);

  const { proveedor, model, motivoFallback, data } = await interpretarEntrada({
    mensaje,
    nodoActivo: crearComoRaiz ? null : actualPrevio,
    rutaActiva,
    temasVistos: state.temasVistos,
  });

  actualizarIndicador(proveedor, model);
  if (proveedor === 'local' && motivoFallback) {
    console.warn('[PokerIA] Usando respaldo local:', motivoFallback);
  }

  const bloquesFinales = Array.isArray(data.bloques) ? data.bloques : [];
  const capasFinales = derivarCapasDeBloques(bloquesFinales);
  const mismaIntencion = !data.intencion || !actualPrevio?.intencion || data.intencion === actualPrevio.intencion;
  const debeActualizar =
    !crearComoRaiz &&
    Boolean(actualPrevio) &&
    mismaIntencion &&
    (data.accionNodo === 'actualizar' || esVariacionLocal(mensaje));

  if (debeActualizar) {
    actualPrevio.titulo = data.titulo || actualPrevio.titulo;
    actualPrevio.etiqueta = data.etiqueta || actualPrevio.etiqueta;
    actualPrevio.resumenNodo = data.resumenNodo || actualPrevio.resumenNodo;
    actualPrevio.intencion = data.intencion || actualPrevio.intencion;
    actualPrevio.capas = capasFinales;
    actualPrevio.bloques = bloquesFinales;
    actualPrevio.sugerencias = Array.isArray(data.sugerencias) ? data.sugerencias : actualPrevio.sugerencias;
    actualPrevio.consulta = mensaje;
    actualPrevio.respuestaBreve = resumirBloquesTexto(bloquesFinales);
    actualPrevio.practicaCorrecta = null;
    actualPrevio.proveedor = proveedor;
    actualPrevio.motivoFallback = motivoFallback || null;
    actualPrevio.pasoActivo = 0;
    actualPrevio.practicaRespuesta = null;
    actualPrevio.actualizaciones = (actualPrevio.actualizaciones || 0) + 1;
    state.nodoActivoId = actualPrevio.id;
    registrarTemaVisto(actualPrevio.titulo);
  } else {
    const nuevoId = `n-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    const nuevoNodo = {
      id: nuevoId,
      num: state.nextNum++,
      parentId: !crearComoRaiz && actualPrevio ? actualPrevio.id : null,
      titulo: data.titulo || mensaje.slice(0, 32),
      etiqueta: data.etiqueta || 'Idea',
      resumenNodo: data.resumenNodo || '',
      intencion: data.intencion || 'concepto',
      capas: capasFinales,
      consulta: mensaje,
      respuestaBreve: resumirBloquesTexto(bloquesFinales),
      practicaCorrecta: null,
      proveedor,
      motivoFallback: motivoFallback || null,
      bloques: bloquesFinales,
      sugerencias: Array.isArray(data.sugerencias) ? data.sugerencias : [],
      pasoActivo: 0,
      practicaRespuesta: null,
      actualizaciones: 0,
    };
    state.nodos.push(nuevoNodo);
    state.nodoActivoId = nuevoId;
    registrarTemaVisto(nuevoNodo.titulo);
  }

  state.modoNuevaRaiz = false;
  els.input.placeholder = PLACEHOLDER_DEFAULT;
  state.cargando = false;
  els.btnEnviar.disabled = false;
  render(true);
  if (debeActualizar) markBlocksAsMutated();
  els.canvas.scrollTop = 0;
}

/* =========================================================
 * Redimensionado arrastrable del panel izquierdo
 * ========================================================= */
function configurarResizer() {
  try {
    const saved = Number(localStorage.getItem('pokeria_panel_w'));
    if (saved >= 290 && saved <= window.innerWidth * 0.65) {
      els.workspace.style.setProperty('--panel-w', `${saved}px`);
    }
  } catch {
    // sin localStorage
  }

  let arrastrando = false;

  els.panelResizer.addEventListener('pointerdown', (e) => {
    arrastrando = true;
    els.panelResizer.classList.add('arrastrando');
    els.panelResizer.setPointerCapture(e.pointerId);
  });

  els.panelResizer.addEventListener('pointermove', (e) => {
    if (!arrastrando) return;
    const minW = 290;
    const maxW = Math.max(460, Math.floor(window.innerWidth * 0.62));
    const clamped = Math.max(minW, Math.min(maxW, e.clientX));
    els.workspace.style.setProperty('--panel-w', `${clamped}px`);
    state.panelWidth = clamped;
  });

  const soltar = () => {
    if (!arrastrando) return;
    arrastrando = false;
    els.panelResizer.classList.remove('arrastrando');
    if (state.panelWidth) {
      try {
        localStorage.setItem('pokeria_panel_w', String(state.panelWidth));
      } catch {
        // sin localStorage
      }
    }
    if (state.vistaGrafo === 'mapa') {
      const { worldW, worldH } = calcularLayoutMapa2D();
      ajustarMapa(els.miniMapViewport, els.miniMapStage, state.miniMap, worldW, worldH);
    }
  };
  els.panelResizer.addEventListener('pointerup', soltar);
  els.panelResizer.addEventListener('pointercancel', soltar);

  els.panelResizer.addEventListener('dblclick', () => {
    els.workspace.style.removeProperty('--panel-w');
    try {
      localStorage.removeItem('pokeria_panel_w');
    } catch {
      // sin localStorage
    }
  });
}

/* =========================================================
 * Eventos generales
 * ========================================================= */
els.form.addEventListener('submit', (e) => {
  e.preventDefault();
  enviarMensaje(els.input.value);
});

els.input.addEventListener('input', ajustarAlturaInput);

els.input.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    enviarMensaje(els.input.value);
  }
});

els.tabArbol.addEventListener('click', () => {
  state.vistaGrafo = 'arbol';
  renderGrafo(false);
});

els.tabMapa.addEventListener('click', () => {
  state.vistaGrafo = 'mapa';
  renderGrafo(true);
});

els.btnExpandirMapa.addEventListener('click', abrirModalMapa);
els.btnCerrarMapa.addEventListener('click', cerrarModalMapa);
els.btnNuevaRaizPanel.addEventListener('click', () => alternarNuevaRaiz());
els.btnModalNuevaRaiz.addEventListener('click', () => {
  cerrarModalMapa();
  alternarNuevaRaiz(true);
});

els.btnMapZoomIn.addEventListener('click', () => zoomEnCentro(els.miniMapViewport, els.miniMapStage, state.miniMap, 1.18));
els.btnMapZoomOut.addEventListener('click', () => zoomEnCentro(els.miniMapViewport, els.miniMapStage, state.miniMap, 0.84));
els.btnMapFit.addEventListener('click', () => {
  if (!state.nodos.length) return;
  const { worldW, worldH } = calcularLayoutMapa2D();
  ajustarMapa(els.miniMapViewport, els.miniMapStage, state.miniMap, worldW, worldH);
});

els.btnModalZoomIn.addEventListener('click', () => zoomEnCentro(els.fullMapViewport, els.fullMapStage, state.fullMap, 1.18));
els.btnModalZoomOut.addEventListener('click', () => zoomEnCentro(els.fullMapViewport, els.fullMapStage, state.fullMap, 0.84));
els.btnModalFit.addEventListener('click', () => {
  if (!state.nodos.length) return;
  const { worldW, worldH } = calcularLayoutMapa2D();
  ajustarMapa(els.fullMapViewport, els.fullMapStage, state.fullMap, worldW, worldH);
});

els.btnReiniciar.addEventListener('click', () => {
  state.nodos = [];
  state.nextNum = 1;
  state.nodoActivoId = null;
  state.modoNuevaRaiz = false;
  state.temasVistos = [];
  cerrarModalMapa();
  render(true);
});

els.btnGuia.addEventListener('click', () => {
  els.guiaBackdrop.classList.remove('oculto');
});

els.btnCerrarGuia.addEventListener('click', () => {
  els.guiaBackdrop.classList.add('oculto');
});

els.guiaBackdrop.addEventListener('click', (e) => {
  if (e.target === els.guiaBackdrop) els.guiaBackdrop.classList.add('oculto');
});

window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (state.mapaModalAbierto) cerrarModalMapa();
    else if (!els.guiaBackdrop.classList.contains('oculto')) els.guiaBackdrop.classList.add('oculto');
  }
});

async function iniciar() {
  configurarResizer();
  conectarPanYZoom(els.miniMapViewport, els.miniMapStage, state.miniMap);
  conectarPanYZoom(els.fullMapViewport, els.fullMapStage, state.fullMap);
  ajustarAlturaInput();
  renderGuiaManos();
  render(true);
  try {
    const res = await fetch('/api/estado');
    if (res.ok) {
      const json = await res.json();
      actualizarIndicador(json.proveedor, json.model);
    }
  } catch {
    actualizarIndicador('local');
  }
}

iniciar();
