"""Velocidade, piscadas e cópia local (cache) do HUB, com dados fictícios.
Uso: python3 tests/teste_desempenho.py   (precisa de: pip install playwright && playwright install chromium)"""
import os, json, threading, http.server, functools, time, sys
from playwright.sync_api import sync_playwright

AQUI = os.path.dirname(os.path.abspath(__file__)); REPO = os.path.dirname(AQUI); PORTA = 8776
H = functools.partial(http.server.SimpleHTTPRequestHandler, directory=REPO); H.log_message = lambda *a: None
srv = http.server.ThreadingHTTPServer(('127.0.0.1', PORTA), H); threading.Thread(target=srv.serve_forever, daemon=True).start()
MOCK = open(os.path.join(AQUI, 'mock-supabase.js')).read()
SEED = r"""(function(){const S=window.__SB;S.lat=+(sessionStorage.getItem('lat')||120);
S.users=[{id:'uid-rafa',email:'rafael@x.com',senha:'x'}];
S.perfis=[{user_id:'uid-rafa',legacy_id:'u_RAFA',nome:'Rafael',email:'rafael@x.com',is_admin:true}];
if(!sessionStorage.getItem('semSessao'))S.session={user:{id:'uid-rafa',email:'rafael@x.com'},access_token:'t'};
const put=(c,i,d)=>S.docs.set(c+'\u0000'+i,{col:c,id:i,data:d,version:1}), agora=Date.now();
put('vinculos','u_RAFA',{id:'u_RAFA',nome:'Rafael'});
const fases=['briefing','proposta','preproducao','producao','posevento'];
for(let e=0;e<12;e++){put('eventos','e'+e,{id:'e'+e,nome:'Evento fictício '+e,cliente:'Cliente '+(e%4),fase:fases[e%5],data:new Date(agora+(e*20-40)*864e5).toISOString().slice(0,10),status:'Ativo',criadoEm:1,atualizadoEm:1});
  for(let t=0;t<16;t++)put('tarefas','t'+e+'_'+t,{id:'t'+e+'_'+t,eventoId:'e'+e,titulo:'Tarefa '+t,status:t%3?'A fazer':'Feito',prazo:new Date(agora+(t-5)*864e5).toISOString().slice(0,10),responsavel:'Pessoa '+(t%6),atualizadoEm:1});
  for(let o=0;o<9;o++)put('orcamento','o'+e+'_'+o,{id:'o'+e+'_'+o,eventoId:'e'+e,item:'Item '+o,categoria:'Cenografia',custoPrevisto:1000*(o+1)+e*37,dataPagamento:new Date(agora+(o*3)*864e5).toISOString().slice(0,10),atualizadoEm:1});}
for(let i=0;i<1000;i++)put('atividade','a'+i,{id:'a'+i,ts:agora-i*6e4,eventoId:'e'+(i%12),texto:'atividade '+i});
put('carteiras/u_RAFA/oportunidades','op1',{id:'op1',empresa:'Lead fictício',titulo:'X'});
if(sessionStorage.getItem('mudar')){const r=S.docs.get('eventos\u0000e0');r.data={...r.data,nome:'MUDOU NO SERVIDOR'};r.version++}
})();"""
falhas = []
def ok(c, msg):
    print(('OK   ' if c else 'FALHA') + ' ' + msg)
    if not c: falhas.append(msg)
CHAVES = """new Promise(r=>{const q=indexedDB.open('hub-cache');q.onsuccess=()=>{const d=q.result;if(!d.objectStoreNames.contains('c'))return r([]);const t=d.transaction('c').objectStore('c').getAllKeys();t.onsuccess=()=>r(t.result)}})"""

with sync_playwright() as p:
    b = p.chromium.launch(); ctx = b.new_context(viewport={'width': 1366, 'height': 768}); pg = ctx.new_page(); erros = []
    pg.on('pageerror', lambda e: erros.append(str(e)))
    pg.route('**/vendor/supabase-2.120.0.js', lambda r: r.fulfill(body=MOCK + SEED, content_type='application/javascript'))
    pg.add_init_script("""new MutationObserver(ms=>ms.forEach(m=>{if(m.target.id==='main'&&m.type==='childList')window.__W=(window.__W||0)+1})).observe(document,{childList:true,subtree:true});""")
    def abrir():
        t0 = time.time(); pg.goto(f'http://127.0.0.1:{PORTA}/index.html')
        pg.wait_for_function("document.querySelectorAll('#nav .navitem').length>5", timeout=30000); t1 = time.time()
        pg.wait_for_function("document.querySelector('#conn')?.textContent.includes('Compartilhado')", timeout=30000)
        return t1 - t0
    pg.goto(f'http://127.0.0.1:{PORTA}/index.html'); pg.evaluate("sessionStorage.setItem('lat','500')")
    t1 = abrir(); print(f'     1ª abertura (sem cópia, 0,5 s por pedido): jobs em {t1:.2f}s')
    ok(t1 < 2.5, 'configurações e coleções carregam em paralelo')
    pg.wait_for_timeout(2500)
    ks = pg.evaluate(CHAVES)
    ok(any('col:eventos' in k for k in ks), 'cópia local guardada')
    ok(not any(('oportun' in k or 'oppativ' in k or 'carteiras' in k) for k in ks), 'Comercial fica fora da cópia local')
    pg.evaluate("sessionStorage.setItem('mudar','1')")
    t2 = abrir(); print(f'     2ª abertura (com cópia): jobs em {t2:.2f}s')
    ok(t2 < t1, 'reabrir com a cópia é mais rápido')
    ok('MUDOU NO SERVIDOR' in pg.inner_text('#nav'), 'o servidor atualiza a tela depois da cópia')
    pg.evaluate("sessionStorage.setItem('lat','60')"); abrir(); pg.wait_for_timeout(1500)
    w0 = pg.evaluate('window.__W||0')
    pg.evaluate("(()=>{const S=window.__SB;[...S.docs.values()].filter(r=>r.col==='tarefas').slice(0,5).forEach(r=>S.gravarExterno('tarefas',r.id,JSON.parse(JSON.stringify(r.data))))})()")
    pg.wait_for_timeout(1500)
    ok(pg.evaluate('window.__W||0') == w0, 'regravação sem mudança não redesenha a tela (sem piscar)')
    pg.evaluate("(()=>{const S=window.__SB;const r=S.docs.get('eventos\\u0000e1');S.gravarExterno('eventos','e1',{...r.data,nome:'NOME REMOTO'})})()")
    pg.wait_for_timeout(1200)
    ok('NOME REMOTO' in pg.inner_text('#nav'), 'mudança de outra pessoa aparece na tela')
    pg.evaluate("(()=>{const S=window.__SB;for(let i=0;i<3;i++)S.gravarExterno('atividade','novo'+i,{id:'novo'+i,ts:Date.now()+i,texto:'n'})})()")
    pg.wait_for_timeout(1200)
    ok(pg.evaluate("S.atividade.size") == 400 and pg.evaluate("[...S.atividade.values()].sort((a,b)=>b.ts-a.ts)[0].id") == 'novo2', 'atividades novas entram sem baixar a lista de novo')
    for w in (1920, 1366, 1100, 900):
        pg.set_viewport_size({'width': w, 'height': 800}); pg.wait_for_timeout(300)
        cortes = pg.evaluate("[...document.querySelectorAll('.kpi .v')].filter(e=>e.scrollWidth>e.clientWidth+1).length")
        ok(cortes == 0, f'números dos cards cabem em {w}px')
    pg.set_viewport_size({'width': 1366, 'height': 768})
    pg.evaluate("sessionStorage.setItem('semSessao','1')")
    pg.click('#hubSair'); pg.wait_for_selector('#hubAuth #aEmail', timeout=10000)
    ok(pg.evaluate(CHAVES) == [], 'Sair apaga a cópia local e volta para o login')
    ok(not erros, 'sem erros de JavaScript %s' % erros[:3])
    b.close()
srv.shutdown()
print(f'\n{len(falhas)} falha(s)'); sys.exit(1 if falhas else 0)
