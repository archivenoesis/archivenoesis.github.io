const $=id=>document.getElementById(id)
const managing=location.hash==='#manage'
let revision,csrf,editing,busy=false,timer,epoch=0
function message(text,bad=false){
 $('status').textContent=text
 $('status').classList.toggle('error',bad)
}
function clear(){
 epoch++
 clearTimeout(timer)
 for(const form of document.forms)form.reset()
 $('links').replaceChildren()
 $('links').hidden=$('shelf').hidden=$('ownerTools').hidden=true
 $('gate').hidden=managing
 csrf=revision=editing=undefined
 message('')
}
function lock(){
 clear()
 if(managing)location.replace('/admin.html')
 else $('password').focus()
}
async function api(path,body){
 const headers={}
 const options={headers,cache:'no-store',redirect:'error'}
 if(body){
  headers['Content-Type']='application/json'
  if(csrf)headers['X-CSRF']=csrf
  options.method='POST'
  options.body=JSON.stringify(body)
 }
 const response=await fetch('/api/'+path,options)
 if(!response.headers.get('content-type')?.includes('application/json'))throw Error('Private links are unavailable.')
 const data=await response.json()
 if(!response.ok){
  if(managing&&response.status===401){clear();$('dashboard').hidden=false}
  throw Error(data.error||'Unable to open the collection.')
 }
 return data
}
function edit(item){
 editing=item?.id
 for(const field of ['title','description','url'])$(field).value=item?.[field]||''
 $('editorTitle').textContent=item?'Edit private link':'Add a private link'
 $('save').textContent=item?'Save changes':'Add private link'
 $('cancel').hidden=!item
 if(item)$('title').focus()
}
function render(data){
 $('shelf').hidden=$('links').hidden=false
 $('gate').hidden=$('ownerTools').hidden=!managing
 $('readerInfo').hidden=managing
 if(managing){
  revision=data.revision
  $('eyebrow').textContent='OWNER DASHBOARD'
  $('lock').textContent='Back to dashboard'
  $('credentials').open=$('editForm').hidden=!data.configured
  $('credentials').querySelector('summary').textContent=data.configured?'Change shared password':'Set the shared password'
 }else{
  timer=setTimeout(lock,15*60*1000)
  $('heading').focus()
 }
 $('links').replaceChildren()
 for(const item of data.links){
  const li=document.createElement('li')
  const a=document.createElement('a')
  const url=new URL(item.url)
  if(url.protocol!=='https:'||url.username||url.password)continue
  a.href=url.href;a.target='_blank';a.rel='noopener noreferrer'
  const title=document.createElement('strong')
  title.textContent=item.title+' ↗'
  const host=document.createElement('small')
  host.textContent=url.hostname
  a.append(title,host)
  if(item.description){
   const description=document.createElement('span')
   description.textContent=item.description
   a.append(description)
  }
  li.append(a)
  if(managing){
   const change=document.createElement('button'),remove=document.createElement('button')
   change.textContent='Edit';remove.textContent='Remove'
   change.onclick=()=>edit(item)
   remove.onclick=()=>{
    if(confirm('Remove “'+item.title+'” from private links?'))save({action:'remove',id:item.id})
   }
   li.append(change,remove)
  }
  $('links').append(li)
 }
 message(data.links.length?'':managing&&!data.configured?'Set a password before adding links.':'This collection is empty.')
}
async function run(work){
 if(busy)return
 busy=true
 const request=epoch
 const buttons=document.querySelectorAll('form button, #links button')
 buttons.forEach(b=>b.disabled=true)
 message('Please wait…')
 try{
  const result=await work()
  if(request!==epoch)return
  render(result.data)
  if(result.action){
   if(result.action==='password')$('passwordForm').reset()
   else if(result.action!=='remove'||result.id===editing)edit()
   message(result.action==='password'?'Shared password updated.':'Private collection saved.')
  }
 }catch(e){
  if(request===epoch||managing)message(e.message,true)
 }finally{
  buttons.forEach(b=>b.disabled=false)
  busy=false
 }
}
function save(change){
 return run(async()=>({data:await api('private',{...change,revision}),action:change.action,id:change.id}))
}
$('unlock').onsubmit=e=>{
 e.preventDefault()
 const password=$('password').value
 $('password').value=''
 run(async()=>({data:await api('private/unlock',{password})}))
}
$('passwordForm').onsubmit=e=>{
 e.preventDefault()
 const password=$('newPassword').value
 if(password!==$('confirmPassword').value){
  $('confirmPassword').setCustomValidity('Passwords do not match.')
  $('confirmPassword').reportValidity()
  return
 }
 $('passwordForm').reset()
 save({action:'password',password})
}
$('passwordForm').oninput=()=>$('confirmPassword').setCustomValidity('')
$('editForm').onsubmit=e=>{
 e.preventDefault()
 save({action:editing?'edit':'add',id:editing,title:$('title').value,url:$('url').value,description:$('description').value})
}
$('cancel').onclick=()=>edit()
$('lock').onclick=lock
window.addEventListener('pagehide',clear)
window.addEventListener('hashchange',()=>{if(managing!==(location.hash==='#manage'))location.reload()})
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
if(!ownerURL||!ownerURL.startsWith('https://'))message('Private links are unavailable.',true)
else if(location.origin!==new URL(ownerURL).origin){
 location.replace(new URL('/private.html'+(managing?'#manage':''),ownerURL))
}else if(managing){
 run(async()=>{
  const session=await api('session')
  if(!session.owner||!session.csrf){
   $('dashboard').hidden=false
   throw Error('Sign in through the owner dashboard to manage private links.')
  }
  csrf=session.csrf
  return {data:await api('private')}
 })
}else lock()
