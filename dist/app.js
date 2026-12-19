const $=s=>document.getElementById(s)
const paths={
 lock:'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3M12 14v3',
 orbit:'M20 12a8 8 0 1 1-16 0 8 8 0 0 1 16 0ZM4 12C-5 22 10 17 17 12S23 4 19 5M12 7v4m-2-2h4',
 library:'M4 4v16M8 4v16M12 6v14M16 4l5 15',
 mark:'M6 4q0-1 1-1h10q1 0 1 1v17l-6-4-6 4Z',
 grid:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
 list:'M3 5h1m4 0h13M3 12h1m4 0h13M3 19h1m4 0h13',
 filter:'M3 7h5m4 0h9M3 17h9m4 0h5M8 5h4v4H8zM12 15h4v4h-4z',
 down:'M6 9l6 6 6-6',search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6',
 book:'M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14',
 git:'M12 .6a11.7 11.7 0 0 0-3.7 22.8c.6.1.8-.3.8-.6v-2.2c-3.3.7-4-1.4-4-1.4-.5-1.4-1.3-1.7-1.3-1.7-1.1-.7.1-.7.1-.7 1.2.1 1.8 1.2 1.8 1.2 1 1.8 2.8 1.3 3.5 1 .1-.8.4-1.3.7-1.6-2.6-.3-5.3-1.3-5.3-5.8 0-1.3.4-2.3 1.2-3.1-.1-.3-.5-1.6.1-3.2 0 0 1-.3 3.3 1.2a11 11 0 0 1 6 0c2.2-1.5 3.2-1.2 3.2-1.2.7 1.6.3 2.9.2 3.2.7.8 1.2 1.8 1.2 3.1 0 4.5-2.8 5.5-5.4 5.8.4.4.8 1.1.8 2.2v3.2c0 .3.2.7.8.6A11.7 11.7 0 0 0 12 .6'
}
function icon(k,n=19){return '<svg aria-hidden="true" width="'+n+'" height="'+n+'" viewBox="0 0 24 24" stroke-linecap="round" stroke-linejoin="round" '+(k==='git'?'fill="currentColor"':'fill="none" stroke="currentColor" stroke-width="1.8"')+'><path d="'+paths[k]+'"/></svg>'}
document.querySelectorAll('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon))
let courses=[],limit=24
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)')
let rows=get('rows',get('mode','')==='simple'||get('simple',false)||!!navigator.connection?.saveData),savedOnly=false
const saved=new Set(get('saved',[]))
let mode=get('mode','light'), session, generation=0
let loadTimer
if(!['light','full'].includes(mode))mode='light'
const norm=s=>s.toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N}]/gu,'')
function render(){
 const q=$('query').value.toLowerCase().trim().split(/\s+/), f=$('filter').selectedIndex
 $('filter').parentElement.classList.toggle('active',!!f)
 $('cards').classList.toggle('rows',rows)
 $('title').textContent=savedOnly?'Saved subjects':'All subjects'
 $('total').textContent=saved.size||''
 for(let [key,v] of Object.entries({grid:!rows,list:rows,all:!savedOnly,saved:savedOnly}))$(key).setAttribute('aria-pressed',v)
 $('cards').replaceChildren()
 let matches=0
 courses.forEach(({repo,code,title:name,field,description:desc,colors,art,topics,url,source,featured,badge})=>{
 if((savedOnly&&!saved.has(repo))||(f&&field!==$('filter').value)||!q.every(w=>norm([repo,code,name,field,desc,topics].join(' ')).includes(norm(w))))return
 if(++matches>limit)return
 const item=document.createElement('article'),[bg,tag,tone]=colors.split(' ')
 item.style.cssText='--bg:#'+bg+';--tag:#'+tag+';--tone:#'+tone+';animation-delay:'+Math.min(6,$('cards').childElementCount)*.035+'s'
 item.innerHTML='<div class="cover"></div><span class="code"></span><button class="save">'+icon('mark',20)+'</button><div class="detail"><h3><a target="_blank" rel="noopener"></a></h3><p></p></div><div class="links"><span>'+icon('book')+(url===source?'Open repository':source?'Open subject':'Open link')+'</span><a target="_blank" rel="noopener">'+icon('git',17)+' Source</a></div>'
 const a=item.querySelector('h3 a'),b=item.querySelector('button')
 if(!rows){
  const image=new Image()
  image.className='art';image.loading='lazy';image.alt=''
  image.src=artURL(art)
  item.querySelector('.cover').append(frameCover(image,art))
 }
 a.href=url
 a.textContent=name
 if(source)item.querySelector('.links a').href=source
 else item.querySelector('.links a').remove()
 if(featured||badge){const tag=document.createElement('strong');tag.className='badge';tag.textContent=[featured?'★ Featured':'',badge].filter(Boolean).join(' · ');item.querySelector('.detail').prepend(tag)}
 item.querySelector('p').textContent=desc
 item.querySelector('.code').textContent=code
 function sync(){b.setAttribute('aria-pressed',saved.has(repo));b.setAttribute('aria-label',(saved.has(repo)?'Unsave ':'Save ')+name);$('total').textContent=saved.size||''}
 sync()
 b.onclick=()=>{saved.has(repo)?saved.delete(repo):saved.add(repo);put('saved',[...saved]);sync();if(savedOnly){render();$('saved').focus()}else if(!reducedMotion.matches)b.animate?.([{transform:'scale(.8)'},{transform:'scale(1.18)'},{transform:'scale(1)'}],{duration:300})}
 $('cards').append(item)
 })
 const n=$('cards').childElementCount,none=savedOnly&&!saved.size
 $('count').textContent=matches
 $('more').hidden=matches<=limit
 $('more').textContent='Load more subjects ('+(matches-n)+' remaining)'
 $('empty').hidden=!!n
 $('empty').querySelector('h3').textContent=none?'No saved subjects yet':'No matching subjects'
 $('empty').querySelector('p').textContent=none?'Use the bookmark on a subject to save it on this device.':'Try another topic or clear your filters.'
}
function display(){
 $('mode').querySelector('[value="'+mode+'"]').checked=true
 $('scene').innerHTML=mode!=='light'?'':'<img src="temple.webp" alt="">'+[[10,24],[22,80],[74,8],[90,70],[80,88],[35,7],[4,56],[94,31]].map(([x,y],i)=>'<b style="left:'+x+'%;top:'+y+'%;animation-delay:-'+i*.7+'s;font-size:'+(10+i%3*6)+'px">✦</b>').join('')
 if(mode!=='full')render()
}
async function changeMode(next,failed=false){
 const refocus=$('mode').contains(document.activeElement)
 const id=++generation
 const selected=failed&&session?.selected()
 clearTimeout(loadTimer)
 session?.dispose()
 session=null
 mode=next
 const full=mode==='full'
 put('mode',mode)
 $('failure').hidden=!failed
 $('hall').hidden=!full
 document.body.classList.toggle('exploring',full)
 document.querySelector(full?'#hud':'.options').prepend($('mode'))
 display()
 if(refocus)$('mode').querySelector(':checked').focus({preventScroll:true})
 if(!full){
  if(selected){
   const book=courses.find(b=>b.id===selected)
   if(book){
    savedOnly=false
    $('filter').selectedIndex=0
    $('query').value=book.title
    limit=Math.max(24,courses.indexOf(book)+1)
    render()
    Array.from($('cards').querySelectorAll('h3 a')).find(a=>a.href===book.url)?.focus()
   }
  }
  return
 }
 $('loading').hidden=false
 $('progress').value=0
 $('stage').textContent='Preparing the sky…'
 for(const button of $('hud').querySelectorAll('button'))button.disabled=true
 const fail=error=>{
  if(id!==generation)return
  console.warn('Reading hall unavailable',error)
  clearTimeout(timer)
  changeMode('light',true)
 }
 const timer=loadTimer=setTimeout(()=>fail('Load timed out'),25000)
 try{
  const {enter}=await import('./hall.js')
  if(id!==generation){clearTimeout(timer);return}
  const api={$,saved,artURL,norm,fail,loaded:()=>clearTimeout(timer),
   books:()=>courses,catalogReady:()=>!$('collection').hidden&&discovered,save(repo){
    saved.has(repo)?saved.delete(repo):saved.add(repo)
    put('saved',[...saved])
   }}
  session=enter(api)
 }catch(error){fail(error)}
}
$('mode').onchange=e=>changeMode(e.target.value)
for(const v of ['grid','list'])$(v).onclick=()=>{rows=v==='list';put('rows',rows);render()}
$('query').oninput=$('filter').onchange=()=>{limit=24;render()}
$('more').onclick=()=>{const y=scrollY;limit+=24;render();scrollTo(0,y);$('cards').children[limit-24]?.querySelector('h3 a').focus({preventScroll:true})}
function go(state){limit=24;savedOnly=state;$('query').value='';$('filter').selectedIndex=0;render()}
$('all').onclick=$('empty').querySelector('button').onclick=()=>go(false)
$('saved').onclick=()=>go(true)
document.addEventListener('keydown',e=>{if(mode!=='full'&&e.key==='/'&&!e.ctrlKey&&!e.metaKey&&e.target!==$('query')){e.preventDefault();$('query').focus()}})
document.querySelector('.hero').onpointermove=e=>{if(!reducedMotion.matches&&e.pointerType==='mouse')$('scene').style.transform='translate('+((e.clientX/innerWidth-.5)*18)+'px,'+(e.clientY/innerHeight*10-5)+'px)'}
document.querySelector('.hero').onpointerleave=()=>$('scene').style.transform=''


let catalog=[],base=defaults
const demo=location.hash==='#local-preview'
function refresh(){
 courses=mergeCatalog(base,catalog).filter(e=>!e.hidden)
 const filter=$('filter'),old=filter.value
 filter.length=1
 for(const field of [...new Set(courses.map(c=>c.field))].sort())filter.add(new Option(field,field))
 filter.value=old
 if(filter.selectedIndex<0)filter.selectedIndex=0
 if(mode==='full')session?.refresh()
 else render()
}

if(ownerURL&&safeLink(ownerURL)){
 $('owner').href=new URL('/admin.html',ownerURL).href
 $('privateLinks').href=new URL('/private.html',ownerURL).href
}
if(demo){
 catalog=get('owner-demo',[])
 $('notice').textContent='Local preview • Changes on this device only'
 if(!safeLink(ownerURL))$('owner').href='admin.html#demo'
}
if(!demo&&location.protocol!=='file:'){
 $("collection").hidden=true
 fetch('library.json',{cache:'no-store',signal:globalThis.AbortSignal?.timeout?.(8000)}).then(r=>r.json()).then(data=>{
  if(Array.isArray(data.entries)){catalog=data.entries;put('public-v1',catalog);refresh()}
 }).catch(()=>{$('notice').textContent='Catalog updates unavailable. Showing saved or built-in subjects.'}).finally(()=>{$('collection').hidden=false})
 catalog=get('public-v1',[])
}
const cache=get('catalog.v2',null)
if(cache?.data)base=baseRows(cache.data)
let discovered=!!cache?.data
refresh();changeMode(mode)
discover().then(rows=>{base=rows;refresh()}).catch(()=>{}).finally(()=>{discovered=true})
setTimeout(()=>{discovered=true},3500)
const wide=matchMedia("(min-width: 660px)")
function hint(){$("query").placeholder=wide.matches?"Search by subject, course code, or topic":"Search subjects or codes"}
hint();wide.addEventListener?.("change",hint)
