// Módulo autónomo. La copia HTML incluye este mismo código y el motor de heatmap.js.
const $ = id => document.getElementById(id);
const plantilla = $('report').innerHTML;
const segundos = ms => (ms / 1000).toFixed(1) + ' s';

// Agrupar por celdas para que una fijación pese más que un punto aislado.
function densidad(puntos, ancho) {
  const celdas = new Map();
  const paso = Math.max(4, Math.round(ancho / 110));
  let max = 1;
  for (const punto of puntos) {
    const x = Math.round(punto.x / paso) * paso;
    const y = Math.round(punto.y / paso) * paso;
    const clave = y * (ancho + paso) + x;
    if (!celdas.has(clave)) celdas.set(clave, { x, y, value: 0 });
    max = Math.max(max, ++celdas.get(clave).value);
  }
  return { max: Math.max(max, Math.sqrt(puntos.length) * 0.34), data: [...celdas.values()] };
}

function descargar(blob, archivo) {
  const enlace = document.createElement('a');
  enlace.href = URL.createObjectURL(blob);
  enlace.download = archivo;
  enlace.click();
  setTimeout(() => URL.revokeObjectURL(enlace.href), 10000);
}


function trazar(canvas, puntos, unir) {
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.lineWidth = 3;
  let anterior;
  for (const p of puntos) {
    ctx.strokeStyle = '#086350b0';
    if (unir && anterior && p.ms - anterior.ms < 2000) {
      ctx.beginPath();
      ctx.moveTo(anterior.x, anterior.y);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(p.x, p.y, unir ? 5 : 7, 0, Math.PI * 2);
    ctx.fillStyle = p === puntos.at(-1) ? '#dd4c2c' : '#07887280';
    ctx.fill();
    ctx.strokeStyle = '#ffffffbb';
    ctx.stroke();
    anterior = p;
  }
}

async function guardarPNG(vista, lienzo, nombre) {
  const salida = document.createElement('canvas');
  salida.width = lienzo.width;
  salida.height = lienzo.height;
  const ctx = salida.getContext('2d');
  ctx.drawImage(lienzo, 0, 0);
  ctx.globalCompositeOperation = 'destination-over';
  if (vista.imagen) {
    const img = new Image();
    img.src = vista.imagen;
    await img.decode();
    ctx.drawImage(img, 0, 0, salida.width, salida.height);
  } else {
    ctx.fillStyle = '#f6f9f8';
    ctx.fillRect(0, 0, salida.width, salida.height);
  }
  salida.toBlob(blob => descargar(blob, nombre + '.png'));
}

function csv(filas, archivo) {
  function celda(valor) {
    const texto = String(valor);
    const seguro = /^[\s]*[=+@-]/.test(texto) ? "'" + texto : texto;
    return '"' + seguro.replaceAll('"', '""') + '"';
  }
  const texto = filas.map(f => f.map(celda).join(',')).join('\r\n');
  descargar(new Blob(['\ufeff', texto], { type: 'text/csv;charset=utf-8' }), archivo + '.csv');
}

async function copiaInteractiva(sesion, prefijo) {
  const [estilos, heatmap, codigo] = await Promise.all(
    ['/visor.css', '/vendor/heatmap.min.js', '/mapa-calor.js'].map(async url => {
      const respuesta = await fetch(url);
      if (!respuesta.ok) throw new Error(url);
      return respuesta.text();
    })
  );
  // La plantilla se tomó antes de mostrar datos. El nombre y las acciones solo entran como JSON.
  const datos = JSON.stringify(sesion).replaceAll('<', '\\u003c');
  const html = `<!doctype html><html lang="es"><head><meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; style-src 'unsafe-inline'; script-src 'unsafe-inline'">
    <title>Evaluación de PokerIA</title><style>${estilos}</style></head>
    <body class="portatil"><main id="evaluacion" class="informe"><section id="report">${plantilla}</section></main>
    <script type="application/json" id="datos">${datos}</script>
    <script>${heatmap}</script>
    <script type="module">${codigo.replaceAll('</script', '<\\/script')}
      informe(JSON.parse(document.getElementById('datos').textContent), { portatil: true });
    </script></body></html>`;
  descargar(new Blob([html], { type: 'text/html;charset=utf-8' }), prefijo + '.html');
}

function exportaciones(sesion, vistas, prefijo) {
  $('exportar').open = false;
  $('exportar').onclick = e => {
    if (e.target.tagName === 'BUTTON') $('exportar').open = false;
  };
  $('json').onclick = () => {
    const json = JSON.stringify(sesion, (key, val) => key === 'imagen' ? undefined : val);
    descargar(new Blob([json], { type: 'application/json' }), prefijo + '.json');
  };
  $('csv').onclick = () => {
    const filas = [['nombre','tarea','vista','fuente','ms','x','y','ancho','alto']];
    for (const v of vistas) {
      for (const [fuente, lista] of [[sesion.fuente, v.puntos], ['Clics', v.clics || []]]) {
        for (const p of lista) filas.push([sesion.nombre, v.tarea, v.titulo, fuente, p.ms, p.x, p.y, v.ancho, v.alto]);
      }
    }
    csv(filas, prefijo + '-puntos');
  };
  $('csv-acciones').onclick = () => {
    const filas = [['nombre','tarea','vista','ms','accion']];
    for (const v of vistas) {
      for (const a of v.acciones) filas.push([sesion.nombre, v.tarea, v.titulo, a.ms, a.texto]);
    }
    csv(filas, prefijo + '-acciones');
  };
  $('copia').onclick = async () => {
    $('copia').disabled = true;
    try {
      await copiaInteractiva(sesion, prefijo);
    } catch {
      $('guardado').textContent = 'No se pudo crear la copia. Comprueba que el servidor siga abierto.';
    } finally {
      $('copia').disabled = false;
    }
  };
}

// Las sesiones anteriores solo guardaban el momento de cada punto.
function prepararVistas(sesion) {
  return sesion.vistas.map((v, i) => {
    const inicio = v.inicio ?? (i ? v.puntos[0]?.ms ?? 0 : 0);
    const acciones = v.acciones || [
      { ms: inicio, texto: 'Vista · ' + v.titulo },
      ...(sesion.fuente === 'Clics' ? v.puntos.map(p => ({ ms: p.ms, texto: 'Clic' })) : []),
    ];
    return { ...v, inicio, acciones, tarea: v.tarea || 'Recorrido' };
  });
}

function tramos(vistas, duracion) {
  const grupos = [];
  for (const v of vistas) {
    if (grupos.at(-1)?.tarea !== v.tarea) {
      if (grupos.length) grupos.at(-1).fin = Math.max(grupos.at(-1).inicio, v.inicio - 1);
      grupos.push({ titulo: (grupos.length + 1) + ' · ' + v.tarea, tarea: v.tarea,
        inicio: v.inicio, fin: duracion, vistas: [] });
    }
    grupos.at(-1).vistas.push(v);
  }
  grupos.push({ titulo: 'Sesión completa', inicio: 0, fin: duracion, vistas });
  return grupos;
}

export function informe(sesion, { guardada = true, aviso = '', portatil = false } = {}) {
  const { nombre, fuente, fecha, errorPx, duracion } = sesion;
  const vistas = prepararVistas(sesion);
  const grupos = tramos(vistas, duracion);
  const prefijo = 'PokerIA-' + nombre.replace(/[^\p{L}\d_-]+/gu, '-') + '-' + fecha;
  const fechaLocal = new Date(fecha).toLocaleString('es-PE', { dateStyle: 'medium', timeStyle: 'short' });
  const estado = portatil ? 'Copia interactiva' : guardada ? 'Guardada en este navegador' :
    'No se pudo guardar. Descarga la copia antes de cerrar.';
  $('guardado').classList.toggle('error', !guardada);
  $('guardado').textContent = [aviso, estado, fechaLocal, sesion.id.slice(0, 8)].filter(Boolean).join(' · ');
  $('persona').textContent = nombre;
  $('precision').textContent = errorPx == null ? 'Sesión sin cámara.' :
    'Error de validación de ' + errorPx + ' px.' +
    (errorPx > 0.15 * Math.min(vistas[0]?.ancho, vistas[0]?.alto) ? ' Solo zonas amplias.' : '');
  $('vista').replaceChildren(...grupos.map((g, i) => new Option(g.titulo, i)));
  $('fuente').replaceChildren(new Option(fuente, 'puntos'));
  if (vistas.some(v => v.clics)) $('fuente').add(new Option('Clics', 'clics'));
  $('visualizacion').value = 'calor';
  exportaciones(sesion, vistas, prefijo);

  let grupo, acciones, activa, actual, modo, mapa, capa, ancho, alto;
  let reproduciendo = false;
  let reloj;
  const cursor = $('tiempo');

  function prepararPlano(v, tipo) {
    actual = v;
    modo = tipo;
    ancho = Math.min(1440, v.ancho);
    alto = Math.round(ancho * v.alto / v.ancho);
    $('evaluacion').style.setProperty('--ratio', ancho / alto);
    $('fondo').hidden = !v.imagen;
    if (v.imagen) $('fondo').src = v.imagen;
    else $('fondo').removeAttribute('src');
    $('escena').textContent = v.titulo;
    $('calor').replaceChildren();
    mapa = null;
    if (tipo === 'calor' && window.h337) {
      mapa = window.h337.create({
        container: $('calor'), width: ancho, height: alto,
        radius: Math.max(26, Math.round(ancho / 18)), blur: .93, maxOpacity: .8,
        gradient: { .12: '#357cfe', .35: '#18ccd8', .55: '#62db93', .75: '#ffdc39', 1: '#f44535' },
      });
      capa = $('calor').querySelector('canvas');
    } else {
      capa = document.createElement('canvas');
      capa.width = ancho;
      capa.height = alto;
      $('calor').append(capa);
    }
  }

  function destacar(accion) {
    if (activa === accion) return;
    activa?.fila.removeAttribute('aria-current');
    activa = accion;
    if (!activa) return;
    const fila = activa.fila;
    fila.setAttribute('aria-current', 'true');
    const lista = $('acciones');
    const top = fila.getBoundingClientRect().top - lista.getBoundingClientRect().top;
    if (top < 0 || top + fila.offsetHeight > lista.clientHeight) {
      lista.scrollTop += top - lista.clientHeight / 2;
    }
  }

  function situar(relativo, elegida) {
    cursor.value = Math.round(relativo);
    const ms = grupo.inicio + Number(cursor.value);
    $('instante').textContent = segundos(Number(cursor.value));
    destacar(elegida || acciones.findLast(a => a.ms <= ms));
    const v = elegida?.vista || grupo.vistas.findLast(v => v.inicio <= ms) || grupo.vistas[0];
    if (!v) {
      $('metricas').textContent = 'Sin muestras válidas.';
      return;
    }
    const tipo = $('visualizacion').value;
    if (actual !== v || modo !== tipo) prepararPlano(v, tipo);
    const origen = $('fuente').value;
    const lista = v[origen] || [];
    const puntos = [];
    for (const p of lista) {
      if (p.ms > ms) break;
      if (tipo === 'ruta' && p.ms < ms - 5000) continue;
      puntos.push({ x: p.x * ancho / v.ancho, y: p.y * alto / v.alto, ms: p.ms });
    }
    if (mapa) mapa.setData(densidad(puntos, ancho));
    else trazar(capa, tipo === 'pantalla' ? [] : puntos, tipo === 'ruta');
    const cantidad = puntos.length === 1 ? '1 punto' : puntos.length + ' puntos';
    const detalle = !lista.length ? 'Sin muestras válidas en esta vista.' :
      tipo === 'ruta' ? cantidad + ' en los últimos 5 s.' :
        cantidad + (puntos.length === 1 ? ' acumulado' : ' acumulados') + ' en esta vista.';
    const leyenda = tipo === 'calor' && mapa ? 'Más densidad del azul al rojo. Escala relativa por vista.' : '';
    $('metricas').textContent = [
      $('fuente').selectedOptions[0].text + ' · ' + detalle,
      tipo === 'calor' && !mapa ? 'Falta heatmap.js. Se muestran los puntos.' : leyenda,
      !v.imagen ? 'Sin captura de fondo.' : '',
    ].filter(Boolean).join(' ');
  }

  function pausar() {
    clearInterval(reloj);
    reproduciendo = false;
    $('reproducir').textContent = '▶ Reproducir';
  }

  function seleccionar() {
    pausar();
    grupo = grupos[$('vista').selectedIndex];
    const largo = Math.max(0, grupo.fin - grupo.inicio);
    cursor.max = largo;
    cursor.disabled = $('reproducir').disabled = !largo || !grupo.vistas.length;
    $('png').disabled = !grupo.vistas.length;
    $('plano').hidden = !grupo.vistas.length;
    $('tarea').textContent = grupo.titulo + ' · ' + segundos(largo);
    $('acciones').replaceChildren();
    $('escena').textContent = '';
    acciones = [];
    for (const v of grupo.vistas) {
      for (const a of v.acciones) {
        const fila = document.createElement('button');
        const tiempo = document.createElement('time');
        tiempo.textContent = segundos(a.ms - grupo.inicio);
        fila.append(tiempo, document.createTextNode(a.texto));
        const item = { ms: a.ms, fila, vista: v };
        acciones.push(item);
        fila.onclick = () => { pausar(); situar(a.ms - grupo.inicio, item); };
        $('acciones').append(fila);
      }
    }
    const respondida = grupo.vistas.some(v => v.acciones.some(a => a.texto.startsWith('Respuesta ·')));
    const resultado = grupo.tarea === 'Práctica' ? (respondida ? 'Respondida' : 'Sin responder') : 'Finalizada';
    $('balance').textContent = resultado + ' · ' + acciones.length + (acciones.length === 1 ? ' acción' : ' acciones');
    const ultima = grupo.vistas.findLast(v => v[$('fuente').value]?.length);
    const siguiente = ultima && grupo.vistas[grupo.vistas.indexOf(ultima) + 1];
    situar(siguiente ? siguiente.inicio - grupo.inicio - 1 : largo);
  }

  $('reproducir').onclick = () => {
    if (reproduciendo) return pausar();
    if (cursor.valueAsNumber >= Number(cursor.max)) situar(0);
    const comienzo = performance.now() - cursor.valueAsNumber;
    reproduciendo = true;
    $('reproducir').textContent = 'Ⅱ Pausar';
    reloj = setInterval(() => {
      const relativo = performance.now() - comienzo;
      situar(relativo);
      if (relativo >= Number(cursor.max)) pausar();
    }, 80);
  };
  cursor.oninput = () => { pausar(); situar(cursor.valueAsNumber); };
  $('vista').onchange = seleccionar;
  $('fuente').onchange = $('visualizacion').onchange = () => situar(cursor.valueAsNumber);
  $('png').onclick = () => guardarPNG(actual, capa, prefijo + '-' + modo + '-' + (grupo.inicio + cursor.valueAsNumber));
  seleccionar();
  return () => {
    pausar();
    $('calor').replaceChildren();
    $('acciones').replaceChildren();
    $('fondo').removeAttribute('src');
    for (const el of $('report').querySelectorAll('button:not(.local), #copia, details, select, input')) {
      el.onclick = el.onchange = el.oninput = null;
    }
  };
}
