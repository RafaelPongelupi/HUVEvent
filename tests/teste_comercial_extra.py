"""Previsão de vendas × meta (Comercial · Análise) e consulta de CNPJ na Receita (4 formulários).
Uso: python3 tests/teste_comercial_extra.py"""
import os, json, threading, http.server, functools, datetime
from playwright.sync_api import sync_playwright
AQUI = os.path.dirname(os.path.abspath(__file__)); REPO = os.path.dirname(AQUI); PORTA = 8788
H = functools.partial(http.server.SimpleHTTPRequestHandler, directory=REPO); H.log_message = lambda *a: None
srv = http.server.ThreadingHTTPServer(('127.0.0.1', PORTA), H); threading.Thread(target=srv.serve_forever, daemon=True).start()
MOCK = open(os.path.join(AQUI, 'mock-supabase.js')).read()
hoje = datetime.date.today(); ym = lambda d: d.strftime('%Y-%m')
def mais(m): y, mm = hoje.year, hoje.month + m; y += (mm - 1) // 12; mm = (mm - 1) % 12 + 1; return datetime.date(y, mm, 10)
ATUAL, PROX = ym(mais(0)), ym(mais(1))
ganhaEm = int(datetime.datetime.combine(mais(0), datetime.time(12)).timestamp() * 1000)
DOCS = [
 ['vinculos','u_RAFA',{'id':'u_RAFA','nome':'Rafael'}],
 ['config','comercial',{'metas':{ATUAL:{'equipe':200000,'resp':{'Rafael':100000}},PROX:{'equipe':300000}}}],
 ['carteiras','u_RAFA',{'uid':'u_RAFA','nome':'Rafael'}],
 ['carteiras/u_RAFA/oportunidades','g1',{'id':'g1','empresa':'Ganha SA','titulo':'A','etapa':'ganha','valor':80000,'ganhaEm':ganhaEm,'responsavel':'Rafael'}],
 ['carteiras/u_RAFA/oportunidades','a1',{'id':'a1','empresa':'Aberta 1','titulo':'B','etapa':'negociacao','valor':100000,'prob':50,'fechamento':mais(0).isoformat(),'responsavel':'Rafael','proximoPasso':'x','proximoData':mais(0).isoformat()}],
 ['carteiras/u_RAFA/oportunidades','a2',{'id':'a2','empresa':'Aberta 2','titulo':'C','etapa':'proposta','valor':200000,'prob':25,'fechamento':mais(1).isoformat(),'responsavel':'Juliane','proximoPasso':'x','proximoData':mais(0).isoformat()}],
 ['carteiras/u_RAFA/oportunidades','a3',{'id':'a3','empresa':'Sem data','titulo':'D','etapa':'lead','valor':40000,'prob':10,'responsavel':'Rafael','proximoPasso':'x','proximoData':mais(0).isoformat()}],
 ['eventos','e1',{'id':'e1','nome':'Convenção ACME','status':'Ativo','fase':'producao','data':mais(2).isoformat(),'proposta':'P-1','clienteDados':{}}],
 ['base','b1',{'id':'b1','tipo':'cliente','nome':'Cliente Base'}],
]
SEED = r"""(function(){const S=window.__SB;
S.users=[{id:'uid-rafa',email:'rafa@x.com',senha:'x'}];
S.perfis=[{user_id:'uid-rafa',legacy_id:'u_RAFA',nome:'Rafael',email:'rafa@x.com',is_admin:true,ativo:true}];
S.session={user:{id:'uid-rafa',email:'rafa@x.com',last_sign_in_at:new Date().toISOString()},access_token:'t'};
%s.forEach(([c,i,d])=>S.docs.set(c+'\u0000'+i,{col:c,id:i,data:d,version:1}));})();""" % json.dumps(DOCS)
RECEITA = {'razao_social':'ACME INDUSTRIA E COMERCIO LTDA','nome_fantasia':'ACME BRASIL','descricao_situacao_cadastral':'ATIVA','descricao_tipo_de_logradouro':'AVENIDA','logradouro':'PAULISTA','numero':'1000','complemento':'ANDAR 10','bairro':'BELA VISTA','municipio':'SAO PAULO','uf':'SP','cep':'01310100','cnae_fiscal_descricao':'FABRICACAO DE COSMETICOS','porte':'DEMAIS','email':'CONTATO@ACME.COM.BR','ddd_telefone_1':'1133334444'}
CNPJ = '11.222.333/0001-81'
falhas = []
def ok(c, msg):
    print(('OK   ' if c else 'FALHA') + ' ' + msg)
    if not c: falhas.append(msg)
with sync_playwright() as p:
    b = p.chromium.launch(); erros = []; consultas = []
    pg = b.new_page(viewport={'width': 1440, 'height': 900}); pg.on('pageerror', lambda e: erros.append(str(e)))
    pg.route('**/vendor/supabase-2.120.0.js', lambda r: r.fulfill(body=MOCK + SEED, content_type='application/javascript'))
    def receita(r):
        consultas.append(r.request.url)
        if '00000000000191' in r.request.url: r.fulfill(status=404, body='{}', headers={'Access-Control-Allow-Origin': '*'}); return
        r.fulfill(status=200, content_type='application/json', body=json.dumps(RECEITA), headers={'Access-Control-Allow-Origin': '*'})
    pg.route('https://brasilapi.com.br/**', receita)
    pg.goto(f'http://127.0.0.1:{PORTA}/index.html')
    pg.wait_for_function("document.querySelector('#conn')?.textContent.includes('Compartilhado')", timeout=15000)
    # ---------- previsão ----------
    pg.evaluate("UI.ev=null;UI.mod='comercial';location.hash='comercial';UI.comView='analise';render()"); pg.wait_for_timeout(500)
    pg.wait_for_selector('.prev', timeout=8000)
    t = pg.inner_text('.prev')
    ok(len(pg.query_selector_all('.prevb .c')) == 8, 'gráfico com 8 meses (2 atrás + atual + 5 à frente)')
    linha = pg.locator('.prev tbody tr').nth(2).inner_text()
    ok('200.000' in linha and '80.000' in linha and '50.000' in linha and '65%' in linha, f'mês atual: meta 200 mil, ganho 80 mil, ponderado 50 mil, projeção 65% ({linha!r})')
    linha2 = pg.locator('.prev tbody tr').nth(3).inner_text()
    ok('300.000' in linha2 and '50.000' in linha2 and '17%' in linha2, 'próximo mês: meta 300 mil, ponderado 50 mil, 17%')
    ok('1 oportunidade(s) sem data de fechamento' in t, 'avisa a oportunidade sem data de fechamento')
    ok(pg.locator('.prevb .c.atual .mt').count() == 1 and pg.locator('.prevb .c.atual [data-tip]').count() + pg.locator('.prevb .c.atual[data-tip]').count() >= 1, 'mês atual destacado, com marca da meta e legenda ao passar o mouse')
    pg.evaluate("UI.comF={resp:'Rafael'};render()"); pg.wait_for_selector('.prev')
    linha = pg.locator('.prev tbody tr').nth(2).inner_text()
    ok('Rafael' in pg.inner_text('.prev h3') and '100.000' in linha and '130%' in linha, f'filtro Rafael: meta própria 100 mil, projeção 130% ({linha!r})')
    pg.evaluate("UI.comF={};render()")
    # ---------- CNPJ na oportunidade ----------
    pg.evaluate("novaOppCom()"); pg.wait_for_selector('#m_cnpj')
    pg.fill('#m_empresa', 'Acme (apelido da equipe)'); pg.fill('#m_cnpj', CNPJ); pg.click('#mform .cnpjbtn'); pg.wait_for_selector('#mform .cnpjmsg b', timeout=5000)
    v = pg.evaluate("Object.fromEntries(['empresa','razaoSocial','cidade','uf','segmento','porte'].map(k=>[k,document.querySelector('#m_'+k).value]))")
    ok(v['empresa'] == 'Acme (apelido da equipe)', 'empresa já escrita é mantida')
    ok(v['razaoSocial'] == 'ACME INDUSTRIA E COMERCIO LTDA' and v['cidade'] == 'Sao Paulo' and v['uf'] == 'SP', f'oportunidade: razão social, cidade e UF preenchidos ({v})')
    ok(v['segmento'] == 'Fabricacao de Cosmeticos' and v['porte'] == '', 'segmento vem do CNAE; porte "DEMAIS" não é chutado')
    ok('ATIVA' in pg.inner_text('#mform .cnpjmsg') and 'Preenchido:' in pg.inner_text('#mform .cnpjmsg'), 'mostra a situação e o que foi preenchido')
    pg.fill('#m_cnpj', '11.222.333/0001-00'); pg.click('#mform .cnpjbtn'); pg.wait_for_timeout(300)
    ok('válido' in pg.inner_text('#mform .cnpjmsg'), 'CNPJ inválido nem consulta a Receita')
    pg.fill('#m_cnpj', '00.000.000/0001-91'); pg.click('#mform .cnpjbtn'); pg.wait_for_timeout(600)
    ok('não encontrado' in pg.inner_text('#mform .cnpjmsg'), 'CNPJ inexistente: "não encontrado"')
    pg.click('#modal [data-act=fechar] >> nth=0')
    # ---------- fornecedor PJ ----------
    pg.evaluate("UI.ev='e1';UI.tab='pessoas';location.hash='ev-e1';render()"); pg.wait_for_timeout(300)
    pg.click('[data-act=novaPessoa] >> nth=0'); pg.wait_for_selector('#m_tipo')
    pg.select_option('#m_tipo', 'Fornecedor'); pg.select_option('#m_natureza', 'Pessoa Jurídica'); pg.wait_for_timeout(100)
    pg.fill('#m_cnpj', CNPJ); pg.click('#mform .cnpjbtn'); pg.wait_for_selector('#mform .cnpjmsg b', timeout=5000)
    v = pg.evaluate("Object.fromEntries(['nome','razaoSocial','nomeFantasia','comLogradouro','comNumero','comCidade','comUf','comCep','email','telefone'].map(k=>[k,document.querySelector('#m_'+k)?.value]))")
    ok(v['nome'] == 'Acme Brasil' and v['nomeFantasia'] == 'Acme Brasil' and v['razaoSocial'].startswith('ACME'), f'fornecedor: nome, fantasia e razão social ({v["nome"]})')
    ok(v['comLogradouro'] == 'Avenida Paulista' and v['comNumero'] == '1000' and v['comCidade'] == 'Sao Paulo' and v['comUf'] == 'SP' and v['comCep'] == '01310-100', 'fornecedor: endereço comercial completo')
    ok(v['email'] == 'contato@acme.com.br' and v['telefone'] == '(11) 3333-4444', 'fornecedor: e-mail e telefone da Receita')
    pg.click('#modal [data-act=fechar] >> nth=0')
    # ---------- briefing ----------
    pg.evaluate("UI.tab='briefing';render()"); pg.wait_for_selector('#cl_cnpj')
    pg.fill('#cl_cnpj', CNPJ); pg.click('#cliform .cnpjbtn'); pg.wait_for_selector('#cliform .cnpjmsg b', timeout=5000)
    v = pg.evaluate("({r:$('#cl_razaoSocial').value,e:$('#cl_endereco').value,c:$('#cl_cliente').value})")
    ok(v['r'].startswith('ACME') and 'Avenida Paulista, 1000' in v['e'] and 'Sao Paulo / SP' in v['e'] and 'CEP 01310-100' in v['e'], f'briefing: razão social e endereço ({v["e"]})')
    ok(v['c'] == 'Acme Brasil', 'briefing: nome do cliente vazio recebe o nome fantasia')
    # ---------- base de dados ----------
    pg.evaluate("BASE_OK=true;UI.ev=null;location.hash='base';UI.mod='base';render()"); pg.wait_for_timeout(300)
    pg.evaluate("document.body.insertAdjacentHTML('beforeend','<button id=tb data-act=baseEdit data-id=b1></button>');document.getElementById('tb').click()"); pg.wait_for_selector('#m_cnpj')
    pg.fill('#m_cnpj', CNPJ); pg.click('#mform .cnpjbtn'); pg.wait_for_selector('#mform .cnpjmsg b', timeout=5000)
    ok(pg.input_value('#m_nome') == 'Cliente Base' and pg.input_value('#m_razaoSocial').startswith('ACME') and 'Paulista' in pg.input_value('#m_endereco'), 'base de clientes: mantém o nome e preenche razão social e endereço')
    ok(len(consultas) == 5, f'consultas feitas só quando pedido ({len(consultas)})')
    ok(not erros, 'sem erros de JavaScript ' + ('' if not erros else str(erros[:3])))
    b.close()
print('\n' + ('TUDO OK' if not falhas else f'{len(falhas)} FALHA(S)'))
raise SystemExit(1 if falhas else 0)
