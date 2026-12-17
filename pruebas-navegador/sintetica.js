async (page) => {
  // Inyección exclusiva en el navegador aislado de QA. Ningún dato de participante.
  const logs = []
  page.on('pageerror', (e) => logs.push(e.message))
  await page.goto('http://localhost:4173')
  await page.setViewportSize({ width: 1280, height: 640 })
  await page.evaluate(() => {
    let callback,
      reg = { eyeFeaturesClicks: { length: 0 }, init() {} }
    window.webgazer = {
      params: {},
      saveDataAcrossSessions() {
        return this
      },
      showPredictionPoints() {
        return this
      },
      setGazeListener(cb) {
        callback = cb
        return this
      },
      getRegression() {
        return [reg]
      },
      begin() {
        window.mock = setInterval(() => {
          const pt = document.querySelector('#testing .target')?.getBoundingClientRect()
          callback({ x: pt ? pt.x + 20 : 850, y: pt ? pt.y + 20 : 310 })
        }, 50)
      },
      showVideoPreview() {},
      removeMouseEventListeners() {
        return this
      },
      recordScreenPosition() {
        reg.eyeFeaturesClicks.length++
      },
      clearGazeListener() {
        clearInterval(window.mock)
      },
      pause() {},
      stopVideo() {},
      end() {},
    }
  })
  const c = (s) => page.locator(s).first().click({ timeout: 3000 })
  await c('#lab')
  await page.locator('#participant').fill('Mirada sintética')
  await c('#consent')
  await c('#cam')
  await c('#begin')
  for (let i = 0; i < 27; i++) {
    await c('.target')
    await page.waitForTimeout(280)
  }
  await page.locator('#proceed').waitFor({ timeout: 13000 })
  await c('#proceed')
  await c('[data-do=practice]')
  await c('[data-do=pickRetirarme]')
  await page.locator('[data-field=bet]').fill('Voy a salir')
  await c('[data-do=play]')
  await page.waitForTimeout(500)
  await c('#lab')
  await page.waitForSelector('#report')
  await page.reload()
  await c('#lab')
  await c('#records')
  await page.locator('#search').fill('Mirada sintética')
  await c('.record button')
  await page.waitForSelector('#layer canvas', { timeout: 3000 })
  logs.push(await page.locator('#legend').innerText())
  logs.push(await page.locator('#state').innerText())
  await page.selectOption('#mode', { label: 'Trayectoria' })
  logs.push(await page.locator('#legend').innerText())
  logs.push(await page.locator('#layer canvas').count())
  return logs
}


