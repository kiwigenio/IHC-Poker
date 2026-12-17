async (page) => {
  page.setDefaultTimeout(30000)
  const logs = []
  page.on('pageerror', (e) => logs.push(e.message))
  await page.goto('http://localhost:4173')
  await page.setViewportSize({ width: 1280, height: 630 })
  const act = (id) =>
    page
      .locator('[data-do="' + id + '"]')
      .first()
      .click({ timeout: 2500 })
  const fill = (k, s) => page.locator('[data-field="' + k + '"]').fill(s, { timeout: 2000 })
  await page.screenshot({ path: 'output/playwright/home-final.png' })
  await page.locator('#prompt').fill('Quiero practicar una jugada con un proyecto de color.')
  await act('send')
  await page.waitForFunction(() => !document.querySelector('[data-do=send]').disabled)
  await page.screenshot({ path: 'output/playwright/prompt.png' })
  await act('change')
  await act('pickPasar')
  await fill('bet', 'Quiero ver el descarte')
  await act('play')
  await act('prompt1')
  await act('send')
  await page.waitForFunction(() => !document.querySelector('[data-do=send]').disabled)
  await act('openAct')
  logs.push(await page.locator('#desk h1').innerText(), await page.locator('.wireCard.drop').count())
  await act('watch')
  await act('practice')
  logs.push(await page.locator('.wireCard.drop').count())
  await act('route0')
  await fill('draw', 'Busco completar el color')
  await act('play')
  await act('pickRetirarme')
  await fill('last', 'Finalizo aquí')
  await act('play')
  logs.push(await page.locator('#desk h2').innerText())
  return logs
}



