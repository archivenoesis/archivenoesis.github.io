import * as T from './vendor/three.module.min.js'
import {architecture,caseSize,shelfLayout,bindingFor,drawFloorGuide} from './architecture.js'
import {bays,savedBay,levels,floorStart,caseFace,landing,eye,levelAt,walkHeight} from './levels.js'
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
 const sections=[],capacity=caseSize*2
 function pair(label,items){
  const bay=bays[sections.length%bays.length]
  sections.push({label,books:items,number:sections.length+1,stair:!!bay[4],
   sides:[0,1].map(i=>bookcase(items.slice(i*caseSize,(i+1)*caseSize)))})
 }
 for(const field of [...fields.keys()].sort(alphabet.compare)){
  const items=fields.get(field).sort(byTitle)
  for(let i=0;i<items.length;i+=capacity){
   const label=field+(items.length>capacity?' · '+(i/capacity+1):'')
   pair(label,items.slice(i,i+capacity))
  }
 }
 // Retain the named disciplines in the directory even when no repository
 // is assigned. Independent links are still listed and opened separately.
 const names=new Set([...books.map(b=>b.field),...assets.map(a=>a.field)])
 for(const name of [...names].sort(alphabet.compare)){
  if(name&&name!=='Original collection'&&!fields.has(name))pair(name,[])
 }
 while(!sections.length||sections.length%bays.length)pair('Unassigned',[])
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
 const floorButton=document.createElement('button')
 floorButton.id='floor-jump';floorButton.hidden=true
 $('hall').append(floorButton)
 on(floorButton,'click',()=>directory())
 // Only a direct tap requests fullscreen. Phones without orientation lock
 // can still rotate normally, and Lite never inherits the hall's lock.
 const hall=$('hall'),expand=document.createElement('button')
 expand.id='expand-hall';expand.hidden=true
 if(document.fullscreenEnabled&&hall.requestFullscreen){
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg')
  const corners=document.createElementNS(svg.namespaceURI,'path')
  svg.setAttribute('viewBox','0 0 24 24')
  svg.setAttribute('aria-hidden','true')
  svg.append(corners);expand.append(svg)
  hall.append(expand)
  function syncScreen(){
   const full=document.fullscreenElement===hall
   corners.setAttribute('d',full?'M3 9H9V3M15 3V9H21M21 15H15V21M9 21V15H3':'M9 3H3V9M21 9V3H15M15 21H21V15M3 15V21H9')
   expand.setAttribute('aria-label',full?'Exit full screen':'Full screen, landscape if available')
  }
  syncScreen()
  on(document,'fullscreenchange',()=>{syncScreen();resize()})
  on(expand,'click',async()=>{
   try{
    if(document.fullscreenElement===hall)return await document.exitFullscreen()
    await hall.requestFullscreen()
    if(!ac.signal.aborted&&document.fullscreenElement===hall)await screen.orientation?.lock?.('landscape')
   }catch{
    // Embedded browsers may allow fullscreen but decline rotation.
    if(!ac.signal.aborted)syncScreen()
   }
  })
 }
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
  // Ease around the deeper galleries while retaining the entrance framing.
  const rear=(1-Math.cos(azimuth))*.5
  const distance=clampZoom(zoom)*(radius()+13*rear),r=distance*Math.cos(elevation)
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
 }
 function land(){
  const target=destination
  destination=null
  arrive()
  if(!target)return
  if(target.floor!=null)return visit(target.floor,target.room)
  const group=(target.saved?savedCases:sections).find(s=>target.id?s.books.some(b=>b.id===target.id):s.number===target.number)
  if(group)jump(group,group.books.find(b=>b.id===target.book),target.side)
 }
 on(exterior,'click',depart)
 on(door,'click',()=>faceFront(true))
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
  if(document.fullscreenElement===hall)document.exitFullscreen().catch(()=>{})
  expand.remove()
  floorButton.remove()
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
 function arrive(x=0,z=6.35,a=0,height=0){
  lens(0);interact()
  canvas.style.opacity=''
  ready=true;flight=1;stop();leaving=false;returning=null;setExterior(false)
  stick.hidden=false;guide.hidden=true
  camera.position.set(x,eye+height,z);yaw=a;pitch=!height&&z===6.35?.195:0;turn()
  if(!panel.open)focus()
  wake()
 }
 let savedPage=0,savedCases=[],directoryFloor=0,directoryRoom=0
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
 function visit(floor,room){
  if(orbiting){
   destination={floor,room}
   close();faceFront(false);return
  }
  changeRoom(Math.min(room,sections.length/bays.length-1))
  close();arrive(...landing(floor))
 }
 function jump(section,book,side=0){
  const i=section.saved?savedCases.indexOf(section):sections.indexOf(section)
  if(i<0)return
  if(orbiting){
   destination={saved:section.saved,number:section.number,side,id:(book||section.books[0])?.id,book:book?.id}
   close();faceFront(false);return
  }
  if(section.saved){savedPage=i;changeRoom(page)}
  else if(page!==Math.floor(i/bays.length))changeRoom(Math.floor(i/bays.length))
  if(book&&!section.saved)side=Number(section.books.indexOf(book)>=caseSize)
  const face=section.saved?section:section.sides[side]
  const {x,z,angle:a,y:height,distance}=caseFace(section.saved?savedBay:bays[i%bays.length],side)
  close()
  const index=book?face.books.indexOf(book):face.books.length===1?0:-1
  const target=face.layout[index]
  // Keep both feet in the aisle. Rotate towards a selected volume, even
  // at the far end of the row or when entering on a narrow screen.
  const bias=target?.x??(camera.aspect<.85&&face.books.length?(face.layout[0].x+face.layout[Math.min(8,face.books.length-1)].x)/2:0)
  const shift=target&&camera.aspect>=.85?bias*.22:bias
  arrive(x+Math.sin(a)*distance+Math.cos(a)*shift,z+Math.cos(a)*distance-Math.sin(a)*shift,a,height)
  if(target){
   const offset=target.x-shift
   yaw=a-Math.atan2(offset,distance-.456)
   pitch=Math.atan2(target.y-eye,Math.hypot(distance-.456,offset))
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
  const row=section.saved?parent:node(parent,'div','pair')
  const b=button('',()=>jump(section),row)
  b.className='shelf'+(section.saved?' personal':!section.books.length?' vacant':'')
  if(section.saved)symbol(b,'mark')
  else node(b,'span','number',String(index+1).padStart(2,'0'))
  const name=node(b,'span','shelf-name',section.saved&&savedCases.length===1?'Saved bookcase':section.label)
  if(section.stair)node(name,'span','location','Under the stairs')
  const n=section.books.length
  node(b,'span','book-count',n?n+' '+(n===1?'book':'books'):'Empty')
  node(b,'span','chevron','›').setAttribute('aria-hidden','true')
  if(!section.saved){
   const location=section.stair?' · Under the stairs':''
   b.setAttribute('aria-label',section.label+location+' · '+(n?n+' books':'Empty')+' · Side A')
   const reverse=button('B',()=>jump(section,null,1),row)
   reverse.className='reverse'+(n>caseSize?' filled':'')
   const hint=section.label+location+' · Side B · '+(n>caseSize?(n-caseSize)+' books':'Empty')
   reverse.title=hint;reverse.setAttribute('aria-label',hint)
  }
  return b
 }
 function savedButtons(){
  for(const section of savedCases)shelf(section)
 }
 function roomIndex(room,floor,items){
  const group=node(content,'section','room-index')
  const list=node(group,'div','room-shelves')
  const name='Floor '+(floor+1)
  const title=el('h3',name,list)
  title.id='floor-title'
  group.setAttribute('aria-labelledby',title.id)
  const rows=items.map(item=>shelf(item,item.number-1,list))
  const personal=floor===0?savedCases[savedPage]:null
  if(personal&&savedCases.length===1)rows.push(shelf(personal,null,list))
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
   key.className='map-key'+(section.saved?' personal':!section.books.length?' vacant':'')+(section.stair?' stair':'')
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
 function directory(floor=orbiting?0:levelAt(camera.position.y),room=page){
  directoryFloor=floor
  directoryRoom=room=Math.min(room,sections.length/bays.length-1)
  show('directory')
  const crest=node(content,'div','directory-title')
  node(crest,'h2','','Directory').id='panelTitle'
  node(crest,'p','',orbiting?'Choose a shelf or floor, then open the doors.':'Select a shelf for side A or choose B for the reverse.')
  const nav=node(content,'div','floor-nav')
  if(sections.length>bays.length){
   const select=node(nav,'select','')
   select.setAttribute('aria-label','Room')
   for(let i=0;i<sections.length/bays.length;i++)el('option','Room '+(i+1),select)
   select.selectedIndex=room
   select.onchange=()=>directory(floor,select.selectedIndex)
  }
  for(let i=0;i<levels;i++){
   const tab=button('Floor '+(i+1),()=>{
    directory(i,room);content.querySelector('[aria-pressed=true]').focus()
   },nav)
   tab.setAttribute('aria-pressed',i===floor)
  }
  const go=button('Visit floor '+(floor+1)+'  ›',()=>visit(floor,room),nav)
  go.className='visit'
  const offset=room*bays.length
  roomIndex(room,floor,sections.slice(offset+floorStart[floor],offset+floorStart[floor+1]))
  if(floor||savedCases.length>1)savedButtons()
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
  if(from==='directory')directory(directoryFloor,directoryRoom)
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
  if(view==='directory')directory(directoryFloor,directoryRoom)
  if(view==='search')search(onlySaved,query)
  if(view==='book'){
   const b=books().find(b=>b.id===selection)
   if(b)details(b);else close()
  }
 }
 on($('dismiss'),'click',close)
 on(panel,'cancel',e=>{e.preventDefault();close()})
 on($('directory'),'click',()=>directory())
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
  if(direction.z>0&&origin.y<eye+.1){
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
  if(data.action==='shelf')return {title:data.section.label+(data.section.saved?'':data.side?' · B':' · A'),select:()=>jump(data.section,null,data.side)}
  if(data.action==='plan'){
   const region=data.regions.find(r=>Math.abs(hit.uv.x*928-r.x)<r.width/2&&Math.abs((1-hit.uv.y)*736-r.y)<29)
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
  const radius=(r.width-stick.firstElementChild.offsetWidth)/2-2
  const length=Math.max(radius,Math.hypot(x,y))
  dx=x/length;dy=y/length
  stick.firstElementChild.style.transform='translate('+dx*radius+'px,'+dy*radius+'px)'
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
 function orbitControls(dt){
  azimuth+=dt*(pressed('ArrowRight','KeyD')-pressed('ArrowLeft','KeyA'))
  elevation=T.MathUtils.clamp(elevation+dt*(pressed('ArrowUp','KeyW')-pressed('ArrowDown','KeyS')),-.42,1.12)
  zoom=clampZoom(zoom+dt*(pressed('Minus')-pressed('Equal')))
  orbitView()
  if(!lastDoorEye.equals(camera.position)){
   lastDoorEye.copy(camera.position);positionDoor()
  }
  canvas.style.cursor=drag?'grabbing':'grab'
 }
 function walk(dt){
  yaw+=dt*1.85*(pressed('ArrowLeft')-pressed('ArrowRight'))
  pitch=T.MathUtils.clamp(pitch+dt*(pressed('KeyR')-pressed('KeyF')),-1.25,1.25)
  const x=dx+pressed('KeyD')-pressed('KeyA'),z=dy+pressed('KeyS','ArrowDown')-pressed('KeyW','ArrowUp')
  const stride=dt*3.25/Math.max(1,Math.hypot(x,z)),p=camera.position
  const nx=p.x+(x*Math.cos(yaw)+z*Math.sin(yaw))*stride,nz=p.z+(z*Math.cos(yaw)-x*Math.sin(yaw))*stride
  if(p.y===eye&&nz>=7.69&&Math.abs(nx)<1.45&&Math.cos(yaw)<-.5)return depart()
  if(nx!==p.x){
   const h=walkHeight(nx,p.z,p.y)
   if(h!=null){p.x=nx;p.y=h}
  }
  if(nz!==p.z){
   const h=walkHeight(p.x,nz,p.y)
   if(h!=null){p.z=nz;p.y=h}
  }
  turn()
  const hit=hover&&!drag&&pick(...hover,highlight??null),aim=!hover&&pick()
  // Bridge a short gap when crossing from a spine to its extended cover.
  // A different target, a drag or leaving the canvas always takes effect now.
  if(hit?.volume)hoverGrace=.115
  else hoverGrace=Math.max(0,hoverGrace-dt)
  if(hit||!hover||drag||!hoverGrace||reduced.matches)highlight=hit?.volume
  canvas.style.cursor=drag?'grabbing':hit?'pointer':'grab'
  if(highlight&&!hit)return
  const text=hit?.title||(aim?.book&&aim.title)||''
  if(guide.hidden!==!text)guide.hidden=!text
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
   floorButton.hidden=!ready||orbiting
   if(expand.hidden===ready)expand.hidden=!ready
   if(!floorButton.hidden){
    const label='Floor '+(levelAt(camera.position.y)+1)+'  ▾'
    if(floorButton.textContent!==label){
     floorButton.textContent=label
     floorButton.setAttribute('aria-label','Floor '+(levelAt(camera.position.y)+1)+', open directory')
    }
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
