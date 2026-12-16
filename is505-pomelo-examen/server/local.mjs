import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {extname} from 'node:path'
import handler from '../api/workspace.js'
const types={'.css':'text/css','.js':'text/javascript','.svg':'image/svg+xml','.html':'text/html','.png':'image/png'}
const server=createServer(async(req,res)=>{
  const path = new URL(req.url,'http://localhost').pathname
  if(path==='/api/workspace') return handler(req,res)
  const file=path==='/'?'/index.html':path
  if(!/^\/[a-z0-9_\-/\.]+$/i.test(file)||file.includes('..')){res.writeHead(400);res.end();return}
  try{
    const bytes=await readFile('dist'+file)
    res.writeHead(200,{'Content-Type':(types[extname(file)]||'text/plain')+'; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'})
    res.end(bytes)
  } catch { res.writeHead(404);res.end('Recurso no encontrado') }
})
server.listen(Number(process.env.PORT||3000),process.env.HOST||'127.0.0.1',()=>console.log('Servidor listo en el puerto', server.address().port))
