import assert from 'node:assert/strict'
import worker,{validate} from './worker.mjs'
const env={OWNER_ID:'367373196',GITHUB_CLIENT_ID:'test',GITHUB_CLIENT_SECRET:'test-secret',GITHUB_WRITE_TOKEN:'test-only'}
const origin='https://demo.example.org'
const run=(url,cookie='',body,csrf='',site=origin)=>worker.fetch(new Request(origin+url,{headers:{Cookie:cookie,Origin:site,'X-CSRF':csrf},method:body?'POST':'GET',body:body?JSON.stringify(body):undefined}),env)
const ck=r=>r.headers.getSetCookie().at(-1).split(';')[0]
let id=1,writes=0,verify,redirected=false
globalThis.fetch=async(url,init)=>{
 if(url==='https://archivenoesis.github.io/library.json'){
  assert.equal(init.redirect,'manual')
  return redirected?Response.redirect('https://example.org/'):Response.json({entries:[]})
 }
 if(url.endsWith('/access_token')){
  verify=JSON.parse(init.body).code_verifier;return Response.json({access_token:'demo'})
 }
 if(url.endsWith('/user'))return Response.json({id})
 assert.equal(init.headers.Authorization,'Bearer test-only')
 assert.equal(init.redirect,'manual')
 if(redirected)return Response.redirect('https://example.org/')
 assert(url.includes('/repos/archivenoesis/archivenoesis.github.io/'))
 if(url.includes('/commits?')){
  const path=new URL(url).searchParams.get('path')
  assert(['dist/library.json','library.json'].includes(path))
  return Response.json([{sha:(path==='library.json'?'c':'a').repeat(40),commit:{committer:{date:'2026-01-01'},message:'test'}}])
 }
 if(url.endsWith('/contents/dist/library.json?ref='+'c'.repeat(40)))return new Response(null,{status:404})
 if(url.endsWith('/contents/library.json?ref='+'c'.repeat(40)))return Response.json({sha:'c'.repeat(40),content:btoa('{"entries":[]}')})
 assert(url.includes('/contents/dist/'))
 if(init.method==='PUT'){
  if(url.includes('/covers/')){
   assert.match(url,/\/contents\/dist\/covers\/[a-f0-9]{64}\.webp$/)
   return Response.json({})
  }
  assert(url.endsWith('/contents/dist/library.json'))
  const payload=JSON.parse(init.body)
  if(payload.sha!=='a'.repeat(40))return new Response(null,{status:409})
  assert.equal(payload.branch,'main')
  assert.deepEqual(JSON.parse(Buffer.from(payload.content,'base64')).entries,body.entries)
  writes++;return Response.json({content:{sha:'b'.repeat(40)}})
 }
 return Response.json({sha:'a'.repeat(40),content:btoa('{"entries":[]}')})
}
assert.equal((await run('/api/catalog')).status,401)
const login=await run('/auth/login'),q=new URL(login.headers.get('location')).searchParams
assert.equal(q.get('redirect_uri'),origin+'/auth/callback')
assert(!q.has('scope'))
const callback='/auth/callback?code=test&state='+q.get('state')
assert.match((await run(callback)).headers.get('Location'),/error=state/)
assert.match((await run(callback,ck(login))).headers.get('Location'),/error=owner/)
id=367373196
const result=await run(callback,ck(login))
assert.equal(Buffer.from(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(verify))).toString('base64url'),q.get('code_challenge'))
const cookie=ck(result),session=await (await run('/api/session',cookie)).json()
assert(session.owner)
assert.equal((await run('/library.json')).status,200)
redirected=true
assert.equal((await run('/library.json')).status,502)
assert.equal((await run('/api/catalog',cookie)).status,502)
redirected=false
assert.equal((await run('/api/catalog',cookie+'x')).status,401)
const before=await (await run('/api/catalog',cookie)).json()
const body={...before,entries:[{id:'repo:phy081',description:'Optics ✦',field:'Optics',shelf:29,hidden:true}]}
assert.equal((await run('/api/catalog',cookie,body)).status,403)
assert.equal((await run('/api/catalog',cookie,body,session.csrf,'https://example.org')).status,403)
assert.equal((await run('/api/catalog',cookie,body,session.csrf)).status,200)
assert.equal((await run('/api/catalog',cookie,{...body,sha:'b'.repeat(40)},session.csrf)).status,409)
assert.equal(writes,1)
assert.throws(()=>validate([{id:'repo:x',url:'javascript:alert(1)'}]))
assert.throws(()=>validate([{id:'repo:x',art:'../invalid'}]))
const pinned={id:'repo:x',field:'Optics',shelf:29}
for(const shelf of [0,-1,3.5,'2',null,3001])assert.throws(()=>validate([{...pinned,shelf}]))
assert.throws(()=>validate([{id:'repo:x',shelf:1}]))
assert.throws(()=>validate([{...pinned,id:'link:'+'a'.repeat(36),title:'Study',code:'ST',art:'library',url:'https://example.org/'}]))
const conflict={...pinned,id:'repo:y',field:'Literature'}
assert.throws(()=>validate([pinned,conflict]))
validate([pinned,{...conflict,hidden:true}])
const full=Array.from({length:54},(_,i)=>({...pinned,id:'repo:book'+i}))
validate(full)
assert.throws(()=>validate([...full,pinned]))
assert.deepEqual((await (await run('/api/history',cookie)).json()).map(c=>c.sha),['a'.repeat(40),'c'.repeat(40)])
assert.equal((await (await run('/api/catalog?ref='+'c'.repeat(40),cookie)).json()).sha,'c'.repeat(40))
assert.equal((await run('/api/catalog?ref='+'a'.repeat(40),cookie)).status,200)
assert.equal((await run('/api/logout',cookie,{},session.csrf)).status,204)
console.log('Mock OAuth, owner check, PKCE, signed sessions, CSRF, validation, publish, conflicts, history and logout passed.')
const image=(await import('node:fs')).readFileSync(new URL('../dist/art/geometry.webp',import.meta.url))
const cover=await worker.fetch(new Request(origin+'/api/cover',{method:'POST',headers:{Cookie:cookie,Origin:origin,'X-CSRF':session.csrf},body:image}),env)
assert.equal(cover.status,200)
assert.match((await cover.json()).path,/^covers\/[a-f0-9]{64}\.webp$/)
console.log('Mock WebP upload passed.')
