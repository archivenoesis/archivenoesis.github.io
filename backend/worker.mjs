import {reserveShelf} from '../dist/shelves.js'
export {PrivateLinks} from './private-links.mjs'

const api='https://api.github.com', repo='/repos/archivenoesis/archivenoesis.github.io'
const site='dist/', file=site+'library.json'
const enc=new TextEncoder(),dec=new TextDecoder()
const b64=bytes=>{let s='';for(let i=0;i<bytes.length;i+=16384)s+=String.fromCharCode(...bytes.subarray(i,i+16384));return btoa(s)}
const un64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0))
const base=bytes=>b64(bytes).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'')
const random=()=>base(crypto.getRandomValues(new Uint8Array(32)))
const digest=async data=>new Uint8Array(await crypto.subtle.digest('SHA-256',data))
const headers={'Cache-Control':'no-store','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY'}
const json=(obj,status=200)=>Response.json(obj,{status,headers})
function fail(status,message){throw json({error:message},status)}
function cookie(name,value,seconds){return '__Host-'+name+'='+value+'; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age='+seconds}
function redirect(url,...cookies){
 const h=new Headers({...headers,Location:url})
 for(const c of cookies)h.append('Set-Cookie',c)
 return new Response(null,{status:303,headers:h})
}
async function key(env){
 return crypto.subtle.importKey('raw',enc.encode('ArchiveNoesis sessions v1 '+env.GITHUB_CLIENT_SECRET),{name:'HMAC',hash:'SHA-256'},false,['sign','verify'])
}
async function issue(env,kind,value,seconds){
 const payload=base(enc.encode(JSON.stringify({kind,value,expires:Date.now()+seconds*1000})))
 return cookie(kind,payload+'.'+b64(new Uint8Array(await crypto.subtle.sign('HMAC',await key(env),enc.encode(payload)))),seconds)
}
async function read(req,env,kind){
 try{
  const line=req.headers.get('Cookie')?.split(/; */).find(s=>s.startsWith('__Host-'+kind+'='))
  if(!line)return null
  const [p,s]=line.slice(line.indexOf('=')+1).split('.')
  if(!await crypto.subtle.verify('HMAC',await key(env),un64(s),enc.encode(p)))return null
  const data=JSON.parse(dec.decode(un64(p.replaceAll('-','+').replaceAll('_','/'))))
  if(data.kind===kind&&data.expires>Date.now())return data.value
 }catch{}
 return null
}
async function github(env,path,body,optional=false){
 // workerd supports manual redirects. Reject non-2xx responses below so
 // the repository token is never forwarded to a redirect destination.
 const r=await fetch(api+repo+path,{method:body?'PUT':'GET',headers:{Authorization:'Bearer '+env.GITHUB_WRITE_TOKEN,Accept:'application/vnd.github+json','User-Agent':'ArchiveNoesis','Content-Type':'application/json'},body:body?JSON.stringify(body):undefined,redirect:'manual'})
 if(r.status===409||r.status===422)fail(409,'Save conflict. Reload the dashboard before editing again.')
 if(optional&&r.status===404)return null
 if(!r.ok)fail(502,'GitHub returned '+r.status+'. Check main, dist/library.json and the repository token permissions.')
 return r.json()
}
export function validate(entries){
 if(!Array.isArray(entries)||entries.length>3000)fail(400,'Invalid catalog size.')
 const seen=new Set(),reserved=new Map()
 for(const e of entries){
  if(!e||typeof e.id!=='string'||! /^(repo:[a-z0-9._-]{1,100}|link:[a-f0-9-]{36})$/.test(e.id)||seen.has(e.id))fail(400,'Invalid or repeated entry.')
  seen.add(e.id)
  for(const [k,v] of Object.entries(e)){
   if(k==='id'||k==='shelf')continue
   if(['title','description','field','code','art','url','badge'].includes(k)){
    const max={title:160,description:2000,field:90,code:40,art:100,url:2048,badge:10}[k]
    if(typeof v!=='string'||v.length>max||(!v.trim()&&k!=='description'&&k!=='badge'))fail(400,'Invalid '+k)
    if(k==='url'){
     let u;try{u=new URL(v)}catch{}
     if(!u||u.protocol!=='https:'||u.username||u.password)fail(400,'Use an HTTPS link.')
    }
    if(k==='art'&&!/^([a-z0-9-]+|covers\/[a-f0-9]{64}\.webp)$/.test(v))fail(400,'Invalid cover.')
    if(k==='badge'&&!['','New','Updated'].includes(v))fail(400,'Invalid badge.')
   }else if(k==='order'){if(!Number.isInteger(v)||v<0||v>99999)fail(400,'Invalid position.')}
   else if(!['featured','hidden'].includes(k)||typeof v!=='boolean')fail(400,'Invalid field.')
  }
  if(e.id.startsWith('link:')&&['title','url','field','code','art'].some(k=>!e[k]))fail(400,'Missing link details.')
  const problem=reserveShelf(reserved,e)
  if(problem)fail(400,problem)
 }
 const bytes=enc.encode(JSON.stringify({entries},null,2)+'\n')
 if(bytes.length>900000)fail(413,'Catalog exceeds 900 KB. Shorten descriptions or remove overrides.')
 return bytes
}
async function catalog(env,ref='main'){
 if(ref!=='main'&&!/^[0-9a-f]{40}$/.test(ref))fail(400,'Invalid revision.')
 // Allow restoration of revisions from before the move to dist/.
 const r=await github(env,'/contents/'+file+'?ref='+ref,undefined,ref!=='main')
  ?? await github(env,'/contents/library.json?ref='+ref)
 if(!r.content)fail(502,'Missing or oversized library.json.')
 const {entries}=JSON.parse(dec.decode(un64(r.content)))
 validate(entries)
 return {entries,sha:r.sha}
}
async function route(req,env){
 const u=new URL(req.url),p=u.pathname,origin=u.origin,method=req.method
 if(!p.startsWith('/api/')&&!p.startsWith('/auth/')){
  if(p==='/library.json'){
   const catalogResponse=await fetch('https://archivenoesis.github.io/library.json',{redirect:'manual'})
   if(!catalogResponse.ok)fail(502,'Published catalog unavailable.')
   return catalogResponse
  }
  const r=await env.ASSETS.fetch(req)
  const out=new Response(r.body,r)
  out.headers.set('X-Frame-Options','DENY')
  out.headers.set('Referrer-Policy','no-referrer')
  out.headers.set('X-Content-Type-Options','nosniff')
  return out
 }
 const ready=!!(env.OWNER_ID&&env.GITHUB_CLIENT_ID&&env.GITHUB_CLIENT_SECRET&&env.GITHUB_WRITE_TOKEN)
 if(!ready)return p==='/api/session'?json({ready:false}):json({error:'Worker setup incomplete.'},503)
 const session=await read(req,env,'owner')
 const owner=session?.id===env.OWNER_ID&&session.origin===origin
 const unlock=p==='/api/private/unlock'
 if(unlock||p==='/api/private'){
  if(!unlock&&!owner)fail(401,'Sign in to the owner dashboard again.')
  if(method!=='POST'&&(method!=='GET'||unlock))fail(405,'Method unavailable.')
  if(!env.PRIVATE_LINKS||!env.PRIVATE_LIMIT)fail(503,'Private links are unavailable.')
  if(method==='POST'){
   if(req.headers.get('Origin')!==origin||(!unlock&&req.headers.get('X-CSRF')!==session.csrf))
    fail(403,'Request verification failed. Reload the page.')
   if(req.headers.get('Content-Type')?.split(';')[0]!=='application/json')fail(415,'Use JSON.')
   const size=Number(req.headers.get('Content-Length'))
   if(!size||size>(unlock?4096:16384))fail(413,'Request too large or missing size.')
   if(unlock){
    const {success}=await env.PRIVATE_LIMIT.limit({key:req.headers.get('CF-Connecting-IP')||'unknown'})
    if(!success)fail(429,'Too many attempts. Try again in a minute.')
   }
  }
  const store=env.PRIVATE_LINKS.get(env.PRIVATE_LINKS.idFromName('archive'))
  const result=await store.fetch('https://private.internal'+p,{method,body:method==='POST'?await req.text():undefined})
  return new Response(result.body,{status:result.status,headers:{...headers,'Content-Type':'application/json'}})
 }
 if(p==='/api/session'&&method==='GET')return json({ready:true,owner,csrf:owner?session.csrf:null})
 const callback=origin+'/auth/callback'
 if(p==='/auth/login'&&method==='GET'){
  const state=random(),verifier=random()
  const q=new URLSearchParams({client_id:env.GITHUB_CLIENT_ID,redirect_uri:callback,state,code_challenge:base(await digest(enc.encode(verifier))),code_challenge_method:'S256'})
  return redirect('https://github.com/login/oauth/authorize?'+q,await issue(env,'oauth',{state,verifier,origin},600))
 }
 if(p==='/auth/callback'&&method==='GET'){
  const flow=await read(req,env,'oauth'),code=u.searchParams.get('code'),clear=cookie('oauth','',0)
  if(!flow||flow.origin!==origin||flow.state!==u.searchParams.get('state')||!code)return redirect('/admin.html?error=state',clear)
  const token=await fetch('https://github.com/login/oauth/access_token',{method:'POST',headers:{Accept:'application/json','Content-Type':'application/json'},body:JSON.stringify({client_id:env.GITHUB_CLIENT_ID,client_secret:env.GITHUB_CLIENT_SECRET,code,redirect_uri:callback,code_verifier:flow.verifier})}).then(r=>r.json())
  if(!token.access_token)return redirect('/admin.html?error=oauth',clear)
  const me=await fetch(api+'/user',{headers:{Authorization:'Bearer '+token.access_token,'User-Agent':'ArchiveNoesis'}})
  if(!me.ok||String((await me.json()).id)!==env.OWNER_ID)return redirect('/admin.html?error=owner',clear,cookie('owner','',0))
  return redirect('/admin.html',clear,await issue(env,'owner',{id:env.OWNER_ID,origin,csrf:random()},3600))
 }
 if(!owner)fail(401,'Sign in as the owner again. Your session may have expired.')
 if(method==='POST'&&(req.headers.get('Origin')!==origin||req.headers.get('X-CSRF')!==session.csrf))fail(403,'Request verification failed. Reload the dashboard.')
 if(p==='/api/logout'&&method==='POST')return new Response(null,{status:204,headers:{...headers,'Set-Cookie':cookie('owner','',0)}})
 if(p==='/api/catalog'&&method==='GET')return json(await catalog(env,u.searchParams.get('ref')||'main'))
 if(p==='/api/history'&&method==='GET'){
  const history=path=>github(env,'/commits?sha=main&path='+encodeURIComponent(path)+'&per_page=30')
  const list=await history(file)
  if(list.length<30){
   const legacy=await history('library.json')
   for(const commit of legacy){
    if(list.length===30)break
    if(!list.some(c=>c.sha===commit.sha))list.push(commit)
   }
  }
  return json(list.map(c=>({sha:c.sha,date:c.commit.committer.date,message:c.commit.message.slice(0,120)})))
 }
 if(p==='/api/catalog'&&method==='POST'){
  if(Number(req.headers.get('Content-Length'))>2000000)fail(413,'Catalog too large.')
  const {entries,sha}=await req.json()
  if(!/^[a-f0-9]{40}$/.test(sha))fail(400,'Missing catalog revision.')
  const bytes=validate(entries)
  const result=await github(env,'/contents/'+file,{message:'Update study catalog',branch:'main',sha,content:b64(bytes)})
  return json({sha:result.content.sha})
 }
 if(p==='/api/cover'&&method==='POST'){
  const bytes=new Uint8Array(await req.arrayBuffer())
  if(bytes.length>300000||bytes.length<32||dec.decode(bytes.slice(0,4))!=='RIFF'||dec.decode(bytes.slice(8,15))!=='WEBPVP8')fail(400,'Choose a WebP cover under 300 KB.')
  const path='covers/'+[...await digest(bytes)].map(v=>v.toString(16).padStart(2,'0')).join('')+'.webp'
  try{await github(env,'/contents/'+site+path,{branch:'main',message:'Add subject cover',content:b64(bytes)})}
  catch(e){if(e.status!==409)throw e;await github(env,'/contents/'+site+path+'?ref=main')}
  return json({path})
 }
 fail(404,'Unknown request.')
}
export default {async fetch(req,env){try{return await route(req,env)}catch(e){return e instanceof Response?e:json({error:'Request failed. Check the GitHub configuration and catalog format.'},502)}}}
