import { before, after, test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright-core';

let navegador, servidor, url;
before(async () => {
  servidor = spawn(process.execPath, ['servidor.mjs'], {
    env: { ...process.env, PORT: '0' }, windowsHide: true,
  });
  const [salida] = await once(servidor.stdout, 'data');
  url = salida.toString().match(/http:\/\/localhost:\d+/)[0];
  navegador = await chromium.launch({
    channel: process.env.BROWSER_CHANNEL || 'chrome',
    args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--enable-unsafe-swiftshader'],
  });
});
after(async () => {
  await navegador?.close();
  servidor?.kill();
});

async function abrir(t) {
  const page = await navegador.newPage({ viewport: { width: 1280, height: 720 } });
  const errores = [];
  page.on('pageerror', e => errores.push(e.message));
  page.on('request', r => {
    if (r.url().startsWith('http') && !r.url().startsWith(url + '/')) errores.push(r.url());
  });
  t.after(async () => {
    await page.close();
    assert.deepEqual(errores, []);
  });
  await page.goto(url);
  assert.equal(await page.locator('.sensor').count(), 0);
  await page.click('#lab');
  await page.fill('#participant', 'Ana Pérez');
  await page.click('#cam');
  assert.equal(await page.locator('.sensor').count(), 0);
  await page.check('#consent');
  return page;
}

async function exportar(page, id) {
  if (['#json', '#csv', '#csv-acciones'].includes(id)) await page.click('#exportar summary');
  const descarga = page.waitForEvent('download');
  await page.click(id);
  return readFile(await (await descarga).path());
}

test('Clics, mapas por vista, exportación e historial persistente', async t => {
  const p = await abrir(t);
  await p.click('#without');
  assert.equal(await p.locator('.sensor').count(), 0);
  await p.waitForTimeout(450);
  await p.click('#btn-guia');
  await p.waitForTimeout(500);
  await p.click('#btn-cerrar-guia');
  await p.click('#lab');
  await p.waitForSelector('#report canvas');
  assert.match(await p.innerText('#guardado'), /Guardada/);
  assert.equal(await p.locator('#vista option').count(), 2);
  await p.selectOption('#vista', '1');
  await p.locator('#acciones button').first().click();
  assert.equal(await p.inputValue('#tiempo'), '0');
  await p.click('#reproducir');
  await p.waitForFunction(() => document.querySelector('#tiempo').valueAsNumber > 0);
  await p.click('#reproducir');
  await p.locator('#acciones button').filter({ hasText: 'Cerrar guía' }).click();
  assert.equal(await p.innerText('#escena'), 'Guía de manos');
  await p.selectOption('#visualizacion', 'ruta');
  await p.selectOption('#visualizacion', 'calor');
  assert.ok(await p.isVisible('#fondo'));
  const png = await exportar(p, '#png');
  assert.equal(png.subarray(1, 4).toString(), 'PNG');
  assert.ok(png.length > 25000);
  const datos = JSON.parse(await exportar(p, '#json'));
  assert.equal(datos.nombre, 'Ana Pérez');
  assert.equal(datos.fuente, 'Clics');
  assert.deepEqual(datos.vistas.map(v => v.puntos.length), [1, 1]);
  assert.ok(datos.vistas.every(v => !v.imagen));
  assert.match((await exportar(p, '#csv')).toString(), /Ana Pérez/);
  assert.match((await exportar(p, '#csv-acciones')).toString(), /Cerrar guía/);
  const html = await exportar(p, '#copia');
  const copia = await navegador.newPage();
  const errores = [];
  copia.on('pageerror', e => errores.push(e.message));
  copia.on('request', req => errores.push(req.url()));
  await copia.setContent(html.toString());
  await copia.waitForSelector('#calor canvas', { timeout: 4000 });
  assert.equal(await copia.innerText('#persona'), 'Ana Pérez');
  await copia.locator('#acciones button').first().click();
  assert.equal(await copia.inputValue('#tiempo'), '0');
  assert.deepEqual(errores, []);
  await copia.close();
  await p.reload();
  await p.click('#lab');
  await p.click('text=Ver mapa');
  await p.waitForSelector('#report canvas');
  assert.equal(await p.innerText('#persona'), 'Ana Pérez');
  await p.click('#inicio-eval');
  await p.fill('#filtrar-nombre', 'Pérez');
  await p.waitForSelector('.intento:visible');
  p.once('dialog', d => d.accept());
  await p.click('text=Eliminar');
  await p.waitForSelector('text=Aún no hay sesiones');
});

test('Recorrido por tareas, selección de acciones y nueva evaluación', async t => {
  const p = await abrir(t);
  await p.route('**/api/interpretar', ruta => ruta.fulfill({ json: { ok: false } }));
  await p.click('#without');
  await p.waitForTimeout(230);
  await p.click('.welcome-chip');
  await p.waitForSelector('.bloque-titulo');
  await p.fill('#prompt-input', 'Quiero practicar');
  await p.press('#prompt-input', 'Enter');
  await p.waitForSelector('.btn-opcion');
  await p.waitForTimeout(320);
  await p.click('.btn-opcion');
  await p.waitForTimeout(270);
  await p.click('#lab');
  await p.waitForSelector('#report canvas');
  assert.deepEqual(await p.locator('#vista option').allTextContents(),
    ['1 · Fundamentos', '2 · Práctica', 'Sesión completa']);
  await p.selectOption('#vista', '1');
  assert.match(await p.innerText('#balance'), /Respondida/);
  await p.locator('#acciones button').filter({ hasText: 'Respuesta ·' }).click();
  assert.match(await p.innerText('#acciones [aria-current]'), /Respuesta/);
  assert.ok(await p.isVisible('#fondo'));
  await p.selectOption('#vista', '2');
  assert.match(await p.innerText('#tarea'), /Sesión completa/);
  await p.click('#nueva-eval');
  assert.equal(await p.inputValue('#participant'), '');
  assert.equal(await p.isChecked('#consent'), false);
});

test('Permiso denegado y recuperación sin cámara', async t => {
  const p = await abrir(t);
  await p.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = async () => { throw new DOMException('', 'NotAllowedError'); };
  });
  await p.click('#cam');
  await p.waitForSelector('#camCode:visible');
  assert.match(await p.innerText('#camCode'), /Permite la cámara/);
  assert.equal(await p.locator('.sensor').count(), 0);
  await p.click('#without');
  await p.click('#lab');
  await p.waitForSelector('#report');
  assert.match(await p.innerText('#metricas'), /Sin muestras/);
});

test('WebGazer y MediaPipe locales, sin rostro, cancelación y calibración con ojos sintéticos', async t => {
  const p = await abrir(t);
  const wasm = p.waitForResponse(r => r.url().endsWith('.wasm'));
  await p.click('#cam');
  await p.waitForSelector('#begin:visible');
  assert.equal((await wasm).headers()['content-type'], 'application/wasm');
  await p.evaluate(() => {
    window.pistaPrueba = document.querySelector('#preview').srcObject.getVideoTracks()[0];
  });
  assert.equal(await p.evaluate(() => document.querySelector('#preview').srcObject.getAudioTracks().length), 0);
  await p.click('#begin');
  await p.waitForSelector('text=No se detectan los ojos');
  await p.click('#abort');
  assert.equal(await p.evaluate(() => window.pistaPrueba.readyState), 'ended');
  await p.click('#lab');
  await p.fill('#participant', 'Segunda sesión');
  await p.check('#consent');
  await p.click('#cam');
  await p.waitForSelector('#begin:visible');
  await p.evaluate(() => {
    window.pistaPrueba = document.querySelector('#preview').srcObject.getVideoTracks()[0];
    const w = document.querySelector('.sensor').contentWindow;
    const ojo = { width: 20, height: 10, patch: new w.ImageData(20, 10) };
    ojo.patch.data.fill(155);
    w.webgazer.getTracker().getEyePatches = async () => ({ left: ojo, right: ojo });
  });
  await p.click('#begin');
  await p.waitForSelector('#grabar:visible', { timeout: 45000 });
  assert.equal(await p.evaluate(() =>
    document.querySelector('.sensor').contentWindow.webgazer.getRegression()[0].getData().length), 45);
  await p.click('#grabar');
  await p.mouse.click(160, 405);
  await p.waitForTimeout(1000);
  await p.click('#lab');
  await p.waitForSelector('#report:visible');
  assert.equal(await p.evaluate(() => window.pistaPrueba.readyState), 'ended');
  assert.equal(await p.locator('.sensor').count(), 0);
  const datos = JSON.parse(await exportar(p, '#json'));
  assert.equal(datos.fuente, 'Mirada estimada');
  assert.ok(Number.isFinite(datos.errorPx));
  assert.ok(datos.vistas[0].puntos.length > 0);
  assert.equal(datos.vistas[0].clics.length, 1);
  await p.selectOption('#fuente', 'clics');
  assert.match(await p.innerText('#metricas'), /Clics · 1 punto/);
  assert.equal(await p.locator('#calor canvas').count(), 1);
});
