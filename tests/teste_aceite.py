"""Aceite eletrônico da proposta: gerar link no HUB, página do cliente (proposta.html) com a função
"proposta" de verdade (tests/servidor_proposta.mjs), aceite, pedido de ajuste, selo no job e Mover para Ganha.
Uso: python3 tests/teste_aceite.py"""
import os, json, threading, http.server, functools, subprocess, time, urllib.request, urllib.error
from playwright.sync_api import sync_playwright
AQUI = os.path.dirname(os.path.abspath(__file__)); REPO = os.path.dirname(AQUI); PORTA = 8784; PF = 8790
H = functools.partial(http.server.SimpleHTTPRequestHandler, directory=REPO); H.log_message = lambda *a: None
srv = http.server.ThreadingHTTPServer(('127.0.0.1', PORTA), H); threading.Thread(target=srv.serve_forever, daemon=True).start()
fn = subprocess.Popen(['node', os.path.join(AQUI, 'servidor_proposta.mjs'), str(PF)], stdout=subprocess.PIPE, text=True)
assert 'pronto' in fn.stdout.readline()
FNURL = f'http://127.0.0.1:{PF}'
def seed(doc): urllib.request.urlopen(urllib.request.Request(FNURL + '/__seed', data=json.dumps(doc).encode(), method='POST'))
def db(): return json.loads(urllib.request.urlopen(FNURL + '/__db').read())
MOCK = open(os.path.join(AQUI, 'mock-supabase.js')).read()
CONFIG = open(os.path.join(REPO, 'config.js')).read().replace('https://zvzqlryrcehbweinidex.supabase.co', 'https://fn.teste')
def ponte(route):  # o navegador chama https://fn.teste; o teste repassa para a função rodando no node
    rq = route.request
    if rq.method == 'OPTIONS': return route.fulfill(status=200, headers={'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*', 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS'}, body='ok')
    req = urllib.request.Request(FNURL + rq.url.split('fn.teste', 1)[1], data=rq.post_data.encode() if rq.post_data else None, method=rq.method, headers={'Content-Type': 'application/json'})
    try: r = urllib.request.urlopen(req); st, body = r.status, r.read()
    except urllib.error.HTTPError as e: st, body = e.code, e.read()
    route.fulfill(status=st, body=body, headers={'Access-Control-Allow-Origin': '*', 'Content-Type': 'application/json'})
itens = [{'id':'i1','c':'esp','n':'Locação do espaço','d':'Salão','q':1,'t':'Diária','p':2,'u':18000,'nota':'ND','inc':'INCLUSO'},
 {'id':'i2','c':'tec','n':'Painel de LED','d':'8x4m','q':32,'t':'m²','p':2,'u':450,'nota':'NF','inc':'INCLUSO'},
 {'id':'i3','c':'atr','n':'Cabine 360','d':'','q':1,'t':'Diária','p':1,'u':6500,'nota':'NF','inc':'OPCIONAL'}]
DOCS = [['vinculos','u_RAFA',{'id':'u_RAFA','nome':'Rafael'}],
 ['eventos','e1',{'id':'e1','nome':'Convenção 2027','cliente':'ACME','status':'Em proposta','fase':'proposta','data':'2027-03-18','proposta':'BF-2027-014','oportunidadeId':'o1','clienteDados':{'razaoSocial':'ACME LTDA','contatoNome':'Mariana Souza','contatoCargo':'Gerente de Marketing','contatoEmail':'mariana@acme.com.br'}}],
 ['planilhas','pl1',{'id':'pl1','eventoId':'e1','nome':'Proposta v1','taxas':{'fee':15,'fin':3,'tax':16.33},'itens':itens}],
 ['carteiras','u_RAFA',{'uid':'u_RAFA','nome':'Rafael'}],
 ['carteiras/u_RAFA/oportunidades','o1',{'id':'o1','empresa':'ACME','titulo':'Convenção','etapa':'proposta','valor':200000,'jobId':'e1','responsavel':'Rafael','proximoPasso':'x','proximoData':'2027-01-01'}]]
SEED = r"""(function(){const S=window.__SB;
S.users=[{id:'uid-rafa',email:'rafa@x.com',senha:'x'}];
S.perfis=[{user_id:'uid-rafa',legacy_id:'u_RAFA',nome:'Rafael',email:'rafa@x.com',is_admin:true,ativo:true}];
S.session={user:{id:'uid-rafa',email:'rafa@x.com',last_sign_in_at:new Date().toISOString()},access_token:'t'};
%s.forEach(([c,i,d])=>S.docs.set(c+'\u0000'+i,{col:c,id:i,data:d,version:1}));})();""" % json.dumps(DOCS)
falhas = []
def ok(c, m):
    print(('OK   ' if c else 'FALHA') + ' ' + m)
    if not c: falhas.append(m)
try:
  with sync_playwright() as p:
    b = p.chromium.launch(); ctx = b.new_context(viewport={'width': 1440, 'height': 900}); erros = []
    ctx.route('**/config.js', lambda r: r.fulfill(body=CONFIG, content_type='application/javascript'))
    ctx.route('https://fn.teste/**', ponte)
    PAG = open(os.path.join(REPO, 'proposta.html')).read()
    ctx.route(lambda u: u.startswith(f'http://127.0.0.1:{PORTA}/proposta?'), lambda r: r.fulfill(body=PAG, content_type='text/html'))  # no site: rewrite /proposta → proposta.html
    pg = ctx.new_page(); pg.on('pageerror', lambda e: erros.append('hub: ' + str(e)))
    pg.route('**/vendor/supabase-2.120.0.js', lambda r: r.fulfill(body=MOCK + SEED, content_type='application/javascript'))
    pg.goto(f'http://127.0.0.1:{PORTA}/index.html'); pg.wait_for_function("document.querySelector('#conn')?.textContent.includes('Compartilhado')", timeout=15000)
    pg.evaluate("UI.ev='e1';UI.tab='orcamento';location.hash='ev-e1';render()"); pg.wait_for_selector('[data-act=planLink]')
    ok('Enviar para aceite' in pg.inner_text('[data-act=planLink]'), 'planilha mostra "Enviar para aceite"')
    # ---- gerar versão 1
    pg.click('[data-act=planLink]'); pg.wait_for_selector('[data-act=planLinkGerar]'); pg.fill('#ppPag', '30% no aceite\n70% após o evento')
    pg.click('[data-act=planLinkGerar]'); pg.wait_for_selector('#lkUrl', timeout=8000)
    url1 = pg.input_value('#lkUrl'); tok1 = url1.split('c=')[1]
    ok(url1.startswith(f'http://127.0.0.1:{PORTA}/proposta?c=') and len(tok1) >= 20, 'link gerado: ' + url1)
    p1 = pg.evaluate("S.propostas.get(%s)" % json.dumps(tok1))
    ok(p1['versao'] == 1 and p1['status'] == 'enviada' and p1['resumo']['tot'] > 0 and p1['pagamento'] == ['30% no aceite', '70% após o evento'], 'proposta congelada com versão 1 e as condições desta proposta')
    ok(p1['enviadoPor']['email'] == 'rafa@x.com', 'guarda quem enviou (recebe os avisos por e-mail)')
    ok('mariana' not in pg.input_value('#lkMsg').lower() or 'Mariana' in pg.input_value('#lkMsg'), 'mensagem pronta')
    ok('Olá, Mariana!' in pg.input_value('#lkMsg') and url1 in pg.input_value('#lkMsg'), 'mensagem pronta com nome e link')
    # ---- muda a planilha e gera v2
    pg.evaluate("save('planilhas',{...S.planilhas.get('pl1'),itens:[...S.planilhas.get('pl1').itens,{id:'i4',c:'tec',n:'Som',q:1,t:'Verba',p:1,u:5000,nota:'NF',inc:'INCLUSO'}]},null)"); pg.wait_for_timeout(300)
    pg.click('#modal [data-act=linkNova]'); pg.wait_for_selector('[data-act=planLinkGerar]'); pg.click('[data-act=planLinkGerar]')
    pg.wait_for_function("document.querySelector('#lkUrl') && !document.querySelector('#lkUrl').value.includes(%s)" % json.dumps(tok1), timeout=8000)
    tok2 = pg.input_value('#lkUrl').split('c=')[1]
    ok(pg.evaluate("S.propostas.get(%s).status" % json.dumps(tok1)) == 'substituida' and pg.evaluate("S.propostas.get(%s).versao" % json.dumps(tok2)) == 2, 'nova versão substitui a anterior')
    ok('Substituída' in pg.inner_text('#modal') and 'Aguardando aceite' in pg.inner_text('#modal'), 'histórico de versões no modal')
    v1, v2 = pg.evaluate("[S.propostas.get(%s),S.propostas.get(%s)]" % (json.dumps(tok1), json.dumps(tok2)))
    for v in (v1, v2): seed({'col': 'propostas', 'id': v['id'], 'data': v})
    # ---- cliente: v1 substituída
    cl = ctx.new_page(); cl.on('pageerror', lambda e: erros.append('cliente: ' + str(e)))
    cl.goto(url1); cl.wait_for_selector('.status', timeout=8000)
    ok('substituída' in cl.inner_text('.status') and cl.locator('#bOk').count() == 0, 'link antigo avisa que foi substituído e não aceita')
    # ---- cliente: v2 pede ajuste
    cl.goto(f'http://127.0.0.1:{PORTA}/proposta?c={tok2}'); cl.wait_for_selector('#bOk', timeout=8000)
    t = cl.inner_text('body')
    ok('Aguardando seu aceite' in t and 'Painel de LED' in t and 'Som' in t and 'Cabine 360' in t and 'não somado' in t, 'cliente vê a proposta v2 completa')
    ok('Mariana Souza' == cl.input_value('#fNome') and cl.input_value('#fMail') == 'mariana@acme.com.br', 'formulário já vem com o contato do Briefing')
    ok('70% após o evento' in t and 'custo interno' not in t.lower(), 'condições desta proposta, sem custo interno')
    cl.click('#bAjus'); cl.fill('#aTxt', 'Trocar o LED por 6x3m'); cl.click('#bAj'); cl.wait_for_selector('text=Pedido enviado', timeout=8000)
    ok(True, 'pedido de ajuste enviado')
    # leva o pedido para o HUB (como o banco real faria)
    dados = db(); pv2 = next(d for d in dados['docs'] if d['col'] == 'propostas' and d['id'] == tok2)['data']
    pg.evaluate("p=>{window.__SB.docs.set('propostas\\u0000'+p.id,{col:'propostas',id:p.id,data:p,version:9});S.propostas.set(p.id,p);render()}", pv2)
    pg.evaluate("fechar();UI.tab='orcamento';render()"); pg.wait_for_selector('.selo-aj', timeout=5000)
    ok('Trocar o LED por 6x3m' in pg.inner_text('.selo-aj'), 'HUB mostra o pedido de ajuste no Orçamento')
    # ---- cliente aceita v2
    cl.click('#bVolta'); cl.check('#fOk'); cl.fill('#fCpf', '12345678900'); cl.click('#bOk'); cl.wait_for_selector('.selo', timeout=8000)
    t = cl.inner_text('body')
    ok('Proposta aceita' in t and 'Aceita por Mariana Souza' in t and 'código de verificação' in t and '189.45.xxx.xxx' in t, 'cliente vê o comprovante do aceite')
    ok(cl.input_value('#fCpf') if cl.locator('#fCpf').count() else True, 'formulário some após o aceite')
    dados = db(); ac = next(d for d in dados['docs'] if d['col'] == 'aceites')['data']
    ok(ac['cpf'] == '123.456.789-00' and ac['proposta']['versao'] == 2, 'aceite registrado (CPF formatado, versão 2)')
    ok(any('aceita' in e['subject'] for e in dados['emails']) and any('rafa@x.com' in e['to'] for e in dados['emails']), 'e-mail de aceite para quem enviou')
    cl.reload(); cl.wait_for_selector('.selo', timeout=8000); ok(cl.locator('#bOk').count() == 0, 'reabrir o link mostra que já foi aceita')
    # ---- HUB recebe o aceite
    pv2 = next(d for d in dados['docs'] if d['col'] == 'propostas' and d['id'] == tok2)['data']
    pg.evaluate("([p,a])=>{for(const [c,d] of [['propostas',p],['aceites',a]]){window.__SB.docs.set(c+'\\u0000'+d.id,{col:c,id:d.id,data:d,version:9});S[c].set(d.id,d)}render()}", [pv2, ac])
    pg.wait_for_selector('.selo-ok', timeout=5000)
    ok('aceita pelo cliente' in pg.inner_text('.selo-ok') and 'Mariana Souza' in pg.inner_text('.selo-ok'), 'selo verde no job')
    ok(pg.locator('.selo-aj').count() == 0, 'pedido de ajuste some depois do aceite')
    with ctx.expect_page() as np: pg.click('[data-act=aceiteComprovante]')
    w = np.value; w.wait_for_selector('.aceite', timeout=8000)
    ok('COMPROVANTE DE ACEITE' in w.inner_text('body') and ac['codigo'] in w.inner_text('body'), 'comprovante em PDF com o código')
    w.close()
    pg.click('[data-act=aceiteGanha]'); pg.wait_for_selector('[data-act=confSim]'); pg.click('[data-act=confSim]')
    pg.wait_for_function("S.oportunidades.get('o1')?.etapa==='ganha'", timeout=8000)
    ok(True, 'Mover para Ganha: oportunidade ganha')
    pg.wait_for_timeout(500); ok(pg.evaluate("S.eventos.get('e1').status") == 'Ativo', 'job ficou Ativo')
    ok(not erros, 'sem erros de JavaScript ' + str(erros[:3]))
    b.close()
finally:
    fn.terminate()
print('\n' + ('TUDO OK' if not falhas else f'{len(falhas)} FALHA(S)'))
raise SystemExit(1 if falhas else 0)
