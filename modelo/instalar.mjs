import { createHash } from 'node:crypto'
import { createReadStream, createWriteStream, existsSync } from 'node:fs'
import { rename } from 'node:fs/promises'
import { pipeline } from 'node:stream/promises'
const url = 'https://huggingface.co/unsloth/Qwen3-0.6B-GGUF/resolve/main/Qwen3-0.6B-Q4_K_M.gguf'
const model = new URL('./qwen.gguf', import.meta.url)
const file = existsSync(model) ? model : new URL('./qwen.part', import.meta.url)
if (file !== model) {
  console.log('Descargando modelo local…')
  const response = await fetch(url)
  if (!response.ok) throw new Error('Error de descarga ' + response.status)
  await pipeline(response.body, createWriteStream(file))
}
const digest = createHash('sha256')
for await (const block of createReadStream(file)) digest.update(block)
if (digest.digest('hex') !== 'ac2d97712095a558e31573f62f466a3f9d93990898b0ec79d7c974c1780d524a')
  throw new Error('El modelo no coincide con el archivo previsto.')
if (file !== model) await rename(file, model)
console.log('Modelo local verificado.')
