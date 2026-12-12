import * as T from './vendor/three.module.min.js'
import {architecture,bays,savedBay,caseSize,bookPosition} from './architecture.js'

function sectionsFor(books){
 const fields=new Map()
 for(const book of books){
  if(!book.source)continue
  if(!fields.has(book.field))fields.set(book.field,[])
  fields.get(book.field).push(book)
 }
 const sections=[]
 for(const field of [...fields.keys()].sort()){
  const items=fields.get(field)
  for(let i=0;i<items.length;i+=caseSize){
   sections.push({number:sections.length+1,label:field+(items.length>caseSize?' · '+(i/caseSize+1):''),books:items.slice(i,i+caseSize)})
  }
 }
 return sections
}

export function enter(api){
 const {$,books,artURL,norm,saved}=api
 const ac=new AbortController()
 const on=(target,name,fn)=>target.addEventListener(name,fn,{signal:ac.signal})
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 const renderer=new T.WebGLRenderer({antialias:devicePixelRatio<1.6,alpha:false})
 const canvas=renderer.domElement, panel=$('panel'), content=$('contents'), stick=$('stick'), guide=$('guide')
 $('world').replaceChildren(canvas)
 canvas.tabIndex=0
 canvas.setAttribute('aria-label','Walk with WASD or arrows. Drag to look, press Enter to inspect or slash to search.')
 on(canvas,'webglcontextlost',()=>api.fail('Graphics context lost'))
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(63,1,.05,210)
 const ray=new T.Raycaster(),pointer=new T.Vector2()
 let model,sections=[],page=0,ready=false,phase=0,frame,last=0,flight=0,time=0,slow=0
 let pixelRatio=Math.min(devicePixelRatio,1.65),yaw=0,pitch=0,drag,joystick,dx=0,dy=0,hover,effects=true
 let view='',selection,query=$('query').value,onlySaved=false,highlight
 const keys=new Set()
 function resize(){
  camera.aspect=innerWidth/innerHeight
  camera.fov=camera.aspect<.8?76:63
  camera.updateProjectionMatrix()
  renderer.setPixelRatio(Math.min(pixelRatio,Math.sqrt(2400000/(innerWidth*innerHeight))))
  renderer.setSize(innerWidth,innerHeight)
 }
 function stop(){
  keys.clear();drag=joystick=hover=highlight=null;dx=dy=0
  stick.firstElementChild.style.transform=''
 }
 function dispose(){
  ac.abort();cancelAnimationFrame(frame);stop()
  panel.close();content.replaceChildren();canvas.remove()
  stick.hidden=guide.hidden=true
  model?.dispose();renderer.dispose();renderer.forceContextLoss()
 }
 function focus(){canvas.focus({preventScroll:true})}
 function close(){panel.close();view='';selection=null;focus()}
 function show(name){
  stop();view=name;content.replaceChildren()
  if(!panel.open)panel.showModal()
  panel.scrollTop=0
 }
 function el(tag,text,parent=content){
  const node=document.createElement(tag)
  node.textContent=text;parent.append(node);return node
 }
 function button(title,click,parent){
  const b=el('button',title,parent);b.onclick=click;return b
 }
 function link(title,url,parent){
  const a=el('a',title,parent);a.href=url;a.target='_blank';a.rel='noopener';return a
 }
 function turn(){camera.rotation.set(pitch,yaw,0,'YXZ');camera.updateMatrixWorld()}
 function arrive(x=0,z=6.35,a=0){
  ready=true;flight=1;stop()
  $('arrival').hidden=true;stick.hidden=guide.hidden=false
  camera.position.set(x,1.65,z);yaw=a;pitch=z===6.35?.195:0;turn()
  if(!panel.open)focus()
 }
 let savedPage=0,savedCases=[]
 function syncSaved(){
  const items=books().filter(b=>b.source&&saved.has(b.repo))
  savedCases=[]
  for(let i=0;i<Math.max(1,items.length);i+=caseSize){
   const label='Saved'+(items.length>caseSize?' · '+(i/caseSize+1)+' / '+Math.ceil(items.length/caseSize):'')
   savedCases.push({saved:true,label,books:items.slice(i,i+caseSize)})
  }
  savedPage=Math.min(savedPage,savedCases.length-1)
 }
 function changeRoom(index){
  page=index
  model.update(sections.slice(page*bays.length,(page+1)*bays.length),savedCases[savedPage])
 }
 function jump(section,book){
  const i=section.saved?savedCases.indexOf(section):sections.indexOf(section)
  if(i<0)return
  if(section.saved){savedPage=i;changeRoom(page)}
  else if(page!==Math.floor(i/bays.length))changeRoom(Math.floor(i/bays.length))
  const [x,z,a]=section.saved?savedBay:bays[i%bays.length]
  const distance=Math.min(4.6,Math.max(3.65,2.7/camera.aspect))
  close();arrive(x+Math.sin(a)*distance,z+Math.cos(a)*distance,a)
  if(book){
   const {x:offset,y}=bookPosition(section.books.indexOf(book),section.books.length)
   yaw=a-Math.atan2(offset,distance-.46)
   pitch=Math.atan2(y-1.65,Math.hypot(distance-.46,offset))
   turn()
  }
 }
 function savedButtons(){
  for(const section of savedCases){
   button((savedCases.length===1?'Saved bookcase':section.label)+'  ('+section.books.length+')  ›',()=>jump(section))
  }
 }
 function directory(){
  show('directory')
  el('h2','Directory')
  el('p','Choose a shelf to walk straight to it.')
  if(!books().length)el('p',phase<2?'Preparing shelves…':'No subjects available.')
  sections.forEach((section,i)=>{
   if(i%bays.length===0)el('h3','Room '+(1+Math.floor(i/bays.length)))
   button(String(i+1).padStart(2,'0')+'   '+section.label+'   ›',()=>jump(section))
  })
  savedButtons()
  const links=books().filter(b=>!b.source)
  if(links.length){
   el('h3','Independent links')
   for(const book of links)button(book.code+' · '+book.title,()=>details(book))
  }
  el('p','Move with WASD, ↑ ↓ or the touch pad. Turn with ← → or drag. Select a book or aim at it and press Enter. Press / to search.')
  $('dismiss').focus()
 }
 function details(book){
  show('book');selection=book.id
  const image=el('img','')
  image.alt='';image.onerror=()=>{image.hidden=true};image.src=artURL(book.art)
  el('strong',[book.code,book.field,book.featured?'★ Featured':'',book.badge].filter(Boolean).join(' · '))
  el('h2',book.title);el('p',book.description)
  const save=button('',()=>{api.save(book.repo);syncSaved();changeRoom(page);sync()})
  function sync(){
   save.textContent=saved.has(book.repo)?'Remove bookmark':'Save subject'
   save.setAttribute('aria-pressed',saved.has(book.repo))
  }
  sync()
  link(book.source===book.url?'Open repository ↗':'Open subject ↗',book.url)
  el('p',book.url)
  if(book.source)link('Source ↗',book.source)
  $('dismiss').focus()
 }
 function results(){
  const list=$('matches')
  list.replaceChildren()
  const words=query.trim().split(/\s+/).map(norm)
  const matches=books().filter(b=>(!onlySaved||saved.has(b.repo))&&words.every(w=>
   norm([b.repo,b.code,b.title,b.description,b.field,b.topics].join(' ')).includes(w)))
  el('p',matches.length?matches.length+' subjects':onlySaved?'No matching saved subjects.':'No matching subjects.',list)
  let offset=0
  function more(){
   for(const b of matches.slice(offset,offset+24)){
    const row=el('div','',list)
    button(b.code+' · '+b.title,()=>details(b),row)
    if(b.source)button('Go to shelf',()=>jump((onlySaved?savedCases:sections).find(s=>s.books.includes(b)),b),row)
    link('Open ↗',b.url,row)
   }
   offset+=24
   if(matches.length>offset){
    const next=button('Load more',()=>{next.remove();more()},list)
   }
  }
  more()
 }
 function search(savedView=false){
  show('search');onlySaved=savedView
  el('h2',onlySaved?'Saved subjects':'Find a subject')
  if(onlySaved)savedButtons()
  const input=el('input','');input.type='search';input.placeholder='Title, course code or topic'
  input.setAttribute('aria-label','Search catalog')
  input.value=onlySaved?'':$('query').value
  query=input.value
  input.oninput=()=>{query=input.value;if(!onlySaved)$('query').value=query;results()}
  el('div','').id='matches';results();input.focus()
 }
 function refresh(){
  if(phase<2)return
  sections=sectionsFor(books());syncSaved()
  changeRoom(Math.min(page,Math.max(0,Math.ceil(sections.length/bays.length)-1)))
  if(view==='directory')directory()
  if(view==='search'){
   const value=query;search(onlySaved);$('contents').querySelector('input').value=query=value;results()
  }
  if(view==='book'){
   const b=books().find(b=>b.id===selection)
   if(b)details(b);else close()
  }
 }
 on($('dismiss'),'click',close)
 on(panel,'cancel',e=>{e.preventDefault();close()})
 on($('directory'),'click',directory)
 on($('find'),'click',()=>search())
 on($('marks'),'click',()=>search(true))
 on($('home'),'click',()=>{if(phase>=2)arrive();else $('skip').click()})
 function pick(x=innerWidth/2,y=innerHeight/2){
  pointer.set(x/innerWidth*2-1,1-y/innerHeight*2)
  ray.setFromCamera(pointer,camera)
  const hit=ray.intersectObjects(model.targets.filter(m=>m.visible),false)[0]
  if(!hit)return
  const data=hit.object.userData
  if(data.action==='book'){
   const {book}=data
   return {book,volume:data.volume||hit.object,title:book.code+' · '+book.title,select:()=>details(book)}
  }
  if(data.action==='shelf')return {title:data.section.label,select:()=>jump(data.section)}
  if(data.action==='plan'){
   const region=data.regions.find(r=>Math.abs(hit.uv.x*928-r.x)<132&&Math.abs((1-hit.uv.y)*736-r.y)<29)
   if(region?.section)return {title:region.section.label,select:()=>jump(region.section)}
  }
  if(data.action==='directory'||data.action==='plan')return {title:'Directory',select:directory}
 }
 on(window,'keydown',e=>{
  if(panel.open||e.metaKey||e.ctrlKey||e.altKey)return
  if(e.key==='/'){e.preventDefault();search();return}
  if(!ready||e.target!==canvas)return
  if(e.key==='Enter'){
   e.preventDefault()
   if(!e.repeat)pick()?.select()
   return
  }
  if(e.key==='Escape'){stop();$('mode').focus();return}
  keys.add(e.code)
  if(e.code.startsWith('Arrow'))e.preventDefault()
 })
 on(window,'keyup',e=>keys.delete(e.code))
 on(window,'blur',stop);on(canvas,'blur',stop)
 on(canvas,'pointerdown',e=>{
  if(!ready||drag||e.button!==0)return
  focus();canvas.setPointerCapture(e.pointerId)
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,length:0}
 })
 on(canvas,'pointermove',e=>{
  if(!ready)return
  hover=e.pointerType==='mouse'?[e.clientX,e.clientY]:null
  if(drag?.id!==e.pointerId)return
  const x=e.clientX-drag.x,y=e.clientY-drag.y
  drag.x=e.clientX;drag.y=e.clientY;drag.length+=Math.hypot(x,y)
  yaw-=x*.005;pitch=T.MathUtils.clamp(pitch-y*.004,-1.25,1.25);turn()
 })
 on(canvas,'pointerleave',()=>hover=null)
 on(canvas,'pointercancel',()=>drag=null)
 on(canvas,'pointerup',e=>{
  if(drag?.id!==e.pointerId)return
  if(drag.length<7)pick(e.clientX,e.clientY)?.select()
  drag=null
 })
 function pad(e){
  if(e.pointerId!==joystick)return
  const r=stick.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2
  const length=Math.max(33,Math.hypot(x,y))
  dx=x/length;dy=y/length
  stick.firstElementChild.style.transform='translate('+dx*33+'px,'+dy*33+'px)'
 }
 on(stick,'pointerdown',e=>{focus();joystick=e.pointerId;stick.setPointerCapture(joystick);pad(e)})
 on(stick,'pointermove',pad)
 on(stick,'lostpointercapture',()=>{joystick=null;dx=dy=0;stick.firstElementChild.style.transform=''})
 const pressed=(...codes)=>Number(codes.some(code=>keys.has(code)))
 function walk(dt){
  yaw+=dt*1.85*(pressed('ArrowLeft')-pressed('ArrowRight'))
  pitch=T.MathUtils.clamp(pitch+dt*(pressed('KeyR')-pressed('KeyF')),-1.25,1.25)
  const x=dx+pressed('KeyD')-pressed('KeyA'),z=dy+pressed('KeyS','ArrowDown')-pressed('KeyW','ArrowUp')
  const stride=dt*3.25/Math.max(1,Math.hypot(x,z)),p=camera.position
  const valid=(x,z)=>Math.abs(x)<4.52&&z>-6.97&&z<7.04&&Math.hypot(x,z+3)>1.8
  const nx=p.x+(x*Math.cos(yaw)+z*Math.sin(yaw))*stride,nz=p.z+(z*Math.cos(yaw)-x*Math.sin(yaw))*stride
  if(valid(nx,p.z))p.x=nx
  if(valid(p.x,nz))p.z=nz
  turn()
  const hit=hover&&!drag&&pick(...hover),aim=pick()
  highlight=hit?.volume
  canvas.style.cursor=drag?'grabbing':hit?'pointer':'grab'
  const text=hit?.title||(!hover&&aim?.book&&aim.title)|| (stick.offsetWidth?'Drag to look · Tap a book':'WASD to walk · Drag to look · Hover a spine')
  if(guide.textContent!==text)guide.textContent=text
 }
 function fly(){
  const t=flight*flight*(3-2*flight)
  const distance=Math.max(51,32/camera.aspect)
  const z=6.35+(distance-6.35)*(1-t)**1.5
  const u=T.MathUtils.smoothstep(z,14,distance)
  camera.position.set(-u*5,1.65+u*7.6,z)
  camera.lookAt(0,1.65+u*3.4+1.185*(1-T.MathUtils.smoothstep(z,6.35,13)),Math.min(z-6,10))
 }
 function draw(now){
  if(ac.signal.aborted||document.hidden)return
  try{
   const delta=last?(now-last)/1000:0,dt=Math.min(delta,.08);last=now
   if(!reduced.matches)time+=dt
   if(phase===0){
    fly();phase=1;$('stage').textContent='Exterior ready · Furnishing the hall…'
   }else if(phase===1){
    model.build();phase=1.5
    $('stage').textContent='Hall ready · Checking the catalog…'
   }else if(phase===1.5&&api.catalogReady()){
    phase=2;refresh()
    for(const button of $('hud').querySelectorAll('button'))button.disabled=false
    $('stage').textContent='Reading hall ready'
   }else if(phase===2&&!panel.open){
    if(!ready){
     flight+=dt/5.2
     if(api.skip()||reduced.matches||flight>=1)arrive()
     else fly()
    }else walk(dt)
    if(delta>.05&&++slow>=12&&pixelRatio>.75){
     effects=false;pixelRatio=Math.max(.75,pixelRatio*.8);resize();slow=0
    }else if(delta<.035)slow=Math.max(0,slow-1)
   }
   model.animate(time,camera,highlight,dt,effects&&!reduced.matches,reduced.matches)
   if(ready)model.nearby(camera,artURL)
   model.reflect(renderer,camera,effects&&camera.position.z<9,time)
   renderer.render(scene,camera)
   frame=requestAnimationFrame(draw)
  }catch(error){api.fail(error)}
 }
 on(window,'resize',resize)
 on(document,'visibilitychange',()=>{
  cancelAnimationFrame(frame);last=0;stop()
  if(!document.hidden)frame=requestAnimationFrame(draw)
 })
 try{resize();model=architecture(scene);frame=requestAnimationFrame(draw)}
 catch(error){dispose();throw error}
 return {dispose,refresh,selected:()=>selection}
}
