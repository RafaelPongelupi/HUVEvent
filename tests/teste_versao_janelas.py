"""Banner de versão nova, janelas largas (tarefa, registro, custo) e histórico do e-mail diário.
Uso: python3 tests/teste_versao_janelas.py"""
import os, json, threading, http.server, functools, re
from playwright.sync_api import sync_playwright
AQUI = os.path.dirname(os.path.abspath(__file__)); REPO = os.path.dirname(AQUI); PORTA = 8783
H = functools.partial(http.server.SimpleHTTPRequestHandler, directory=REPO); H.log_message = lambda *a: None
srv = http.server.ThreadingHTTPServer(('127.0.0.1', PORTA), H); threading.Thread(target=srv.serve_forever, daemon=True).start()
MOCK = open(os.path.join(AQUI, 'mock-supabase.js')).read()
INDEX = open(os.path.join(REPO, 'index.html')).read()
DOCS = [['vinculos','u_RAFA',{'id':'u_RAFA','nome':'Rafael'}],
 ['eventos','e1',{'id':'e1','nome':'Convenção','status':'Ativo','fase':'producao','data':'2027-03-18','proposta':'P-1'}],
 ['pessoas','p1',{'id':'p1','nome':'Ana','tipo':'Equipe interna','area':'Produção','eventoId':'e1'}],['pessoas','p0',{'id':'p0','nome':'Rafael','email':'rafa@x.com','tipo':'Equipe interna','area':'Comercial','eventoId':'e1'}],
 ['resumos','2026-12-03',{'id':'2026-12-03','dia':'2026-12-03','em':1,'enviados':[{'nome':'Juliane','email':'ju@x.com','atrasadas':2,'hoje':1,'novidades':0,'ok':True},{'nome':'Bruno','email':'br@x.com','atrasadas':0,'hoje':1,'novidades':1,'ok':False,'erro':'caixa cheia'}],'semPendencias':['Ana']}],
 ['resumos','2026-12-04',{'id':'2026-12-04','dia':'2026-12-04','em':2,'enviados':[{'nome':'Yasmin','email':'ya@x.com','atrasadas':1,'hoje':0,'novidades':0,'ok':True}],'semPendencias':[]}]]
SEED = r"""(function(){const S=window.__SB;
S.users=[{id:'uid-rafa',email:'rafa@x.com',senha:'x'}];
S.perfis=[{user_id:'uid-rafa',legacy_id:'u_RAFA',nome:'Rafael',email:'rafa@x.com',is_admin:true,ativo:true}];
S.session={user:{id:'uid-rafa',email:'rafa@x.com',last_sign_in_at:new Date().toISOString()},access_token:'t'};
%s.forEach(([c,i,d])=>S.docs.set(c+'\u0000'+i,{col:c,id:i,data:d,version:1}));})();""" % json.dumps(DOCS)
falhas = []
def ok(c, m):
    print(('OK   ' if c else 'FALHA') + ' ' + m)
    if not c: falhas.append(m)
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={'width': 1440, 'height': 900}); erros = []; pg.on('pageerror', lambda e: erros.append(str(e)))
    pg.route('**/vendor/supabase-2.120.0.js', lambda r: r.fulfill(body=MOCK + SEED, content_type='application/javascript'))
    nova = {'on': False}
    pg.route(re.compile(r'.*/index\.html\?v=\d+'), lambda r: r.fulfill(body=re.sub(r'/assets/app\.\w+\.js', '/assets/app.ffffffffff.js', INDEX) if nova['on'] else INDEX, content_type='text/html'))
    pg.goto(f'http://127.0.0.1:{PORTA}/index.html'); pg.wait_for_function("document.querySelector('#conn')?.textContent.includes('Compartilhado')", timeout=15000)
    ok(len(pg.evaluate('VERSAO_ATUAL')) >= 8, 'HUB sabe a própria versão')
    pg.evaluate('conferirVersao()'); pg.wait_for_timeout(300); ok(pg.locator('#faixaVersao').count() == 0, 'mesma versão: nada aparece')
    # ---- janelas largas
    pg.evaluate("UI.ev='e1';UI.tab='tarefas';location.hash='ev-e1';render()"); pg.click('[data-act=novaTarefa] >> nth=0'); pg.wait_for_selector('#mform')
    ok(pg.evaluate("document.querySelector('#modal').classList.contains('larga')&&document.querySelector('#mform').classList.contains('f4')"), 'nova tarefa: janela larga em 4 colunas')
    ok(pg.evaluate("getComputedStyle(document.querySelector('#mform')).gridTemplateColumns.split(' ').length") == 4, 'tarefa: 4 colunas de verdade')
    # ---- versão nova com janela aberta: só avisa
    nova['on'] = True; pg.evaluate('conferirVersao()'); pg.wait_for_selector('#faixaVersao', timeout=5000)
    ok('versão nova' in pg.inner_text('#faixaVersao'), 'janela aberta: aparece o aviso de versão nova, sem recarregar')
    pg.click('#modal [data-act=fechar] >> nth=0')
    pg.evaluate("UI.tab='registros';render()"); pg.click('[data-act=novoReg] >> nth=0'); pg.wait_for_selector('#mform')
    ok(pg.evaluate("document.querySelector('#modal').classList.contains('larga')"), 'novo registro: janela larga')
    ok(pg.evaluate("document.querySelector('#m_decisoes').closest('.fld').classList.contains('w2')&&!document.querySelector('#m_decisoes').closest('.fld').classList.contains('full')"), 'registro: decisões e próximos passos lado a lado')
    pg.click('#modal [data-act=fechar] >> nth=0')
    pg.evaluate("UI.tab='financeiro';render()"); pg.click('[data-act=novoOrc] >> nth=0'); pg.wait_for_selector('#mform')
    ok(pg.evaluate("document.querySelector('#modal').classList.contains('larga')"), 'novo custo de fornecedor: janela larga')
    pg.click('#modal [data-act=fechar] >> nth=0')
    pg.evaluate("UI.tab='tarefas';render()"); pg.click('[data-act=novaTarefa] >> nth=0'); pg.wait_for_selector('#mform')
    ok(pg.locator('#modal.larga').count() == 1, 'tarefa continua larga depois de outras janelas')
    pg.evaluate("bkModal('<p>x</p>')"); ok(not pg.evaluate("document.querySelector('#modal').classList.contains('larga')"), 'janelas simples voltam ao tamanho normal')
    pg.evaluate('fechar()')
    # ---- histórico do e-mail diário
    pg.evaluate("abrirNotif()")
    try: pg.wait_for_selector('[data-act=resumoHist]', state='attached', timeout=5000)
    except Exception: pass
    hb = pg.locator('[data-act=resumoHist]')
    ok(hb.count() >= 1, 'administrador vê "Histórico de envios"')
    pg.evaluate("modalHistResumo()"); pg.wait_for_selector('details.hist')
    t = pg.inner_text('#modal')
    ok(t.index('04/12/2026') < t.index('03/12/2026'), 'dias mais recentes primeiro')
    ok('Yasmin' in t and 'ya@x.com' in t, 'mostra quem recebeu no dia')
    pg.click('details.hist >> nth=1 >> summary'); t = pg.inner_text('#modal')
    ok('Juliane' in t and 'Falhou' in t and '1 falha(s)' in t and 'Sem pendências (não receberam): Ana' in t, 'mostra falhas e quem ficou sem pendências')
    pg.evaluate('fechar()')
    # ---- ninguém mexendo há 3 min: recarrega sozinho
    with pg.expect_navigation(timeout=8000):
        pg.evaluate('ULTIMO_TOQUE=Date.now()-4*60e3;conferirVersao()')
    ok(True, 'sem ninguém mexendo, a versão nova entra sozinha')
    ok(not erros, 'sem erros de JavaScript ' + str(erros[:3]))
    b.close()
print('\n' + ('TUDO OK' if not falhas else f'{len(falhas)} FALHA(S)'))
raise SystemExit(1 if falhas else 0)
