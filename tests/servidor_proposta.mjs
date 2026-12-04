// Servidor de teste: roda a função supabase/functions/proposta de verdade, com banco em memória.
// Usado por tests/teste_aceite.py. Uso: node tests/servidor_proposta.mjs <porta>
import { build } from '../tools/node_modules/esbuild/lib/main.js';
import { fileURLToPath } from 'node:url'; import { dirname, join } from 'node:path'; import { tmpdir } from 'node:os'; import http from 'node:http';
const AQUI = dirname(fileURLToPath(import.meta.url)), SAIDA = join(tmpdir(), 'hub-proposta-servidor.mjs'), PORTA = +process.argv[2] || 8790;
await build({ entryPoints: [join(AQUI, '../supabase/functions/proposta/index.ts')], outfile: SAIDA, format: 'esm', platform: 'neutral', target: 'es2022', logLevel: 'warning' });
const ENV = { SUPABASE_URL: 'https://sb.test', SUPABASE_SERVICE_ROLE_KEY: 'srv', RESEND_API_KEY: 're_x', ALERTA_EMAIL: 'rafa@bfrees.com.br' };
const DB = new Map(), EMAILS = [];
const real = globalThis.fetch;
globalThis.fetch = async (url, init = {}) => {
  const u = new URL(url), json = (o, s = 200) => new Response(JSON.stringify(o), { status: s });
  if (u.host === 'api.resend.com') { EMAILS.push(JSON.parse(init.body)); return json({ id: 'x' }); }
  if (u.host !== 'sb.test') return real(url, init);
  const m = init.method || 'GET';
  if (m === 'POST') { const b = JSON.parse(init.body), k = b.col + '/' + b.id; if (DB.has(k)) return json({}, 409); DB.set(k, { col: b.col, id: b.id, data: b.data, version: b.version }); return new Response(null, { status: 201 }); }
  const col = u.searchParams.get('col').slice(3), id = u.searchParams.get('id').slice(3), k = col + '/' + id, d = DB.get(k);
  if (m === 'PATCH') { const v = +u.searchParams.get('version').slice(3); if (!d || d.version !== v) return json([]); const b = JSON.parse(init.body); DB.set(k, { ...d, data: b.data, version: b.version }); return json([{ id }]); }
  return json(d ? [{ data: d.data, version: d.version }] : []);
};
globalThis.Deno = { env: { get: (k) => ENV[k] }, serve: (h) => { globalThis.H = h; } };
await import(SAIDA);
http.createServer(async (req, res) => {
  const corpo = await new Promise((ok) => { let b = ''; req.on('data', (c) => (b += c)); req.on('end', () => ok(b)); });
  const env = (o, s = 200) => { res.writeHead(s, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' }); res.end(JSON.stringify(o)); };
  if (req.url === '/__seed') { const d = JSON.parse(corpo); DB.set(d.col + '/' + d.id, { ...d, version: 1 }); return env({ ok: true }); }
  if (req.url === '/__db') return env({ docs: [...DB.values()], emails: EMAILS });
  const r = await globalThis.H(new Request('http://x' + req.url, { method: req.method, headers: { ...req.headers, 'x-forwarded-for': '189.45.10.20' }, body: req.method === 'GET' || req.method === 'OPTIONS' ? undefined : corpo }));
  res.writeHead(r.status, Object.fromEntries(r.headers)); res.end(await r.text());
}).listen(PORTA, '127.0.0.1', () => console.log('pronto ' + PORTA));
