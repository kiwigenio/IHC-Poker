async page=>{
const errors=[],checks=[]
await page.unroute('**/webgazer.js')
page.on('pageerror',e=>errors.push(e.message))
page.setDefaultTimeout(8500)
const url='http://localhost:4173'
const click=id=>page.click('#'+id)
const start=async mode=>{
 await page.goto(url)
 await page.evaluate(mode=>{
   const c=document.createElement('canvas')
   c.width=640;c.height=480
   const ctx=c.getContext('2d')
   setInterval(()=>{ctx.fillStyle='#ddd';ctx.fillRect(0,0,640,480)},80)
   window.requests=[]
   window.videos=[]
   navigator.mediaDevices.getUserMedia=async constraints=>{
      requests.push(constraints)
      if(mode==='denied')throw new DOMException('denied','NotAllowedError')
      if(mode==='busy')throw new DOMException('busy','NotReadableError')
      if(mode==='retry'&&constraints.video!==true)throw new DOMException('format','OverconstrainedError')
      if(mode==='late'&&requests.length===1)await new Promise(r=>setTimeout(r,1000))
      const s=c.captureStream(10)
      videos.push(s)
      return s
   }
   if(mode==='detector'){
     const fake={params:{},getRegression(){return []},saveDataAcrossSessions(){return this},showPredictionPoints(){return this},setGazeListener(){return this},async begin(){
       const v=document.createElement('video')
       v.id='webgazerVideoFeed'
       v.srcObject=await navigator.mediaDevices.getUserMedia(fake.params.camConstraints)
       v.muted=true
       document.body.append(v)
       await v.play()
       throw Error('Failed to load face_mesh.wasm')
     }}
     window.webgazer=fake
   }
 },mode)
 await click('lab');await page.fill('#participant','Prueba local');await click('consent');await click('cam')
}
async function stopped(name){
 const status=await page.evaluate(()=>({count:requests.length,off:videos.every(s=>s.getTracks().every(t=>t.readyState==='ended')),sound:requests.some(x=>x.audio!==false)}))
 if(!status.off||status.sound)throw Error('Pistas activas '+name)
 checks.push([name,status.count])
}
try{
 for(const [mode,code,count] of [['denied','NotAllowedError',1],['busy','NotReadableError',2],['detector','MediaPipe',1]]){
  await start(mode)
  const msg=await page.innerText('#camCode')
  if(!msg.includes(code)||await page.evaluate(()=>requests.length)!==count)throw Error(msg+' / '+mode)
  await stopped(mode)
  if(mode==='detector'){
    await page.screenshot({path:'output/playwright/diagnostico-camara.png'})
    await click('tryVideo')
    await page.waitForSelector('#retryVideo:visible')
    if(!(await page.innerText('#checkState')).includes('640'))throw Error('video')
    await click('abort');await stopped('solo video')
  }
 }
 await start('late')
 await page.waitForFunction(()=>requests.length===1)
 await click('abort');await page.waitForTimeout(1450);await stopped('cancelar')
 await click('lab');await page.fill('#participant','Prueba local');await click('consent');await click('cam');await page.waitForSelector('#begin',{timeout:14000});await click('abort');await stopped('reactivar sin recargar')
 await start('retry')
 await page.waitForSelector('#begin',{timeout:16000});await click('abort')
 if(await page.evaluate(()=>requests.length)!==2)throw Error('formato')
 await stopped('reintento')
 await page.route('**/webgazer.js',r=>r.abort())
 await start('missing')
 if(!(await page.innerText('#camCode')).includes('WebGazer'))throw Error('biblioteca')
 await stopped('falta biblioteca')
 await click('camBack');await click('consent');await click('without')
 await page.waitForFunction(()=>document.querySelector('#lab').textContent.includes('Finalizar'))
 await click('lab');await page.waitForSelector('#report')
 checks.push('sin cámara')
}catch(e){errors.push(e.message)}
await page.unroute('**/webgazer.js')
return {errors,checks}
}
