// Simulate the two production origins without sending any external requests.
import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
import {readFileSync,existsSync} from 'node:fs'
import vm from 'node:vm'
const pages='https://archivenoesis.github.io'
const worker=new URL(vm.runInNewContext(readFileSync('dist/config.js','utf8')+'\nownerURL')).origin
const local='http://127.0.0.1:8000'
const browser=await chromium.launch({channel:'chrome'})
try{
 const p=await browser.newPage()
 p.setDefaultTimeout(7000)
 const errors=[],writes=[]
 let signedIn=false,broken=false
 p.on('pageerror',e=>errors.push(e.message))
 p.on('dialog',d=>d.accept())
 await p.addInitScript(()=>localStorage.setItem('noesis.owner-demo',JSON.stringify([{id:'repo:csc155',title:'Private demo edit'}])))
 await p.route('**/*',route=>{
  const req=route.request(),{origin,pathname}=new URL(req.url())
  if(![worker,pages,local].includes(origin))return route.abort()
  if(pathname.startsWith('/api/')){
   if(origin!==worker){errors.push('API request on the wrong origin');return route.abort()}
   if(pathname==='/api/session')return route.fulfill({json:{ready:true,owner:signedIn,csrf:signedIn?'mock-csrf':null}})
   if(pathname==='/api/catalog'&&signedIn){
    if(broken)return route.fulfill({status:502,json:{error:'GitHub unavailable'}})
    if(req.method()==='POST'){
     writes.push({body:req.postDataJSON(),token:req.headers()['x-csrf']})
     return route.fulfill({json:{sha:'b'.repeat(40)}})
    }
    return route.fulfill({json:{entries:[{id:'repo:csc155',title:'Public course'}],sha:'a'.repeat(40)}})
   }
   return route.fulfill({status:401,json:{error:'Session expired'}})
  }
  const file='dist'+(pathname==='/admin'?'/admin.html':pathname)
  return existsSync(file)?route.fulfill({path:file}):route.abort()
 })
 await p.goto(pages+'/admin.html#demo')
 await p.waitForSelector('#login')
 assert.equal(p.url(),worker+'/admin.html')
 assert.equal(await p.getAttribute('#login','href'),'/auth/login')
 assert.equal(await p.isVisible('#try'),false)
 signedIn=true
 await p.goto(worker+'/admin#demo')
 await p.waitForSelector('#editor')
 assert.equal(p.url(),worker+'/admin')
 assert.equal(await p.inputValue('#title'),'Public course')
 assert.equal(await p.textContent('#publish'),'Publish changes')
 await p.fill('#title','Published course')
 await p.click('#editor [type=submit]')
 assert.equal(writes.length,0)
 await p.click('#publish')
 await p.waitForSelector('#info:has-text("Committed to GitHub")')
 assert.deepEqual(writes,[{body:{entries:[{id:'repo:csc155',title:'Published course'}],sha:'a'.repeat(40)},token:'mock-csrf'}])
 assert.equal(await p.evaluate(()=>JSON.parse(localStorage['noesis.owner-demo'])[0].title),'Private demo edit')
 broken=true
 await p.goto(worker+'/admin.html')
 await p.waitForSelector('#retry')
 assert.equal(await p.isVisible('#studio'),false)
 assert.equal(await p.isVisible('#try'),false)
 await p.goto(local+'/admin.html#demo')
 await p.waitForSelector('#editor')
 assert.equal(await p.inputValue('#title'),'Private demo edit')
 assert.equal(await p.textContent('#publish'),'Save locally')
 assert.equal(await p.getAttribute('#live','href'),worker+'/admin.html')
 await p.goto(local+'/index.html#local-preview')
 assert.equal(await p.getAttribute('#owner','href'),worker+'/admin.html')
 assert.deepEqual(errors,[])
 console.log('Pages redirect, Worker session, live draft and publish, failure handling and isolated demo passed.')
}finally{await browser.close()}
