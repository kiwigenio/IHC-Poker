async (page) => {
  const issues = []
  page.on('pageerror', (e) => issues.push(e.message))
  page.setDefaultTimeout(4000)
  for (const [width, height] of [
    [646, 589],
    [1366, 768],
    [1280, 720],
    [1024, 650],
    [1536, 864],
    [1440, 900],
  ]) {
    await page.setViewportSize({ width, height })
    await page.goto('http://localhost:4173')
    await page.waitForSelector('#prompt')
    await page.evaluate(() => document.fonts.ready)
    const check = async (id) => {
      await page.evaluate(() => Promise.all(document.getAnimations().map((a) => a.finished.catch(() => {}))))
      const bad = await page.evaluate(() =>
        [
          ...document.querySelectorAll(
            'html,body,aside,.welcome,.askBox,#desk,.phase,.liveNode,.answer,.memory,.promptDock',
          ),
        ]
          .filter((el) => el.scrollHeight > el.clientHeight + 2 || el.scrollWidth > el.clientWidth + 2)
          .map((el) => [el.className, el.scrollHeight - el.clientHeight, el.scrollWidth - el.clientWidth]),
      )
      if (bad.length) issues.push([width, id, bad])
    }
    await check('inicio')
    if (width === 1440) await page.screenshot({ path: 'output/playwright/entrada.png' })
    await page.click('[data-do=prompt1]')
    if (!(await page.inputValue('#prompt')) || (await page.isVisible('[data-do=count5]')))
      issues.push('sugerencia')
    await page.fill('#prompt', 'Quiero jugar')
    await page.press('#prompt', 'Enter')
    await page.waitForSelector('[data-do=count5]')
    if ((await page.isVisible('[data-do=grow]')) || (await page.isVisible('.practiceBody')))
      issues.push('anticipado')
    await check('reparto')
    if (width === 1440) await page.screenshot({ path: 'output/playwright/paso1.png' })
    await page.fill('#prompt', 'Muéstrame una pareja')
    await page.press('#prompt', 'Enter')
    await page.waitForSelector('.idea .cards')
    await check('ejemplo generado')
    await page.click('[data-do=count5]')
    await page.waitForSelector('[data-field=actor]')
    if ((await page.locator('.memory .root .card').count()) !== 5) issues.push('nodo de reparto')
    await check('tras elegir cinco')
    if (width === 646) await page.screenshot({ path: 'output/playwright/compacto.png' })
  }
  return { issues }
}
