async (page) => {
  const logs = []
  page.on('pageerror', (e) => logs.push('Error ' + e.message))
  const click = (id) => page.locator('[data-do="' + id + '"]').click({ timeout: 2000 })
  const center = async (sel) => {
    const b = await page.locator(sel).first().boundingBox()
    return [b.x + b.width / 2, b.y + b.height / 2]
  }
  async function drag(src, target) {
    const a = await center(src),
      b = await center(target)
    await page.mouse.move(...a)
    await page.mouse.down()
    await page.mouse.move(...b, { steps: 9 })
    await page.mouse.up()
  }
  const check = async (selector, text) => {
    const actual = await page.locator(selector).first().innerText()
    if (!actual.includes(text)) throw Error(selector + ' ' + actual + ' ≠ ' + text)
  }
  await page.goto('http://localhost:4173')
  await page.click('#lab')
  await page.fill('#participant', 'Prueba mapa interactivo')
  await page.click('#consent')
  await page.click('#without')
  await click('watch')
  for (const [width, height] of [
    [1360, 800],
    [1536, 864],
    [1280, 630],
    [1024, 768],
    [1920, 1080],
  ]) {
    await page.setViewportSize({ width, height })
    const wide = await page.evaluate(() => {
      const over = []
      for (const el of document.querySelectorAll(
        '#desk,aside,.deals,.swapCards,.board,.duel,.answers,.tray,.foot',
      )) {
        if (el.scrollWidth - el.clientWidth > 1 || el.scrollHeight - el.clientHeight > 1)
          over.push(el.className)
      }
      for (const el of document.querySelectorAll(
        '.phase .card,.phase select,.phase button,.phase h2,.phase input,.phase p',
      )) {
        const b = el.getBoundingClientRect(),
          box = el.closest('.phase').getBoundingClientRect()
        if (b.right > box.right || b.left < box.left || b.top < box.top || b.bottom > box.bottom)
          over.push(el.outerHTML)
      }
      return over
    })
    if (wide.length) logs.push([width, wide])
  }
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.screenshot({ path: 'output/playwright/mapa.png' })
  await drag('[data-do=token3]', '.phase1')
  await check('.phase1 .socket', 'Subir')
  await check('.phase1', 'Revisar')
  await page.fill('#prompt', 'como se llama esa accion?')
  await click('send')
  await check('.bubble:not(.user)', 'Ana iguala')
  await drag('.phase1 .socket', '[data-slot=second]')
  await check('[data-slot=second]', 'Subir')
  await check('.phase1 .socket', '＋')
  await drag('[data-slot=second]', '.tray')
  await check('[data-slot=second]', '＋')
  await drag('[data-do=token2]', '.phase1 .socket')
  await check('.phase1 .socket', 'Igualar')
  await page.locator('[data-do=token2]').press('Enter')
  await page.locator('[data-slot=second]').press('Space')
  await check('[data-slot=second]', 'Igualar')
  await drag('[data-do=token0]', '[data-slot=pass]')
  await drag('[data-do=token1]', '[data-slot=open]')
  await check('.count', '1 de 5')
  for (const [k, v] of Object.entries({
    n: '5',
    actor: 'Ana',
    close: 'Aportes iguales',
    stay: 'Lucía',
    qty: '3 / 3',
    end: 'Ana',
    fold: 'Lucía',
  }))
    await page.selectOption('[data-field=' + k + ']', v, { timeout: 2500 })
  await page.fill('[data-field=why]', 'El trío de Ana supera la pareja de Lucía.')
  await check('.count', '5 de 5')
  await click('guide')
  await page.locator('.guide button').click()
  await check('.count', '5 de 5')
  await page.screenshot({ path: 'output/playwright/mapa-listo.png' })
  await click('compare')
  await check('.caseIntro','Marca')
  await click('watch')
  await check('.count', '5 de 5')
  await click('home')
  await click('practice')
  await drag('[data-do=pickIgualar]', '[data-receive]')
  await check('[data-do=pickIgualar]', '✓')
  await page.fill('[data-field=bet]', 'Tengo pareja.')
  await click('play')
  await drag('[data-do=route1]', '.network .myHand')
  if ((await page.locator('.wireCard.drop').count()) !== 2) throw Error('Rama inválida')
  await page.fill('[data-field=draw]', 'Busco trío.')
  await click('play')
  await check('.handTrail', 'Cambiar 2')
  await click('return1')
  if ((await page.locator('.wireCard.drop').count()) !== 2) throw Error('No conservó la mano')
  await click('return0')
  await check('[data-do=pickIgualar]', '✓')
  await page.click('#lab')
  await page.waitForSelector('#report',{ timeout:3000 })
  await page.waitForTimeout(500)
  await page.reload()
  await page.click('#lab')
  await page.click('#records')
  await page.fill('#search','Prueba mapa interactivo')
  await page.locator('.record button').first().click({timeout:2500})
  await page.selectOption('#source',{label:'Arrastres'},{timeout:2500})
  await page.locator('.event').filter({hasText:'Arrastrar · Igualar'}).first().click({timeout:2500})
  await page.waitForSelector('#layer canvas',{timeout:3000})
  await check('#legend','Lugares')
  await page.selectOption('#mode',{label:'Trayectoria'})
  await page.waitForSelector('#layer canvas',{timeout:3000})
  await check('#legend','Origen')
  await page.screenshot({path:'output/playwright/registro-arrastre.png'})
  if (logs.length) throw Error(JSON.stringify(logs))
  return 'OK'
}


