// Run from the project root with Chrome and playwright-core installed.
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
const origin='https://library.test'
const errors=[]
console.log('Chrome',browser.version(),process.platform)
async function tab(options={},entries=[],repos){
 const page=await browser.newPage({viewport:{width:1100,height:700},...options})
 const traffic=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.context().route('**/*',route=>{
  const url=new URL(route.request().url()),path=url.pathname
  traffic.push(path)
  if(repos&&url.hostname==='api.github.com'){
   const start=(Number(url.searchParams.get('page'))-1)*100
   return route.fulfill({json:repos.slice(start,start+100)})
  }
  if(url.origin!==origin)return route.abort()
  if(path==='/library.json')return route.fulfill({json:{entries}})
  const file='dist'+(path==='/'?'/index.html':path)
  return existsSync(file)?route.fulfill({path:file}):route.abort()
 })
 await page.goto(origin)
 await page.waitForSelector('#collection')
 return {page,traffic,mode:m=>page.click('#mode input[value='+m+']')}
}
async function clockFaces(page){
 await page.clock.setFixedTime(new Date(2026,11,12,15,30,45))
 const result=await page.evaluate(async()=>{
  const T=await import('./vendor/three.module.min.js')
  const {gableClock}=await import('./craft.js')
  const {skyClock}=await import('./daylight.js')
  const world=document.createElement('div'),hud=document.createElement('div')
  const sky=skyClock(world,hud,(node,event,fn)=>node.addEventListener(event,fn),()=>{},{matches:false},new T.PerspectiveCamera(),0)
  sky.resize(1)
  world.querySelector('#skyTime').dispatchEvent(new KeyboardEvent('keydown',{key:'Home'}))
  const {hour,localSeconds}=sky.sample(performance.now(),true,true)
  sky.dispose()
  const resources=[],own=value=>{resources.push(value);return value}
  const clock=gableClock(own,()=>own(new T.Texture()))
  const inside=new T.Group(),outside=new T.Group()
  clock.mount(outside,-1,1,true)
  clock.update(localSeconds,false)
  clock.mount(inside,1,1)
  function read(group){
   group.updateMatrixWorld()
   const hands=group.getObjectByProperty('isInstancedMesh',true)
   return Array.from({length:hands.count},(_,i)=>{
    const matrix=new T.Matrix4()
    hands.getMatrixAt(i,matrix)
    const v=new T.Vector3(0,1,0).transformDirection(matrix.premultiply(hands.matrixWorld))
    // The two observers face opposite directions.
    const angle=Math.atan2(group===outside?-v.x:v.x,v.y)*180/Math.PI
    return Math.round((angle+360)%360*1000)/1000
   })
  }
  clock.update(localSeconds,false)
  const both=[read(inside),read(outside)]
  clock.update(localSeconds,true)
  const reduced=read(inside)
  clock.update(0,false)
  const midnight=read(outside)
  resources.forEach(r=>r.dispose())
  return {hour,both,reduced,midnight}
 })
 assert.equal(result.hour,0)
 assert.deepEqual(result.both,[[105.375,184.5,270],[105.375,184.5,270]])
 assert.deepEqual(result.reduced,[105,180])
 assert.deepEqual(result.midnight,[0,0,0])
 console.log('Both clock faces follow device time through sky previews, reduced motion and midnight')
}
// An isolated stand tests visibility and progressive branch detail
// without relying on the particular trees that frame the doors.
async function treeDetail(p){
 const result=await p.evaluate(async()=>{
  const T=await import('./vendor/three.module.min.js')
  const {boughs}=await import('./craft.js')
  const resources=[],own=value=>{resources.push(value);return value}
  const outside=new T.Group(),camera=new T.PerspectiveCamera(60,innerWidth/innerHeight,.1,200)
  const paint=(w,h,draw)=>{
   const sheet=new OffscreenCanvas(w,h)
   draw(sheet.getContext('2d'),w,h)
   return own(new T.CanvasTexture(sheet))
  }
  const update=boughs({own,paint,outside,trees:[[0,-1.5,0,3,1],[200,-1.5,0,3,1]]})
  const [base,branches]=outside.children
  function sample(pixels,yaw=0){
   camera.position.z=3*innerHeight*.5*camera.projectionMatrix.elements[5]/pixels
   camera.rotation.y=yaw;update(camera)
   const m=new T.Matrix4()
   if(branches.count)branches.getMatrixAt(0,m)
   return [branches.count,branches.count?new T.Vector3().setFromMatrixScale(m).x:0]
  }
  const samples=[sample(35),sample(100),sample(180),sample(180,Math.PI),sample(180)]
  const budget=base.geometry.index.count/3
  const shared=base.material.map===branches.material.map&&base.count===2
  for(const resource of resources)resource.dispose()
  return {samples,budget,shared}
 })
 assert(result.shared&&result.budget<=32)
 assert.deepEqual(result.samples.map(s=>s[0]),[0,1,1,0,1])
 const [,mid,near,,again]=result.samples
 assert(mid[1]>0&&mid[1]<near[1])
 assert.deepEqual(near,again)
 console.log('Instanced tree detail and camera visibility passed',result.budget,'base triangles per tree')
}
async function checkBindings(page){
 const {full,saved}=await page.evaluate(async()=>{
  const {shelfLayout,caseSize}=await import('./architecture.js')
  const books=Array.from({length:caseSize},(_,i)=>({id:'repo:orbit'+i}))
  return {full:shelfLayout(books),saved:shelfLayout([books[23],books[8],books[11]])}
 })
 const style=({color,height,thickness})=>[color,height,thickness]
 assert.deepEqual(saved.map(style),[23,8,11].map(i=>style(full[i])))
 assert(new Set(full.map(v=>v.thickness)).size>10)
 assert(full.every(b=>b.thickness>=.07&&b.thickness<.14))
 for(const group of [full,saved]){
  group.forEach(({x,y,thickness,height},i)=>{
   const left=x-thickness/2
   if(i%9===0)assert(Math.abs(left+1.756)<.001)
   else assert(left>group[i-1].x+group[i-1].thickness/2)
   assert(x+thickness/2<1.79)
   const tier=group===saved?1:2-Math.floor(i/9)
   assert(Math.abs(y-height/2-(.246+tier*.865))<.001)
  })
 }
 console.log('Consistent bindings, left alignment, tier heights and spine clearance passed')
}
// Measure the finished window transforms on either wall face, including
// the orientation reversal along each side of the building.
async function checkWindows(page){
 const [inside,outside]=await page.evaluate(async()=>{
  const T=await import('./vendor/three.module.min.js')
  const {clerestory}=await import('./craft.js')
  const {wall,back,front,bridge,rise,inner,entranceRose}=await import('./levels.js')
  const glass={big:new T.Texture(),pane:new T.Texture()},rose=new T.Texture()
  const plane=new T.PlaneGeometry(),noop=()=>{}
  const results=[false,true].map(outer=>{
   const room=new T.Group(),resources=[]
   function own(value){resources.push(value);return value}
   function print(group,map,w,h,x,y,z){
    const m=new T.Mesh(plane,own(new T.MeshBasicMaterial({map})))
    m.position.set(x,y,z);m.scale.set(w,h,1);group.add(m);return m
   }
   const {beams}=clerestory({room,outer,glass,rose,own,print,shape:noop,cyl:noop,box:noop,flush:noop,flare:noop})
   room.updateMatrixWorld()
   const openings=[],windows=[]
   room.traverse(m=>{
    if(!m.isMesh)return
    windows.push(m)
    const {x,y,z}=m.getWorldPosition(new T.Vector3())
    const side=Math.abs(x)>wall-1
    const face=side?Math.sign(x)*wall:z>0?front:back
    const depth=side?x:z
    if((Math.abs(depth)>Math.abs(face))!==outer)throw Error('Window on wrong face')
    const kind=m.material.map===rose?'rose':m.material.map===glass.big?'index':'desk'
    openings.push([kind,face,+(side?z:x).toFixed(2),+y.toFixed(2),m.scale.x,m.scale.y])
   })
   // Check both edges of each shaft against the actual glazing and decks.
   const lit=new Set()
   for(const {matrix} of beams)for(const edge of [-.5,.5]){
    const from=new T.Vector3(edge,.5,0).applyMatrix4(matrix)
    const to=new T.Vector3(edge,-.5,0).applyMatrix4(matrix)
    const source=windows.find(m=>{
     const p=m.worldToLocal(from.clone())
     if(p.z<0||p.z>.1)return false
     if(m.material.map===rose)return Math.hypot(p.x,p.y)<entranceRose.radius
     return Math.abs(p.x)<.5&&Math.abs(p.y)<.5
    })
    if(!source||to.y>=from.y)throw Error('Light must descend from a window')
    lit.add(source)
    const floor=Math.floor(from.y/rise)*rise
    if(source.material.map===glass.pane){
     if(to.y<=floor||Math.abs(to.x)>=Math.abs(from.x))throw Error('Light crossed a reading floor')
    }else{
     if(Math.abs(to.x)>=inner)throw Error('Light crossed a gallery')
     if(source.material.map===glass.big){
      const t=(bridge-from.z)/(to.z-from.z)
      if(t<=0||t>=1||from.y+(to.y-from.y)*t<=floor+1.04)throw Error('Light crossed a bridge rail')
     }
    }
   }
   const sources=windows.filter(m=>m.material.map!==glass.pane||Math.abs(m.parent.position.x)>wall-1)
   if(outer?beams.length:lit.size!==sources.length||sources.some(m=>!lit.has(m)))throw Error('Missing or misplaced window light')
   resources.forEach(r=>r.dispose())
   return openings.sort()
  })
  for(const r of [plane,glass.big,glass.pane,rose])r.dispose()
  return results
 })
 assert.deepEqual(outside,inside)
 assert.equal(inside.length,58)
 assert.equal(new Set(inside.map(a=>a.join(','))).size,58)
 assert.equal(inside.filter(a=>a[0]==='desk').length,56)
 console.log('All 58 window positions match and light shafts clear gallery floors and bridge rails')
}
async function routes(page){
 const checks=await page.evaluate(async()=>{
  const {eye,rise,bays,floorStart,caseFace,levelAt,landing,walkHeight,orrery}=await import('./levels.js')
  const errors=[]
  if(floorStart.join()!=='0,12,20,28,36')errors.push('case counts')
  if(walkHeight(0,orrery.z,eye)||walkHeight(0,orrery.z+2,eye)!==eye)errors.push('directory clearance')
  for(const s of [-1,1]){
   for(const stride of [.04,.26]){
    let y=eye,z=6.35
    const seen=new Set()
    for(let j=0;j<=40;j++)if(walkHeight(s*5.35*j/40,z,y)!==eye)errors.push('entry')
    for(const dir of [-1,1])for(let i=0;i<Math.round(27/stride);i++){
     z+=stride*dir
     const next=walkHeight(s*5.35,z,y)
     if(!next||Math.abs(next-y)>.17)errors.push('discontinuity')
     y=next;seen.add(levelAt(y))
    }
    if(seen.size!==4||y!==eye)errors.push('round trip')
   }
   if(walkHeight(s*6.61,2,eye)||walkHeight(s*5,1,eye+rise))errors.push('stair guard')
   // The upper flights each shelter a ground-floor stack. Leave the
   // cross-aisles between the columns and the ends of the cases open.
   for(const z of [-7.35,-16.05]){
    if(!bays.some(([x,cz,,y])=>!y&&Math.abs(x-s*5.35)<.01&&Math.abs(cz-z)<.01))errors.push('upper flight')
    for(const dz of [-2.8,2.8])for(let i=34;i<=82;i++){
     if(walkHeight(s*i/10,z+dz,eye)!==eye)errors.push('cross-aisle')
    }
   }
  }
  for(let i=0;i<4;i++){
   const [x,z,,h]=landing(i)
   if(walkHeight(x,z,h+eye)!==h+eye)errors.push('landing')
   if(i&&walkHeight(0,0,h+eye))errors.push('atrium')
   for(let j=-70;j<=70;j++)if(!walkHeight(j/10,i?-20.99:-19.7,h+eye))errors.push('bridge')
  }
  for(const bay of bays){
   const [x,z,,h]=bay
   if(walkHeight(x,z,h+eye))errors.push('case')
   for(const side of [0,1]){
    const {x,z,angle,distance}=caseFace(bay,side)
    for(const offset of [-1.72,0,1.72]){
     if(walkHeight(x+distance*Math.sin(angle),z+offset,h+eye)!==h+eye)errors.push('aisle')
    }
   }
  }
  return [...new Set(errors)]
 })
 assert.deepEqual(checks,[])
 await page.click('#floor-jump')
 assert.equal(await page.locator('.pair .vacant').count(),9)
 assert.equal(await page.locator('.pair .location').count(),4)
 assert.equal(await page.locator('.map-key.stair').count(),4)
 await page.click('.floor-nav button:has-text("Floor 2")')
 await page.click('.visit')
 await page.waitForSelector('#floor-jump:has-text("Floor 2")')
 // This landing faces east, so strafing left climbs the next two runs.
 for(const [key,f] of [['a',4],['d',1]]){
  await page.keyboard.down(key)
  await page.waitForSelector('#floor-jump:has-text("Floor '+f+'")')
  await page.keyboard.up(key)
 }
 await page.click('#home')
 console.log('Stair travel, landings, balcony guards, rear bridges and all 72 approaches passed')
}
// Sample the 1100 x 700 desktop view. Broad averages tolerate moving
// pages and stars. In the hall, look straight up from the entrance.
async function lighting(p,view='exterior'){
 const png=await p.screenshot()
 return p.evaluate(async ({encoded,view})=>{
  const bytes=Uint8Array.from(atob(encoded),c=>c.charCodeAt(0))
  const frame=await createImageBitmap(new Blob([bytes],{type:'image/png'}))
  const ctx=new OffscreenCanvas(frame.width,frame.height).getContext('2d')
  ctx.drawImage(frame,0,0)
  frame.close()
  function brightness(x,y,w,h){
   const {data}=ctx.getImageData(x,y,w,h)
   const pixels=new Uint8Array(w*h)
   for(let i=0;i<data.length;i+=4)pixels[i/4]=Math.round(.2126*data[i]+.7152*data[i+1]+.0722*data[i+2])
   return pixels
  }
  function mean(x,y,w,h){
   return Math.round(brightness(x,y,w,h).reduce((sum,v)=>sum+v,0)/(w*h)*10)/10
  }
  // At maximum pitch from the arrival point, the sun sits under the dome lantern.
  if(view==='dome')return {sun:mean(539,284,22,22),glass:mean(408,270,64,62)}
  if(view==='reading')return mean(530,330,40,40)
  if(view==='hall'){
   const label=brightness(500,497,99,16).sort()
   return {gallery:mean(530,228,40,12),
    contrast:label[Math.floor(label.length*.95)]-label[Math.floor(label.length*.2)]}
  }
  return {facade:mean(460,147,180,254),sky:(mean(0,90,385,184)+mean(715,90,385,184))/2}
 },{encoded:png.toString('base64'),view})
}
try{
 const {page:p,traffic,mode}=await tab()
 assert.deepEqual(await p.locator('#mode label').allTextContents(),['Lite','Full'])
 await p.click('#list')
 assert(!traffic.some(path=>/three|hall|architecture|craft|daylight|firmament|levels|shelves|inlay/.test(path)))
 assert.equal(await p.locator('#filter option').count(),4)
 await p.focus('#mode :checked')
 await p.keyboard.press('ArrowRight');await p.waitForSelector('#loading')
 await p.keyboard.press('ArrowLeft')
 assert.equal(await p.inputValue('#mode :checked'),'light')
 assert.equal(await p.locator('canvas').count(),0)
 await mode('full')
 await p.waitForSelector('canvas')
 await mode('light')
 await mode('full')
 const start=Date.now()
 await p.waitForSelector('#doors',{timeout:60000})
 assert.equal(await p.locator('#skip,#arrival').count(),0)
 assert(!await p.isVisible('#guide'))
 assert(!await p.isVisible('#outside'))
 await p.mouse.click(170,270)
 const gate=await p.locator('#doors').boundingBox()
 await p.mouse.move(gate.x+gate.width/2,gate.y+gate.height/2)
 await p.waitForTimeout(700)
 assert(await p.isVisible('#hall.orbiting #doors'))
 assert.deepEqual(await p.locator('#doors').evaluate(el=>{
  const style=getComputedStyle(el)
  return [style.outlineStyle,style.boxShadow!=='none']
 }),['solid',true])
 await p.mouse.down();await p.mouse.move(400,392,{steps:5});await p.mouse.up()
 await p.waitForSelector('#doors',{state:'hidden'})
 assert(await p.isVisible('#hall.orbiting'))
 await p.click('#home');await p.click('#doors')
 await p.waitForSelector('#outside')
 console.log('Load, orbit check and flight through handover',Date.now()-start,'ms')
 console.log(await p.evaluate(async()=>{
  const gl=document.querySelector('canvas').getContext('webgl2')
  const ext=gl.getExtension('WEBGL_debug_renderer_info')
  const start=performance.now()
  for(let i=0;i<30;i++)await new Promise(requestAnimationFrame)
  return {renderer:ext&&gl.getParameter(ext.UNMASKED_RENDERER_WEBGL),fps:Math.round(30000/(performance.now()-start)),width:gl.drawingBufferWidth}
 }))
 assert.equal(await p.locator('#progress').evaluate(el=>el.value),5)
 assert.equal(await p.isVisible('#loading'),false)
 assert.equal(await p.isVisible('#skyTime'),false)
 await p.click('#outside')
 await p.waitForSelector('#hall.orbiting')
 assert(await p.isVisible('#doors'))
 const sky=p.getByRole('slider',{name:'Time of day'})
 const disc=await sky.boundingBox()
 await p.mouse.move(disc.x+disc.width/2,disc.y+disc.height/2)
 await p.mouse.down();await p.mouse.move(8,290,{steps:5})
 await p.waitForSelector('#skyTime[aria-valuetext="Preview · 00:00"]')
 const midnight=await lighting(p)
 await p.mouse.up()
 await p.waitForSelector('#skyTime[aria-valuetext^="Returning"]',{timeout:6000})
 await p.waitForSelector('#skyTime[aria-valuetext^="Local time"]',{timeout:16000})
 assert(await sky.evaluate(el=>{
  const now=new Date(),difference=Math.abs(Number(el.getAttribute('aria-valuenow'))-now.getHours()*60-now.getMinutes())
  return difference<=1||difference===1439
 }))
 await sky.press('Home');await sky.press('ArrowRight')
 await p.waitForSelector('#skyTime[aria-valuetext="Preview · 00:30"]')
 await sky.press('Escape')
 await p.waitForSelector('#skyTime[aria-valuetext^="Local time"]')
 assert(await p.isVisible('#doors'))
 console.log('Sky drag, timed return to local time and keyboard control passed')
 // Noon starts over the dome. Pan a little, then face the opposite sky.
 await sky.press('Home')
 for(let i=0;i<4;i++)await sky.press('PageUp')
 await p.waitForSelector('#skyTime[aria-valuetext="Preview · 12:00"]')
 const midday=await lighting(p)
 assert(midnight.facade<midday.facade*.6,'Night should leave the facade in shadow')
 const noon=await sky.boundingBox()
 await p.mouse.move(800,400);await p.mouse.down()
 await p.mouse.move(770,400,{steps:3})
 await p.waitForFunction(x=>document.querySelector('#skyTime').getBoundingClientRect().x>x+65,noon.x,{timeout:2500})
 await p.mouse.move(355,400,{steps:12});await p.mouse.up()
 await p.waitForSelector('#skyTime',{state:'hidden',timeout:2500})
 await p.mouse.wheel(0,-160)
 await p.click('#home');await p.waitForSelector('#doors')
 assert(await sky.isVisible())
 console.log('Sky projection, rear orbit and front reset passed')
 await sky.press('Home')
 await p.waitForSelector('#skyTime[aria-valuetext="Preview · 00:00"]')
 await p.mouse.move(800,400);await p.mouse.down()
 await p.mouse.move(355,400,{steps:8});await p.mouse.up()
 await p.waitForSelector('#skyTime',{state:'hidden'})
 const opposite=await lighting(p)
 assert(opposite.sky<midnight.sky*.65,'The sky opposite the moon should be darker')
 console.log('Day, midnight and opposite night sky passed',midday,midnight,opposite)
 await p.click('#home');await p.waitForSelector('#doors')
 await sky.press('Escape')
 await clockFaces(p)
 await p.clock.setFixedTime(new Date(2026,11,12,0))
 await p.focus('#doors');await p.keyboard.press('Enter')
 await p.waitForSelector('#outside')
 assert.equal(await p.innerText('#outside'),'Go outside')
 const nightHall=await lighting(p,'hall')
 // The new cases hide the ground-floor glass from the entrance.
 // From 02B turn toward the nearest reading window above the table.
 await p.click('#directory')
 await p.locator('.reverse').nth(1).click()
 await look(454,-50)
 nightHall.side=await lighting(p,'reading')
 await p.clock.setFixedTime(new Date(2026,11,12,12))
 await p.evaluate(async()=>{for(let i=0;i<4;i++)await new Promise(requestAnimationFrame)})
 const side=await lighting(p,'reading')
 await p.click('#home')
 const dayHall=await lighting(p,'hall')
 dayHall.side=side
 for(const key of ['side','gallery']){
  assert(dayHall[key]>nightHall[key]*1.16,'Daylight should brighten '+key)
 }
 assert(Math.min(dayHall.contrast,nightHall.contrast)>90,'Directory lettering should stand out day and night')
 console.log('Window glass on two floors and directory sign passed',dayHall,nightHall)
 async function look(dx,dy){
  await p.mouse.move(500,320);await p.mouse.down()
  await p.mouse.move(500+dx,320+dy);await p.mouse.up()
 }
 await look(0,-300)
 const vault=await lighting(p,'dome')
 assert(vault.glass>15&&vault.sun>vault.glass*2,'The sun medallion should stand out against the glass')
 console.log('Celestial dome and return to entrance passed',vault)
 await treeDetail(p)
 await checkBindings(p)
 await checkWindows(p)
 await p.click('#home')
 // The floating instrument and the plaque both open the directory. The
 // open air between them must not behave like a solid pick target.
 await p.mouse.click(550,445)
 assert(!await p.isVisible('#panel[open]'))
 for(const y of [330,498]){
  await p.mouse.click(550,y)
  await p.waitForSelector('#panel[open][data-view=directory]',{timeout:4000})
  await p.keyboard.press('Escape')
 }
 await routes(p)
 // The single-book approach looks along the exposed right side of CSC 155.
 await p.click('#directory')
 await p.locator('.pair .shelf').first().click()
 await p.mouse.move(566,354)
 await p.waitForSelector('#guide:has-text("CSC 155")',{timeout:3000})
 assert(await p.locator('#guide').evaluate(async guide=>{
  const start=performance.now()
  while(performance.now()-start<1200){
   await new Promise(requestAnimationFrame)
   if(!guide.textContent.includes('CSC 155'))return false
  }
  return true
 }),'A stationary cursor should keep the same book open')
 await p.mouse.click(566,354)
 assert.equal(await p.textContent('#contents h2'),'Operating Systems')
 await p.keyboard.press('Escape')
 await p.click('#directory')
 const physics=p.getByRole('button',{name:'Visit Physics'})
 await physics.hover()
 assert(await p.locator('.shelf.lit:has-text("Physics")').isVisible())
 await physics.click()
 // Titles sort before course codes. Check the exposed left edge and
 // the two adjoining books from the same fixed view.
 for(const [x,title] of [[232,'Light & Geometric Optics'],[252,'Physics Laboratory'],[272,'Probability']]){
  await p.mouse.click(x,380)
  await p.waitForSelector('#contents .folio')
  assert.equal(await p.textContent('#contents h2'),title)
  await p.keyboard.press('Escape')
 }
 // The new case blocks the former sightline from Physics to the desk.
 await look(384,5)
 await p.keyboard.press('Enter')
 assert(!await p.isVisible('#panel[open]'))
 await p.click('#directory')
 await p.locator('.map-key.stair').nth(2).click()
 await look(381,17)
 await p.keyboard.press('Enter')
 await p.waitForSelector('#contents input[type=search]',{timeout:3000})
 assert.equal(await p.textContent('#contents h2'),'Find a subject')
 await p.keyboard.press('Escape');await p.click('#home')
 console.log('Angled book hover, selection and reading desk search passed')
 await p.keyboard.down('w');await p.waitForTimeout(850);await p.keyboard.up('w')
 await p.keyboard.press('Enter')
 await p.waitForSelector('#panel[open]')
 await p.locator('.pair .shelf').first().click()
 await p.mouse.move(550,350)
 await p.waitForTimeout(800)
 assert.match(await p.textContent('#guide'),/CSC 155/)
 await p.mouse.click(550,350)
 assert.equal(await p.textContent('#contents h2'),'Operating Systems')
 await p.click('#contents button')
 assert.equal(await p.getAttribute('#contents a','href'),'https://archivenoesis.github.io/CSC155/')
 const popup=p.waitForEvent('popup')
 await p.click('#contents a')
 await (await popup).close()
 assert(traffic.includes('/CSC155/'))
 await p.keyboard.press('Escape')
 await p.click('#marks')
 await p.click('#contents button:has-text("Saved bookcase")')
 await p.keyboard.press('Enter')
 await p.waitForSelector('#contents img')
 assert.equal(await p.textContent('#contents h2'),'Operating Systems')
 await p.click('#contents button')
 await p.keyboard.press('Escape')
 await p.click('#marks')
 assert.match(await p.textContent('#contents button'),/Empty/)
 await p.keyboard.press('Escape')
 await p.click('#directory');await p.locator('.pair .shelf').first().click()
 await p.keyboard.press('Enter');await p.click('#contents button')
 await p.keyboard.press('Escape')
 await mode('light');await p.click('#saved')
 assert.equal(await p.textContent('#cards h3'),'Operating Systems')
 assert.equal(await p.evaluate(()=>localStorage['noesis.rows']),'true')
 await mode('full');await p.click('#doors');await p.waitForSelector('#outside')
 await p.click('#directory');await p.locator('.pair .shelf').first().click()
 await p.keyboard.press('Enter')
 await p.waitForSelector('#contents img')
 await p.evaluate(()=>document.querySelector('canvas').getContext('webgl2').getExtension('WEBGL_lose_context').loseContext())
 await p.waitForSelector('#failure')
 assert.equal(await p.inputValue('#mode :checked'),'light')
 assert.equal(await p.textContent('#cards h3'),'Operating Systems')
 await p.goto(origin+'/admin.html#demo')
 await p.fill('#title','Preview study')
 await p.click('#newCategory')
 await p.fill('#categoryName','Stellar Dynamics')
 await p.selectOption('#shelf','29')
 assert.match(await p.textContent('#placement'),/Floor 4 · Case 29A/)
 await p.click('#editor [type=submit]');await p.click('#publish')
 await p.waitForFunction(()=>localStorage['noesis.owner-demo'])
 await p.goto(origin+'/index.html#local-preview')
 await p.waitForSelector('#cards h3:has-text("Preview study")')
 await p.selectOption('#filter','Stellar Dynamics')
 assert.equal(await p.textContent('#cards h3'),'Preview study')
 assert.equal(await p.locator('#cards h3').count(),1)
 await mode('full')
 await p.click('#directory')
 await p.getByRole('button',{name:'Floor 4',exact:true}).click()
 const pinned=p.locator('.pair .shelf:has-text("Stellar Dynamics")')
 assert.equal(await pinned.locator('.number').textContent(),'29')
 assert.equal(await p.getByRole('button',{name:'Visit Stellar Dynamics'}).textContent(),'29')
 await p.keyboard.press('Escape')
 await p.click('#find')
 await p.fill('#contents input','Preview study')
 await p.waitForSelector('#matches button:has-text("Preview study")')
 await p.click('#matches button');await p.click('#back')
 assert.equal(await p.inputValue('#contents input'),'Preview study')
 await p.click('#matches button:has-text("Choose shelf")')
 await p.waitForSelector('#doors')
 assert(!await p.isVisible('#outside'))
 await p.click('#doors');await p.waitForSelector('#outside')
 await p.waitForSelector('#floor-jump:has-text("Floor 4")')
 await p.keyboard.press('Enter')
 assert.equal(await p.textContent('#contents h2'),'Preview study')
 assert.equal(await p.textContent('#contents .category'),'Stellar Dynamics')
 await p.close()
 console.log('Desktop, bookmarks, demo, context loss passed')
 const repos=Array.from({length:401},(_,i)=>({name:'Orbit'+i,topics:['field-astronomy'],has_pages:true}))
 // Reverse the configured order to verify title sorting across case boundaries.
 const items=repos.map(({name},i)=>({id:'repo:'+name.toLowerCase(),code:'NEW '+i,order:400-i,title:'Orbit '+i+' '+'long '.repeat(20),art:'missing'}))
 const {page:large}=await tab({reducedMotion:'reduce'},items.slice(0,200),repos.slice(0,200))
 await large.evaluate(()=>localStorage.setItem('noesis.saved',JSON.stringify(Array.from({length:28},(_,i)=>'Orbit'+i))))
 await large.reload()
 await large.click('#mode input[value=full]')
 await large.waitForSelector('#doors')
 await large.click('#doors');await large.waitForSelector('#outside')
 await large.click('#directory')
 assert.equal(await large.locator('#contents h3').count(),1)
 assert.equal(await large.locator('#contents .shelf').count(),14)
 assert.equal(await large.locator('#contents .map-key').count(),13)
 await large.click('#contents button:has-text("Saved · 2")')
 await large.keyboard.press('Enter')
 await large.waitForSelector('#contents img')
 assert.match(await large.textContent('#contents h2'),/^Orbit 27 /)
 await large.click('#contents button')
 await large.keyboard.press('Escape')
 await large.click('#directory')
 assert.match(await large.textContent('#contents button:has-text("Saved bookcase")'),/27 books/)
 assert.match(await large.locator('.pair .shelf').first().textContent(),/54 books/)
 await large.locator('.pair .shelf').first().click()
 for(const [x,y,i] of [[231,225,0],[327,225,4],[413,225,8],[230,380,9],[308,380,13],[230,535,18],[393,535,26]]){
  await large.mouse.click(x,y)
  await large.waitForSelector('#contents img')
  assert.ok((await large.textContent('#contents h2')).startsWith('Orbit '+i+' '))
  await large.keyboard.press('Escape')
 }
 await large.click('#directory');await large.locator('.reverse').first().click()
 for(const [x,y,i] of [[220,211,27],[389,535,53]]){
  await large.mouse.click(x,y)
  await large.waitForSelector('#contents img')
  assert.ok((await large.textContent('#contents h2')).startsWith('Orbit '+i+' '))
  await large.keyboard.press('Escape')
 }
 await large.click('#find')
 await large.fill('#contents input','NEW 199')
 await large.click('#matches button:has-text("Go to shelf")')
 await large.keyboard.press("Enter")
 await large.waitForSelector('#contents img')
 assert.match(await large.textContent('#contents h2'),/^Orbit 199 /)
 await large.close()
 console.log('200 repositories, paired A/B cases, Saved pages and final book passed')
 // Eight single disciplines occupy the freestanding pairs. The next
 // 216 volumes fill the four freestanding cases below the upper flights.
 const lead=Array.from({length:8},(_,i)=>({name:'Archive'+i,topics:['field-archive-'+i],has_pages:true}))
 const stairItems=items.slice(0,216).map((book,i)=>({...book,code:'STEP'+String(i).padStart(3,'0')}))
 const {page:stairs}=await tab({reducedMotion:'reduce'},stairItems,[...lead,...repos.slice(0,216)])
 await stairs.click('#mode input[value=full]')
 await stairs.waitForSelector('#doors')
 await stairs.click('#doors')
 await stairs.waitForSelector('#outside')
 await stairs.click('#directory')
 assert.equal(await stairs.locator('.pair:has(.location) .reverse.filled').count(),4)
 await stairs.locator('.map-key.stair').first().click()
 await stairs.waitForSelector('#floor-jump:has-text("Floor 1")')
 for(let side=0;side<8;side++){
  for(const slot of [0,17,26]){
   const id=27*side+slot
   await stairs.click('#find')
   await stairs.fill('#contents input',stairItems[id].code)
   await stairs.click('#matches button:has-text("Go to shelf")')
   await stairs.keyboard.press('Enter')
   await stairs.waitForSelector('#contents .folio',{timeout:4000})
   assert.ok((await stairs.textContent('#contents h2')).startsWith('Orbit '+id+' '),'stair volume '+id)
   await stairs.keyboard.press('Escape')
  }
 }
 await stairs.close()
 console.log('All eight stair faces, 216 books and first, middle and last picks passed')
 repos.push(...['CSC155','Phy071.1','Phy081','Phy124','UTS'].map(name=>({name,topics:[],has_pages:true})))
 for(let i=0;i<38;i++){
  repos.push({name:'Zenith'+i,topics:['field-zenith-'+i],has_pages:true})
  items.push({id:'repo:zenith'+i,title:'Zenith volume '+i,code:'ZEN '+i,art:'library'})
 }
 items.push({id:'link:0',code:'EXT',title:'Independent resource',url:'https://example.org/manual',field:'Astronomy',art:'library',description:'Test'})
 items.push({id:'repo:phy081',hidden:true},{id:'repo:csc155',url:'https://example.org/change'})
 const {page:m}=await tab({isMobile:true,hasTouch:true,reducedMotion:'reduce',viewport:{width:390,height:844}},items,repos)
 await m.tap('#mode input[value=full]');await m.waitForSelector('#doors')
 await m.tap('#doors');await m.waitForSelector('#stick')
 const touch=await m.context().newCDPSession(m)
 for(const [type,x,y] of [['touchStart',78,766],['touchMove',78,726],['touchEnd']]){
  await touch.send('Input.dispatchTouchEvent',{type,touchPoints:x?[{x,y}]:[]})
  if(type==='touchMove'){
   await m.waitForTimeout(400)
   assert.match(await m.locator('#stick b').getAttribute('style'),/-33px/)
  }
 }
 await m.tap('#outside')
 await m.waitForSelector('#hall.orbiting')
 assert.equal(await m.isVisible('#stick'),false)
 const moon=await m.locator('#skyTime').boundingBox()
 for(const [type,x,y] of [['touchStart',moon.x+24,moon.y+24],['touchMove',380,340],['touchEnd']]){
  await touch.send('Input.dispatchTouchEvent',{type,touchPoints:x?[{x,y}]:[]})
 }
 await m.waitForSelector('#skyTime[aria-valuetext="Preview · 23:59"]')
 await m.waitForSelector('#skyTime[aria-valuetext^="Local time"]',{timeout:5000})
 assert(await m.isVisible('#doors'))
 for(const [type,x] of [['touchStart',320],['touchMove',48],['touchEnd']]){
  await touch.send('Input.dispatchTouchEvent',{type,touchPoints:x?[{x,y:420}]:[]})
 }
 for(const [type,d] of [['touchStart',40],['touchMove',88],['touchEnd']]){
  await touch.send('Input.dispatchTouchEvent',{type,touchPoints:d?[{x:195-d,y:420,id:1},{x:195+d,y:420,id:2}]:[]})
 }
 await m.tap('#home')
 await m.tap('#doors')
 await m.waitForSelector('#stick')
 await m.tap('#home')
 await m.tap('#directory')
 assert.equal(await m.locator('#contents .shelf').count(),14)
 assert.equal(await m.locator('#contents .floor-guide').count(),1)
 assert(await m.locator('#panelTitle').evaluate(el=>el.offsetHeight<45))
 await m.tap('.floor-guide summary')
 assert(await m.locator('.map-key').first().isVisible())
 assert(await m.locator('#panel').evaluate(el=>el.scrollWidth<=el.clientWidth))
 await m.locator('.map-key.stair').first().tap()
 await m.touchscreen.tap(195,422)
 await m.waitForSelector('#contents .folio')
 assert.equal(await m.textContent('#contents h2'),'Operating Systems')
 await m.tap('#dismiss')
 await m.tap('#floor-jump')
 assert.equal(await m.locator('#contents button:has-text("Independent resource")').count(),1)
 await m.tap('.floor-nav button:has-text("Floor 4")')
 assert.equal(await m.locator('.pair .shelf').count(),8)
 assert.equal(await m.locator('.floor-nav select option').count(),2)
 await m.tap('.pair .shelf')
 await m.waitForSelector('#floor-jump:has-text("Floor 4")')
 await m.tap('#floor-jump')
 await m.tap('.floor-nav button:has-text("Floor 2")')
 await m.tap('.pair .shelf')
 await m.waitForSelector('#floor-jump:has-text("Floor 2")')
 for(const [id,floor] of [[17,4],[37,2]]){
  await m.tap('#find')
  await m.fill('#contents input','ZEN '+id)
  await m.tap('#matches button:has-text("Go to shelf")')
  await m.waitForSelector('#floor-jump:has-text("Floor '+floor+'")')
  await m.touchscreen.tap(195,422)
  await m.waitForSelector('#contents .folio')
  assert.equal(await m.textContent('#contents h2'),'Zenith volume '+id)
  await m.tap('#dismiss')
 }
 await m.tap('#find')
 await m.fill('#contents input','NEW 400')
 await m.tap('#matches button:has-text("Go to shelf")')
 await m.waitForTimeout(400)
 await m.touchscreen.tap(195,422)
 assert.match(await m.textContent('#contents h2'),/^Orbit 400 /)
 await m.tap('#dismiss')
 await m.setViewportSize({width:844,height:390})
 const controls=await m.locator('#hud,#floor-jump,#outside,#stick').evaluateAll(nodes=>nodes.map(n=>n.getBoundingClientRect().toJSON()))
 for(const [i,a] of controls.entries()){
  assert(a.left>=0&&a.right<=844&&a.bottom<=390&&a.height>=40)
  for(const b of controls.slice(i+1))assert(a.right<=b.left||a.left>=b.right||a.bottom<=b.top||a.top>=b.bottom)
 }
 if(await m.isVisible('#expand-hall')){
  await m.tap('#expand-hall')
  await m.waitForSelector('#hall:fullscreen')
  await m.tap('#expand-hall')
  await m.waitForSelector('#hall:not(:fullscreen)')
 }
 await m.tap('#directory')
 assert(await m.locator('#panel').evaluate(el=>el.scrollWidth<=el.clientWidth))
 assert(await m.locator('#panelTitle').evaluate(el=>parseFloat(getComputedStyle(el).fontSize)<=23))
 await m.tap('#dismiss')
 await m.tap('#find')
 await m.fill('#contents input','Independent resource')
 assert.equal(await m.locator('#matches button:has-text("Go to shelf")').count(),0)
 assert.equal(await m.getAttribute('#matches a','href'),'https://example.org/manual')
 await m.fill('#contents input','PHY 081')
 assert.equal(await m.locator('#matches a').count(),0)
 await m.fill('#contents input','CSC 155')
 assert.equal(await m.getAttribute('#matches a','href'),'https://example.org/change')
 await m.locator('#matches button').first().tap()
 await m.waitForSelector('.book-actions')
 for(const [width,height] of [[844,390],[568,320]]){
  await m.setViewportSize({width,height})
  assert(await m.locator('#panel').evaluate(el=>el.scrollWidth<=el.clientWidth&&
   el.querySelector('.book-actions').getBoundingClientRect().bottom<=el.getBoundingClientRect().bottom))
 }
 await m.tap('#dismiss')
 await m.tap('#mode input[value=light]')
 await m.evaluate(()=>{localStorage.removeItem('noesis.mode');localStorage['noesis.simple']='true'})
 await m.reload()
 assert.equal(await m.inputValue('#mode :checked'),'light')
 assert.equal(await m.getAttribute('#list','aria-pressed'),'true')
 await m.close()
 const {page:f}=await tab()
 await f.route('**/hall.js',r=>r.abort())
 await f.click('#mode input[value=full]')
 await f.waitForSelector('#failure')
 assert.equal(await f.inputValue('#mode :checked'),'light')
 await f.close()
 assert.deepEqual(errors,[])
 console.log('Touch, large catalog, reduced motion, migration and module failure passed')
}finally{await browser.close()}
