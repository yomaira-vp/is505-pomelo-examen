import {schema,validate} from './domain.mjs'

const invalid = msg => Object.assign(new Error(msg),{status:422})
const conflict = () => Object.assign(new Error('Se guardó otra versión. Actualiza la página.'),{status:409})

function clean(input) {
  if (!input || typeof input !== 'object') throw invalid('Faltan datos.')
  const result = {}
  for (const [name, fields] of Object.entries(schema)) {
    if (!Array.isArray(input[name]) || input[name].length > 1000) throw invalid('Revisa el número de registros.')
    const ids = new Set()
    result[name] = input[name].map(obj => {
      const row = {}
      for (const [field, kind] of Object.entries(fields)) {
        const x = obj?.[field]
        const good = kind === 'string' ? typeof x === 'string' && x.length <= 512
          : kind === 'number' ? Number.isFinite(x) && x >= 0 && x <= 1000000 : typeof x === 'boolean'
        if (!good) throw invalid('Hay un valor inválido en '+field+'.')
        row[field]=x
      }
      if (!row.id.trim() || ids.has(row.id)) throw invalid('Identificador vacío o repetido.')
      ids.add(row.id)
      return row
    })
  }
  const message = validate(result)
  if (message) throw invalid(message)
  return result
}

export async function workspace(id, change) {
  if(!/^[a-f0-9]{64}$/.test(id)) throw invalid('Sesión inválida.')
  if(change && (!Number.isSafeInteger(change.revision)||change.revision<0)) throw invalid('Falta la revisión.')
  const query=change ? {expected:change.revision,payload:clean(change.data)} : {expected:null,payload:null}
  const root=process.env.SUPABASE_URL?.replace(/\/+$/,'')
  const key=process.env.SUPABASE_PUBLISHABLE_KEY
  if(!root||!key)throw new Error('Falta configurar Supabase.')
  const res=await fetch(root+'/rest/v1/rpc/is505_pomelo',{
    method:'POST',
    headers:{'Content-Type':'application/json',apikey:key,'x-workspace':id},
    signal:AbortSignal.timeout(12000),body:JSON.stringify(query)
  })
  const result=await res.json()
  if(res.status===409 || result?.conflict) throw conflict()
  if(!res.ok){
    if(/^2[23]/.test(result?.code)) throw invalid('Revisa los datos y las relaciones entre registros.')
    throw new Error('Error de conexión a PostgreSQL.')
  }
  if(!Number.isSafeInteger(result?.revision))throw new Error('Respuesta de Supabase no válida.')
  return result
}
