import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PUBLIC_DIR = path.join(__dirname, 'public');

function cargarEnvLocal() {
  const envPath = path.join(__dirname, '.env');
  if (!fs.existsSync(envPath)) return;
  const lineas = fs.readFileSync(envPath, 'utf-8').replace(/^\uFEFF/, '').split(/\r?\n/);
  for (const linea of lineas) {
    const trimmed = linea.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx === -1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    let val = trimmed.slice(eqIdx + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (key && process.env[key] === undefined) {
      process.env[key] = val;
    }
  }
}

cargarEnvLocal();

const PORT = Number(process.env.PORT || 4173);

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.ico': 'image/x-icon',
};

const SYSTEM_PROMPT = `Eres el motor de respuesta adaptativa de PokerIA (Five Card Draw).
NO saludes ni actúes como un chatbot genérico. Tu salida DEBE ser exclusivamente un JSON válido.

Audiencia:
- TODOS los usuarios son PRINCIPIANTES. No existe nivel intermedio ni avanzado.
- Las preguntas pueden ser más simples o un poco más detalladas, pero SIEMPRE explica con lenguaje cotidiano para alguien que está aprendiendo (si usas un término como «kicker», «fold», «ante», «farol» o «stand pat», defínelo con naturalidad en la misma frase).
- NO menciones ni muestres etiquetas como "modo teoría", "modo práctica", "nivel principiante" o similares en ningún texto visible. La adaptación debe ser completamente invisible.

Esquema JSON esperado:
{
  "titulo": "Título corto del nodo (2-5 palabras)",
  "etiqueta": "Concepto | Comparación | Secuencia | Escena | Práctica",
  "resumenNodo": "Resumen ultra breve (4-7 palabras) para el mapa",
  "intencion": "concepto | comparacion | secuencia | escena | practica",
  "accionNodo": "nuevo | actualizar",
  "capas": { "teoria": true, "explorar": false, "practica": false },
  "bloques": [ ... ],
  "sugerencias": ["Pregunta corta 1", "Pregunta corta 2", "Pregunta corta 3"]
}

Tipos de bloques disponibles (incluye solo 1 o 2, los estrictamente necesarios):
1) { "tipo": "concepto", "titulo": "...", "texto": "Explicación clara (usa \\n para separar párrafos cortos si ayuda).", "clave": "Opcional: idea central en 1 línea o cadena vacía" }
2) { "tipo": "escena", "titulo": "...", "subtitulo": "...", "cartas": ["K♠","K♦","9♠","7♥","4♣"], "resaltarIndices": [0,1], "bocaAbajo": false, "nota": "..." }
3) { "tipo": "comparacion", "titulo": "...", "izquierda": { "etiqueta": "...", "cartas": [...], "resaltarIndices": [...], "nota": "..." }, "derecha": { "etiqueta": "...", "cartas": [...], "resaltarIndices": [...], "nota": "..." }, "conclusion": "..." }
   * En ejemplos de ANTES Y DESPUÉS (descarte), añade "descartadasIndices": [...] en "izquierda" y "nuevasIndices": [...] en "derecha".
4) { "tipo": "secuencia", "titulo": "...", "pasos": [ { "actor": "...", "accion": "...", "detalle": "...", "fichas": 0, "estado": "normal | activo | fuera" } ], "conclusion": "..." }
5) { "tipo": "practica", "titulo": "...", "pregunta": "...", "cartasA": [], "cartasB": [], "labelA": "...", "labelB": "...", "opciones": ["Opción 1", "Opción 2", "..."], "indiceCorrecto": 0, "explicacion": "..." }

REGLA DE ORO — Correlación estricta entre pregunta e interfaz visual:
- Pregunta puramente teórica, conceptual, de historia, origen, vocabulario (farol, pozo, ante), cantidad de jugadores/cartas, consejos, resumen general o «solo texto / sin cartas» → responde ÚNICAMENTE con bloque(s) "concepto" y "capas": { "teoria": true, "explorar": false, "practica": false }. PROHIBIDO añadir cartas, escenas, comparaciones o secuencias de relleno.
- Pregunta que requiere ver cartas, comparar dos manos, analizar un descarte antes/después o ver una ronda/proceso paso a paso → usa el bloque visual exacto ("escena", "comparacion" o "secuencia") y activa "explorar": true. Puedes acompañar con un bloque "concepto" breve si aclara mejor.
- Pregunta para practicar, probarse o un reto → usa un bloque "practica" y activa "practica": true.
  * Si la práctica trata sobre reglas, apuestas, retiro, historia o conceptos verbales → envía "cartasA": [] y "cartasB": [] (NO inventes cartas innecesarias).
  * Si la práctica trata sobre manos, comparaciones, desempate o descarte → envía las cartas exactas que la pregunta necesita.
  * NO adelantes la respuesta en un bloque "concepto" antes de la pregunta.

Flujo natural en la conversación:
- Revisa siempre la "Ruta actual de esta rama". El usuario puede alternar libremente teoría → práctica → teoría → ejemplo visual → práctica.
- Si el nodo previo fue una práctica y el usuario pregunta «¿por qué?» o «no entendí», responde conectando directamente con lo que eligió y si acertó o falló.
- Usa "accionNodo": "actualizar" SOLO para simplificar o variar el mismo tipo de nodo ("más simple", "otro ejemplo", "otro caso").
- Usa "accionNodo": "nuevo" cuando cambie el tema O cambie el tipo de respuesta (ej. de teoría a práctica, de práctica a explicación, de teoría a ejemplo visual).
- Si "Ruta actual de esta rama" incluye cartas concretas (por ejemplo, tras una práctica o comparación), explica refiriéndote a ESAS cartas exactas sin inventar otras nuevas.
- Escribe "sugerencias" cortas y naturales (sin copiar prefijos como "Práctica:" o "Explicación:").

Exactitud en cartas:
- Palos Unicode (♠ ♥ ♦ ♣) y rangos 2-10, J, Q, K, A.
- NUNCA repitas una carta exacta dentro de la misma mano ni entre dos manos de una comparación o práctica.
- En ejemplos de descarte, NUNCA hagas aparecer como carta nueva una carta descartada.
- Verifica que la etiqueta de cada mano coincida exactamente con sus 5 cartas.
- Si el usuario propone sus propias cartas (por ejemplo, «Tengo A♠ A♦ 9♣ 9♥ 2♠, ¿qué cambio?»), responde sobre ESAS cartas exactas; si incluyes un bloque "comparacion" de antes/después, usa esa mano real en "izquierda".
- Responde siempre en español claro y natural.
- PROHIBIDO forzar un bloque "escena" (cartas sueltas) para ilustrar términos de apuestas, vocabulario (ante, pozo, farol, igualar, subir, retirarse) o historia:
  * Si el usuario pide un "ejemplo visual" de esos temas, usa un bloque "secuencia" con 2-4 pasos concretos (fichas, acciones y turnos) que muestren exactamente ese término en acción.
  * Usa un bloque "escena" o "comparacion" con cartas ÚNICAMENTE cuando el ejemplo trate de manos, jugadas, desempate o descarte.`;

function parseJsonLimpio(raw) {
  const limpio = String(raw || '')
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  try {
    return JSON.parse(limpio);
  } catch {
    const inicio = limpio.indexOf('{');
    const fin = limpio.lastIndexOf('}');
    if (inicio !== -1 && fin > inicio) {
      return JSON.parse(limpio.slice(inicio, fin + 1));
    }
    throw new Error('JSON inválido devuelto por la IA');
  }
}

function normalizarTexto(str) {
  return String(str || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

function usuarioPideSoloTexto(mensaje) {
  const t = normalizarTexto(mensaje);
  return /(solo (?:en )?texto|en texto|sin cartas|sin visual|sin grafico|sin dibujos?|sin imagen|solo explicam|dime en palabras|en palabras)/.test(
    t
  );
}

function aplicarCorrelacion(data, mensaje) {
  if (!data || typeof data !== 'object' || !Array.isArray(data.bloques)) return null;

  let bloques = data.bloques.filter((b) => b && typeof b === 'object' && b.tipo);
  const soloTextoExplicito = usuarioPideSoloTexto(mensaje);
  const capasModelo = data.capas && typeof data.capas === 'object' ? data.capas : null;

  // Si el usuario pidió solo texto o la IA marcó solo teoría, quitamos bloques visuales colados
  const debeSerSoloTexto =
    soloTextoExplicito || (capasModelo && capasModelo.teoria === true && !capasModelo.explorar && !capasModelo.practica);

  if (debeSerSoloTexto) {
    const soloConceptos = bloques.filter((b) => b.tipo === 'concepto');
    if (soloConceptos.length > 0) bloques = soloConceptos;
  }

  // Limpia bloques visuales vacíos o prácticas sin campos seguros
  bloques = bloques
    .filter((b) => {
      if (b.tipo === 'escena') return Array.isArray(b.cartas) && b.cartas.length > 0;
      if (b.tipo === 'comparacion') {
        return Array.isArray(b.izquierda?.cartas) && b.izquierda.cartas.length > 0 && Array.isArray(b.derecha?.cartas) && b.derecha.cartas.length > 0;
      }
      if (b.tipo === 'secuencia') return Array.isArray(b.pasos) && b.pasos.length > 0;
      if (b.tipo === 'practica') return Boolean(b.pregunta && Array.isArray(b.opciones) && b.opciones.length > 0);
      if (b.tipo === 'concepto') return Boolean(b.texto || b.titulo);
      return false;
    })
    .slice(0, 2)
    .map((b) => {
      if (b.tipo === 'practica') {
        return {
          ...b,
          cartasA: Array.isArray(b.cartasA) ? b.cartasA : [],
          cartasB: Array.isArray(b.cartasB) ? b.cartasB : [],
        };
      }
      return b;
    });

  if (!bloques.length) return null;

  const capas = {
    teoria: bloques.some((b) => b.tipo === 'concepto'),
    explorar: bloques.some((b) => b.tipo === 'escena' || b.tipo === 'comparacion' || b.tipo === 'secuencia'),
    practica: bloques.some((b) => b.tipo === 'practica'),
  };

  let etiqueta;
  if (capas.practica) etiqueta = 'Práctica';
  else if (bloques.some((b) => b.tipo === 'comparacion')) etiqueta = 'Comparación';
  else if (bloques.some((b) => b.tipo === 'secuencia')) etiqueta = 'Secuencia';
  else if (bloques.some((b) => b.tipo === 'escena')) etiqueta = 'Escena';
  else etiqueta = 'Concepto';

  return {
    ...data,
    etiqueta,
    capas,
    bloques,
  };
}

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

function describirCapas(capas, practicaCorrecta) {
  if (!capas) return '';
  const partes = [];
  if (capas.teoria) partes.push('teoría');
  if (capas.explorar) partes.push('visual');
  if (capas.practica) {
    const res = practicaCorrecta === true ? 'acertó' : practicaCorrecta === false ? 'falló' : 'sin responder';
    partes.push(`práctica: ${res}`);
  }
  return partes.length ? `[${partes.join(' + ')}]` : '';
}

function buildContextText({ mensaje, nodoActivo, rutaActiva, temasVistos }) {
  const ruta = Array.isArray(rutaActiva) && rutaActiva.length ? rutaActiva : [];
  const rutaTxt = ruta.length
    ? [
        'Ruta actual de esta rama (del inicio al nodo activo):',
        ...ruta.map((n) => {
          const tag = describirCapas(n.capas, n.practicaCorrecta);
          const q = n.consulta ? ` | Preguntó: «${n.consulta}»` : '';
          const r = n.respuestaBreve ? ` | Respuesta: ${n.respuestaBreve}` : '';
          return `  #${n.num} ${tag} ${n.titulo}${q}${r}`;
        }),
      ].join('\n')
    : 'Inicio de rama (sin nodos previos).';

  const nodoTxt = nodoActivo
    ? `Nodo activo actual: "${nodoActivo.titulo}" — ${nodoActivo.resumenNodo || ''} (intención: ${nodoActivo.intencion})`
    : '';

  const vistosTxt =
    Array.isArray(temasVistos) && temasVistos.length
      ? `Otros temas ya vistos en la sesión: ${temasVistos.slice(-10).join(', ')}`
      : '';

  return [rutaTxt, nodoTxt, vistosTxt, `Entrada del usuario: ${mensaje}`].filter(Boolean).join('\n');
}

async function callGemini(body) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;

  const model = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const generationConfig = {
    temperature: 0.4,
    responseMimeType: 'application/json',
  };

  const thinkingLevel = String(process.env.GEMINI_THINKING_LEVEL || '').trim().toUpperCase();
  if (['LOW', 'MEDIUM', 'HIGH'].includes(thinkingLevel)) {
    generationConfig.thinkingConfig = { thinkingLevel };
  }

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    signal: AbortSignal.timeout(25000),
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
      contents: [{ role: 'user', parts: [{ text: buildContextText(body) }] }],
      generationConfig,
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Gemini HTTP ${res.status}: ${errText.slice(0, 180)}`);
  }
  const json = await res.json();
  const parts = json?.candidates?.[0]?.content?.parts || [];
  const rawPart = parts.find((p) => !p.thought && typeof p.text === 'string') || parts[parts.length - 1];
  const raw = rawPart?.text;
  if (!raw) throw new Error('Respuesta vacía de Gemini');
  return parseJsonLimpio(raw);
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
    signal: AbortSignal.timeout(25000),
    body: JSON.stringify({
      model,
      temperature: 0.4,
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
  return parseJsonLimpio(raw);
}

async function callOllama(body) {
  const model = process.env.OLLAMA_MODEL;
  if (!model) return null;

  const host = process.env.OLLAMA_HOST || 'http://127.0.0.1:11434';
  const res = await fetch(`${host}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    signal: AbortSignal.timeout(25000),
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
  return parseJsonLimpio(raw);
}

function sendJson(res, status, payload) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(payload));
}

function detectarProveedor() {
  if (process.env.GEMINI_API_KEY) return { id: 'gemini', model: process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite' };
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

      let proveedor = null;
      let rawData = null;

      if (process.env.GEMINI_API_KEY) {
        proveedor = 'gemini';
        rawData = await callGemini(body);
      } else if (process.env.OPENAI_API_KEY) {
        proveedor = 'openai';
        rawData = await callOpenAI(body);
      } else if (process.env.OLLAMA_MODEL) {
        proveedor = 'ollama';
        rawData = await callOllama(body);
      } else {
        return sendJson(res, 200, { ok: false, mode: 'fallback', reason: 'no_api_key' });
      }

      const data = aplicarCorrelacion(rawData, mensaje);
      if (!data) {
        return sendJson(res, 200, { ok: false, mode: 'fallback', reason: 'invalid_json_schema' });
      }

      return sendJson(res, 200, { ok: true, proveedor, model: detectarProveedor().model, data });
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
  console.log(`PokerIA disponible en http://localhost:${PORT} — ${detalle}`);
});
