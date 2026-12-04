// Teste da função supabase/functions/resumo com Supabase e Resend simulados (fetch interceptado).
// Uso: cd tools && npm install && cd .. && node tests/teste_resumo.mjs
import { build } from '../tools/node_modules/esbuild/lib/main.js';
import { fileURLToPath } from 'node:url'; import { dirname, join } from 'node:path'; import { tmpdir } from 'node:os';
const AQUI = dirname(fileURLToPath(import.meta.url)), SAIDA = join(tmpdir(), 'hub-resumo-teste.mjs');
await build({ entryPoints: [join(AQUI, '../supabase/functions/resumo/index.ts')], outfile: SAIDA, format: 'esm', platform: 'neutral', target: 'es2022', logLevel: 'warning' });
const hoje = new Intl.DateTimeFormat('en-CA',{timeZone:'America/Sao_Paulo'}).format(new Date());
const D = n => { const d = new Date(hoje+'T12:00:00Z'); d.setUTCDate(d.getUTCDate()+n); return d.toISOString().slice(0,10); };
const ENV = { SUPABASE_URL:'https://sb.test', SUPABASE_SERVICE_ROLE_KEY:'srv', RESEND_API_KEY:'re_x', RESUMO_SEGREDO:'seg123' };
const DOCS = [
 ['vinculos','u_JU',{nome:'Juliane'}],['vinculos','u_BR',{nome:'Bruno'}],
 ['pessoas','p_ju',{nome:'Juliane',email:'ju@x.com',eventoId:'e1'}],['pessoas','p_br',{nome:'Bruno',email:'',eventoId:'e1'}],['pessoas','p_sem',{nome:'Sem Nada',email:'sem@x.com'}],
 ['eventos','e1',{nome:'Convenção ACME',status:'Ativo'}],['eventos','e2',{nome:'Job perdido',status:'Perdido'}],
 ['tarefas','t1',{titulo:'Enviar layout',status:'A fazer',responsavelId:'p_ju',prazo:D(-2),eventoId:'e1'}],
 ['tarefas','t2',{titulo:'Confirmar buffet',status:'A fazer',responsavelId:'p_ju',prazo:D(0),eventoId:'e1'}],
 ['tarefas','t3',{titulo:'Futuro',status:'A fazer',responsavelId:'p_ju',prazo:D(5),eventoId:'e1'}],
 ['tarefas','t4',{titulo:'Feita',status:'Concluída',responsavelId:'p_ju',prazo:D(-5),eventoId:'e1'}],
 ['tarefas','t5',{titulo:'De job perdido',status:'A fazer',responsavelId:'p_ju',prazo:D(-5),eventoId:'e2'}],
 ['tarefas','t6',{titulo:'Do Bruno <b>',status:'A fazer',responsavelId:'p_br',prazo:D(0),eventoId:'e1'}],
 ['orcamento','c1',{item:'LED',responsavelFinId:'p_ju',dataPagamento:D(0),valorFechado:12400,eventoId:'e1'}],
 ['avisos','a1',{ts:Date.now()-36e5,tipo:'atribuida',para:'p_ju',tarefaId:'t3',eventoId:'e1',titulo:'Futuro',porId:'u_RAFA',porNome:'Rafael'}],
 ['avisos','a2',{ts:Date.now()-36e5,tipo:'prazo',para:'p_ju',tarefaId:'t1',eventoId:'e1',titulo:'Enviar layout',depois:D(-2),porId:'u_RAFA',porNome:'Rafael'}],
 ['carteiras/u_JU/leituras','avisos',{lidos:['a2']}],
 ['carteiras/u_JU/oportunidades','o1',{empresa:'Pixeon',titulo:'Summit',etapa:'proposta',proximoPasso:'Ligar',proximoData:D(-1)}],
 ['carteiras/u_BR/leituras','email',{resumoDiario:false}],
];
const PERFIS = [{user_id:'uid-ju',legacy_id:'u_JU',nome:'Juliane',email:'ju@x.com',is_admin:false},{user_id:'uid-br',legacy_id:'u_BR',nome:'Bruno',email:'br@x.com',is_admin:false},
 {user_id:'uid-rafa',legacy_id:'u_RAFA',nome:'Rafael',email:'rafa@x.com',is_admin:true},{user_id:'uid-sem',legacy_id:'u_SEM',nome:'Sem Nada',email:'sem@x.com',is_admin:false}];
const ENVIADOS = [], HIST = []; let MARCA = null;
globalThis.fetch = async (url, init={}) => {
  const u = new URL(url), h = new Headers(init.headers||{});
  const json = (o,s=200) => new Response(JSON.stringify(o),{status:s});
  if (u.host==='api.resend.com') { ENVIADOS.push(JSON.parse(init.body)); return json({id:'x'}); }
  if (u.pathname==='/auth/v1/user') { const t=h.get('authorization'); return t==='Bearer tok-rafa'?json({id:'uid-rafa',email:'rafa@x.com'}):t==='Bearer tok-ju'?json({id:'uid-ju'}):json({},401); }
  if (u.pathname==='/rest/v1/perfis') { const id=u.searchParams.get('user_id'); return json(id?PERFIS.filter(p=>'eq.'+p.user_id===id):PERFIS); }
  if (u.pathname==='/rest/v1/docs') {
    if (init.method==='POST') { const b=JSON.parse(init.body)[0]; if(b.col==='resumos')HIST.push(b); else MARCA=b; return json([]); }
    const col=u.searchParams.get('col');
    if (col==='eq.config') return json(MARCA?[{data:MARCA.data}]:[]);
    let rows=DOCS.map(([c,i,d])=>({col:c,id:i,data:d}));
    if (col.startsWith('in.(')) { const s=new Set(col.slice(4,-1).split(',')); rows=rows.filter(r=>s.has(r.col)); }
    else if (col.startsWith('like.')) { const pre=col.slice(5).replace('*',''); rows=rows.filter(r=>r.col.startsWith(pre)); }
    return json(rows);
  }
  return json({error:'?'+u.pathname},404);
};
globalThis.Deno = { env:{ get:k=>ENV[k] }, serve:h=>{ globalThis.H=h; } };
await import(SAIDA);
const call = (body, headers={}) => H(new Request('https://f/resumo',{method:'POST',headers:{'content-type':'application/json',...headers},body:JSON.stringify(body)})).then(async r=>[r.status,await r.json()]);
let falhas=0; const ok=(c,m)=>{console.log((c?'OK   ':'FALHA')+' '+m); if(!c) falhas++;};
ok((await call({}))[0]===401, 'sem segredo nem login: recusado');
ok((await call({},{authorization:'Bearer tok-ju'}))[0]===403, 'login comum (não admin): recusado');
let [st,sim] = await call({modo:'simular'},{authorization:'Bearer tok-rafa'});
const ju = sim.pessoas?.find(p=>p.email==='ju@x.com');
ok(st===200 && ENVIADOS.length===0, 'simular não envia nada');
ok(ju && ju.atrasadas===2 && ju.hoje===2 && ju.novidades===1, 'Juliane: 2 atrasadas (tarefa + passo comercial), 2 para hoje (tarefa + pagamento), 1 novidade não lida '+JSON.stringify(ju));
ok(!sim.pessoas.find(p=>p.email==='br@x.com'), 'quem desligou o resumo fica de fora');
ok(sim.pessoas.find(p=>p.email==='sem@x.com')?.recebe===false, 'quem não tem nada não recebe');
[st] = await call({modo:'teste'},{authorization:'Bearer tok-rafa'});
ok(st===200 && ENVIADOS.length===1 && ENVIADOS[0].to[0]==='rafa@x.com' && ENVIADOS[0].subject.startsWith('[Teste]'), 'teste envia só para o administrador');
ENVIADOS.length=0;
[st,sim] = await call({},{'x-hub-segredo':'seg123'});
ok(st===200 && sim.enviados===1 && ENVIADOS.length===1 && ENVIADOS[0].to[0]==='ju@x.com', 'rodada do dia: 1 e-mail (Juliane) '+JSON.stringify(sim));
const m = ENVIADOS[0]||{};
ok(/2 atrasada\(s\), 2 para hoje, 1 novidade/.test(m.subject||''), 'assunto objetivo: '+m.subject);
ok((m.html||'').includes('Enviar layout') && (m.html||'').includes('Pagamento: LED') && (m.html||'').includes('R$') && (m.html||'').includes('Comercial: Pixeon') && !(m.html||'').includes('De job perdido') && !(m.html||'').includes('Feita'), 'conteúdo certo (sem job perdido nem concluída)');
ok(HIST.length===1 && HIST[0].id===hoje && HIST[0].data.enviados.length===1 && HIST[0].data.enviados[0].email==='ju@x.com' && HIST[0].data.enviados[0].atrasadas===2 && HIST[0].data.enviados[0].ok===true && HIST[0].data.semPendencias.includes('Sem Nada'), 'histórico do dia gravado (quem recebeu, contagens e quem ficou sem pendências)');
ok((m.html||'').includes('hubevent.com.br/Bfrees') && (m.text||'').includes('ATRASADAS'), 'link do HUB e versão em texto');
ENVIADOS.length=0;
[st,sim] = await call({},{'x-hub-segredo':'seg123'});
ok(sim.jaEnviadoHoje===true && ENVIADOS.length===0, 'segunda chamada no mesmo dia não reenvia');
console.log(`\n${falhas} falha(s)`); process.exit(falhas?1:0);
