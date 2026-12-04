"""Proposta em PDF (BFrees) a partir da planilha. Uso: python3 tests/teste_proposta.py"""
import os,json,threading,http.server,functools
from playwright.sync_api import sync_playwright
AQUI=os.path.dirname(os.path.abspath(__file__));REPO=os.path.dirname(AQUI);PORTA=8789
H=functools.partial(http.server.SimpleHTTPRequestHandler,directory=REPO);H.log_message=lambda *a:None
srv=http.server.ThreadingHTTPServer(('127.0.0.1',PORTA),H);threading.Thread(target=srv.serve_forever,daemon=True).start()
MOCK=open(os.path.join(AQUI,'mock-supabase.js')).read()
itens=[
 {'id':'i1','c':'esp','n':'Locação do espaço','d':'Salão principal para 300 pessoas, 2 diárias (montagem + evento)','q':1,'t':'Diária','p':2,'u':18000,'nota':'ND','inc':'INCLUSO'},
 {'id':'i2','c':'ceno','n':'Palco e cenografia','d':'Palco 12x6m com backdrop em lona tensionada e piso em carpete','q':1,'t':'Verba','p':1,'u':42000,'nota':'NF','inc':'INCLUSO'},
 {'id':'i3','c':'tec','n':'Painel de LED','d':'P3.9 outdoor, 8x4m, com processadora e operador','q':32,'t':'m²','p':2,'u':450,'nota':'NF','inc':'INCLUSO'},
 {'id':'i4','c':'tec','n':'Sonorização','d':'Line array para 300 pessoas, 4 microfones sem fio','q':1,'t':'Verba','p':2,'u':9500,'nota':'NF','inc':'INCLUSO'},
 {'id':'i5','c':'ab','n':'Coffee break','d':'2 serviços por dia, cardápio executivo','q':300,'t':'Pessoa','p':2,'u':38,'nota':'ND','inc':'INCLUSO'},
 {'id':'i6','c':'atr','n':'Cabine de fotos 360°','d':'Com operador e entrega digital','q':1,'t':'Diária','p':1,'u':6500,'nota':'NF','inc':'OPCIONAL'},
 {'id':'i7','c':'eq','n':'Equipe de produção','d':'Produtor executivo, 2 assistentes e coordenador de palco','q':4,'t':'Pessoa','p':3,'u':900,'nota':'NF','inc':'INCLUSO'}]
DOCS=[['vinculos','u_RAFA',{'id':'u_RAFA','nome':'Rafael'}],
 ['eventos','e1',{'id':'e1','nome':'Convenção de Vendas 2027','cliente':'ACME','status':'Em proposta','fase':'proposta','data':'2027-03-18','local':'Centro de Convenções Frei Caneca, São Paulo','proposta':'BF-2027-014','clienteDados':{'razaoSocial':'ACME INDUSTRIA E COMERCIO LTDA','contatoNome':'Mariana Souza','contatoCargo':'Gerente de Marketing','contatoEmail':'mariana@acme.com.br'},'briefing':{'pax':'300'}}],
 ['planilhas','pl1',{'id':'pl1','eventoId':'e1','nome':'Proposta v1','taxas':{'fee':15,'fin':3,'tax':16.33},'itens':itens}]]
SEED=r"""(function(){const S=window.__SB;
S.users=[{id:'uid-rafa',email:'rafa@x.com',senha:'x'}];
S.perfis=[{user_id:'uid-rafa',legacy_id:'u_RAFA',nome:'Rafael',email:'rafa@x.com',is_admin:true,ativo:true}];
S.session={user:{id:'uid-rafa',email:'rafa@x.com',last_sign_in_at:new Date().toISOString()},access_token:'t'};
%s.forEach(([c,i,d])=>S.docs.set(c+'\u0000'+i,{col:c,id:i,data:d,version:1}));})();"""%json.dumps(DOCS)
falhas=[]
def ok(c,m):
  print(('OK   ' if c else 'FALHA')+' '+m)
  if not c: falhas.append(m)
with sync_playwright() as p:
  b=p.chromium.launch();ctx=b.new_context(viewport={'width':1440,'height':900});pg=ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
  pg.route('**/vendor/supabase-2.120.0.js',lambda r:r.fulfill(body=MOCK+SEED,content_type='application/javascript'))
  pg.goto(f'http://127.0.0.1:{PORTA}/index.html');pg.wait_for_function("document.querySelector('#conn')?.textContent.includes('Compartilhado')",timeout=15000)
  pg.evaluate("UI.ev='e1';UI.tab='orcamento';location.hash='ev-e1';render()");pg.wait_for_selector('[data-act=planPDF]',timeout=8000)
  ok(pg.locator('[data-act=propCfg]').count()==1,'administrador vê "Padrões da proposta"')
  pg.click('[data-act=planPDF] >> nth=0');pg.wait_for_selector('#ppPag')
  ok('50% na aprovação' in pg.input_value('#ppPag'),'condições começam com o texto padrão')
  pg.fill('#ppPag','30% no aceite\n70% em 28 dias após o evento')
  with ctx.expect_page() as np: pg.click('[data-act=planPDFgerar]')
  w=np.value;w.wait_for_selector('.tot',timeout=8000);t=w.inner_text('body')
  ok('R$ 209.281,67' in t,'total geral igual ao da planilha')
  ok('70% em 28 dias após o evento' in t and '50% na aprovação' not in t,'usa as condições desta proposta')
  ok('Honorários (15%)' in t and 'Impostos' in t,'resumo com honorários e impostos no final')
  ok('não somado' in t and 'Cabine de fotos' in t,'opcional listado sem somar')
  ok('BF-2027-014' in t and 'Mariana Souza' in t and 'CNPJ 58.257.464/0001-68' in t,'número, contato e rodapé da BFrees')
  ok(w.evaluate("document.querySelector('.cab img').src.startsWith('data:image/png')"),'logo embutido')
  ok('margem' not in t.lower() and 'custo interno' not in t.lower(),'sem custo interno nem margem')
  try: pg.wait_for_function("S.planilhas.get('pl1').pagamento", timeout=5000)
  except Exception: pass
  ok(pg.evaluate("S.planilhas.get('pl1').pagamento")=='30% no aceite\n70% em 28 dias após o evento','condições ficam salvas na planilha')
  w.close();pg.click('[data-act=planPDF] >> nth=0');pg.wait_for_selector('#ppPag')
  ok(pg.input_value('#ppPag').startswith('30% no aceite'),'na próxima vez, abre com o texto desta planilha')
  pg.click('#modal [data-act=fechar] >> nth=0');pg.click('[data-act=propCfg]');pg.wait_for_selector('#m_validadeDias')
  pg.fill('#m_validadeDias','10');pg.click('#mform button[type=submit]')
  try: pg.wait_for_function("[...window.__SB.docs.values()].some(r=>r.col==='config'&&r.id==='proposta')", timeout=5000)
  except Exception: pass
  ok(pg.evaluate("[...window.__SB.docs.values()].find(r=>r.col==='config'&&r.id==='proposta')?.data.validadeDias")==10,'padrões salvos em config/proposta')
  ok(not errs,'sem erros de JavaScript '+str(errs[:2]))
  b.close()
print('\n'+('TUDO OK' if not falhas else f'{len(falhas)} FALHA(S)'))
raise SystemExit(1 if falhas else 0)
