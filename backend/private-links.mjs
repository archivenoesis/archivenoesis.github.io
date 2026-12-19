// Only the Worker can call this Durable Object. It verifies the owner before forwarding edits.
const encode=s=>new TextEncoder().encode(s)
const error=(message,status=400)=>Response.json({error:message},{status})
const summary=({revision,links,verifier})=>Response.json({revision,links,configured:!!verifier})

async function passwordKey(password,salt){
 const material=await crypto.subtle.importKey('raw',encode(password),'PBKDF2',false,['deriveKey'])
 return crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:100000,hash:'SHA-256'},material,
  {name:'HMAC',hash:'SHA-256',length:256},false,['sign','verify'])
}

function linkFields(data){
 const fields={}
 for(const [key,limit] of Object.entries({title:160,url:2048,description:500})){
  if(typeof data[key]!=='string'||data[key].length>limit)return null
  fields[key]=data[key].trim()
 }
 if(!fields.title)return null
 try{
  const url=new URL(fields.url)
  if(url.protocol!=='https:'||url.username||url.password)return null
  fields.url=url.href
  if(fields.url.length>2048)return null
 }catch{return null}
 return fields
}

export class PrivateLinks{
 constructor(ctx){this.storage=ctx.storage}

 async fetch(req){
  const store=this.storage
  const current=await store.get('shelf')||{revision:0,links:[]}
  const path=new URL(req.url).pathname
  if(path==='/api/private'&&req.method==='GET')return summary(current)
  if(req.method!=='POST')return error('Method unavailable.',405)
  const data=await req.json().catch(()=>null)
  if(!data||typeof data!=='object')return error('Invalid request.')
  const {password}=data
  const valid=typeof password==='string'&&password.length<=256&&password.trim().length>=12
  const context=encode('ArchiveNoesis private links v1')
  if(path==='/api/private/unlock'){
   if(!current.verifier)return error('The owner has not opened this area yet.',403)
   if(!valid||!await crypto.subtle.verify('HMAC',await passwordKey(password,current.salt),current.verifier,context))
    return error('Incorrect password. Try again.',401)
   const latest=await store.get('shelf')
   if(latest.revision!==current.revision)return error('The collection changed. Please unlock again.',409)
   return Response.json({links:current.links})
  }
  if(path!=='/api/private')return error('Unknown request.',404)
  const {action,revision,id}=data
  const conflict=()=>error('Another edit was saved. Reload before trying again.',409)
  if(revision!==current.revision)return conflict()
  const next={...current,revision:revision+1}
  if(action==='password'){
   if(!valid)return error('Use a password of 12 to 256 characters.')
   next.salt=crypto.getRandomValues(new Uint8Array(16))
   next.verifier=await crypto.subtle.sign('HMAC',await passwordKey(password,next.salt),context)
  }else{
   if(!current.verifier)return error('Set the shared password first.')
   const index=current.links.findIndex(item=>item.id===id)
   if(action==='remove'&&index>=0)next.links=current.links.filter(item=>item.id!==id)
   else if(action==='add'||(action==='edit'&&index>=0)){
    const fields=linkFields(data)
    if(!fields)return error('Enter a title and a valid HTTPS link without credentials.')
    if(action==='add')next.links=[{...fields,id:crypto.randomUUID()},...current.links]
    else next.links=current.links.map(item=>item.id===id?{...fields,id}:item)
    if(encode(JSON.stringify(next.links)).length>100000)return error('The collection is full. Shorten descriptions or remove links.')
   }else return error('Unknown action or link.')
  }
  const saved=await store.transaction(async tx=>{
   if(((await tx.get('shelf'))?.revision??0)!==revision)return false
   await tx.put('shelf',next)
   return true
  })
  return saved?summary(next):conflict()
 }
}
