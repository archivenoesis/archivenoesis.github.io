import {bays,floorStart} from './levels.js'
import {capacity,caseSize,maxShelf,perTier,planShelves,reserveShelf,shelfProblem,tierFor} from './shelves.js'

const $=id=>document.getElementById(id)
let rows=defaults,entries=[],sha='',csrf='',current,art,changed=false,pending=false,demo=false,upload=null,busy=false
const keys=['code','field','title','description','url','order','badge','featured','hidden']
const base={code:'',title:'',field:'General Education',description:'',url:'',order:500,badge:'',featured:false,hidden:false,art:'library'}
function notice(s,bad=false){$('info').textContent=s;$('info').classList.toggle('error',bad)}
function error(e){notice(e.message,true);$('info').scrollIntoView({block:'nearest'})}
async function api(path,body){
 const headers={'X-CSRF':csrf}
 const init={headers,cache:'no-store'}
 if(body!==undefined){
  init.method='POST'
  headers['Content-Type']=body instanceof Blob?'image/webp':'application/json'
  init.body=body instanceof Blob?body:JSON.stringify(body)
 }
 const res=await fetch('/api/'+path,init)
 if(res.status===204)return
 if(!res.headers.get('content-type')?.includes('application/json'))throw Error('No owner service here.')
 const data=await res.json()
 if(!res.ok)throw Error(data.error||'Request failed.')
 return data
}
function subjects(){return mergeCatalog(rows,entries)}
function newButton(text,click){
 const btn=document.createElement('button');btn.type='button';btn.textContent=text;btn.onclick=click;return btn
}
function list(){
 const all=subjects(),q=$('find').value.toLowerCase()
 $('num').textContent=all.length
 $('subjects').replaceChildren()
 for(const e of all){
  if(![e.title,e.code,e.repo,e.field].join(' ').toLowerCase().includes(q))continue
  const btn=newButton(e.title,()=>select(e))
  btn.setAttribute('aria-current',current?.id===e.id)
  const sub=document.createElement('span')
  sub.textContent=[e.code,e.field,e.hidden?'Hidden':e.featured?'Featured':'',e.source?'GitHub':'Link'].filter(Boolean).join(' · ')
  btn.append(sub);$('subjects').append(btn)
 }
 if(!$('subjects').childElementCount)$('subjects').textContent='No matching subjects.'
 $('publish').disabled=!pending||changed||busy
}
function categoryMode(create){
 $('field').hidden=create
 $('categoryName').hidden=$('categoryHelp').hidden=!create
 $('categoryName').required=create
 $('categoryLabel').htmlFor=create?'categoryName':'field'
 $('categoryLabel').textContent=create?'New category name':'Category'
 $('newCategory').textContent=create?'Choose existing':'+ New category'
}
function category(){
 if(!$('field').hidden)return $('field').value
 const name=$('categoryName').value.trim().replace(/\s+/g,' ')
 return Array.from($('field').options).find(o=>o.value.toLowerCase()===name.toLowerCase())?.value||name
}
$('newCategory').onclick=()=>{
 categoryMode(!$('field').hidden)
 $($('categoryLabel').htmlFor).focus()
 previewLocation();dirty()
}
const caseNumber=n=>String(n).padStart(2,'0')
function locationName(number){
 const index=(number-1)%bays.length
 return 'Room '+Math.ceil(number/bays.length)+' · Floor '+floorStart.findIndex(start=>start>index)
}
const reserved=new Map()
let otherBooks=[]
function locationControls(data){
 const all=subjects()
 const names=new Set([...assets.map(a=>a.field).filter(s=>s!=='Original collection'),...Object.values(fields),
  ...rows.map(row=>row[3]),...all.map(e=>e.field),data.field])
 $('field').replaceChildren(...[...names].sort((a,b)=>a.localeCompare(b)).map(s=>new Option(s,s)))
 $('categoryName').value=''
 categoryMode(false)
 $('shelf').setCustomValidity('')
 $('shelfControl').hidden=!data.source
 if(!data.source)return
 otherBooks=all.filter(e=>e.id!==data.id)
 reserved.clear()
 for(const e of entries)if(e.id!==data.id)reserveShelf(reserved,e)
}
function shelfOptions(sections,number,field){
 const shelf=$('shelf')
 const count=Math.min(maxShelf,Math.max(sections.length,Math.ceil(number/bays.length)*bays.length))
 const rebuild=shelf.options.length!==count+1
 if(rebuild)shelf.replaceChildren(new Option('Automatic',''))
 let group
 for(let n=1;n<=count;n++){
  const index=(n-1)%bays.length
  if(rebuild&&floorStart.includes(index)){
   group=document.createElement('optgroup')
   group.label=locationName(n)
   shelf.append(group)
  }
  const [x,,,,stair]=bays[index]
  const place=(x<0?'Left':'Right')+(stair?' under stairs':' wing')
  const taken=reserved.get(n)
  const label=taken?taken.field+' (reserved)':sections[n-1]?.label||'Unassigned'
  const option=rebuild?new Option('',n):shelf.options[n]
  const text=caseNumber(n)+' · '+place+' · '+label
  if(option.text!==text)option.text=text
  option.disabled=!!taken&&(taken.field!==field||taken.books.length>=capacity)
  if(rebuild)group.append(option)
 }
 shelf.value=number||''
}
function previewLocation(number=Number($('shelf').value)){
 if(!current.source){
  $('shelfHint').textContent='Independent links appear in the directory and search. Only GitHub subjects have a 3D bookshelf.'
  return
 }
 const field=category(),shelf=$('shelf')
 const book={...current,field,shelf:number||undefined,hidden:$('hidden').checked,title:$('title').value.trim(),code:$('code').value.trim()}
 const problem=shelfProblem(reserved,book)
 shelf.setCustomValidity(problem||'')
 const sections=planShelves([...otherBooks,book],assets)
 shelfOptions(sections,number,field)
 const placement=$('placement')
 $('shelfHint').textContent=book.shelf
  ?'Books on Automatic in this category can share this case. Other categories move to available cases.'
  :'Full mode groups books by category and sorts them by title. Choose a case to keep this book there.'
 if(book.hidden){placement.textContent='Hidden from the library';return}
 if(!field){placement.textContent='Enter a category to preview the location.';return}
 if(problem){placement.textContent=problem+' Choose another case or Automatic.';return}
 const section=sections.find(s=>s.books.includes(book))
 const index=section.books.indexOf(book)
 const side=index<caseSize?'A':'B'
 const slot=index%caseSize
 const count=side==='A'?Math.min(caseSize,section.books.length):section.books.length-caseSize
 const tier=['Bottom','Middle','Top'][tierFor(slot,count)]
 placement.textContent=locationName(section.number)+' · Case '+caseNumber(section.number)+side+' · '+tier+' row · Book '+(slot%perTier+1)
}
function release(){if(upload)URL.revokeObjectURL(upload.url);upload=null}
function select(e,force=false){
 if(busy||(!force&&changed&&!confirm('Discard unapplied changes?')))return
 release();current=e;changed=false
 $('editor').hidden=$('preview').hidden=!e
 if(!e){list();return}
 const data={...base,...e};art=data.art
 locationControls(data)
 for(const k of keys)$(k)[$(k).type==='checkbox'?'checked':'value']=data[k]
 $('editing').textContent=e.source?'Edit subject':'External link'
 $('reset').textContent=e.source?'Reset to GitHub':'Remove link'
 $('origin').textContent=e.source?'Repository · '+e.repo:'Independent resource · HTTPS only'
 list();preview();previewLocation(data.shelf||0)
 if(!force&&innerWidth<701)$('editor').scrollIntoView()
}
function preview(){
 $('picture').src=upload?.url||artURL(art)
 $('previewArt').classList.toggle('celestial',!upload&&plainCovers.has(art))
 $('previewArt').parentElement.style.setProperty('--bg','#'+(current?.colors||'e9efff').split(' ')[0])
 $('pCode').textContent=$('code').value||'CODE'
 $('pTitle').textContent=$('title').value||'Untitled subject'
 $('pDesc').textContent=$('description').value
 $('pBadge').textContent=[$('hidden').checked?'Hidden':'',$('featured').checked?'★ Featured':'',$('badge').value].filter(Boolean).join(' · ')
 const url=safeLink($('url').value)
 $('test').hidden=!url
 if(url)$('test').href=url
}
function dirty(){changed=true;$('publish').disabled=true;preview()}
$('editor').oninput=e=>{
 if(['field','categoryName','title','code','hidden','shelf'].includes(e.target.id))previewLocation()
 if(e.target.id!=='upload')dirty()
}
$('add').onclick=()=>select({...base,id:'link:'+crypto.randomUUID()})
$('find').oninput=list
$('cancel').onclick=()=>select(subjects().find(e=>e.id===current.id)||subjects()[0],true)
$('reset').onclick=()=>{
 if(!confirm(current.source?'Remove all overrides for this subject from the draft?':'Remove this link from the draft?'))return
 entries=entries.filter(e=>e.id!==current.id);pending=true
 select(subjects().find(e=>e.id===current.id)||subjects()[0],true)
 notice(demo?'Draft updated. Save locally to preview it.':'Draft updated. Publish changes to update the library.')
}
function coverList(){
 const q=slug($('searchArt').value)
 $('choices').replaceChildren()
 for(const a of assets){
  if(!slug([a.field,...a.words].join(' ')).includes(q))continue
  const b=newButton(a.id,()=>{release();art=a.id;dirty();$('modal').close()})
  const img=new Image();img.loading='lazy';img.alt='';img.src=artURL(a.id)
  b.prepend(frameCover(img,a.id));$('choices').append(b)
 }
}
$('choose').onclick=()=>{
 $('modalTitle').textContent='Choose artwork';$('choices').className=''
 $('searchArt').hidden=false;$('searchArt').value='';coverList();$('modal').showModal()
}
$('searchArt').oninput=coverList
$('close').onclick=()=>$('modal').close()
function lock(v){busy=v;for(const el of document.querySelectorAll('#studio button,#studio input,#studio textarea,#studio select,#logout'))el.disabled=v;list();$('studio').inert=v}
$('upload').onchange=async()=>{
 const file=$('upload').files[0];$('upload').value=''
 if(!file)return
 lock(true)
 try{
  if(file.size>5000000||!['image/webp','image/jpeg','image/png'].includes(file.type))throw Error('Use a JPG, PNG or WebP up to 5 MB.')
  const img=await createImageBitmap(file)
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=512
  const ctx=canvas.getContext('2d'),scale=512/Math.max(img.width,img.height)
  ctx.drawImage(img,(512-img.width*scale)/2,(512-img.height*scale)/2,img.width*scale,img.height*scale)
  img.close()
  const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/webp',.83))
  if(!blob||blob.type!=='image/webp'||blob.size>300000)throw Error('Try a smaller image in Chrome or Edge.')
  release();upload={blob,url:URL.createObjectURL(blob)};dirty()
  notice('Applying this draft uploads the image publicly to GitHub. Only use artwork you may publish.')
 }catch(e){error(e)}finally{lock(false)}
}
$('editor').onsubmit=async ev=>{
 ev.preventDefault()
 if(busy)return
 const e={id:current.id,art}
 for(const k of keys)e[k]=$(k).type==='checkbox'?$(k).checked:k==='order'?Number($(k).value):$(k).value.trim()
 e.field=category()
 if(!safeLink(e.url)||!e.title||!e.code||!e.field)return error(Error('Provide a title, course code, category and valid HTTPS destination.'))
 if(current.source&&$('shelf').value){
  e.shelf=Number($('shelf').value)
  const problem=shelfProblem(reserved,e)
  if(problem)return error(Error(problem))
 }
 if(upload&&!confirm('Upload this cover to the public repository now? It will stay in Git history even if the draft is discarded.'))return
 lock(true)
 try{
  if(upload)e.art=(await api('cover',upload.blob)).path
  const original=mergeCatalog(rows,[]).find(x=>x.id===e.id)
  if(original){
   const initial={...base,...original}
   for(const k of [...keys,'art'])if(initial[k]===e[k]&&!(k==='field'&&e.shelf))delete e[k]
  }
  entries=entries.filter(x=>x.id!==e.id)
  if(Object.keys(e).length>1)entries.push(e)
  pending=true;lock(false)
  select(subjects().find(x=>x.id===e.id),true)
  notice(demo?'Draft updated. Save locally to preview it.':'Draft updated. Publish changes to update the library.')
  $('info').scrollIntoView({block:'nearest'})
 }catch(e){error(e)}finally{lock(false)}
}
$('publish').onclick=async()=>{
 if(changed||busy||!pending)return
 if(!demo&&!confirm('Commit this draft to the public library.json on GitHub?'))return
 lock(true)
 try{
  if(demo){
   const history=get('demo-history',[])
   history.unshift({date:new Date().toISOString(),entries:get('owner-demo',[])})
   localStorage.setItem('noesis.demo-history',JSON.stringify(history.slice(0,10)))
   localStorage.setItem('noesis.owner-demo',JSON.stringify(entries))
  }else{
   const result=await api('catalog',{entries,sha})
   if(!result.sha)throw Error('Could not verify the GitHub commit. Check History before retrying.')
   sha=result.sha
  }
  pending=false
  notice(demo?'Saved on this device. Open View library to preview.':'Committed to GitHub. Allow time for GitHub Pages to rebuild.')
 }catch(e){error(e)}finally{lock(false)}
}
$('history').onclick=async()=>{
 try{
  const versions=demo?get('demo-history',[]):await api('history')
  $('modalTitle').textContent='Restore a draft';$('searchArt').hidden=true;$('choices').className='history'
  $('choices').replaceChildren()
  if(!versions.length)$('choices').textContent='No earlier saves yet.'
  for(const v of versions){
   const b=newButton(new Date(v.date).toLocaleString(),async()=>{
    if(!confirm('Replace the current draft with this revision? You can review it before publishing.'))return
    $('modal').close();lock(true)
    try{
     entries=demo?v.entries:(await api('catalog?ref='+v.sha)).entries
     pending=true;lock(false);select(subjects()[0],true)
     notice('Revision loaded as a draft. Review before saving.')
    }catch(e){error(e)}finally{lock(false)}
   })
   const s=document.createElement('span');s.textContent=demo?'Local revision':v.sha.slice(0,7)+' · '+v.message;b.append(s);$('choices').append(b)
  }
  $('modal').showModal()
 }catch(e){error(e)}
}
$('sync').onclick=async()=>{
 if(changed&&!confirm('Discard unapplied edits before refreshing?'))return
 lock(true)
 try{rows=await discover(true);lock(false);select(subjects().find(e=>e.id===current?.id)||subjects()[0],true);notice('GitHub subjects refreshed. Applied drafts are preserved.')}
 catch(e){error(e)}finally{lock(false)}
}
window.addEventListener('beforeunload',e=>{if(changed||pending){e.preventDefault();e.returnValue=''}})
$('logout').onclick=async()=>{
 if((pending||changed)&&!confirm('Sign out and discard unsaved work?'))return
 try{await api('logout',{});pending=changed=false;location.replace('admin.html')}catch(e){error(e)}
}
window.addEventListener('pageshow',e=>{if(e.persisted&&!demo)location.reload()})
async function start(local){
 demo=local
 let warning=''
 if(local){
  entries=get('owner-demo',[])
  $('who').textContent='LOCAL DEMO';$('publish').textContent='Save locally';$('uploadLabel').hidden=true
  $('site').href='index.html#local-preview'
  if(safeLink(ownerURL)){
   $('live').href=new URL('/admin.html',ownerURL).href
   $('live').hidden=false
  }
 }else{
  const data=await api('catalog');entries=data.entries;sha=data.sha
  if(!Array.isArray(entries)||!sha||!csrf)throw Error('The owner session or GitHub catalog is incomplete. Retry owner access.')
  $('who').textContent='LIVE CATALOG · GITHUB'
  $('managePrivate').hidden=false
  $('logout').hidden=false;$('site').href='https://archivenoesis.github.io/'
 }
 try{rows=await discover()}catch{rows=get('catalog.v2',null)?.data?baseRows(get('catalog.v2').data):defaults;warning=' GitHub discovery unavailable. Showing cached or built-in courses.'}
 $('gate').hidden=true;$('studio').hidden=false
 notice((demo?'Local demo only. Edits stay in this browser. Cover uploads require owner login.':'Signed in as archivenoesis. Apply to draft, then choose Publish changes to commit to GitHub. Local demo edits stay separate.')+warning)
 select(subjects()[0],true)
}
async function init(){
 const worker=safeLink(ownerURL)?new URL('/admin.html',ownerURL):null
 const onWorker=worker?.origin===location.origin
 const onPages=location.hostname==='archivenoesis.github.io'
 // Pages cannot read the Worker's session cookie. Navigate to its origin
 // without forwarding a stale demo fragment or any query parameters.
 if(onPages&&worker&&!onWorker){
  location.replace(worker.href)
  return
 }
 if(!onWorker&&!onPages&&location.hash==='#demo')return start(true)
 if(worker&&!onWorker){
  $('login').href=worker.href;$('login').hidden=false;$('login').textContent='Open owner sign-in'
  $('gateText').textContent='Open the live dashboard to sign in and publish edits to GitHub.'
  offerDemo()
  return
 }
 if(location.hash==='#demo')history.replaceState(null,'',location.pathname+location.search)
 const status=await api('session')
 if(status?.owner){
  csrf=status.csrf
  return start(false)
 }
 if(status?.ready){
  const problem=new URLSearchParams(location.search).get('error')
  $('gateText').textContent=({owner:'Only archivenoesis may edit this library.',state:'Login expired or cancelled. Try again.',oauth:'Check your GitHub OAuth app credentials and callback address.'})[problem]||'Sign in as archivenoesis to publish changes.'
  $('login').hidden=false
 }else throw Error('Owner publishing is unavailable. Check the Cloudflare Worker configuration.')
}
function offerDemo(){
 $('try').hidden=false
 $('try').onclick=()=>{location.hash='demo';location.reload()}
}
init().catch(e=>{
 $('gateText').textContent=e.message
 $('retry').hidden=false
 $('retry').onclick=()=>location.reload()
 if(!safeLink(ownerURL)&&location.hostname!=='archivenoesis.github.io')offerDemo()
})
