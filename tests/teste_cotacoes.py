"""Cotação comparativa por item e avaliação de fornecedores no pós-evento.
Uso: python3 tests/teste_cotacoes.py"""
import os, json, threading, http.server, functools
from playwright.sync_api import sync_playwright
AQUI = os.path.dirname(os.path.abspath(__file__)); REPO = os.path.dirname(AQUI); PORTA = 8776
H = functools.partial(http.server.SimpleHTTPRequestHandler, directory=REPO); H.log_message = lambda *a: None
srv = http.server.ThreadingHTTPServer(('127.0.0.1', PORTA), H); threading.Thread(target=srv.serve_forever, daemon=True).start()
MOCK = open(os.path.join(AQUI, 'mock-supabase.js')).read()
itens = [{'id':'i1','c':'esp','n':'Locação do espaço','q':1,'t':'Diária','p':2,'u':18000,'nota':'ND','inc':'INCLUSO'},
 {'id':'i2','c':'tec','n':'Painel de LED','q':32,'t':'m²','p':2,'u':450,'nota':'NF','inc':'INCLUSO'},
 {'id':'i3','c':'tec','n':'Sonorização','q':1,'t':'Verba','p':2,'u':9500,'nota':'NF','inc':'INCLUSO'}]
DOCS = [['vinculos','u_RAFA',{'id':'u_RAFA','nome':'Rafael'}],['vinculos','u_AN',{'id':'u_AN','nome':'Ana'}],
 ['eventos','e1',{'id':'e1','nome':'Convenção','status':'Ativo','fase':'producao','data':'2026-11-20','proposta':'P-1','margemMeta':22,'baseVenda':'p:pl1'}],
 ['pessoas','p_an',{'id':'p_an','nome':'Ana','email':'ana@x.com','tipo':'Equipe interna','area':'Produção','eventoId':'e1'}],
 ['pessoas','p_ra',{'id':'p_ra','nome':'Rafael','email':'rafa@x.com','tipo':'Equipe interna','area':'Comercial','eventoId':'e1'}],
 ['pessoas','p_ra',{'id':'p_ra','nome':'Rafael','email':'rafa@x.com','tipo':'Equipe interna','area':'Comercial','eventoId':'e1'}],
 ['avaliacoes','av0',{'id':'av0','eventoId':'e0','fornecedor':'LedMax','notas':{'qualidade':4,'prazo':4,'atendimento':4,'preco':5}}],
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
    pg = b.new_page(viewport={'width': 1440, 'height': 900}); pg.on('pageerror', lambda e: erros.append(str(e)))
    pg.route('**/vendor/supabase-2.120.0.js', lambda r: r.fulfill(body=MOCK + seed('uid-rafa', 'rafa@x.com', True), content_type='application/javascript'))
    pg.goto(f'http://127.0.0.1:{PORTA}/index.html'); pg.wait_for_function("document.querySelector('#conn')?.textContent.includes('Compartilhado')", timeout=15000)
    pg.evaluate("UI.ev='e1';UI.tab='financeiro';location.hash='ev-e1';render()"); pg.wait_for_selector('[data-act=cotAbrir]')
    pg.click('[data-act=cotAbrir][data-id="p:pl1:i2"]'); pg.wait_for_selector('[data-act=cotNova]')
    ok('Previsto na proposta' in pg.inner_text('#modal') and 'Nenhuma cotação' in pg.inner_text('#modal'), 'cotações do LED: previsto e lista vazia')
    for forn, val, esp in [('Sunshine', '38600', 'P3.9 outdoor'), ('LedMax', '29500', 'P3.9 outdoor'), ('VisualTec', '34200', 'P4.8')]:
        pg.click('[data-act=cotNova]'); pg.wait_for_selector('#m_valor')
        pg.fill('#m_fornecedorNome', forn); pg.fill('#m_valor', val); pg.fill('#m_especificacao', esp); pg.click('#mform button[type=submit]'); pg.wait_for_selector('[data-act=cotNova]'); pg.wait_for_timeout(300)
    t = pg.inner_text('#modal')
    ok(t.count('Escolher') == 3 and 'menor' in t, '3 cotações lado a lado, menor destacada')
    ok('+34%' in t and '+2%' in t, '% contra o previsto (28.800)')
    ok('⭐ 4,3' in t and 'sem avaliação' in t, 'mostra a nota do fornecedor já avaliado')
    q = pg.evaluate("list('cotacoes','e1').find(x=>x.fornecedorNome==='LedMax').id")
    pg.click(f'[data-act=cotEscolher][data-id="{q}"]'); pg.wait_for_selector('[data-act=confSim]'); pg.click('[data-act=confSim]'); pg.wait_for_timeout(900)
    c = pg.evaluate("list('orcamento','e1').find(x=>x.itemProposta==='p:pl1:i2')")
    ok(c and c['valorFechado'] == 29500 and c['fornecedorNome'] == 'LedMax', 'escolher cria o custo vinculado ao item com o valor da cotação')
    ok(pg.evaluate("list('cotacoes','e1').filter(x=>x.escolhida).map(x=>x.fornecedorNome)") == ['LedMax'], 'cotação marcada como escolhida')
    ok('Ver 3 cotação(ões)' in pg.inner_text('main'), 'item mostra quantas cotações tem')
    # avaliação (evento já passou)
    ok(pg.locator('[data-act=avalAbrir].pri').count() == 1, 'pós-evento: botão de avaliar em destaque')
    pg.click('[data-act=avalAbrir]'); pg.wait_for_selector('tr.avl')
    rows = pg.locator('tr.avl'); ok(rows.count() == 2, 'avaliar: lista os fornecedores do job (Frei Caneca e LedMax)')
    r0 = pg.locator('tr.avl[data-nome="LedMax"]')
    for k, v in [('qualidade', 5), ('prazo', 2), ('atendimento', 3), ('preco', 5)]:
        r0.locator(f'.estrelas[data-k={k}] button[data-v="{v}"]').click()
    r0.locator('.avCom').fill('Atrasou a montagem'); r0.locator('.avNao').check()
    pg.click('[data-act=avalSalvar]'); pg.wait_for_timeout(700)
    a = pg.evaluate("list('avaliacoes','e1')")
    ok(len(a) == 1 and a[0]['notas'] == {'qualidade':5,'prazo':2,'atendimento':3,'preco':5} and a[0]['naoRecomendar'], 'avaliação salva (só quem foi avaliado)')
    ok('1 de 2 avaliado(s)' in pg.inner_text('main') and 'não recomendar' in pg.inner_text('main'), 'job mostra o andamento das avaliações')
    nota = pg.evaluate("notaFornecedor('LedMax')")
    ok(abs(nota['media'] - 4.0) < 0.01 and nota['jobs'] == 2 and nota['naoRec'], 'nota média do fornecedor junta os jobs')
    ok(any('sem avaliação' in g['msg'] for g in pg.evaluate("analisar(S.eventos.get('e1'))")), 'gap no pós-evento: fornecedor sem avaliação')
    ok(not erros, 'sem erros de JavaScript ' + str(erros[:3]))
    b.close()
print('\n' + ('TUDO OK' if not falhas else f'{len(falhas)} FALHA(S)'))
raise SystemExit(1 if falhas else 0)
