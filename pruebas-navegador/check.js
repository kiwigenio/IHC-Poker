async (page) => {
  const logs = []
  page.on('pageerror', (e) => logs.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') logs.push(m.text().slice(0, 180))
  })
  await page.goto('http://localhost:4173')
  await page.setViewportSize({ width: 1360, height: 800 })
  const click = (a) => page.locator(a).first().click({ timeout: 2500 }),
    act = (id) => click('[data-do="' + id + '"]')
  const field = (k) => page.locator('[data-field="' + k + '"]')
  const select = async (vals) => {
    for (const [k, v] of Object.entries(vals))
      await field(k).selectOption({ label: v }, { timeout: 1500 })
  }
  const fill = (k) => field(k).fill('Conservo mi pareja para intentar formar trío.', { timeout: 1500 })
  const next = () => act('play')
  async function test(name, save = true) {
    const status = await page.evaluate(() => {
      const d = document.querySelector('#desk'),
        f = d.querySelector('.foot'),
        b = d.querySelector('.body')
      return [
        d.querySelector('h1').innerText,
        d.getBoundingClientRect().bottom,
        document.querySelector('aside').getBoundingClientRect().bottom,
        b && b.scrollHeight - b.clientHeight,
        d.querySelector('.error')?.textContent,
      ]
    })
    logs.push([name, ...status])
    if (save) await page.screenshot({ path: 'output/playwright/' + name + '.png' })
  }
  await click('#lab')
  await page.locator('#participant').fill('Prueba automática')
  await click('#consent')
  await click('#without')
  await act('watch')
  await test('reparto')
  await select({ n: '5', actor: 'Ana', close: 'Aportes iguales', qty: '3 / 3', stay: 'Lucía' })
  for (const [slot, token] of [
    ['act', 2],
    ['pass', 0],
    ['open', 1],
    ['second', 2],
  ]) {
    await act('token' + token)
    await act('place-' + slot)
  }
  await test('cierre')
  await select({ end: 'Ana', fold: 'Lucía' })
  await fill('why')
  await act('compare')
  for(let i=0;i<3;i++){
    for(let j=0;j<2;j++)for(let n=0;n<(i===1?5:2);n++)await act('mark'+i+j+n)
    await select({['rank'+i+'0']: i===1?'Color':'Pareja',['rank'+i+'1']:i===1?'Escalera':'Pareja',['winner'+i]:i===2?'Empate':'Gana A'})
    await fill('reason'+i)
  }
  await act('explain')
  await act('alt4')
  await select({first:'Pareja'})
  await fill('purpose')
  await fill('contrast')
  await act('practice')
  await test('inicial')
  await act('pickIgualar')
  await fill('bet')
  await next()
  await test('grafo')
  await act('reuse')
  if ((await page.locator('.wireCard.drop').count()) !== 1) throw Error('Falta reutilizar')
  await act('wire4');await act('portkeep')
  await act('wire0');await act('portdrop')
  await act('saveRoute')
  await test('aviso')
  await act('route0')
  await act('prompt0')
  await act('send')
  await fill('draw')
  await next()
  await test('final')
  await act('pickSubir')
  await fill('last')
  await next()
  await test('review')
  for (const k of ['before', 'keep', 'adjust']) await fill(k)
  await page.keyboard.press('Enter')
  await test('terminado', false)
  await click('#lab')
  await page.waitForTimeout(400)
  await page.screenshot({ path: 'output/playwright/report.png' })
  await page.locator('#scope').selectOption('2', { timeout: 1500 })
  await page.locator('#slider').focus()
  await page.keyboard.press('Home')
  await click('#play')
  await page.waitForTimeout(1400)
  await page.screenshot({ path: 'output/playwright/report2.png' })
  const download = async (id, filename) => {
    const wait = page.waitForEvent('download', { timeout: 6000 })
    await click('#' + id)
    const d = await wait
    await d.saveAs('output/playwright/' + filename)
  }
  await click('#download summary')
  await download('json', 'test.json')
  await download('png', 'heat.png')
  return logs
}


