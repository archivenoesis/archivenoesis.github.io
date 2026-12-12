import * as T from './vendor/three.module.min.js'
import {architecture,bays,savedBay,caseSize,shelfLayout,bindingFor,drawFloorGuide} from './architecture.js'
import {skyClock} from './daylight.js'

const alphabet=new Intl.Collator('en',{numeric:true,sensitivity:'base'})
const byTitle=(a,b)=>alphabet.compare(a.title,b.title)||alphabet.compare(a.code,b.code)||a.id.localeCompare(b.id)
function bookcase(books,properties){
 return {...properties,books,layout:shelfLayout(books)}
}
function sectionsFor(books){
 const fields=new Map()
 for(const book of books){
  if(!book.source)continue
  if(!fields.has(book.field))fields.set(book.field,[])
  fields.get(book.field).push(book)
 }
 const sections=[]
 for(const field of [...fields.keys()].sort(alphabet.compare)){
  const items=fields.get(field).sort(byTitle)
  for(let i=0;i<items.length;i+=caseSize){
   const label=field+(items.length>caseSize?' · '+(i/caseSize+1):'')
   sections.push(bookcase(items.slice(i,i+caseSize),{number:sections.length+1,label}))
  }
 }
 return sections
}

export function enter(api){
 const {$,books,artURL,norm,saved}=api
 const ac=new AbortController()
 const on=(target,name,fn)=>target.addEventListener(name,fn,{signal:ac.signal})
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 const wideGuide=matchMedia('(min-width:740px) and (min-height:511px)')
 on(wideGuide,'change',()=>{
  for(const fold of content.querySelectorAll('.floor-guide'))fold.open=wideGuide.matches
 })
 const renderer=new T.WebGLRenderer({antialias:devicePixelRatio<1.6,alpha:false})
 const canvas=renderer.domElement, panel=$('panel'), content=$('contents'), stick=$('stick'), guide=$('guide')
 const world=$('world'),door=document.createElement('button')
 door.id='doors';door.hidden=true
 door.setAttribute('aria-label','Open the library doors')
 world.replaceChildren(canvas,door)
 canvas.tabIndex=0
 canvas.setAttribute('aria-label','Walk with WASD or arrows. Drag to look, press Enter to inspect or slash to search.')
 on(canvas,'webglcontextlost',()=>api.fail('Graphics context lost'))
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(63,1,.05,210)
 const frontElevation=.22
 const clock=skyClock(world,$('hud'),on,wake,reduced,camera,frontElevation)
 const ray=new T.Raycaster(),pointer=new T.Vector2()
 let model,sections=[],page=0,ready=false,phase=0,frame=0,last=0,flight=0,time=0,slow=0
 function wake(){
  if(!frame&&!panel.open&&!document.hidden&&!ac.signal.aborted)frame=requestAnimationFrame(draw)
 }
 function pause(){
  cancelAnimationFrame(frame);frame=last=0
 }
 const nativeRatio=Math.min(devicePixelRatio,1.65)
 let pixelRatio=nativeRatio,yaw=0,pitch=0,drag,joystick,dx=0,dy=0,hover,effects=true
 let activeUntil=0,fast=0,hoverGrace=0
 function interact(){activeUntil=performance.now()+4000;wake()}
 const exterior=$('outside')
 let orbiting=false,azimuth=0,elevation=frontElevation,zoom=1,returning=null,leaving=false
 const radius=()=>T.MathUtils.clamp(38/camera.aspect,62.5,69)
 const orbitLens=()=>Math.min(1,camera.aspect*Math.tan(T.MathUtils.degToRad(camera.fov/2))*radius()/42)
 // Widen the lens for portrait orbit rather than retreat through the satellites.
 function lens(blend){
  const fit=orbitLens()
  const value=1+(fit-1)*blend
  if(camera.zoom!==value){camera.zoom=value;camera.updateProjectionMatrix()}
 }
 const clampZoom=value=>T.MathUtils.clamp(value,.67,Math.min(1.34,76/radius()))
 let pinch=null,fade=0,destination=null
 const doorPoint=new T.Vector3(),doorCenter=new T.Vector3(0,2.8,10)
 const lastDoorEye=new T.Vector3()
 let resized=false
 function positionDoor(){
  // The portico hides the door from above and from either side.
  const front=Math.cos(azimuth)>.9&&elevation>-.17&&elevation<.78
  door.hidden=!front
  if(!front)return
  camera.updateMatrixWorld()
  doorPoint.copy(doorCenter).project(camera)
  const px=innerHeight*camera.zoom/(2*Math.tan(T.MathUtils.degToRad(camera.fov/2))*camera.position.distanceTo(doorCenter))
  door.style.left=(1+doorPoint.x)*50+'%'
  door.style.top=(1-doorPoint.y)*50+'%'
  door.style.width=Math.max(46,3.65*px)+'px'
  door.style.height=Math.max(46,5.65*px*Math.cos(elevation))+'px'
 }
 function orbitView(){
  lens(1)
  const distance=clampZoom(zoom)*radius(),r=distance*Math.cos(elevation)
  camera.position.set(r*Math.sin(azimuth),2+distance*Math.sin(elevation),r*Math.cos(azimuth))
  camera.lookAt(0,2,0)
 }
 function setExterior(value){
  orbiting=value
  lastDoorEye.setScalar(Infinity)
  $('hall').classList.toggle('orbiting',value)
  exterior.hidden=value
  door.hidden=true
  $('home').textContent=value?'Face doors':'Entrance'
  canvas.setAttribute('aria-label',value?'Drag or use arrows to orbit. Select the front doors to enter.':'Walk with WASD or arrows. Drag to look, press Enter to inspect or slash to search.')
  stick.hidden=value
 }
 function outsideView(){
  ready=true;leaving=false;returning=null;flight=0
  guide.hidden=false
  $('arrival').hidden=true
  setExterior(true);orbitControls(0);focus();interact()
 }
 function depart(){
  if(!ready||orbiting)return
  stop();focus();ready=false;leaving=true
  fade=reduced.matches?0:.24
  guide.hidden=stick.hidden=exterior.hidden=true
  azimuth=0;elevation=frontElevation;zoom=1;flight=1
  wake()
 }
 function faceFront(entering){
  if(!orbiting||!ready)return
  stop();focus();ready=false;guide.hidden=door.hidden=true
  const angle=Math.atan2(Math.sin(azimuth),Math.cos(azimuth))
  const duration=Math.min(1.3,Math.abs(angle)*.45+Math.abs(elevation-frontElevation)+Math.abs(1-zoom))
  returning={from:angle,elevation,zoom,t:0,duration,entering}
  wake()
  flight=0
  if(entering){
   $('arrival').hidden=reduced.matches
   $('skip').focus({preventScroll:true})
  }
 }
 function land(){
  const target=destination
  destination=null
  arrive()
  if(!target)return
  const group=(target.saved?savedCases:sections).find(s=>target.id?s.books.some(b=>b.id===target.id):s.label===target.label)
  if(group)jump(group,group.books.find(b=>b.id===target.book))
 }
 on(exterior,'click',depart)
 on(door,'click',()=>faceFront(true))
 on($('skip'),'click',land)
 let view='',selection,query=$('query').value,onlySaved=false,highlight
 const keys=new Set()
 function resize(){
  if(panel.open){resized=true;return}
  resized=false;lastDoorEye.setScalar(Infinity)
  camera.aspect=innerWidth/innerHeight
  camera.fov=camera.aspect<.8?76:63
  camera.updateProjectionMatrix()
  if(orbiting)lens(1)
  clock.resize(orbitLens())
  renderer.setPixelRatio(Math.min(pixelRatio,Math.sqrt(2400000/(innerWidth*innerHeight))))
  renderer.setSize(innerWidth,innerHeight)
  wake()
 }
 function stop(){
  clock.release()
  keys.clear();drag=pinch=joystick=hover=highlight=null;dx=dy=hoverGrace=0
  stick.firstElementChild.style.transform=''
 }
 function dispose(){
  exterior.hidden=true;$('hall').classList.remove('orbiting')
  ac.abort();pause();stop();clock.dispose()
  panel.close();content.replaceChildren();world.replaceChildren()
  stick.hidden=guide.hidden=true
  model?.dispose();renderer.dispose();renderer.forceContextLoss()
 }
 function focus(){canvas.focus({preventScroll:true})}
 function close(){
  panel.close();view='';selection=null
  if(resized)resize()
  focus();interact()
 }
 function show(name){
  pause();stop();view=name;content.replaceChildren()
  panel.dataset.view=name;$('back').hidden=true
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
  lens(0);interact()
  canvas.style.opacity=''
  ready=true;flight=1;stop();leaving=false;returning=null;setExterior(false)
  $('arrival').hidden=true;stick.hidden=guide.hidden=false
  camera.position.set(x,1.65,z);yaw=a;pitch=z===6.35?.195:0;turn()
  if(!panel.open)focus()
  wake()
 }
 let savedPage=0,savedCases=[]
 function syncSaved(){
  const items=books().filter(b=>b.source&&saved.has(b.repo)).sort(byTitle)
  savedCases=[]
  for(let i=0;i<Math.max(1,items.length);i+=caseSize){
   const label='Saved'+(items.length>caseSize?' · '+(i/caseSize+1)+' / '+Math.ceil(items.length/caseSize):'')
   savedCases.push(bookcase(items.slice(i,i+caseSize),{saved:true,label}))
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
  if(orbiting){
   destination={saved:section.saved,label:section.label,id:(book||section.books[0])?.id,book:book?.id}
   close();faceFront(false);return
  }
  if(section.saved){savedPage=i;changeRoom(page)}
  else if(page!==Math.floor(i/bays.length))changeRoom(Math.floor(i/bays.length))
  const [x,z,a]=section.saved?savedBay:bays[i%bays.length]
  close()
  const distance=Math.min(4.6,Math.max(section.books.length===1?4.55:3.65,2.7/camera.aspect))
  // A short case now starts on the left. Keep the first book in reach
  // for keyboard users, and use its exact resting slot for search jumps.
  const focusIndex=book?section.books.indexOf(book):section.books.length===1?0:-1
  const target=section.layout[focusIndex]
  const bias=target?.x??(camera.aspect<.8&&section.books.length<9?(section.layout.at(-1)?.x??0)/2:0)
  const px=x+Math.sin(a)*distance,pz=z+Math.cos(a)*distance
  const sx=T.MathUtils.clamp(px+Math.cos(a)*bias,-4.5,4.5)
  const sz=T.MathUtils.clamp(pz-Math.sin(a)*bias,-6.95,7)
  arrive(sx,sz,a)
  if(target){
   const offset=target.x-(sx-px)*Math.cos(a)+(sz-pz)*Math.sin(a)
   yaw=a-Math.atan2(offset,distance-.456)
   pitch=Math.atan2(target.y-1.65,Math.hypot(distance-.456,offset))
   turn()
  }
 }
 function node(parent,tag,cls,text=''){
  const item=el(tag,text,parent)
  item.className=cls;return item
 }
 function symbol(parent,key){
  const span=node(parent,'span','sigil')
  span.setAttribute('aria-hidden','true')
  span.innerHTML=icon(key,19)
  return span
 }
 function heading(title,subtitle,key){
  const header=node(content,'div','exlibris')
  symbol(header,key)
  const h=node(header,'h2','',title)
  h.id='panelTitle'
  node(header,'p','',subtitle)
 }
 function shelf(section,index,parent=content){
  const b=button('',()=>jump(section),parent)
  b.className='shelf'+(section.saved?' personal':'')
  if(section.saved)symbol(b,'mark')
  else node(b,'span','number',String(index+1).padStart(2,'0'))
  node(b,'span','shelf-name',section.saved&&savedCases.length===1?'Saved bookcase':section.label)
  const n=section.books.length
  node(b,'span','book-count',n+' '+(n===1?'book':'books'))
  node(b,'span','chevron','›').setAttribute('aria-hidden','true')
  return b
 }
 function savedButtons(){
  for(const section of savedCases)shelf(section)
 }
 function roomIndex(room,items){
  const group=node(content,'section','room-index')
  const list=node(group,'div','room-shelves')
  const name='Room '+String(room+1).padStart(2,'0')
  const title=el('h3',name,list)
  title.id='room-'+room
  group.setAttribute('aria-labelledby',title.id)
  const rows=items.map(item=>shelf(item,item.number-1,list))
  const personal=savedCases[savedPage]
  if(sections.length<=bays.length&&savedCases.length===1)rows[bays.length]=shelf(personal,null,list)
  const fold=node(group,'details','floor-guide')
  fold.open=wideGuide.matches
  node(fold,'summary','','Floor plan')
  const drawing=node(fold,'div','guide-drawing')
  const paper=node(drawing,'canvas','')
  paper.width=928;paper.height=736;paper.setAttribute('aria-hidden','true')
  const positions=drawFloorGuide(paper.getContext('2d'),items,personal)
  positions.forEach(({x,y,section},i)=>{
   if(!section)return
   const key=button('',()=>jump(section),drawing)
   key.className='map-key'+(section.saved?' personal':'')
   key.style.left=x/928*100+'%';key.style.top=y/736*100+'%'
   key.setAttribute('aria-label','Visit '+section.label)
   if(section.saved)symbol(key,'mark')
   else key.textContent=String(section.number).padStart(2,'0')
   const row=rows[i]
   if(!row)return
   for(const [a,b] of [[row,key],[key,row]]){
    a.onpointerenter=a.onfocus=()=>b.classList.add('lit')
    a.onpointerleave=a.onblur=()=>b.classList.remove('lit')
   }
  })
 }
 function directory(){
  show('directory')
  const crest=node(content,'div','directory-title')
  node(crest,'h2','','Directory').id='panelTitle'
  node(crest,'p','',orbiting?'Choose a shelf, then open the doors to visit it.':'Choose a shelf on the map or in the list.')
  if(!books().length)el('p','No subjects available.')
  for(let i=0;i<sections.length;i+=bays.length)roomIndex(i/bays.length,sections.slice(i,i+bays.length))
  if(!sections.length||sections.length>bays.length||savedCases.length>1)savedButtons()
  const links=books().filter(b=>!b.source).sort(byTitle)
  if(links.length){
   el('h3','Independent links')
   for(const book of links){
    const b=button('',()=>details(book))
    b.className='shelf';symbol(b,'book')
    node(b,'span','shelf-name',book.code+' · '+book.title)
    node(b,'span','chevron','›')
   }
  }
  const help=node(content,'details','instructions')
  node(help,'summary','','Library controls')
  node(help,'p','',orbiting?'Drag or use the arrow keys to orbit. Scroll or pinch to zoom. Choose Face doors to return to the front. Select the doors to enter.':'Walk with WASD, ↑ ↓ or the touch pad. Turn with ← → or drag. Select a book or aim at it and press Enter. Press / to search. Select the doors to go outside.')
  $('dismiss').focus({preventScroll:true})
 }
 function illustration(parent,book){
  const plate=node(parent,'span','plate')
  const image=new Image()
  image.alt='';image.loading='lazy'
  image.onerror=()=>{plate.replaceChildren();symbol(plate,'book')}
  image.src=artURL(book.art)
  plate.append(frameCover(image,book.art))
 }
 let previous=null
 on($('back'),'click',()=>{
  if(!previous)return
  const {from,value,offset,limit}=previous
  if(from==='directory')directory()
  else search(onlySaved,value,limit)
  panel.scrollTop=offset
 })
 function details(book){
  if(view!=='book')previous=['directory','search'].includes(view)?{from:view,value:query,offset:panel.scrollTop,limit:$('matches')?.querySelectorAll('.catalog-row').length}:null
  show('book');selection=book.id
  $('back').hidden=!previous
  const spread=node(content,'div','spread')
  const cover=node(spread,'div','folio')
  cover.style.setProperty('--leather',bindingFor(book).color)
  node(cover,'span','folio-code',book.code)
  illustration(cover,book)
  node(cover,'span','foil-star','✦')
  const info=node(spread,'div','bibliography')
  node(info,'div','category',book.field)
  node(info,'h2','',book.title).id='panelTitle'
  const meta=node(info,'div','volume-info')
  node(meta,'strong','',book.code)
  if(book.featured)node(meta,'span','','✦ Featured')
  if(book.badge)node(meta,'span','',book.badge)
  if(book.description)node(info,'p','synopsis',book.description)
  const actions=node(content,'div','book-actions')
  link(book.source===book.url?'Open repository ↗':'Open subject ↗',book.url,actions).className='primary-link'
  const save=button('',()=>{api.save(book.repo);syncSaved();changeRoom(page);sync()},actions)
  function sync(){
   save.replaceChildren();symbol(save,'mark')
   save.append(saved.has(book.repo)?'Remove bookmark':'Save subject')
   save.setAttribute('aria-pressed',saved.has(book.repo))
  }
  sync()
  const source=node(content,'div','provenance')
  node(source,'span','',book.url)
  if(book.source)link('Source ↗',book.source,source)
  $('dismiss').focus({preventScroll:true})
 }
 function results(limit=24){
  const list=$('matches')
  list.replaceChildren()
  const words=query.trim().split(/\s+/).map(norm)
  const matches=books().filter(b=>(!onlySaved||saved.has(b.repo))&&words.every(w=>
   norm([b.repo,b.code,b.title,b.description,b.field,b.topics].join(' ')).includes(w)))
  const status=node(list,'p','result-count',matches.length?matches.length+(matches.length===1?' subject':' subjects'):
   onlySaved&&!saved.size?'Save a subject to keep it here.':'No matches. Try a different title or course code.')
  status.setAttribute('role','status')
  let offset=0
  function more(size=24){
   for(const b of matches.slice(offset,offset+size)){
    const row=node(list,'div','catalog-row')
    const inspect=button('',()=>details(b),row)
    illustration(inspect,b)
    const title=node(inspect,'span','result-title')
    node(title,'span','category',b.code+' · '+b.field)
    node(title,'span','',b.title)
    if(b.source)button(orbiting?'Choose shelf':'Go to shelf',()=>jump((onlySaved?savedCases:sections).find(s=>s.books.includes(b)),b),row)
    link('Open ↗',b.url,row)
   }
   offset+=size
   if(matches.length>offset){
    const next=button('Load more',()=>{next.remove();more()},list)
    next.className='more-results'
   }
  }
  more(limit)
 }
 function search(savedView=false,value=savedView?'':$('query').value,limit=24){
  show('search');onlySaved=savedView
  heading(onlySaved?'Saved subjects':'Find a subject',onlySaved?'Your personal collection':'Search the entire library',onlySaved?'mark':'search')
  if(onlySaved)savedButtons()
  const field=node(content,'label','lookup')
  symbol(field,'search')
  const input=el('input','',field);input.type='search';input.placeholder='Title, course code or topic'
  input.setAttribute('aria-label','Search catalog')
  input.value=query=value
  input.oninput=()=>{query=input.value;if(!onlySaved)$('query').value=query;results()}
  el('div','').id='matches';results(limit);input.focus({preventScroll:true})
 }
 function refresh(){
  if(phase<2)return
  wake()
  sections=sectionsFor(books());syncSaved()
  changeRoom(Math.min(page,Math.max(0,Math.ceil(sections.length/bays.length)-1)))
  if(view==='directory')directory()
  if(view==='search')search(onlySaved,query)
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
 on($('home'),'click',()=>{
  if(!ready)return
  if(orbiting){destination=null;faceFront(false)}else arrive()
 })
 function pick(x=innerWidth/2,y=innerHeight/2,held){
  pointer.set(x/innerWidth*2-1,1-y/innerHeight*2)
  ray.setFromCamera(pointer,camera)
  const {origin,direction}=ray.ray
  const hit=model.hitTest(ray,held)
  if(direction.z>0){
   const t=(9.86-origin.z)/direction.z
   if(t>0&&(!hit||t<hit.distance)&&Math.abs(origin.x+t*direction.x)<1.78&&Math.abs(origin.y+t*direction.y-2.8)<2.8)
    return {title:'Go outside',select:depart}
  }
  if(!hit)return
  const data=hit.object.userData
  if(data.action==='search')return {title:'Subject index · Search the library',select:()=>search()}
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
  if(!ready||panel.open||e.metaKey||e.ctrlKey||e.altKey)return
  if(e.key==='/'){e.preventDefault();search();return}
  if(!ready||e.target!==canvas)return
  if(e.key==='Enter'){
   e.preventDefault()
   if(!e.repeat){if(orbiting){if(!door.hidden)door.click();else faceFront(false)}else pick()?.select()}
   return
  }
  if(e.key==='Escape'){stop();$('mode').querySelector(':checked').focus();return}
  keys.add(e.code)
  wake()
  if(e.code.startsWith('Arrow'))e.preventDefault()
 })
 on(window,'keyup',e=>keys.delete(e.code))
 on(window,'blur',stop);on(canvas,'blur',stop)
 on(reduced,'change',wake)
 for(const name of ['pointermove','pointerdown','pointerup','pointerleave','pointercancel','lostpointercapture','wheel']){
  on(world,name,interact)
  on(stick,name,interact)
 }
 on(canvas,'pointerleave',wake)
 on(world,'pointerdown',e=>{
  if(e.target===door)e.preventDefault() // Keep focus while the canvas captures this drag.
  if(ready&&orbiting&&drag&&!pinch&&e.pointerType==='touch'){
   canvas.setPointerCapture(e.pointerId)
   pinch={id:e.pointerId,x:e.clientX,y:e.clientY,zoom,distance:Math.hypot(e.clientX-drag.x,e.clientY-drag.y)}
   return
  }
  if(!ready||drag||e.button!==0)return
  focus();canvas.setPointerCapture(e.pointerId)
  drag={door:e.target===door,id:e.pointerId,x:e.clientX,y:e.clientY,length:0}
 })
 on(canvas,'pointermove',e=>{
  if(!ready)return
  hover=e.pointerType==='mouse'?[e.clientX,e.clientY]:null
  if(pinch&&drag){
   const point=pinch.id===e.pointerId?pinch:drag
   point.x=e.clientX;point.y=e.clientY
   zoom=clampZoom(pinch.zoom*pinch.distance/Math.max(1,Math.hypot(pinch.x-drag.x,pinch.y-drag.y)))
   return
  }
  if(drag?.id!==e.pointerId)return
  const x=e.clientX-drag.x,y=e.clientY-drag.y
  drag.x=e.clientX;drag.y=e.clientY;drag.length+=Math.hypot(x,y)
  if(orbiting){
   azimuth-=x*.007
   elevation=T.MathUtils.clamp(elevation+y*.005,-.42,1.12)
   return
  }
  yaw-=x*.005;pitch=T.MathUtils.clamp(pitch-y*.004,-1.25,1.25);turn()
 })
 on(canvas,'pointerleave',()=>hover=null)
 on(canvas,'pointercancel',()=>drag=pinch=null)
 on(canvas,'pointerup',e=>{
  if(pinch){drag=pinch=null;return}
  if(drag?.id!==e.pointerId)return
  if(drag.length<7){
   if(!orbiting)pick(e.clientX,e.clientY)?.select()
   else if(drag.door&&!door.hidden)door.click()
  }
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
 on(canvas,'wheel',e=>{
  if(!ready||!orbiting||panel.open)return
  e.preventDefault()
  zoom=clampZoom(zoom*Math.exp(e.deltaY*.001))
 },{passive:false})
 const coarse=matchMedia('(pointer: coarse)')
 function orbitControls(dt){
  azimuth+=dt*(pressed('ArrowRight','KeyD')-pressed('ArrowLeft','KeyA'))
  elevation=T.MathUtils.clamp(elevation+dt*(pressed('ArrowUp','KeyW')-pressed('ArrowDown','KeyS')),-.42,1.12)
  zoom=clampZoom(zoom+dt*(pressed('Minus')-pressed('Equal')))
  orbitView()
  if(!lastDoorEye.equals(camera.position)){
   lastDoorEye.copy(camera.position);positionDoor()
  }
  canvas.style.cursor=drag?'grabbing':'grab'
  const touch=coarse.matches
  const action=door.hidden?'Face the doors to enter':(touch?'Tap':'Click')+' the doors to enter'
  const text=action+' · '+(destination?destination.label:(touch?'Drag to orbit · Pinch to zoom':'Drag to orbit · Scroll to zoom')+' · Drag the sun or moon to change time')
  if(guide.textContent!==text)guide.textContent=text
 }
 function walk(dt){
  yaw+=dt*1.85*(pressed('ArrowLeft')-pressed('ArrowRight'))
  pitch=T.MathUtils.clamp(pitch+dt*(pressed('KeyR')-pressed('KeyF')),-1.25,1.25)
  const x=dx+pressed('KeyD')-pressed('KeyA'),z=dy+pressed('KeyS','ArrowDown')-pressed('KeyW','ArrowUp')
  const stride=dt*3.25/Math.max(1,Math.hypot(x,z)),p=camera.position
  const valid=(x,z)=>Math.abs(x)<4.52&&z>-6.97&&z<7.04&&Math.hypot(x,z+3)>1.8
  const nx=p.x+(x*Math.cos(yaw)+z*Math.sin(yaw))*stride,nz=p.z+(z*Math.cos(yaw)-x*Math.sin(yaw))*stride
  if(nz>=7.04&&Math.abs(nx)<1.45&&Math.cos(yaw)<-.5)return depart()
  if(valid(nx,p.z))p.x=nx
  if(valid(p.x,nz))p.z=nz
  turn()
  const hit=hover&&!drag&&pick(...hover,highlight??null),aim=!hover&&pick()
  // Bridge a short gap when crossing from a spine to its extended cover.
  // A different target, a drag or leaving the canvas always takes effect now.
  if(hit?.volume)hoverGrace=.115
  else hoverGrace=Math.max(0,hoverGrace-dt)
  if(hit||!hover||drag||!hoverGrace||reduced.matches)highlight=hit?.volume
  canvas.style.cursor=drag?'grabbing':hit?'pointer':'grab'
  if(highlight&&!hit)return
  const text=hit?.title||(!hover&&aim?.book&&aim.title)|| (coarse.matches?'Drag to look · Tap a book':'WASD to walk · Drag to look · Hover a spine')
  if(guide.textContent!==text)guide.textContent=text
 }
 function fly(){
  const t=flight*flight*(3-2*flight)
  const distance=radius()*Math.cos(frontElevation)
  const z=6.35+(distance-6.35)*(1-t)**1.5
  const u=T.MathUtils.smoothstep(z,14,distance)
  lens(u)
  camera.position.set(0,1.65+u*(.35+radius()*Math.sin(frontElevation)),z)
  camera.lookAt(0,1.65+u*.35+1.185*(1-T.MathUtils.smoothstep(z,6.35,13)),Math.min(z-6,10)*(1-u))
 }
 function progress(n,label){
  $('progress').value=n;$('stage').textContent=label
 }
 function draw(now){
  frame=0
  if(ac.signal.aborted||document.hidden||panel.open)return
  try{
   if(!ready||keys.size||joystick!=null||drag)activeUntil=now+4000
   const idle=now>activeUntil&&!reduced.matches
   if(idle&&last&&now-last<31){wake();return}
   const delta=last?(now-last)/1000:0,dt=Math.min(delta,.08);last=now
   if(!reduced.matches)time+=dt
   const before=phase
   if(phase===0){
    fly();renderer.compile(scene,camera)
    phase=1;progress(1,'Raising the reading hall…')
   }else if(phase===1){
    model.build();phase=1.5
    progress(2,'Checking the catalog…')
   }else if(phase===1.5&&api.catalogReady()){
    phase=2;refresh();progress(3,'Binding the books…')
    const warm=model.nearby(camera,artURL,true)
    // Queue shaders together while nearby artwork decodes. No polling
    // tasks survive a switch back to Lite during loading.
    model.prepare(camera)
    Promise.race([warm,new Promise(resolve=>setTimeout(resolve,4500))]).then(()=>{
     if(ac.signal.aborted)return
     progress(4,'Preparing light and reflections…')
     phase=2.5
     wake()
    }).catch(api.fail)
   }else if(phase===2.5){
    model.warmEntry(camera)
    phase=3;progress(5,'Reading hall ready')
   }else if(phase===3){
    phase=4;api.loaded();outsideView();$('loading').hidden=true
   }else if(phase===4&&!panel.open){
    if(leaving&&fade>0){
     fade=Math.max(0,fade-dt)
     canvas.style.opacity=fade/.24
    }else if(leaving){
     flight=Math.max(0,flight-dt/2.8)
     canvas.style.opacity=Math.min(1,(1-flight)*8)
     if(reduced.matches||!flight){
      canvas.style.opacity=''
      outsideView()
     }else fly()
    }else if(returning){
     returning.t+=reduced.matches||returning.duration<.04?1:dt/returning.duration
     const f=1-T.MathUtils.smoothstep(returning.t,0,1)
     azimuth=returning.from*f;elevation=frontElevation+(returning.elevation-frontElevation)*f;zoom=1+(returning.zoom-1)*f
     orbitView()
     if(!f){
      if(!returning.entering)outsideView()
      else if(reduced.matches)land()
      else{returning=null;orbiting=false;$('hall').classList.remove('orbiting')}
     }
    }else if(!ready){
     flight+=dt/5.2
     if(reduced.matches||flight>=1)land()
     else fly()
    }else if(orbiting)orbitControls(dt)
    else walk(dt)
    // Ignore loading stalls and intentional idle pacing. Require several
    // seconds of headroom before restoring a quality level.
    if(!idle&&delta>0&&delta<.25){
     slow=delta>.043?slow+1:Math.max(0,slow-1)
     fast=delta<.021?fast+1:Math.max(0,fast-4)
     if(slow>=12){
      if(pixelRatio>.76){pixelRatio=Math.max(.75,pixelRatio*.8);resize()}
      else effects=false
      slow=fast=0
     }else if(fast>=240){
      if(!effects)effects=true
      else if(pixelRatio<nativeRatio){pixelRatio=Math.min(nativeRatio,pixelRatio*1.15);resize()}
      fast=0
     }
    }
   }
   if(phase===2||phase===1.5&&before===phase){
    // The loading overlay already has a rendered backdrop.
    last=0
    if(phase===1.5)wake()
    return
   }
   if($('home').disabled===ready){
    for(const button of $('hud').querySelectorAll('button'))button.disabled=!ready
    if(ready&&orbiting)clock.resize(orbitLens())
   }
   model.animate(time,camera,highlight,dt,effects&&!reduced.matches,reduced.matches,orbiting,clock.sample(now,ready,orbiting))
   if(ready&&!orbiting)model.nearby(camera,artURL)
   model.reflect(renderer,camera,effects&&!orbiting&&camera.position.z<9,time)
   model.render(camera)
   if(!ready||!reduced.matches||keys.size||joystick!=null)wake()
   else last=0
  }catch(error){api.fail(error)}
 }
 on(window,'resize',resize)
 on(document,'visibilitychange',()=>{
  pause();stop();wake()
 })
 try{resize();model=architecture(scene,renderer,wake)}
 catch(error){dispose();throw error}
 return {dispose,refresh,selected:()=>selection}
}
