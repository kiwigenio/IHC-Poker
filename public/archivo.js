// El historial solo necesita los nombres y fechas, no todas las imágenes.
async function operar(modo, accion) {
  const db = await new Promise((resolve, reject) => {
    const req = indexedDB.open('pokeria-evaluaciones', 1);
    req.onupgradeneeded = () => {
      req.result.createObjectStore('indice', { keyPath: 'id' });
      req.result.createObjectStore('sesiones', { keyPath: 'id' });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(['indice', 'sesiones'], modo);
      tx.onabort = () => reject(tx.error);
      const req = accion(tx.objectStore('indice'), tx.objectStore('sesiones'));
      tx.oncomplete = () => resolve(req.result);
    });
  } finally {
    db.close();
  }
}

export const listar = () => operar('readonly', indice => indice.getAll());
export const recuperar = id => operar('readonly', (_, sesiones) => sesiones.get(id));
export const guardar = sesion => operar('readwrite', (indice, sesiones) => {
  const { id, nombre, fecha, fuente } = sesion;
  sesiones.put(sesion);
  return indice.put({ id, nombre, fecha, fuente });
});
export const eliminar = id => operar('readwrite', (indice, sesiones) => {
  sesiones.delete(id);
  return indice.delete(id);
});
