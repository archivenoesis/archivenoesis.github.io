// Serve only the public site. The owner Worker runs separately.
import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
const types={html:'text/html',js:'text/javascript',css:'text/css',svg:'image/svg+xml',webp:'image/webp',png:'image/png',json:'application/json',txt:'text/plain',md:'text/plain'}
createServer(async (req,res)=>{
 const path=req.url.split('?')[0]
 const name=path==='/'?'/index.html':path
 const type=types[name.split('.').pop()]
 if(!/^\/(?:(?:vendor|art|covers)\/)?[\w-]+(?:\.[\w-]+)+$/.test(name)||typeof type!=='string'){
  res.writeHead(404).end();return
 }
 try{
  const data=await readFile(new URL('./dist'+name,import.meta.url))
  res.writeHead(200,{'Content-Type':type,'Cache-Control':'no-store'}).end(data)
 }catch{res.writeHead(404).end()}
}).listen(8000,'127.0.0.1',()=>console.log('ArchiveNoesis running at http://127.0.0.1:8000/'))
