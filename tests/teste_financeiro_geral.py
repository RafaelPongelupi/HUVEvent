"""Financeiro geral (a pagar, a receber, fluxo de caixa) e parcelas a receber geradas da proposta aceita.
Uso: python3 tests/teste_financeiro_geral.py"""
import os, json, threading, http.server, functools, datetime
hoje = datetime.date.today(); d = lambda n: (hoje + datetime.timedelta(days=n)).isoformat()
MS = int(datetime.datetime.combine(hoje, datetime.time(12)).timestamp() * 1000)
from playwright.sync_api import sync_playwright
AQUI = os.path.dirname(os.path.abspath(__file__)); REPO = os.path.dirname(AQUI); PORTA = 8778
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
 ['orcamento','c1',{'id':'c1','eventoId':'e1','item':'Espaço','categoria':'Locação','itemProposta':'p:pl1:i1','fornecedorNome':'Frei Caneca','valorFechado':34500,'pagamento':'Pendente','dataPagamento':d(-3)}],
 ['orcamento','c2',{'id':'c2','eventoId':'e1','item':'Som','itemProposta':'p:pl1:i3','fornecedorNome':'SomPro','valorFechado':25000,'pagamento':'Pendente','dataPagamento':d(5),'aprovacao':{'status':'pendente','valor':25000,'pedidoPor':'Ana'}}],
 ['orcamento','c3',{'id':'c3','eventoId':'e1','item':'Gráfica','fornecedorNome':'Gráfica','valorFechado':1200,'pagamento':'Pendente','dataPagamento':d(20)}],
 ['eventos','e2',{'id':'e2','nome':'Job perdido','status':'Perdido','fase':'proposta','data':'2027-01-01'}],
 ['orcamento','c9',{'id':'c9','eventoId':'e2','item':'Não conta','valorFechado':999,'pagamento':'Pendente','dataPagamento':d(2)}],
 ['aceites','tok1',{'id':'tok1','eventoId':'e1','em':MS,'nome':'Mariana','total':100000,'proposta':{'numero':'P-1','resumo':{'tot':100000},'pagamento':['30% no aceite','70% em 28 dias após o evento','Pagamento por PIX']}}]]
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
    pg.evaluate("UI.ev='e1';UI.tab='financeiro';location.hash='ev-e1';render()"); pg.wait_for_selector('[data-act=recGerar]')
    pg.click('[data-act=recGerar]'); pg.wait_for_selector('[data-act=confSim]')
    t = pg.inner_text('#modal').replace('\xa0',' ')
    ok('R$ 30.000,00' in t and 'R$ 70.000,00' in t and 'PIX' not in t, 'parcelas a partir das condições com % (30% e 70% de R$ 100 mil); linha sem % fica de fora')
    pg.click('[data-act=confSim]'); pg.wait_for_timeout(800)
    R = pg.evaluate("list('recebiveis','e1').sort((a,b)=>a.valor-b.valor)")
    ok(len(R) == 2 and R[0]['vencimento'] == hoje.isoformat() and R[1]['vencimento'] == '2027-04-15' and R[0]['status'] == 'A receber', 'vencimentos: aceite = data do aceite; 28 dias após o evento ' + str([r.get('vencimento') for r in R]))
    ok(pg.locator('[data-act=recRecebido]').count() == 2, 'parcelas aparecem no Financeiro do job')
    pg.click('[data-act=goFin]'); pg.wait_for_selector('text=Contas a pagar')
    t = pg.inner_text('main').replace('\xa0',' ')
    ok('Não conta' not in t, 'job perdido fica de fora')
    k = pg.inner_text('.grid.g4').replace('\xa0',' ')
    ok('R$ 34.500,00' in k and 'R$ 25.000,00' in k, 'indicadores: atrasado 34,5 mil; próximos 7 dias 25 mil')
    ok(pg.locator('[data-act=custoPago][data-id=c2]').is_disabled(), 'custo aguardando aprovação não pode ser pago')
    pg.click('[data-act=custoPago][data-id=c1]'); pg.wait_for_timeout(600)
    ok(pg.evaluate("S.orcamento.get('c1').pagamento") == 'Pago' and bool(pg.evaluate("S.orcamento.get('c1').pagoEm")), 'marcar pago grava a data')
    pg.click('[data-act=finTab][data-id=receber]'); pg.wait_for_selector('text=A receber (parcelas dos clientes)')
    ok('30% no aceite' in pg.inner_text('main'), 'a receber lista as parcelas')
    pg.click('[data-act=recRecebido] >> nth=0'); pg.wait_for_timeout(600)
    ok(pg.evaluate("list('recebiveis','e1').filter(r=>r.status==='Recebido').length") == 1, 'marcar recebido')
    pg.click('[data-act=finTab][data-id=fluxo]'); pg.wait_for_selector('.fluxo')
    ok(len(pg.query_selector_all('.fluxo .fc')) == 8 and 'Acumulado' in pg.inner_text('main'), 'fluxo de caixa de 8 semanas')
    ok(not erros, 'sem erros de JavaScript ' + str(erros[:3]))
    b.close()
print('\n' + ('TUDO OK' if not falhas else f'{len(falhas)} FALHA(S)'))
raise SystemExit(1 if falhas else 0)
