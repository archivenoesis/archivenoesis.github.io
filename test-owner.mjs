// Simulate the two production origins without sending any external requests.
import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
import {readFileSync,existsSync} from 'node:fs'
import vm from 'node:vm'
import {planShelves} from './dist/shelves.js'

// A late reservation must survive discovery, capacity overflow and a second
// room. The shared catalog itself keeps its configured order.
const books=Array.from({length:56},(_,i)=>({
 id:'repo:'+i,source:'https://example.org/',field:'Physics',title:'Book '+(56-i)
}))
books[0].shelf=38
const planned=planShelves([
 ...books,{...books[0],id:'repo:hidden',hidden:true,shelf:1},
 {...books[0],id:'link:test',field:'Reading list',source:''},
 {...books[0],id:'repo:early',field:'Algebra',shelf:9}
],[])
assert.equal(planned.length,72)
assert.equal(planned[8].label,'Algebra')
assert(planned[8].stair)
assert.equal(planned[37].books.length,54)
assert.equal(planned[37].books[0].title,'Book 1')
assert.equal(planned[37].books[26].title,'Book 27')
assert.equal(planned[37].books[27].title,'Book 28')
assert.equal(planned[37].books.at(-1),books[0])
assert.equal(books[0].title,'Book 56')
assert.deepEqual(planned[0].books.map(b=>b.title),['Book 54','Book 55'])
assert.equal(planned.flatMap(s=>s.books).length,57)
assert(planned.some(s=>s.label==='Reading list'&&!s.books.length))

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
 assert.equal(await p.inputValue('#field'),'Computer Science')
 assert.equal(await p.inputValue('#shelf'),'')
 await p.selectOption('#field','Engineering')
 await p.selectOption('#shelf','9')
 assert.match(await p.textContent('#placement'),/Floor 1 · Case 09A/)
 await p.click('#cancel')
 assert.equal(await p.inputValue('#field'),'Computer Science')
 assert.equal(await p.inputValue('#shelf'),'')
 await p.click('#newCategory')
 await p.fill('#categoryName','  Space  Science  ')
 await p.selectOption('#shelf','33')
 assert.match(await p.textContent('#placement'),/Floor 4 · Case 33A/)
 await p.fill('#title','Published course')
 await p.click('#editor [type=submit]')
 assert.equal(await p.inputValue('#field'),'Space Science')
 assert.equal(await p.inputValue('#shelf'),'33')
 await p.click('#subjects button:has-text("Physics Laboratory")')
 const reserved=p.locator('#shelf option[value="33"]')
 assert(await reserved.evaluate(option=>option.disabled))
 await p.selectOption('#field','Space Science')
 assert(!await reserved.evaluate(option=>option.disabled))
 assert.match(await p.textContent('#placement'),/Case 33A/)
 await p.click('#editor [type=submit]')
 assert.equal(writes.length,0)
 await p.click('#publish')
 await p.waitForSelector('#info:has-text("Committed to GitHub")')
 assert.deepEqual(writes,[{body:{entries:[
  {id:'repo:csc155',title:'Published course',field:'Space Science',shelf:33},
  {id:'repo:phy071.1',field:'Space Science'}
 ],sha:'a'.repeat(40)},token:'mock-csrf'}])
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
 await p.setViewportSize({width:360,height:780})
 await p.selectOption('#shelf','15')
 await p.click('#editor [type=submit]')
 assert.equal(await p.inputValue('#shelf'),'15')
 assert.match(await p.textContent('#placement'),/Floor 2 · Case 15A/)
 assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 await p.click('#publish')
 await p.waitForSelector('#info:has-text("Saved on this device")')
 assert.deepEqual(await p.evaluate(()=>JSON.parse(localStorage['noesis.owner-demo'])),[
  {id:'repo:csc155',title:'Private demo edit',field:'Computer Science',shelf:15}
 ])
 await p.selectOption('#shelf','')
 await p.click('#editor [type=submit]')
 await p.click('#publish')
 await p.waitForSelector('#info:has-text("Saved on this device")')
 assert.deepEqual(await p.evaluate(()=>JSON.parse(localStorage['noesis.owner-demo'])),[
  {id:'repo:csc155',title:'Private demo edit'}
 ])
 await p.click('#add')
 assert(await p.isHidden('#shelf'))
 assert(await p.isVisible('#newCategory'))
 await p.goto(local+'/index.html#local-preview')
 assert.equal(await p.getAttribute('#owner','href'),worker+'/admin.html')
 assert.deepEqual(errors,[])
 console.log('Shelf overflow, Pages redirect, Worker session, categories, reservations, publish, failure handling and isolated demo passed.')
}finally{await browser.close()}
