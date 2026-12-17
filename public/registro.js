const $ = id => document.getElementById(id);

function tituloVista() {
  if (!$('guia-backdrop').classList.contains('oculto')) return 'Guía de manos';
  if (!$('mapa-modal').classList.contains('oculto')) return 'Mapa ampliado';
  if (document.querySelector('.welcome')) return 'Inicio · Explora Five Card Draw';
  if (document.querySelector('.loading-card')) return 'Cargando';
  const titulo = document.querySelector('.bloque-titulo')?.textContent || 'Lienzo';
  const paso = document.querySelector('.seq-step.activo .seq-accion')?.textContent;
  return paso ? titulo + ' · ' + paso : titulo;
}

async function capturar(vista) {
  if (!window.html2canvas) return;
  try {
    const canvas = await window.html2canvas(document.body, {
      width: innerWidth, height: innerHeight, scale: Math.min(1, 1440 / innerWidth),
      logging: false,
      ignoreElements: el => ['VIDEO', 'IFRAME', 'DIALOG'].includes(el.tagName),
      onclone: doc => {
        doc.getElementById('prompt-input').value = '';
        doc.querySelector('.query-echo strong:nth-of-type(2)')?.replaceChildren('Consulta');
      },
    });
    vista.imagen = canvas.toDataURL('image/jpeg', 0.8);
  } catch (error) {
    console.warn('No se pudo capturar esta vista de PokerIA', error);
  }
}


function accionDe(elemento) {
  const control = elemento.closest('button, [data-step-idx], [data-carta-idx], [data-select-id], [data-map-select]');
  if (!control) {
    if (elemento.id === 'prompt-input') return 'Editar · Consulta';
    const zona = elemento.closest('.bloque')?.querySelector('.bloque-titulo') ||
      elemento.closest('.guia-fila')?.querySelector('.guia-nombre');
    return 'Clic · ' + (zona?.textContent || (elemento.closest('#graph-panel') ? 'Recorrido' : 'Área de trabajo'));
  }
  const texto = control.textContent.trim().replace(/\s+/g, ' ').slice(0, 95);
  if (control.hasAttribute('data-opcion-idx')) return 'Respuesta · ' + texto;
  if (control.hasAttribute('data-step-idx')) return 'Turno · ' + texto;
  if (control.hasAttribute('data-carta-idx')) return 'Carta · ' + texto;
  if (control.matches('[data-select-id], [data-map-select]')) return 'Explorar · Nodo del recorrido';
  if (control.matches('.sug-btn, #btn-enviar')) return 'Enviar · Consulta';
  const nombre = control.querySelector('span')?.textContent.trim() || control.getAttribute('aria-label') || texto;
  return 'Activar · ' + (nombre || 'Control');
}

export function registrarVistas(sesion, inicio) {
  let vista;
  let temporizador;
  let cambioPendiente;
  const pendientes = new Set();
  const ms = () => Math.round(performance.now() - inicio);
  const observador = new MutationObserver(cambiar);
  const eventos = new AbortController();
  const opciones = { capture: true, signal: eventos.signal };
  const ocular = sesion.fuente === 'Mirada estimada';

  function cambiar() {
    clearTimeout(cambioPendiente);
    clearTimeout(temporizador);
    const titulo = tituloVista();
    const tarea = titulo === 'Cargando' ? vista?.tarea || 'Fundamentos' :
      document.querySelector('.practica-pregunta') ? 'Práctica' : 'Fundamentos';
    const anterior = vista;
    // Las respuestas locales pueden sustituir el mensaje de espera antes del siguiente fotograma.
    if (anterior?.titulo === 'Cargando' && !anterior.imagen && !anterior.puntos.length &&
        anterior.acciones.length === 1 && !anterior.clics?.length) sesion.vistas.pop();
    const ultima = anterior?.acciones.at(-1)?.ms ?? -1;
    // Dos eventos pueden llegar en el mismo milisegundo. El clic aún pertenece a la pantalla anterior.
    const desde = sesion.vistas.length ? Math.max(ms(), ultima + 1, (anterior.puntos.at(-1)?.ms ?? -1) + 1) : 0;
    vista = {
      inicio: desde, tarea, titulo, ancho: innerWidth, alto: innerHeight,
      puntos: [], acciones: [{ ms: desde, texto: 'Vista · ' + titulo }],
    };
    if (ocular) vista.clics = [];
    sesion.vistas.push(vista);
    const actual = vista;
    if (sesion.vistas.length <= 60) {
      temporizador = setTimeout(() => {
        const trabajo = capturar(actual);
        pendientes.add(trabajo);
        trabajo.finally(() => pendientes.delete(trabajo));
      }, 90);
    }
  }

  function agregar(x, y, tiempo, lista = vista.puntos) {
    if (!Number.isFinite(x) || !Number.isFinite(y) ||
        x < 0 || y < 0 || x >= vista.ancho || y >= vista.alto) return false;
    lista.push({ x: Math.floor(x), y: Math.floor(y), ms: Math.max(tiempo, vista.inicio) });
    return true;
  }

  function registrarClic(e) {
    if (e.target.closest('#lab, #fin-modal, #evaluacion')) return;
    const tiempo = Math.max(ms(), vista.inicio);
    vista.acciones.push({ ms: tiempo, texto: accionDe(e.target) });
    if (e.detail > 0) agregar(e.clientX, e.clientY, tiempo, vista.clics ?? vista.puntos);
  }

  function alAjustar() {
    clearTimeout(cambioPendiente);
    cambioPendiente = setTimeout(cambiar, 180);
  }

  cambiar();
  observador.observe($('canvas'), { childList: true });
  const ajustes = new MutationObserver(() => {
    // El ajuste inicial del mapa ya se recoge en la captura programada de la vista.
    if (ms() - vista.inicio >= 90) alAjustar();
  });
  for (const id of ['workspace', 'mini-map-stage', 'full-map-stage']) {
    ajustes.observe($(id), { attributes: true, attributeFilter: ['style'] });
  }
  for (const id of ['mapa-modal', 'guia-backdrop', 'tab-arbol']) {
    observador.observe($(id), { attributes: true, attributeFilter: ['class'] });
  }
  window.addEventListener('resize', alAjustar, opciones);
  document.addEventListener('click', registrarClic, opciones);
  $('prompt-input').addEventListener('keydown', e => {
    if (e.key === 'Enter' && !e.shiftKey && e.target.value.trim()) {
      vista.acciones.push({ ms: ms(), texto: 'Enviar · Consulta' });
    }
  }, opciones);
  document.addEventListener('scroll', e => {
    if (e.target.matches?.('#canvas, .modal-card, #graph-tree-view')) alAjustar();
  }, opciones);

  return {
    agregar,
    async cerrar() {
      observador.disconnect();
      ajustes.disconnect();
      eventos.abort();
      clearTimeout(temporizador);
      clearTimeout(cambioPendiente);
      await Promise.all(pendientes);
      // Al cerrar un cuadro y finalizar enseguida puede quedar una vista vacía.
      if (sesion.vistas.length > 1 && !vista.puntos.length && !vista.clics?.length &&
          vista.acciones.length === 1 && !vista.imagen) sesion.vistas.pop();
    },
  };
}
