import test from 'node:test'
import assert from 'node:assert/strict'
import { score, compare, cases, hand, starts, deal, conflict } from './public/poker.js'

test('Orden de las nueve categorías', () => {
  const manos = [
    'A♣ J♣ 5♦ 3♠ 2♠',
    '2♣ 2♦ 3♠ 4♠ A♣',
    '2♣ 2♦ 3♠ 3♦ A♣',
    '2♣ 2♦ 2♠ 4♠ A♣',
    '2♣ 3♦ 4♠ 5♠ A♣',
    '2♣ 4♣ 7♣ 8♣ T♣',
    '3♣ 3♦ 3♠ 8♠ 8♣',
    '3♣ 3♦ 3♠ 3♥ 8♣',
    'T♣ J♣ Q♣ K♣ A♣',
  ].map(hand)
  manos.forEach((h, i) => {
    assert.equal(score(h).key[0], i)
    if (i) assert.equal(compare(h, manos[i - 1]), 1)
  })
})
test('El as bajo pierde frente a la escalera al seis', () =>
  assert.equal(compare(hand('A♠ 5♣ 4♠ 3♣ 2♣'), hand('6♦ 5♦ 4♦ 3♦ 2♠')), -1))
test('Comparador del HTA, incluido el empate entre palos', () =>
  assert.deepEqual(
    cases.map(([a, b]) => compare(hand(a), hand(b))),
    [1, 1, 0],
  ))
test('Cada uno de los 104 descartes válidos mantiene cinco cartas sin duplicados', () => {
  let n = 0
  for (const s of starts)
    for (let mask = 0; mask < 32; mask++) {
      const d = s.flatMap((_, i) => (mask & (1 << i) ? [i] : []))
      if (d.length > 3) continue
      const { final, other } = deal(s, d)
      assert.equal(new Set([...final, ...other]).size, 10)
      assert.equal(final.filter((x, i) => x !== s[i]).length, d.length)
      n++
    }
  assert.equal(n, 104)
})
test('El mapa avisa si se rompe la pareja', () => {
  assert.ok(conflict(starts[0], [0]))
  assert.equal(conflict(starts[0], [2, 3, 4]), '')
})
test('Resultado del ejemplo de la dama', () => {
  const { final, other } = deal(starts[0], [2, 3, 4])
  assert.equal(compare(final, other), 1)
})

import { normalizeQuestion, explainPractice, explainBasics, isQuestion } from './public/tutor.js'
const practiceHand = {scenario:1,open:false,drop:[],fold:''}
const ask=(q,page='bet',p=practiceHand,previous)=>explainPractice(normalizeQuestion(q),page,p,previous)
test('Subir la mano cambia las fichas, con o sin signos, tildes, abreviaturas y errores frecuentes',()=>{
 for(const q of ['¿Qué pasa si subo mi mano?', 'Que Pasa Si Subo Mi Mano','QUE PASA SI SUBO MI MANO?', 'q pasa si suvo mi mano','que pasa si subo?', 'ke pasa si SUBO...','pq, qué pasa si subo mi mano?','y si subo','¿subir?', 'QUE   PASA   SI   SUBO    MI   MANO  !!!', '¿que pasa si subo mi mano','q pasa si sbuo mi mno','q pasa si hago raise?']){
   const reply=ask(q)
   assert.match(reply.answer,/2 a 4 fichas/,q)
   assert.match(reply.answer,/cartas siguen iguales/,q)
   assert.doesNotMatch(JSON.stringify(reply), /\bAna\b/i)
 }
})
test('Se respetan las cantidades del turno y la continuación de una pregunta',()=>{
 assert.match(ask('¿Qué pasa si subo?', 'last').answer,/1 a 2 fichas/)
 assert.match(ask('y por que?', 'bet',practiceHand,'raise').answer,/Sofía y Mateo/)
 assert.match(ask('subo?', 'bet',{...practiceHand,open:true}).answer,/Aún no hay apuesta/)
 assert.match(ask('K pasa si subo?', 'draw').answer,/descarte/)
 assert.match(ask('cuanto debo poner si igualo?').answer,/poner 2 fichas/)
 assert.match(ask('puedo pasar').answer,/No puedes pasar/)
 assert.match(ask('y si me retiro?').answer,/dejas de competir/)
 assert.match(ask('que cambia entre igualar y subir').answer,/4 fichas/)
})
test('La respuesta sobre una jugada utiliza el escenario activo',()=>{
 for(const [scenario,pattern] of [/ases/,/4 o un 9/,/tréboles/,/as es tu carta/].entries()){
  assert.match(ask('que cartas puedo conservar?', 'bet',{...practiceHand,scenario}).answer,pattern)
 }
 assert.match(ask('que mano tengo').answer,/K♥/)
 assert.match(ask('que pasa si cambio dos cartas?', 'draw').answer,/conservas 3/)
 assert.match(ask('como cambio mi mano?', 'last',{...practiceHand,drop:[4]}).answer,/K♥ y recibiste Q♠/)
 assert.match(ask('que cambio?', 'last').answer,/Conservaste las cinco/)
 assert.match(ask('por que perdi?', 'review',{...practiceHand,fold:'bet'}).answer,/retiraste/)
 assert.match(ask('por que gane?', 'review',{...practiceHand,scenario:0,drop:[2,3,4]}).answer,/Ganaste/)
})
test('Preguntas y órdenes no se confunden. Se conservan los palos de las cartas',()=>{
 for(const q of ['¿Subir?', 'Explícame subir','Dime si cambio dos','Q pasa si cambio dos', 'igualar?', 'Como cambio dos cartas','XQ SUBO'])assert.ok(isQuestion(q,normalizeQuestion(q)),q)
 for(const q of ['Prueba cambiar dos cartas','Quiero igualar','Subir'])assert.ok(!isQuestion(q,normalizeQuestion(q)),q)
 assert.equal(normalizeQuestion('¿K♣, Q♦, 2♠, K ♥, J♣?'),'k♣ q♦ 2♠ k ♥ j♣')
 assert.match(explainBasics(normalizeQuestion('como se gana?')).answer,/mejor combinación/)
})

