// Cada intento vive en su propio documento. Así los clics de PokerIA no entrenan
// el modelo y al cerrar se descartan el detector y los datos de calibración.
export function crearSensor(dispositivo, recibir, desconectado) {
  const marco = document.createElement('iframe');
  marco.className = 'sensor';
  marco.tabIndex = -1;
  marco.setAttribute('aria-hidden', 'true');
  marco.setAttribute('data-html2canvas-ignore', '');
  marco.src = '/sensor.html';
  const cargado = new Promise(resolve => { marco.onload = resolve; });
  document.body.append(marco);
  let motor;
  let pista;
  const video = () => marco.contentDocument?.getElementById('webgazerVideoFeed');

  async function iniciar() {
    await cargado;
    if (!marco.isConnected) return;
    motor = marco.contentWindow.webgazer;
    if (!motor) throw new Error('Falta WebGazer. Ejecuta npm run postinstall y recarga la página.');
    motor.params.faceMeshSolutionPath = '/vendor/face_mesh';
    motor.params.camConstraints = {
      audio: false,
      video: {
        width: { ideal: 640 }, height: { ideal: 480 },
        ...(dispositivo ? { deviceId: { exact: dispositivo } } : { facingMode: { ideal: 'user' } }),
      },
    };
    motor.saveDataAcrossSessions(false);
    motor.showVideoPreview(false);
    motor.showPredictionPoints(false);
    motor.setGazeListener(dato => {
      if (marco.isConnected) recibir(dato);
    });
    await motor.begin();
    if (!marco.isConnected) return;
    motor.removeMouseEventListeners();
    const stream = video().srcObject;
    pista = stream.getVideoTracks()[0];
    if (!pista || pista.readyState !== 'live') throw new Error('La cámara se desconectó.');
    pista.addEventListener('ended', desconectado, { once: true });
    return stream;
  }

  function entrenar(x, y) {
    // WebGazer ignora el punto cuando no detecta ojos en el fotograma actual.
    const datos = motor.getRegression()[0].getData();
    const antes = datos.length;
    motor.recordScreenPosition(x, y, 'click');
    return datos.length > antes;
  }

  function cerrar() {
    pista?.removeEventListener('ended', desconectado);
    const feed = video();
    motor?.pause();
    for (const track of feed?.srcObject?.getTracks() ?? []) track.stop();
    if (feed) motor.end();
    marco.remove();
  }

  return { iniciar, entrenar, cerrar };
}

export function mensajeCamara(error) {
  return ({
    NotAllowedError: 'Permite la cámara en los ajustes de este sitio y vuelve a intentarlo.',
    NotFoundError: 'No se encontró una cámara. Comprueba que esté conectada y habilitada.',
    NotReadableError: 'Cierra otras aplicaciones que estén usando la cámara y vuelve a intentarlo.',
    OverconstrainedError: 'La cámara seleccionada no está disponible. Prueba la predeterminada.',
    AbortError: 'Se interrumpió la conexión con la cámara. Vuelve a intentarlo.',
  })[error.name] || 'No se pudo iniciar el seguimiento. ' + error.message;
}
