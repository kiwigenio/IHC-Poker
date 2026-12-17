import { copyFileSync, mkdirSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

// Publicar solo los archivos que usa el navegador, sin exponer node_modules.
const destino = join(import.meta.dirname, 'public', 'vendor');
const modulos = join(import.meta.dirname, 'node_modules');
const modelo = join(modulos, 'webgazer', 'dist', 'mediapipe', 'face_mesh');
mkdirSync(join(destino, 'face_mesh'), { recursive: true });
for (const archivo of ['webgazer/dist/webgazer.js', 'heatmap.js/build/heatmap.min.js',
  'html2canvas/dist/html2canvas.min.js']) {
  copyFileSync(join(modulos, archivo), join(destino, archivo.split('/').pop()));
}
for (const archivo of readdirSync(modelo)) {
  if (/\.(js|binarypb|data|wasm)$/.test(archivo)) {
    copyFileSync(join(modelo, archivo), join(destino, 'face_mesh', archivo));
  }
}
