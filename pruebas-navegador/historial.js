async (page) => {
  const logs = []
  page.on('pageerror', (e) => logs.push(e.message))
  await page.goto('http://localhost:4173/')
  const hit = (selector) => page.locator(selector).first().click({ timeout: 3500 })
  for (let n = 0; n < 2; n++) {
    await hit('#lab')
    await page.fill('#participant', 'María · prueba')
    await hit('#consent')
    await hit('#without')
    await hit('[data-do=practice]')
    await hit('[data-do=pickIgualar]')
    await page.fill('[data-field=bet]', 'TEXTO-QUE-NO-SE-GUARDA')
    await hit('[data-do=play]')
    await hit('[data-do=wire0]')
    await hit('#lab')
    await page.waitForSelector('#report', { timeout: 3500 })
    logs.push(await page.innerText('#saveState'))
    await page.reload()
  }
  await hit('#lab')
  await hit('#records')
  await page.fill('#search', 'maria')
  await page.waitForSelector('.record', { timeout: 3000 })
  if ((await page.locator('.record').count()) < 2) throw Error('Falta una de las sesiones')
  await page.screenshot({ path: 'output/playwright/historial.png' })
  await hit('.record button')
  await page.waitForSelector('#layer canvas', { timeout: 3500 })
  await page.selectOption('#scope', '-1')
  await hit('#play')
  await page.waitForTimeout(230)
  await page.locator('#slider').press('End')
  const dl = page.waitForEvent('download', { timeout: 10000 })
  await hit('#portable')
  const file = await dl
  const path = (await file.path()) + '.html'
  await file.saveAs(path)
  await file.saveAs('output/playwright/copia.html')
  const copy = await page.context().newPage()
  copy.on('pageerror', (e) => logs.push(e.message))
  await copy.goto('file:///' + path.replaceAll('\\', '/'))
  await copy.waitForSelector('#layer canvas', { timeout: 4000 })
  logs.push(await copy.innerText('#person'), await copy.innerText('#legend'))
  await copy.selectOption('#mode', { label: 'Trayectoria' })
  await copy.selectOption('#scope', '-1')
  await copy.screenshot({ path: 'output/playwright/copia.png' })
  if ((await copy.content()).includes('TEXTO-QUE-NO-SE-GUARDA'))
    throw Error('Texto libre incluido en la copia')
  await copy.close()
  return logs
}


