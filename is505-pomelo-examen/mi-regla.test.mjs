import test from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';

const carpeta = new URL('./supabase/migrations/', import.meta.url);
const sql = fs.readdirSync(carpeta)
  .filter(f => f.endsWith('.sql'))
  .map(f => fs.readFileSync(new URL(f, carpeta), 'utf8'))
  .join('\n');

test('Un proyecto solo acepta entre 0.5 y 10000 horas', () => {
  const regla = sql.match(/budget between ([\d.]+) and ([\d.]+)/);
  assert.ok(regla, 'No existe la regla de horas');
  assert.equal(Number(regla[1]), 0.5);
  assert.equal(Number(regla[2]), 10000);
});