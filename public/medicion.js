import { crearSensor, mensajeCamara } from './sensor.js';
import { guardar, listar, recuperar, eliminar } from './archivo.js';
import { registrarVistas } from './registro.js';
import { informe } from './mapa-calor.js';

const $ = id => document.getElementById(id);
const panel = $('evaluacion');
const boton = $('lab');
const etiqueta = boton.querySelector('span');
const puntos = [[.09,.1], [.5,.1], [.91,.1], [.91,.5], [.91,.9], [.5,.9], [.09,.9], [.09,.5], [.5,.5]];
const validacion = [[.25,.35], [.75,.7], [.5,.5]];
let sensor, calibracion, sesion, vistas;
let inicio, ultimaMirada, temporizador, esperaCamara, errorPx;
let cerrarVisor;

function mostrar(id, titulo) {
  cerrarVisor?.();
  cerrarVisor = null;
  for (const seccion of panel.querySelectorAll('section')) seccion.hidden = seccion.id !== id;
  panel.classList.toggle('calibrando', id === 'calibracion');
  panel.classList.toggle('informe', id === 'report');
  $('eval-titulo').textContent = titulo;
  panel.setAttribute('aria-labelledby', id === 'report' ? 'persona' : 'eval-titulo');
  if (!panel.open) panel.showModal();
  panel.scrollTop = 0;
}

async function historial() {
  const lista = $('historial');
  try {
    const registros = await listar();
    lista.replaceChildren();
    if (!registros.length) lista.textContent = 'Aún no hay sesiones en este navegador.';
    for (const registro of registros.sort((a, b) => b.fecha - a.fecha)) {
      const fila = document.createElement('div');
      fila.className = 'intento';
      const info = document.createElement('div');
      info.textContent = registro.nombre;
      const detalle = document.createElement('small');
      detalle.textContent = registro.fuente + ' · ' + new Date(registro.fecha).toLocaleString('es-PE') + ' · ' + registro.id.slice(0, 8);
      info.append(detalle);
      const ver = document.createElement('button');
      ver.className = 'btn-outline';
      ver.textContent = 'Ver mapa';
      ver.onclick = async () => {
        try {
          const datos = await recuperar(registro.id);
          if (!datos) throw new Error();
          if (panel.open && !$('config').hidden) verInforme(datos);
        } catch {
          $('camCode').textContent = 'No se pudo abrir la sesión.';
        }
      };
      const borrar = document.createElement('button');
      borrar.className = 'btn-ghost';
      borrar.textContent = 'Eliminar';
      borrar.onclick = async () => {
        if (!confirm('¿Eliminar la sesión de ' + registro.nombre + ' de este navegador?')) return;
        try {
          await eliminar(registro.id);
          await historial();
        } catch {
          $('camCode').textContent = 'No se pudo eliminar la sesión.';
        }
      };
      fila.append(info, ver, borrar);
      lista.append(fila);
    }
    filtrarHistorial();
  } catch {
    lista.textContent = 'Historial no disponible. Exporta tu sesión antes de cerrar.';
  }
}

function filtrarHistorial() {
  const busqueda = $('filtrar-nombre').value.trim().toLowerCase();
  for (const fila of $('historial').children) {
    fila.hidden = !fila.firstElementChild.textContent.toLowerCase().includes(busqueda);
  }
}

async function camaras() {
  const selector = $('camara');
  const anterior = selector.value;
  try {
    const equipos = await navigator.mediaDevices.enumerateDevices();
    const opciones = equipos.filter(d => d.kind === 'videoinput' && d.deviceId)
      .map((d, i) => new Option(d.label || 'Cámara ' + (i + 1), d.deviceId));
    selector.replaceChildren(new Option('Predeterminada de la laptop', ''), ...opciones);
    if (opciones.some(o => o.value === anterior)) selector.value = anterior;
  } catch {
    // Antes del permiso algunos navegadores no identifican los dispositivos.
  }
}

function detenerSensor() {
  clearTimeout(esperaCamara);
  clearInterval(temporizador);
  calibracion = null;
  $('preview').srcObject = null;
  sensor?.cerrar();
  sensor = null;
}

function configurar(aviso = '', soloHistorial = false) {
  detenerSensor();
  mostrar('config', soloHistorial ? 'Historial de evaluaciones' : 'Seguimiento ocular');
  $('config').classList.toggle('historial-abierto', soloHistorial);
  $('registro').hidden = $('titulo-historial').hidden = soloHistorial;
  $('filtrar-nombre').hidden = $('desde-historial').hidden = !soloHistorial;
  $('filtrar-nombre').value = '';
  $('camCode').textContent = aviso;
  historial();
  if (!soloHistorial) camaras();
  $(soloHistorial ? 'filtrar-nombre' : 'participant').focus();
}

function cancelar() {
  cerrarVisor?.();
  cerrarVisor = null;
  detenerSensor();
  panel.close();
  $('registro').reset();
}

async function conectar() {
  if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
    configurar('Para usar la cámara, abre PokerIA desde localhost o HTTPS en Chrome o Edge.');
    return;
  }
  mostrar('testing', 'Preparar cámara');
  $('checkState').textContent = 'Permite el acceso a la cámara y espera a que se inicie WebGazer…';
  $('preview').hidden = $('begin').hidden = $('repetir').hidden = $('grabar').hidden = true;
  const actual = crearSensor($('camara').value, recibir, () => {
    if (sesion) finalizar('La cámara se desconectó.');
    else configurar('La cámara se desconectó. Vuelve a conectarla para calibrar.');
  });
  sensor = actual;
  esperaCamara = setTimeout(() => {
    configurar('La cámara tardó demasiado en iniciar. Revisa el permiso y vuelve a intentarlo.');
  }, 45000);
  try {
    const stream = await actual.iniciar();
    if (sensor !== actual) return;
    clearTimeout(esperaCamara);
    $('preview').srcObject = stream;
    $('preview').hidden = $('begin').hidden = false;
    $('checkState').textContent = 'Centra el rostro con buena luz. Mantén la cabeza quieta y sigue los nueve puntos con la mirada, sin hacer clic. Después verás tres puntos de comprobación.';
  } catch (error) {
    if (sensor === actual) configurar(mensajeCamara(error));
  }
}

function calibrar() {
  mostrar('calibracion', 'Calibración');
  $('preview').srcObject = null;
  calibracion = { indice: 0, errores: [], ancho: innerWidth, alto: innerHeight };
  colocarPunto();
}

function colocarPunto() {
  const c = calibracion;
  c.comprobando = c.indice >= puntos.length;
  const i = c.comprobando ? c.indice - puntos.length : c.indice;
  const lista = c.comprobando ? validacion : puntos;
  const [x, y] = lista[i];
  c.x = Math.round(x * c.ancho);
  c.y = Math.round(y * c.alto);
  const objetivo = panel.querySelector('.target');
  objetivo.style.left = c.x + 'px';
  objetivo.style.top = c.y + 'px';
  c.muestras = 0;
  c.siguiente = performance.now() + (c.comprobando ? 850 : 650);
  c.aviso = (c.comprobando ? 'Comprobación' : 'Mira el punto') + ' · ' + (i + 1) + ' de ' + lista.length;
  $('paso').textContent = c.aviso;
}

function calibrarFotograma(dato, ahora) {
  const c = calibracion;
  if (ahora < c.siguiente) return;
  if (innerWidth !== c.ancho || innerHeight !== c.alto) {
    configurar('El tamaño de la ventana cambió. Vuelve a calibrar.');
    return;
  }
  if (c.comprobando) {
    if (Number.isFinite(dato?.x) && Number.isFinite(dato?.y)) {
      c.errores.push(Math.hypot(dato.x - c.x, dato.y - c.y));
    } else {
      $('paso').textContent = 'Centra el rostro y mira el punto';
      return;
    }
  } else if (!sensor.entrenar(c.x, c.y)) {
    $('paso').textContent = 'No se detectan los ojos. Centra el rostro y mejora la iluminación.';
    return;
  }
  $('paso').textContent = c.aviso;
  c.siguiente = ahora + 85;
  if (++c.muestras < 5) return;
  if (++c.indice < puntos.length + validacion.length) {
    colocarPunto();
    return;
  }

  errorPx = Math.round(c.errores.reduce((a, b) => a + b, 0) / c.errores.length);
  calibracion = null;
  mostrar('testing', 'Calibración terminada');
  $('preview').hidden = $('begin').hidden = true;
  $('grabar').hidden = $('repetir').hidden = false;
  $('checkState').textContent = 'Distancia media al objetivo: ' + errorPx + ' píxeles. ' +
    (errorPx > Math.min(innerWidth, innerHeight) * .15
      ? 'Te recomendamos repetir con mejor iluminación y sin mover la cabeza.'
      : 'Mantén la postura y el tamaño de la ventana durante la sesión.');
}

function recibir(dato) {
  if (document.hidden) return;
  const ahora = performance.now();
  if (calibracion) calibrarFotograma(dato, ahora);
  else if (sesion && dato && ahora - ultimaMirada >= 50 &&
    vistas.agregar(dato.x, dato.y, Math.round(ahora - inicio))) ultimaMirada = ahora;
}

function iniciar() {
  sesion = {
    id: crypto.randomUUID(), nombre: $('participant').value.trim(), fecha: Date.now(),
    fuente: sensor ? 'Mirada estimada' : 'Clics', errorPx: sensor ? errorPx : null, vistas: [],
  };
  panel.close();
  $('registro').reset();
  etiqueta.textContent = 'Finalizar sesión';
  $('fin-modal').hidden = false;
  boton.classList.add('activo');
  inicio = performance.now();
  ultimaMirada = 0;
  vistas = registrarVistas(sesion, inicio);
  if (sensor) {
    temporizador = setInterval(() => {
      const perdida = performance.now() - (ultimaMirada || inicio) > 2500;
      boton.classList.toggle('sin-senal', perdida);
      etiqueta.textContent = perdida ? 'Sin señal · Finalizar' : 'Finalizar sesión';
    }, 500);
  }
}

function verInforme(datos, estado) {
  mostrar('report', 'Mapa de calor');
  cerrarVisor = informe(datos, estado);
}

async function finalizar(aviso = '') {
  const datos = sesion;
  sesion = null;
  datos.duracion = Math.round(performance.now() - inicio);
  detenerSensor();
  boton.classList.remove('activo', 'sin-senal');
  $('fin-modal').hidden = true;
  boton.disabled = true;
  etiqueta.textContent = 'Guardando…';
  await vistas.cerrar();
  vistas = null;
  let guardada = true;
  try {
    await guardar(datos);
  } catch {
    guardada = false;
  }
  etiqueta.textContent = 'Eye tracking';
  boton.disabled = false;
  verInforme(datos, { guardada, aviso });
}

boton.onclick = () => sesion ? finalizar() : configurar();
$('fin-modal').onclick = () => finalizar();
$('registro').onsubmit = evento => {
  evento.preventDefault();
  if (evento.submitter === $('without')) iniciar();
  else conectar();
};
$('begin').onclick = calibrar;
$('grabar').onclick = iniciar;
$('repetir').onclick = () => { detenerSensor(); conectar(); };
$('volver').onclick = () => configurar();
$('inicio-eval').onclick = () => configurar('', true);
$('filtrar-nombre').oninput = filtrarHistorial;
$('desde-historial').onclick = $('nueva-eval').onclick = () => {
  $('registro').reset();
  configurar();
};
$('cerrar-informe').onclick = cancelar;
$('abort').onclick = cancelar;
panel.oncancel = evento => { evento.preventDefault(); cancelar(); };
window.addEventListener('pagehide', detenerSensor);
window.addEventListener('beforeunload', evento => {
  if (sesion) {
    evento.preventDefault();
    evento.returnValue = true;
  }
});
