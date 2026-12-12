function safeLink(value){
 try{const u=new URL(value);return u.protocol==='https:'&&!u.username&&!u.password?u.href:''}catch{return ''}
}
function artURL(key){
 if(/^covers\/[a-f0-9]{64}\.webp$/.test(key))return 'https://archivenoesis.github.io/'+key
 return 'art/'+(assets.some(a=>a.id===key)?key:'library')+'.webp'
}
function mergeCatalog(rows,entries){
 const overrides=new Map(entries.map(e=>[e.id,e]))
 const output=rows.map(([repo,code,title,field,description,colors,pages,art,topics])=>{
  const id='repo:'+repo.toLowerCase()
  const source='https://github.com/archivenoesis/'+encodeURIComponent(repo)
  const url=pages?'https://archivenoesis.github.io/'+encodeURIComponent(repo)+'/':source
  return {...{code,title,field,description,art,url},...overrides.get(id),id,repo,colors,source,topics}
 })
 for(const e of entries)if(/^link:[a-f0-9-]+$/.test(e.id))output.push({...e,repo:e.id,colors:'e9efff cddcff 2548a8',source:'',topics:''})
 return output.filter(e=>safeLink(e.url)).sort((a,b)=>Number(!!b.featured)-Number(!!a.featured)||(a.order??500)-(b.order??500)||a.code.localeCompare(b.code,'en',{numeric:true}))
}
function baseRows(repos){
 const items=new Map()
 for(const r of repos){
  const key=r.name.toLowerCase()
  if(['archivenoesis.github.io','.github'].includes(key))continue
  const original=defaults.find(c=>c[0].toLowerCase()===key)
  if(!original){items.set(key,classify(r));continue}
  const entry=[...original],tags=r.topics||[]
  entry[0]=r.name;entry[6]=r.has_pages;entry[8]=tags.join(' ')
  if(tags.some(t=>t.startsWith('field-')))entry[3]=classify(r)[3]
  const art=assets.find(a=>tags.includes('cover-'+a.id))
  if(art)entry[7]=art.id
  items.set(key,entry)
 }
 return [...items.values()]
}
async function discover(force=false){
 const cache=get('catalog.v2',null)
 if(!force&&cache&&Date.now()-cache.time<300000)return baseRows(cache.data)
 const data=[]
 for(let page=1;;page++){
  const response=await fetch('https://api.github.com/users/archivenoesis/repos?per_page=100&sort=full_name&page='+page,{signal:AbortSignal.timeout(12000)})
  if(!response.ok)throw Error('GitHub discovery unavailable')
  const batch=await response.json()
  for(const {name,description,topics,has_pages} of batch)data.push({name,description,topics,has_pages})
  if(batch.length<100)break
 }
 put('catalog.v2',{data,time:Date.now()})
 return baseRows(data)
}

const originals=[
['CSC155','CSC 155','Operating Systems','Computer Science','Study processes, threads, and CPU scheduling with lessons and mock exams.','e9efff cddcff 2548a8'],
['Phy071.1','PHY 071.1','Physics Laboratory','Physics','Practice error analysis and work through ten lab activities step by step.','e0f3ef bfe6df 046559'],
['Phy081','PHY 081','Light & Geometric Optics','Physics','Explore reflection and refraction with worked problems and a 160-question quiz bank.','f0ebfc ded1fa 6238a6'],
['Phy124','PHY 124','Probability','Physics','Review probability with worked examples, topic quizzes, and a mock exam.','fbefe2 f6d9bf 934414'],
['UTS','UTS','Understanding the Self','General Education','Explore psychology through interactive simulations and test your understanding.','fae8ee f5cfdc 972951']]
const originalArt=['macintosh','microscope','prism','dice','self']
const defaults=originals.map((r,i)=>[...r,true,originalArt[i],''])

function get(k,f){try{return JSON.parse(localStorage.getItem('noesis.'+k))??f}catch{return f}}
function put(k,v){try{localStorage.setItem('noesis.'+k,JSON.stringify(v))}catch{}}
