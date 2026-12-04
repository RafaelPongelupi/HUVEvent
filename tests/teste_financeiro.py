"""Aba Financeiro do job: margem prevista × projetada item a item, alerta e aprovação de custos (>5% acima do previsto).
Uso: python3 tests/teste_financeiro.py"""
import os, json, threading, http.server, functools
from playwright.sync_api import sync_playwright
AQUI = os.path.dirname(os.path.abspath(__file__)); REPO = os.path.dirname(AQUI); PORTA = 8780
H = functools.partial(http.server.SimpleHTTPRequestHandler, directory=REPO); H.log_message = lambda *a: None
srv = http.server.ThreadingHTTPServer(('127.0.0.1', PORTA), H); threading.Thread(target=srv.serve_forever, daemon=True).start()
MOCK = open(os.path.join(AQUI, 'mock-supabase.js')).read()
itens = [{'id':'i1','c':'esp','n':'Locação do espaço','q':1,'t':'Diária','p':2,'u':18000,'nota':'ND','inc':'INCLUSO'},
 {'id':'i2','c':'tec','n':'Painel de LED','q':32,'t':'m²','p':2,'u':450,'nota':'NF','inc':'INCLUSO'},
 {'id':'i3','c':'tec','n':'Sonorização','q':1,'t':'Verba','p':2,'u':9500,'nota':'NF','inc':'INCLUSO'}]
DOCS = [['vinculos','u_RAFA',{'id':'u_RAFA','nome':'Rafael'}],['vinculos','u_AN',{'id':'u_AN','nome':'Ana'}],
 ['eventos','e1',{'id':'e1','nome':'Convenção','status':'Ativo','fase':'producao','data':'2027-03-18','proposta':'P-1','margemMeta':22,'baseVenda':'p:pl1'}],
 ['pessoas','p_an',{'id':'p_an','nome':'Ana','email':'ana@x.com','tipo':'Equipe interna','area':'Produção','eventoId':'e1'}],
 ['pessoas','p_ra',{'id':'p_ra','nome':'Rafael','email':'rafa@x.com','tipo':'Equipe interna','area':'Comercial','eventoId':'e1'}],
 ['pessoas','p_su',{'id':'p_su','nome':'Sunshine','tipo':'Fornecedor','eventoId':'e1'}],
 ['planilhas','pl1',{'id':'pl1','eventoId':'e1','nome':'Proposta v1','taxas':{'fee':15,'fin':3,'tax':16.33},'itens':itens}],
 ['orcamento','c1',{'id':'c1','eventoId':'e1','item':'Espaço','categoria':'Locação','itemProposta':'p:pl1:i1','fornecedorNome':'Frei Caneca','valorFechado':34500,'pagamento':'Pendente','dataPagamento':'2027-01-10'}]]
def seed(uid, email, admin):
    return r"""(function(){const S=window.__SB;
S.users=[{id:'%s',email:'%s',senha:'x'}];
S.perfis=[{user_id:'uid-rafa',legacy_id:'u_RAFA',nome:'Rafael',email:'rafa@x.com',is_admin:true,ativo:true},{user_id:'uid-an',legacy_id:'u_AN',nome:'Ana',email:'ana@x.com',is_admin:false,ativo:true}];
S.session={user:{id:'%s',email:'%s',last_sign_in_at:new Date().toISOString()},access_token:'t'};
%s.forEach(([c,i,d])=>S.docs.set(c+'\u0000'+i,{col:c,id:i,data:d,version:1}));})();""" % (uid, email, uid, email, json.dumps(DOCS))
falhas = []
def ok(c, m):
    print(('OK   ' if c else 'FALHA') + ' ' + m)
    if not c: falhas.append(m)
with sync_playwright() as p:
    b = p.chromium.launch(); erros = []
    def abrir(uid, email, admin):
        pg = b.new_page(viewport={'width': 1440, 'height': 900}); pg.on('pageerror', lambda e: erros.append(str(e)))
        pg.route('**/vendor/supabase-2.120.0.js', lambda r: r.fulfill(body=MOCK + seed(uid, email, admin), content_type='application/javascript'))
        pg.goto(f'http://127.0.0.1:{PORTA}/index.html'); pg.wait_for_function("document.querySelector('#conn')?.textContent.includes('Compartilhado')", timeout=15000)
        return pg
    # ---------- Ana (não administradora)
    pg = abrir('uid-an', 'ana@x.com', False)
    pg.evaluate("UI.ev='e1';UI.tab='orcamento';location.hash='ev-e1';render()"); pg.wait_for_selector('[data-act=irTab]')
    ok(pg.locator('main [data-act=novoOrc]').count() == 0 and pg.locator('[data-act=irTab][data-id=financeiro]').count() == 1, 'Orçamento fica só com a venda e leva à aba Financeiro')
    ok(pg.locator('[data-act=tab][data-tab=financeiro]').count() == 1, 'job tem a aba Financeiro')
    pg.click('[data-act=irTab]'); pg.wait_for_selector('text=Previsto × fechado')
    t = pg.inner_text('main')
    ok('R$ 83.800,00' in t.replace('\xa0',' '), 'custo previsto = subtotal dos itens (36.000 + 28.800 + 19.000)')
    ok('Custos com fornecedores' in t and 'Frei Caneca' in t, 'custos com fornecedores agora no Financeiro')
    linhas = pg.locator('main table').first.inner_text()
    ok('Economia' in linhas and 'Sem fornecedor' in linhas, 'item a item: economia no espaço, LED e som sem fornecedor')
    # LED a 4% acima: não precisa de aprovação
    pg.click('[data-act=novoOrc] >> nth=0'); pg.wait_for_selector('#m_item')
    pg.fill('#m_item', 'LED'); pg.select_option('#m_itemProposta', 'p:pl1:i2'); pg.fill('#m_valorFechado', '29952'); pg.click('#mform button[type=submit]'); pg.wait_for_timeout(700)
    c2 = pg.evaluate("list('orcamento','e1').find(x=>x.item==='LED')")
    ok(not (c2.get('aprovacao') or {}).get('status'), 'custo 4% acima do previsto: não precisa de aprovação')
    # Som 20% acima: vai para aprovação, não pode ser pago
    pg.click('[data-act=novoOrc] >> nth=0'); pg.wait_for_selector('#m_item')
    pg.fill('#m_item', 'Som'); pg.select_option('#m_itemProposta', 'p:pl1:i3'); pg.fill('#m_valorFechado', '22800'); pg.dispatch_event('#m_valorFechado', 'input'); pg.select_option('#m_pagamento', 'Pago')
    ok('20% acima do previsto' in pg.inner_text('#custoRegra') and 'obrigatória' in pg.inner_text('#custoRegra'), 'formulário avisa na hora: 20% acima, justificativa obrigatória')
    pg.click('#mform button[type=submit]'); pg.wait_for_selector('#custoRegra', timeout=5000); pg.wait_for_timeout(300)
    ok(pg.evaluate("list('orcamento','e1').filter(x=>x.item==='Som').length") == 0 and pg.input_value('#m_item') == 'Som', 'sem justificativa não salva: o formulário volta com os dados')
    pg.fill('#m_justificativa', 'Cliente pediu line array maior'); pg.click('#mform button[type=submit]'); pg.wait_for_timeout(800)
    c3 = pg.evaluate("list('orcamento','e1').find(x=>x.item==='Som')")
    ok(c3['aprovacao']['status'] == 'pendente' and c3['aprovacao']['pedidoPor'] == 'Ana', 'custo 20% acima: fica aguardando aprovação, com quem pediu')
    ok(c3['pagamento'] != 'Pago', 'custo aguardando aprovação não pode ser marcado como pago')
    t = pg.inner_text('main')
    ok('1 custo(s) aguardando aprovação' in t and 'Aguardando administrador' in t and 'Cliente pediu line array maior' in t, 'Financeiro mostra a pendência e a justificativa')
    ok('Acima 20%' in t and 'Sonorização' in pg.inner_text('.selo-aj'), 'alerta de item acima do previsto')
    ok(pg.locator('[data-act=aprovSim]').count() == 0, 'quem não é administrador não aprova')
    pg.close()
    # ---------- Rafael (administrador) aprova
    pg = abrir('uid-rafa', 'rafa@x.com', True)
    pg.evaluate("p=>{window.__SB.docs.set('orcamento\\u0000'+p.id,{col:'orcamento',id:p.id,data:p,version:2});S.orcamento.set(p.id,p)}", c3)
    pg.evaluate("UI.ev='e1';UI.tab='financeiro';location.hash='ev-e1';render()"); pg.wait_for_selector('[data-act=custoAprovar]')
    pg.evaluate("abrirNotif()"); pg.wait_for_timeout(500)
    ok('custos para aprovar' in pg.inner_text('#drawer').lower(), 'sino do administrador mostra custos para aprovar')
    pg.evaluate("document.querySelector('#drawer').classList.remove('on')")
    pg.click('main [data-act=custoAprovar] >> nth=0'); pg.wait_for_selector('[data-act=aprovSim]')
    ok('+20%' in pg.inner_text('#modal'), 'janela de aprovação mostra quanto passou do previsto')
    pg.click('[data-act=aprovNao]'); ok('motivo da recusa' in pg.inner_text('#aprovMsg'), 'recusar exige comentário')
    pg.click('[data-act=aprovSim]'); pg.wait_for_timeout(700)
    a = pg.evaluate("S.orcamento.get(%s).aprovacao" % json.dumps(c3['id']))
    ok(a['status'] == 'aprovado' and a['por'] == 'Rafael', 'administrador aprova')
    ok('aguardando aprovação' not in pg.inner_text('main').lower() or 'Aprovado' in pg.inner_text('main'), 'pendência some e o custo fica Aprovado')
    # admin lançando custo acima: já entra aprovado
    pg.click('[data-act=novoOrc] >> nth=0'); pg.wait_for_selector('#m_item')
    pg.fill('#m_item', 'Extra LED'); pg.select_option('#m_itemProposta', 'p:pl1:i2'); pg.fill('#m_valorFechado', '31000'); pg.fill('#m_justificativa', 'Troca para outdoor'); pg.click('#mform button[type=submit]'); pg.wait_for_timeout(700)
    x = pg.evaluate("list('orcamento','e1').find(x=>x.item==='Extra LED')")
    ok(x['aprovacao']['status'] == 'aprovado' and x['aprovacao'].get('auto'), 'administrador lança acima do previsto: já entra aprovado')
    t = pg.inner_text('main')
    ok('Margem projetada' in t and 'meta 22%' in t, 'margem projetada contra a meta do evento')
    ok(not erros, 'sem erros de JavaScript ' + str(erros[:3]))
    b.close()
print('\n' + ('TUDO OK' if not falhas else f'{len(falhas)} FALHA(S)'))
raise SystemExit(1 if falhas else 0)
