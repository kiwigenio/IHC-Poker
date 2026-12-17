async (page) => {
  const log = []
  page.on('pageerror', (e) => log.push(e.message))
  page.on('response', (r) => {
    if (r.url().includes('face_mesh')) log.push([r.url(), r.status()])
  })
  await page.addInitScript(() => {
    const c = document.createElement('canvas')
    c.width = 640
    c.height = 480
    const ctx = c.getContext('2d')
    setInterval(() => {
      ctx.fillStyle = '#ddd'
      ctx.fillRect(0, 0, 640, 480)
    }, 90)
    navigator.mediaDevices.getUserMedia = async () => {
      window.testStream = c.captureStream(10)
      return window.testStream
    }
  })
  await page.goto('http://localhost:4173')
  await page.locator('#lab').click()
  await page.locator('#participant').fill('Señal sin rostro')
  await page.locator('#consent').click()
  await page.locator('#cam').click()
  await page.waitForTimeout(4800)
  log.push(await page.locator('#testing').innerText())
  if (await page.locator('#begin').count()) {
    await page.locator('#begin').click()
    await page.locator('.target').click()
    log.push(await page.locator('#testing').innerText())
    await page.locator('#abort').click()
    log.push(await page.evaluate(() => testStream.getTracks()[0].readyState))
  }
  return log
}

