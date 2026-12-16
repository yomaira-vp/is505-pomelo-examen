import { randomBytes, createHash } from 'node:crypto'
import {workspace} from '../server/db.mjs'

export default async function handler(req, res) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.setHeader('Cache-Control', 'private, no-store')
  const reply = (status, body) => { res.statusCode = status; res.end(JSON.stringify(body)) }
  const fail = (code, error) => reply(code, {error})
  if (!['GET','PUT'].includes(req.method)) {
    res.setHeader('Allow', 'GET, PUT')
    return fail(405,'Método no admitido.')
  }
  if (req.headers['sec-fetch-site'] === 'cross-site') return fail(403,'Origen no admitido.')
  let token = (req.headers.cookie || '').match(/(?:^|;\s*)proyecto=([a-f0-9]{64})(?:;|$)/)?.[1]
  if (!token) {
    if (req.method !== 'GET') return fail(401,'Abre la aplicación antes de guardar.')
    token = randomBytes(32).toString('hex')
    res.setHeader('Set-Cookie','proyecto='+token+'; HttpOnly; SameSite=Strict; Path=/; Max-Age=2592000'+(process.env.VERCEL?'; Secure':''))
  }
  const id = createHash('sha256').update(token).digest('hex')
  let body
  if (req.method === 'PUT') {
    if (!/^application\/json\b/i.test(req.headers['content-type'] || '')) return fail(415,'Se necesita JSON.')
    if (Number(req.headers['content-length'])>300000) return fail(413,'Se superó el tamaño permitido.')
    try {
      if (req.body !== undefined) body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body
      else {
        const chunks=[]
        let size=0
        for await(const part of req) {
          size+=part.length
          if (size>300000) return fail(413,'Se superó el tamaño permitido.')
          chunks.push(part)
        }
        body=JSON.parse(Buffer.concat(chunks).toString('utf8'))
      }
      if (!body || JSON.stringify(body).length>300000) return fail(400,'Revisa el contenido.')
    } catch { return fail(400,'JSON inválido.') }
  }
  try { reply(200,await workspace(id, body)) }
  catch(e) {
    if ([409,422].includes(e.status)) return fail(e.status,e.message)
    console.error('Error de almacenamiento', e.name)
    return fail(503,'No se pudo conectar con la base de datos.')
  }
}
