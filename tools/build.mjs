// Gera os arquivos publicados do HUB a partir de src/:
//   src/app.css, src/app.js, src/hub-supabase.js  ->  assets/<nome>.<hash>.(css|js)  (compactados)
//   src/index.html                                ->  index.html (aponta para os arquivos novos)
// O nome muda sempre que o conteúdo muda, então o navegador pode guardar esses arquivos por 1 ano.
// Uso:  cd tools && npm install && node build.mjs
import { transform } from 'esbuild';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, readdirSync, unlinkSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');
const SRC = join(RAIZ, 'src'), OUT = join(RAIZ, 'assets');
mkdirSync(OUT, { recursive: true });
for (const f of readdirSync(OUT)) if (/^(app|hub)\.[0-9a-f]{10}\.(css|js)$/.test(f)) unlinkSync(join(OUT, f));

async function gerar(origem, nome, loader) {
  const codigo = readFileSync(join(SRC, origem), 'utf8');
  // scripts clássicos: o minificador não renomeia nomes globais (o HTML e os outros scripts dependem deles)
  const r = await transform(codigo, { loader, minify: true, target: 'es2020', legalComments: 'none', charset: 'utf8' });
  const hash = createHash('sha256').update(r.code).digest('hex').slice(0, 10);
  const arq = `${nome}.${hash}.${loader}`;
  writeFileSync(join(OUT, arq), r.code);
  console.log(`${origem.padEnd(18)} ${(codigo.length / 1024).toFixed(0).padStart(4)} KB -> assets/${arq} ${(r.code.length / 1024).toFixed(0)} KB`);
  return '/assets/' + arq;
}

const css = await gerar('app.css', 'app', 'css');
const hub = await gerar('hub-supabase.js', 'hub', 'js');
const js = await gerar('app.js', 'app', 'js');
let html = readFileSync(join(SRC, 'index.html'), 'utf8');
for (const [k, v] of Object.entries({ CSS: css, JS: js, HUB: hub })) {
  if (!html.includes(`{{${k}}}`)) throw new Error('marcador ausente: ' + k);
  html = html.replace(`{{${k}}}`, v);
}
writeFileSync(join(RAIZ, 'index.html'), html.replace(/^<!DOCTYPE html>\n/i, '<!DOCTYPE html>\n<!-- Arquivo gerado por tools/build.mjs a partir de src/index.html. Edite src/ e rode o build. -->\n'));
// as páginas auxiliares (convites, importação) usam a mesma camada de dados
for (const pag of ['convites.html', 'importar.html']) {
  let t; try { t = readFileSync(join(RAIZ, pag), 'utf8'); } catch { continue; }
  const novo = t.replace(/src="\/?(?:hub-supabase\.js|assets\/hub\.[0-9a-f]{10}\.js)"/, `src="${hub}"`);
  if (novo === t && !t.includes(hub)) throw new Error('não achei a camada de dados em ' + pag);
  writeFileSync(join(RAIZ, pag), novo);
}
console.log('index.html gerado');
