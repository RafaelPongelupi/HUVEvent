"""Quem criou a tarefa (cartão do kanban) e "Avisar" pessoas em Comunicação & Docs e nas tarefas.
Uso: python3 tests/teste_marcar.py"""
import os, json, threading, http.server, functools
from playwright.sync_api import sync_playwright
AQUI = os.path.dirname(os.path.abspath(__file__)); REPO = os.path.dirname(AQUI); PORTA = 8787
H = functools.partial(http.server.SimpleHTTPRequestHandler, directory=REPO); H.log_message = lambda *a: None
srv = http.server.ThreadingHTTPServer(('127.0.0.1', PORTA), H); threading.Thread(target=srv.serve_forever, daemon=True).start()
MOCK = open(os.path.join(AQUI, 'mock-supabase.js')).read()
DOCS = [
 ['vinculos','u_RAFA',{'id':'u_RAFA','nome':'Rafael'}], ['vinculos','u_AN',{'id':'u_AN','nome':'Ana'}],
 ['eventos','e1',{'id':'e1','nome':'Convenção ACME','status':'Ativo','fase':'producao','data':'2027-02-10','numProposta':'P-1'}],
 ['pessoas','p_ra',{'id':'p_ra','nome':'Rafael','email':'rafa@x.com','tipo':'Equipe interna','area':'Comercial','eventoId':'e1'}],
 ['pessoas','p_an',{'id':'p_an','nome':'Ana','email':'ana@x.com','tipo':'Equipe interna','area':'Produção','eventoId':'e1'}],
 ['pessoas','p_br',{'id':'p_br','nome':'Bruno','email':'br@x.com','tipo':'Equipe interna','area':'Produção','eventoId':'e1'}],
 ['pessoas','p_ca',{'id':'p_ca','nome':'Carla','email':'ca@x.com','tipo':'Equipe interna','area':'Atendimento','eventoId':'e1'}],
 ['pessoas','p_di',{'id':'p_di','nome':'Diego','email':'di@x.com','tipo':'Freelancer','eventoId':'e1'}],
 ['pessoas','p_cl',{'id':'p_cl','nome':'Cliente X','email':'cl@x.com','tipo':'Cliente','eventoId':'e1'}],
 ['tarefas','t1',{'id':'t1','eventoId':'e1','titulo':'Montar palco','status':'A fazer','fase':'producao','responsavelId':'p_br','prazo':'2027-02-01','criadoPor':'u_AN','criadoEm':1764900000000}],
]
def seed(uid, email):
    return r"""(function(){const S=window.__SB;
S.users=[{id:'uid-rafa',email:'rafa@x.com',senha:'x'}];
S.perfis=[{user_id:'uid-rafa',legacy_id:'u_RAFA',nome:'Rafael',email:'rafa@x.com',is_admin:true,ativo:true},{user_id:'uid-an',legacy_id:'u_AN',nome:'Ana',email:'ana@x.com',is_admin:false,ativo:true}];
S.session={user:{id:'%s',email:'%s',last_sign_in_at:new Date().toISOString()},access_token:'t'};
%s.forEach(([c,i,d])=>S.docs.set(c+'\u0000'+i,{col:c,id:i,data:d,version:1}));})();""" % (uid, email, json.dumps(DOCS))
falhas = []
def ok(c, msg):
    print(('OK   ' if c else 'FALHA') + ' ' + msg)
    if not c: falhas.append(msg)
with sync_playwright() as p:
    b = p.chromium.launch(); erros = []
    pg = b.new_page(viewport={'width': 1366, 'height': 900}); pg.on('pageerror', lambda e: erros.append(str(e)))
    pg.route('**/vendor/supabase-2.120.0.js', lambda r: r.fulfill(body=MOCK + seed('uid-rafa', 'rafa@x.com'), content_type='application/javascript'))
    pg.goto(f'http://127.0.0.1:{PORTA}/index.html')
    pg.wait_for_function("document.querySelector('#conn')?.textContent.includes('Compartilhado')", timeout=15000)
    # 1. cartão mostra quem criou
    pg.evaluate("UI.ev='e1';UI.tab='tarefas';location.hash='ev-e1';render()"); pg.wait_for_timeout(500); pg.wait_for_selector('.tcard[data-id=t1]', timeout=8000)
    ok('Criada por Ana' in pg.inner_text('.tcard[data-id=t1]'), 'cartão do kanban: "Criada por Ana"')
    pg.click('.tcard[data-id=t1]'); pg.wait_for_selector('#mform')
    ok('Criada por Ana' in pg.inner_text('#modal'), 'tarefa aberta mostra quem criou')
    ok(pg.locator('#mform [data-avisar][value=p_ra]').count() == 0 and pg.locator('#mform [data-avisar][value=p_cl]').count() == 0, '"Avisar" não lista você nem o cliente')
    pg.check('#mform [data-avisar][value=p_ca]'); pg.check('#mform [data-avisar][value=p_br]'); pg.click('#mform button[type=submit]'); pg.wait_for_timeout(800)
    ok(pg.evaluate("S.tarefas.get('t1').avisar") == ['p_br', 'p_ca'], 'tarefa guarda quem acompanha')
    av = pg.evaluate("[...window.__SB.docs.values()].filter(r=>r.col==='avisos').map(r=>r.data)")
    ok([a['para'] for a in av if a['tipo'] == 'marcado'] == ['p_ca'], 'aviso só para a Carla (Bruno já é o responsável)')
    # nova tarefa: criador sou eu
    pg.click('[data-act=novaTarefa]'); pg.wait_for_selector('#mform'); pg.fill('#m_titulo', 'Book do evento'); pg.click('#mform button[type=submit]'); pg.wait_for_timeout(600)
    ok(pg.locator('.tcard', has_text='Book do evento').first.inner_text().count('Criada por Rafael') == 1, 'tarefa nova: "Criada por Rafael"')
    # 2. registro com "Avisar" por área
    pg.evaluate("UI.tab='registros';render()"); pg.click('[data-act=novoReg] >> nth=0'); pg.wait_for_selector('#mform .avisar')
    t = pg.inner_text('#mform .avisar')
    ok('Produção (2)' in t and 'Atendimento (1)' in t and 'Toda a equipe (4)' in t, 'botões por área com contagem')
    ok('1 pessoa(s) sem área' in t, 'avisa quem está sem área (Diego)')
    pg.fill('#m_titulo', 'Book do evento v2'); pg.click('[data-act=avArea][data-area="Produção"]')
    ok(pg.evaluate("[...document.querySelectorAll('[data-avisar]:checked')].map(i=>i.value)") == ['p_an', 'p_br'], 'botão Produção marca Ana e Bruno')
    pg.click('[data-act=avArea][data-area="Atendimento"]'); pg.click('#mform button[type=submit]'); pg.wait_for_timeout(900)
    r = pg.evaluate("list('registros','e1').find(r=>r.titulo==='Book do evento v2')")
    ok(r and sorted(r['avisar']) == ['p_an', 'p_br', 'p_ca'], 'registro guarda os avisados')
    ok('Avisados: Ana, Bruno, Carla' in pg.inner_text('.card'), 'registro mostra "Avisados: Ana, Bruno, Carla"')
    av = pg.evaluate("[...window.__SB.docs.values()].filter(r=>r.col==='avisos').map(r=>r.data).filter(a=>a.registroId)")
    ok(sorted(a['para'] for a in av) == ['p_an', 'p_br', 'p_ca'], '3 avisos do registro gravados')
    # editar e adicionar só o Diego: só ele recebe aviso novo
    pg.click(f"[data-act=editReg][data-id=\"{r['id']}\"]"); pg.wait_for_selector('#mform .avisar')
    ok(pg.is_checked('#mform [data-avisar][value=p_an]'), 'ao editar, quem já foi avisado vem marcado')
    pg.check('#mform [data-avisar][value=p_di]'); pg.click('#mform button[type=submit]'); pg.wait_for_timeout(900)
    av = pg.evaluate("[...window.__SB.docs.values()].filter(r=>r.col==='avisos').map(r=>r.data).filter(a=>a.registroId)")
    ok(len(av) == 4 and any(a['para'] == 'p_di' for a in av), 'editar: só o Diego recebe aviso novo')
    pg.close()
    # 3. Ana vê o aviso no sino e abre o registro
    pg = b.new_page(viewport={'width': 1366, 'height': 900}); pg.on('pageerror', lambda e: erros.append(str(e)))
    seedAna = seed('uid-an', 'ana@x.com') + "(function(){const S=window.__SB;S.docs.set('avisos\\u0000av1',{col:'avisos',id:'av1',version:1,data:{id:'av1',ts:Date.now(),tipo:'marcado',para:'p_an',alvo:'registro',registroId:'r9',eventoId:'e1',titulo:'Book do evento',porId:'u_RAFA',porNome:'Rafael'}});S.docs.set('registros\\u0000r9',{col:'registros',id:'r9',version:1,data:{id:'r9',eventoId:'e1',tipo:'Outro',titulo:'Book do evento',data:'2026-12-04',avisar:['p_an']}})})();"
    pg.route('**/vendor/supabase-2.120.0.js', lambda r: r.fulfill(body=MOCK + seedAna, content_type='application/javascript'))
    pg.goto(f'http://127.0.0.1:{PORTA}/index.html')
    pg.wait_for_function("document.querySelector('#conn')?.textContent.includes('Compartilhado')", timeout=15000)
    pg.evaluate("abrirNotif()"); pg.wait_for_selector('#drawer [data-reg=r9]')
    ok('Rafael marcou você em Comunicação & Docs' in pg.inner_text('#drawer'), 'sino da Ana: "Rafael marcou você em Comunicação & Docs"')
    pg.click('#drawer [data-reg=r9]'); pg.wait_for_selector('.rec[data-rid=r9]', timeout=5000)
    ok(pg.evaluate("UI.tab") == 'registros', 'clique leva à aba Comunicação & Docs, no registro')
    ok(not erros, 'sem erros de JavaScript ' + ('' if not erros else str(erros[:3])))
    b.close()
print('\n' + ('TUDO OK' if not falhas else f'{len(falhas)} FALHA(S)'))
raise SystemExit(1 if falhas else 0)
