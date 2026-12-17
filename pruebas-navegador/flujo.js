async (page) => {
  const errors = [],
    run = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto('http://localhost:4173')
  const mini = page.viewportSize().width === 646
  await page.setViewportSize(mini ? { width: 646, height: 589 } : { width: 1360, height: 800 })
  page.setDefaultTimeout(2500)
  const hit = (k) =>
    page
      .locator('[data-do="' + k + '"]')
      .first()
      .click()
  const select = (k, v) => page.selectOption('[data-field="' + k + '"]', v)
  const fill = (k, v = 'Conservo los ases para buscar un trío.') => page.fill('[data-field="' + k + '"]', v)
  const check = async (name) => {
    await page.waitForTimeout(460)
    const overflow = await page.evaluate(() =>
      [
        ...document.querySelectorAll(
          'aside,#desk,.memory,.liveNode,.handGroup,.actionBank,.network,.myHand,.ownHand,.writeBox,.guide,.bridge,.answer,.promptDock,.phase .answers,.practiceBody,.study,.tray,.dialogue,.forks,.handTrail,.focusCase,.reveal,.linkedHands,.simple',
        ),
      ]
        .filter((el) => el.scrollHeight > el.clientHeight + 2 || el.scrollWidth > el.clientWidth + 2)
        .map((el) => [el.className, el.scrollHeight - el.clientHeight, el.scrollWidth - el.clientWidth]),
    )
    if (overflow.length) errors.push([name, overflow])
    await page.screenshot({ path: 'output/playwright/' + (mini ? 'mini-' : '') + name + '.png' })
    run.push(name)
  }
  async function drag(i, k) {
    const loc = (sel) => page.locator(sel).first().boundingBox()
    const a = await loc('[data-wire="' + i + '"]'),
      b = await loc('[data-port="' + k + '"]')
    await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2)
    await page.mouse.down()
    await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 6 })
    await page.mouse.up()
  }
  try {
    await page.click('#lab')
    await page.fill('#participant', 'Prueba técnica · HTA')
    await page.click('#consent')
    await page.click('#without')
    await hit('prompt0')
    await hit('send')
    await check('fases')
    await hit('count3')
    if (await page.locator('[data-field=actor]').isVisible()) throw Error('avanzó sin resolver')
    await hit('count5')
    await check('primera-apuesta')
    if ((await page.locator('.memory .card').count()) !== 5) throw Error('reparto perdido')
    await hit('prompt0')
    await hit('send')
    await page.waitForSelector('.idea')
    await check('pregunta-lienzo')
    await select('actor', 'Ana')
    await select('close', 'Aportes iguales')
    await hit('token2')
    await hit('place-act')
    await check('descarta-ana')
    await select('qty', '3 / 3')
    await select('stay', 'Lucía')
    await check('ultima-apuesta')
    for (const [slot, i] of [
      ['pass', 0],
      ['open', 1],
      ['second', 2],
    ]) {
      await hit('token' + i)
      await hit('place-' + slot)
    }
    await select('end', 'Ana')
    await select('fold', 'Lucía')
    await fill('why', 'El trío supera la pareja.')
    await check('ejemplo')
    await hit('submitIdea')
    for (let i = 0; i < 3; i++) {
      for (let j = 0; j < 2; j++) for (let n = 0; n < (i === 1 ? 5 : 2); n++) await hit('mark' + i + j + n)
      await select('rank' + i + '0', i === 1 ? 'Color' : 'Pareja')
      await select('rank' + i + '1', i === 1 ? 'Escalera' : 'Pareja')
      await select('winner' + i, i === 2 ? 'Empate' : 'Gana A')
      await fill('reason' + i, 'Mi explicación.')
      await check('valor' + i)
      await hit('submitIdea')
    }
    await hit('alt4')
    await select('first', 'Pareja')
    await fill('purpose', 'Conservo dos reyes.')
    await fill('contrast', 'Solo cambio una.')
    await page.fill('#prompt', 'Tengo 8♥ 8♣ 9♠ J♠ K♦, ¿qué jugada tengo?')
    await hit('send')
    await check('opcion')
    if ((await page.locator('.idea .mark').count()) !== 2) throw Error('mano de ejemplo')
    await hit('submitIdea')
    const query=async (question,re)=>{
 await page.fill('#prompt',question)
 await hit('send')
 const answer=await page.locator('.said').innerText()
 if(!re.test(answer))throw Error(question+' → '+answer)
 if(/\bAna\b/.test(await page.locator('.memory').innerText()))throw Error('Nodo de ejemplo en la práctica')
}
await page.selectOption('#scenario','1')
await query('¿Por qué, qué pasa si subo mi mano?', /2 a 4 fichas/)
await check('subida')
await query('q pasa si suvo mi mano',/cartas siguen iguales/)
await query('y por que?', /Sofía y Mateo/)
await query('QUE CARTAS PUEDO CONSERVAR?',/4 o un 9/)
await check('proyecto-escalera')
await query('¿Subir?', /2 a 4 fichas/)
if(await page.locator('.option[aria-pressed=true]').count())throw Error('Pregunta ejecutó apuesta')
await hit('change')
await query('¿que pasa si subo?',/Aún no hay apuesta/)
await hit('change')
await page.selectOption('#scenario','0')
await page.fill('#prompt', 'Quiero igualar')
    await hit('send')
    if (!(await page.locator('[data-do=pickIgualar][aria-pressed=true]').count()))
      throw Error('apuesta por chat')
    await fill('bet')
    await check('apuesta')
    await hit('play')
    await query('que pasa si cambio dos cartas?',/conservas 3/)
if(await page.locator('.wireCard.drop').count())throw Error('Pregunta ejecutó descarte')
await page.fill('#prompt', 'Prueba cambiar dos cartas')
    await hit('send')
    if ((await page.locator('.wireCard.drop').count()) !== 2) throw Error('prompt descarte')
    await check('conversacion')
    await drag(0, 'keep')
    await drag(1, 'keep')
    await drag(2, 'drop')
    run.push(await page.locator('.wireCard.drop').count())
    await hit('wire3')
    await hit('portdrop')
    await drag(4, 'drop')
    await check('descarte')
    if ((await page.locator('.wireCard.drop').count()) !== 3) throw Error('No guardó tres conexiones')
    await hit('guide')
    await check('guia')
    await page.locator('.guide button').click()
    if ((await page.locator('.wireCard.drop').count()) !== 3) throw Error('No retomó las conexiones')
    await fill('draw')
    await hit('play')
    await query('COMO CAMBIO MI MANO',/Descartaste/)
await query('Y SI SUBO?',/1 a 2 fichas/)
await hit('pickSubir')
    await fill('last')
    await check('segunda')
    await hit('play')
    for (const k of ['before', 'keep', 'adjust']) await fill(k)
    await check('resultado')
    await page.click('#lab')
    await page.waitForSelector('#report')
    await page.waitForTimeout(650)
    await page.reload()
    await page.click('#lab')
    await page.click('#records')
    await page.fill('#search', 'Prueba técnica')
    await page.locator('.record button').first().click()
    for (const t of ['1', '2']) {
      await page.selectOption('#scope', t)
      run.push(await page.innerText('#state'))
      if (!(await page.innerText('#state')).includes('Completada')) throw Error('No se cerró tarea ' + t)
    }
    await page.selectOption('#source', { label: 'Arrastres' })
    await page.locator('.event').filter({ hasText: 'Arrastrar' }).last().click()
    await page.waitForSelector('#layer canvas')
    await page.selectOption('#mode', { label: 'Trayectoria' })
    await page.waitForSelector('#layer canvas')
    await check('historial-hta')
  } catch (e) {
    errors.push(e.message)
    await check('error-hta')
  }
  return { errors, run }
}

