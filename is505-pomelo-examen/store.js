let revision = 0
let pending = Promise.resolve()

async function fetchWorkspace(options = {}) {
  const response = await fetch('/api/workspace', { cache: 'no-store', ...options })
  const payload = await response.json()
  if (!response.ok) throw new Error(payload.error || 'No se pudo acceder a los datos.')
  revision = payload.revision
  return payload.data
}

export function loadWorkspace() {
  return fetchWorkspace()
}

export function saveWorkspace(data) {
  const copy = structuredClone(data)
  const write = pending.then(() => fetchWorkspace({
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({data: copy, revision})
  }))
  pending = write.catch(() => {})
  return write
}
