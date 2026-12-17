import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PUBLIC_DIR = path.join(__dirname, 'public');
const PORT = Number(process.env.PORT || 4173);

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.wasm': 'application/wasm',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.ico': 'image/x-icon',
};

const SYSTEM_PROMPT = `Eres el motor de composición visual de PokerIA (Five Card Draw).
NO actúes como un asistente conversacional ni saludes ("¡Hola!", "Claro", etc.).
Tu salida DEBE ser exclusivamente un JSON válido que describa cómo recomponer el lienzo visual para responder a lo que escribió el usuario.

Esquema JSON esperado:
{
  "titulo": "Título corto del nodo (2-5 palabras)",
  "etiqueta": "Categoría breve (Concepto | Comparación | Secuencia | Escena | Práctica)",
  "resumenNodo": "Resumen ultra breve (4-7 palabras) para el mapa de nodos",
  "intencion": "concepto | comparacion | secuencia | escena | practica | variacion | ejemplo",
  "accionNodo": "nuevo | actualizar",
  "bloques": [
    // Incluye 1 o 2 bloques elegidos de estos tipos:
    // 1) { "tipo": "concepto", "titulo": "...", "texto": "Explicación clara y directa (máx 2-3 oraciones).", "clave": "Idea central en 1 línea" }
    // 2) { "tipo": "escena", "titulo": "...", "subtitulo": "...", "cartas": ["K♠","K♦","9♠","7♥","4♣"], "resaltarIndices": [0,1], "bocaAbajo": false, "nota": "..." }
    // 3) { "tipo": "comparacion", "titulo": "...", "izquierda": { "etiqueta": "...", "cartas": ["K♣","K♦","K♥","9♦","4♠"], "resaltarIndices": [0,1,2], "nota": "..." }, "derecha": { "etiqueta": "...", "cartas": ["Q♥","Q♣","7♠","5♣","3♦"], "resaltarIndices": [0,1], "nota": "..." }, "conclusion": "..." }
    // 4) { "tipo": "secuencia", "titulo": "...", "pasos": [ { "actor": "Jugador 1", "accion": "pasa", "detalle": "...", "fichas": 0, "estado": "normal | activo | fuera" } ], "conclusion": "..." }
    // 5) { "tipo": "practica", "titulo": "...", "pregunta": "...", "cartasA": [...], "cartasB": [...], "opciones": ["Opción 1", "Opción 2"], "indiceCorrecto": 0, "explicacion": "..." }
  ],
  "sugerencias": ["Pregunta corta 1", "Pregunta corta 2", "Pregunta corta 3"]
}

Reglas importantes:
- Usa "accionNodo": "actualizar" SOLO cuando el usuario pida otro ejemplo, más simple o modificar el nodo actual. En temas distintos usa "nuevo".
- Separa aprender de practicar: solo incluye un bloque "practica" si el usuario pide explícitamente practicar, probarse o un reto.
- Usa palos Unicode (♠ ♥ ♦ ♣) y rangos 2-10, J, Q, K, A. No repitas cartas entre manos de una misma comparación.
- Responde siempre en español claro y natural, apto para quien está aprendiendo desde cero.`;

async function readBody(req) {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', (chunk) => {
      data += chunk;
      if (data.length > 1_000_000) {
        reject(new Error('Body too large'));
        req.destroy();
      }
    });
    req.on('end', () => resolve(data));
    req.on('error', reject);
  });
}

function buildContextText({ mensaje, nodoActivo, historial }) {
  return [
    nodoActivo
      ? `Nodo activo actual: "${nodoActivo.titulo}" — ${nodoActivo.resumenNodo} (intención: ${nodoActivo.intencion})`
      : 'Inicio de sesión (sin nodos previos).',
    Array.isArray(historial) && historial.length
      ? `Recorrido previo: ${historial.slice(-6).map((h) => h.titulo).join(' → ')}`
      : '',
    `Entrada del usuario: ${mensaje}`,
  ]
    .filter(Boolean)
    .join('\n');
}

async function callGemini(body) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;

  const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
      contents: [{ role: 'user', parts: [{ text: buildContextText(body) }] }],
      generationConfig: {
        temperature: 0.45,
        responseMimeType: 'application/json',
      },
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Gemini HTTP ${res.status}: ${errText.slice(0, 180)}`);
  }
  const json = await res.json();
  const raw = json?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!raw) throw new Error('Respuesta vacía de Gemini');
  return JSON.parse(raw);
}

async function callOpenAI(body) {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) return null;

  const model = process.env.OPENAI_MODEL || 'gpt-4o-mini';
  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      temperature: 0.45,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: buildContextText(body) },
      ],
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`OpenAI HTTP ${res.status}: ${errText.slice(0, 180)}`);
  }
  const json = await res.json();
  const raw = json?.choices?.[0]?.message?.content;
  if (!raw) throw new Error('Respuesta vacía de OpenAI');
  return JSON.parse(raw);
}

async function callOllama(body) {
  const model = process.env.OLLAMA_MODEL;
  if (!model) return null;

  const host = process.env.OLLAMA_HOST || 'http://127.0.0.1:11434';
  const res = await fetch(`${host}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model,
      stream: false,
      format: 'json',
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: buildContextText(body) },
      ],
    }),
  });

  if (!res.ok) throw new Error(`Ollama HTTP ${res.status}`);
  const json = await res.json();
  const raw = json?.message?.content;
  if (!raw) throw new Error('Respuesta vacía de Ollama');
  return JSON.parse(raw);
}

function sendJson(res, status, payload) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(payload));
}

function detectarProveedor() {
  if (process.env.GEMINI_API_KEY) return { id: 'gemini', model: process.env.GEMINI_MODEL || 'gemini-2.5-flash' };
  if (process.env.OPENAI_API_KEY) return { id: 'openai', model: process.env.OPENAI_MODEL || 'gpt-4o-mini' };
  if (process.env.OLLAMA_MODEL) return { id: 'ollama', model: process.env.OLLAMA_MODEL };
  return { id: 'local', model: null };
}

const server = http.createServer(async (req, res) => {
  const urlPath = (req.url || '/').split('?')[0];

  if (req.method === 'GET' && urlPath === '/api/estado') {
    const prov = detectarProveedor();
    return sendJson(res, 200, { ok: true, proveedor: prov.id, model: prov.model });
  }

  if (req.method === 'POST' && urlPath === '/api/interpretar') {
    try {
      const bodyStr = await readBody(req);
      const body = JSON.parse(bodyStr || '{}');
      const mensaje = String(body.mensaje || '').trim();
      if (!mensaje) {
        return sendJson(res, 400, { ok: false, error: 'Mensaje vacío' });
      }

      if (process.env.GEMINI_API_KEY) {
        const data = await callGemini(body);
        return sendJson(res, 200, { ok: true, proveedor: 'gemini', data });
      }
      if (process.env.OPENAI_API_KEY) {
        const data = await callOpenAI(body);
        return sendJson(res, 200, { ok: true, proveedor: 'openai', data });
      }
      if (process.env.OLLAMA_MODEL) {
        const data = await callOllama(body);
        return sendJson(res, 200, { ok: true, proveedor: 'ollama', data });
      }

      return sendJson(res, 200, { ok: false, mode: 'fallback', reason: 'no_api_key' });
    } catch (err) {
      console.error('[PokerIA API fallback]', err?.message || err);
      return sendJson(res, 200, {
        ok: false,
        mode: 'fallback',
        reason: err?.message || 'error_api',
      });
    }
  }

  let filePath = path.join(PUBLIC_DIR, urlPath === '/' ? 'index.html' : urlPath);
  if (!filePath.startsWith(PUBLIC_DIR)) {
    res.writeHead(403);
    return res.end('Forbidden');
  }

  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    filePath = path.join(PUBLIC_DIR, 'index.html');
  }

  try {
    const ext = path.extname(filePath).toLowerCase();
    const content = fs.readFileSync(filePath);
    res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
    res.end(content);
  } catch {
    res.writeHead(404);
    res.end('No encontrado');
  }
});

server.listen(PORT, () => {
  const prov = detectarProveedor();
  const detalle =
    prov.id === 'local'
      ? 'Respaldo local (sin API key)'
      : `${prov.id.toUpperCase()} activo (${prov.model})`;
  console.log(`PokerIA disponible en http://localhost:${server.address().port} — ${detalle}`);
});
