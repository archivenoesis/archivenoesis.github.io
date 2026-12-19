// Chrome with offline Worker responses. No real password, catalog writes or external traffic.
import assert from 'node:assert/strict'
import {readFileSync,existsSync} from 'node:fs'
import vm from 'node:vm'
import {chromium} from 'playwright-core'
import {PrivateLinks} from './backend/private-links.mjs'

const owner=vm.runInNewContext(readFileSync('dist/config.js','utf8')+'\nownerURL')
const pages='https://archivenoesis.github.io'
const browser=await chromium.launch({channel:'chrome'})
try{
 for(const width of [1280,390,320]){
  const data=new Map()
  const storage={get:k=>structuredClone(data.get(k)),put:(k,v)=>data.set(k,structuredClone(v)),transaction:fn=>fn(storage)}
  const shelf=new PrivateLinks({storage})
  const p=await browser.newPage({viewport:{width,height:840}})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.setDefaultTimeout(5000)
  p.on('dialog',dialog=>dialog.accept())
  let signedIn=true
  await p.route('**/*',async route=>{
   const req=route.request(),{origin,pathname}=new URL(req.url())
   if(origin!==owner&&origin!==pages)return route.abort()
   if(pathname==='/api/session')return route.fulfill({json:{owner:signedIn,csrf:signedIn?'mock':''}})
   if(pathname.startsWith('/api/')){
    assert.equal(origin,owner)
    if(pathname==='/api/private'){
     assert(signedIn)
     if(req.method()==='POST')assert.equal(req.headers()['x-csrf'],'mock')
    }
    const res=await shelf.fetch(new Request(req.url(),{method:req.method(),body:req.postData()}))
    return route.fulfill({status:res.status,json:await res.json()})
   }
   const file='dist'+(pathname==='/'?'/index.html':pathname)
   return existsSync(file)?route.fulfill({path:file}):route.abort()
  })
  const fits=async()=>assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'Overflow at '+width+' on '+p.url())
  await p.goto(pages+'/')
  await fits()
  assert.equal(await p.getAttribute('#privateLinks','href'),owner+'/private.html')
  await p.goto(owner+'/private.html#manage')
  const password=crypto.randomUUID()
  await p.fill('#newPassword',password)
  await p.fill('#confirmPassword',password)
  await p.click('#passwordForm button')
  await p.fill('#title','Private lesson')
  await p.fill('#url','https://example.org/unit')
  await p.fill('#description','<b>Plain text</b>')
  await p.click('#save')
  await p.waitForSelector('#links a')
  await fits()
  await p.click('#links button:text("Edit")')
  await p.fill('#title','Revised')
  await p.click('#save')
  await p.waitForSelector('#links strong:text("Revised")')
  signedIn=false
  await p.goto(pages+'/private.html')
  await p.waitForSelector('#password')
  await fits()
  assert(!(await p.content()).includes('example.org/unit'))
  await p.fill('#password',crypto.randomUUID())
  await p.click('#unlock button')
  await p.waitForSelector('#status.error')
  await p.fill('#password',password)
  await p.click('#unlock button')
  await p.waitForSelector('#links a')
  assert.equal(await p.getAttribute('#links a','href'),'https://example.org/unit')
  assert.equal(await p.textContent('#links span'),'<b>Plain text</b>')
  assert.equal(await p.locator('#links b').count(),0)
  assert.equal(await p.evaluate(()=>localStorage.length+sessionStorage.length),0)
  await fits()
  await p.click('#lock')
  assert(!(await p.content()).includes('example.org/unit'))
  await p.goto(owner+'/private.html#manage')
  await p.waitForSelector('#dashboard')
  assert(!await p.isVisible('#editForm'))
  signedIn=true
  await p.reload()
  await p.click('#links button:text("Remove")')
  await p.waitForSelector('#links a',{state:'detached'})
  assert.equal(data.get('shelf').links.length,0)
  assert.deepEqual(errors,[])
  await p.close()
  console.log('Private owner and reader flows passed at',width)
 }
}finally{await browser.close()}
