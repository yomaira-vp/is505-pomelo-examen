export const schema = {
  "projects": {
    "id": "string",
    "name": "string",
    "budget": "number",
    "color": "string"
  },
  "sessions": {
    "id": "string",
    "projectId": "string",
    "minutes": "number",
    "note": "string",
    "date": "string"
  }
}
export const example = {
  "projects": [
    {
      "id": "p1",
      "name": "Biblioteca",
      "budget": 10,
      "color": "#17658a"
    }
  ],
  "sessions": [
    {
      "id": "s1",
      "projectId": "p1",
      "minutes": 30,
      "note": "Diseño",
      "date": "2026-12-16"
    }
  ]
}
export const invalidExample = {...example, sessions:[{...example.sessions[0],projectId:"otro"}]}

function validDay(d){
  const date=new Date(d+'T00:00:00Z')
  return /^\d{4}-\d{2}-\d{2}$/.test(d) && Number.isFinite(+date) && date.toISOString().slice(0,10)===d
}

export function validate({projects,sessions}){
  if (projects.some(p=>!p.name.trim() || p.budget<0.5 || p.budget>10000 || !/^#[a-f0-9]{6}$/i.test(p.color))) return 'Revisa el nombre, el color y el presupuesto.'
  if (sessions.some(s=>!projects.some(p=>p.id===s.projectId) || !Number.isInteger(s.minutes)||s.minutes<1||s.minutes>1440||!validDay(s.date))) return 'La sesión requiere un proyecto, una fecha y una duración válida.'
}
