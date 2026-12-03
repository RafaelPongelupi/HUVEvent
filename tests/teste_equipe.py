"""Conferência da equipe: login ↔ nome na equipe, sugestões, ligar e travar.
Uso: python3 tests/teste_equipe.py"""
import os, json, threading, http.server, functools, sys
from datetime import date, timedelta
from playwright.sync_api import sync_playwright
AQUI = os.path.dirname(os.path.abspath(__file__)); REPO = os.path.dirname(AQUI); PORTA = 8783
H = functools.partial(http.server.SimpleHTTPRequestHandler, directory=REPO); H.log_message = lambda *a: None
srv = http.server.ThreadingHTTPServer(('127.0.0.1', PORTA), H); threading.Thread(target=srv.serve_forever, daemon=True).start()
MOCK = open(os.path.join(AQUI, 'mock-supabase.js')).read()
D = lambda n: (date.today() + timedelta(days=n)).isoformat()
DOCS = [
 ['vinculos','u_RAFA',{'id':'u_RAFA','nome':'Rafael'}], ['vinculos','u_CE',{'id':'u_CE','nome':'Cesar Bizutti'}],
 ['eventos','e1',{'id':'e1','nome':'Convenção ACME','status':'Ativo','fase':'producao','data':D(20)}],
 ['eventos','e2',{'id':'e2','nome':'Feira X','status':'Ativo','fase':'producao','data':D(40)}],
 ['pessoas','p_rafa',{'id':'p_rafa','nome':'Rafael','email':'rafa@x.com','tipo':'Equipe interna','eventoId':'e1'}],
 ['pessoas','p_ju',{'id':'p_ju','nome':'Juliane','email':'ju@x.com','tipo':'Equipe interna','eventoId':'e1'}],
 ['pessoas','p_ju2',{'id':'p_ju2','nome':'Juliane','email':'','tipo':'Equipe interna','eventoId':'e2'}],
 ['pessoas','p_br',{'id':'p_br','nome':'Bruno Albertini','email':'','tipo':'Equipe interna','eventoId':'e1'}],
 ['pessoas','p_br2',{'id':'p_br2','nome':'Bruno Albertini','email':'','tipo':'Equipe interna','eventoId':'e2'}],
 ['pessoas','p_ce',{'id':'p_ce','nome':'Cesar Bizutti','email':'cesar.antigo@y.com','tipo':'Equipe interna','eventoId':'e1'}],
 ['pessoas','p_fo',{'id':'p_fo','nome':'Gráfica Rápida','email':'','tipo':'Fornecedor','eventoId':'e1'}],
 ['tarefas','t1',{'id':'t1','eventoId':'e1','titulo':'A','status':'A fazer','responsavelId':'p_br','prazo':D(-1)}],
 ['tarefas','t2',{'id':'t2','eventoId':'e2','titulo':'B','status':'A fazer','responsavelId':'p_br2','prazo':D(0)}],
 ['tarefas','t3',{'id':'t3','eventoId':'e1','titulo':'C','status':'A fazer','responsavelId':'p_ju','prazo':D(2)}],
 ['tarefas','t4',{'id':'t4','eventoId':'e1','titulo':'D','status':'A fazer','responsavelId':'p_fo','prazo':D(3)}],
 ['tarefas','t5',{'id':'t5','eventoId':'e1','titulo':'E','status':'A fazer','responsavelId':'p_ce','prazo':D(3)}],
]
SEED = r"""(function(){const S=window.__SB;
S.users=[{id:'uid-rafa',email:'rafa@x.com',senha:'x'}];
S.perfis=[{user_id:'uid-rafa',legacy_id:'u_RAFA',nome:'Rafael',email:'rafa@x.com',is_admin:true},
 {user_id:'uid-ju',legacy_id:'u_JU',nome:'Juliane Silveira',email:'ju@x.com',is_admin:false},
 {user_id:'uid-br',legacy_id:'u_BR',nome:'Bruno',email:'bruno.albertini@x.com',is_admin:false},
 {user_id:'uid-ce',legacy_id:'u_CE',nome:'Cesar',email:'cesar@x.com',is_admin:false}];
S.session={user:{id:'uid-rafa',email:'rafa@x.com'},access_token:'t'};
%s.forEach(([c,i,d])=>S.docs.set(c+'\u0000'+i,{col:c,id:i,data:d,version:1}));})();""" % json.dumps(DOCS)
falhas = []
def ok(c, msg):
    print(('OK   ' if c else 'FALHA') + ' ' + msg)
    if not c: falhas.append(msg)
with sync_playwright() as p:
    b = p.chromium.launch(); erros = []
    pg = b.new_page(viewport={'width': 1366, 'height': 900}); pg.on('pageerror', lambda e: erros.append(str(e)))
    pg.route('**/vendor/supabase-2.120.0.js', lambda r: r.fulfill(body=MOCK + SEED, content_type='application/javascript'))
    pg.goto(f'http://127.0.0.1:{PORTA}/index.html')
    pg.wait_for_function("document.querySelector('#conn')?.textContent.includes('Compartilhado')", timeout=15000)
    pg.evaluate("abrirNotif()"); pg.click('[data-act=equipeConf]'); pg.wait_for_selector('#modal table')
    t = pg.inner_text('#modal')
    linha = lambda nome: pg.locator('#modal tr', has_text=nome).first.inner_text()
    ok('Não ligado' in linha('bruno.albertini@x.com'), 'Bruno (e-mail fora dos cadastros, sem nome confirmado) aparece como não ligado')
    ok(pg.locator('[data-act=eqLigar][data-n="Bruno Albertini"]').count() == 1, 'sugere ligar o Bruno a "Bruno Albertini"')
    ok('falta travar' in linha('ju@x.com') and 'nome não confirmado' in linha('ju@x.com') and '1 cadastro(s) sem e-mail' in linha('ju@x.com'), 'Juliane ligada pelo e-mail, mas falta travar')
    ok('e-mail diferente no cadastro: cesar.antigo@y.com' in linha('cesar@x.com'), 'Cesar: nome confirmado, e-mail do cadastro diferente do login')
    ok('Gráfica Rápida' in t and 'Bruno Albertini' in t.split('sem login')[1], 'nomes com tarefas e sem login listados')
    pg.click('[data-act=eqLigar][data-n="Bruno Albertini"]'); pg.wait_for_timeout(800)
    ok(pg.evaluate("S.vinculos.get('u_BR')?.nome") == 'Bruno Albertini', 'ligar grava o vínculo do Bruno')
    ok(pg.evaluate("['p_br','p_br2'].every(i=>S.pessoas.get(i).email==='bruno.albertini@x.com')"), 'e-mail do login gravado nos 2 cadastros do Bruno')
    pg.click('[data-act=eqTravarTodos]'); pg.wait_for_timeout(1200)
    ok(pg.evaluate("S.vinculos.get('u_JU')?.nome") == 'Juliane' and pg.evaluate("S.pessoas.get('p_ju2').email") == 'ju@x.com', 'travar todos: Juliane com nome confirmado e e-mail nos cadastros')
    ok(pg.evaluate("S.pessoas.get('p_ce').email") == 'cesar@x.com', 'travar corrige o e-mail antigo do Cesar')
    t = pg.inner_text('#modal')
    ok('Não ligados' in t and pg.locator('#modal .nk.crit b').inner_text() == '0' and pg.locator('#modal .nk.warn b').inner_text() == '0', 'depois: 0 não ligados e 0 por travar')
    ok('Gráfica Rápida' in t and 'Bruno Albertini' not in t.split('sem login')[1], 'restou só o fornecedor sem login')
    ok(pg.evaluate("[...window.__SB.docs.values()].filter(r=>r.col==='avisos').length") == 0, 'ajustes de cadastro não geram avisos')
    pg.evaluate("(async()=>{ISOWNER=false;const p=S.pessoas.get('p_ju');await save('pessoas',{...p,email:'outro@z.com',nome:'Ju'});ISOWNER=true})()"); pg.wait_for_timeout(300)
    ok(pg.evaluate("S.pessoas.get('p_ju').email") == 'ju@x.com' and pg.evaluate("S.pessoas.get('p_ju').nome") == 'Juliane', 'quem não é admin não consegue trocar nome/e-mail travados')
    ok(not erros, 'sem erros de JavaScript %s' % erros[:3])
    b.close()
srv.shutdown()
print(f'\n{len(falhas)} falha(s)'); sys.exit(1 if falhas else 0)
