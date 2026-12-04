"""Congelar / reativar / excluir login (Acessos e papéis) e logout semanal de sexta às 11h.
Uso: python3 tests/teste_usuarios.py"""
import os, json, threading, http.server, functools, datetime
from playwright.sync_api import sync_playwright
AQUI = os.path.dirname(os.path.abspath(__file__)); REPO = os.path.dirname(AQUI); PORTA = 8786
H = functools.partial(http.server.SimpleHTTPRequestHandler, directory=REPO); H.log_message = lambda *a: None
srv = http.server.ThreadingHTTPServer(('127.0.0.1', PORTA), H); threading.Thread(target=srv.serve_forever, daemon=True).start()
MOCK = open(os.path.join(AQUI, 'mock-supabase.js')).read()
DOCS = [
 ['vinculos','u_RAFA',{'id':'u_RAFA','nome':'Rafael'}], ['vinculos','u_JU',{'id':'u_JU','nome':'Juliane'}], ['vinculos','u_BR',{'id':'u_BR','nome':'Bruno'}],
 ['config','papeis',{'restritosIds':[],'papeis':{'u_JU':'comercial'}}],
 ['carteiras','u_JU',{'uid':'u_JU','nome':'Juliane'}], ['carteiras','u_RAFA',{'uid':'u_RAFA','nome':'Rafael'}],
 ['carteiras/u_JU/oportunidades','o1',{'id':'o1','empresa':'ACME','etapa':'Contato','responsavel':'Juliane'}],
 ['carteiras/u_JU/oportunidades','o2',{'id':'o2','empresa':'Beta','etapa':'Proposta','responsavel':'Juliane'}],
 ['carteiras/u_JU/oppativ','a1',{'id':'a1','oportunidadeId':'o1','tipo':'Ligação','resumo':'x'}],
 ['eventos','e1',{'id':'e1','nome':'Job','status':'Ativo','fase':'producao','data':'2027-01-20'}],
]
def seed(uid, login_iso, ativo_ju=True):
    return r"""(function(){const S=window.__SB;
S.users=[{id:'uid-rafa',email:'rafa@x.com',senha:'x'},{id:'uid-ju',email:'ju@x.com',senha:'x'}];
S.perfis=[{user_id:'uid-rafa',legacy_id:'u_RAFA',nome:'Rafael',email:'rafa@x.com',is_admin:true,ativo:true},
 {user_id:'uid-ju',legacy_id:'u_JU',nome:'Juliane Silveira',email:'ju@x.com',is_admin:false,ativo:%s},
 {user_id:'uid-br',legacy_id:'u_BR',nome:'Bruno',email:'br@x.com',is_admin:false,ativo:true}];
S.session=sessionStorage.getItem('hub-saida')?null:{user:{id:'%s',email:'x',last_sign_in_at:'%s'},access_token:'t'};
%s.forEach(([c,i,d])=>S.docs.set(c+'\u0000'+i,{col:c,id:i,data:d,version:1}));})();""" % ('true' if ativo_ju else 'false', uid, login_iso, json.dumps(DOCS))
falhas = []
def ok(c, msg):
    print(('OK   ' if c else 'FALHA') + ' ' + msg)
    if not c: falhas.append(msg)
BR = lambda s: datetime.datetime.fromisoformat(s + '-03:00')
with sync_playwright() as p:
    b = p.chromium.launch(); erros = []
    def pagina(uid, login_iso, agora, ativo_ju=True):
        pg = b.new_page(viewport={'width': 1366, 'height': 900}); pg.on('pageerror', lambda e: erros.append(str(e)))
        pg.clock.install(time=agora)
        pg.route('**/vendor/supabase-2.120.0.js', lambda r: r.fulfill(body=MOCK + seed(uid, login_iso, ativo_ju), content_type='application/javascript'))
        pg.goto(f'http://127.0.0.1:{PORTA}/index.html'); return pg
    # ---------- 1. administrador congela, transfere carteira, reativa, exclui ----------
    chamadas = []
    pg = pagina('uid-rafa', '2026-12-04T13:00:00Z', BR('2026-12-04T10:20:00'))
    def func(route):
        corpo = json.loads(route.request.post_data); chamadas.append(corpo)
        route.fulfill(status=200, content_type='application/json', body=json.dumps({'ok': True}))
        pg.evaluate("c=>{const f=window.__SB.perfis.find(x=>x.legacy_id===c.legacy_id);if(c.acao==='congelar')f.ativo=false;if(c.acao==='reativar')f.ativo=true;if(c.acao==='excluir')window.__SB.perfis.splice(window.__SB.perfis.indexOf(f),1)}", corpo)
    pg.route('**/functions/v1/usuario', func)
    pg.wait_for_function("document.querySelector('#conn')?.textContent.includes('Compartilhado')", timeout=15000)
    ok(pg.locator('#hubFaixaSexta').count() == 0, 'sem faixa de aviso às 10h20 de sexta')
    pg.evaluate("modalAcessos()"); pg.wait_for_selector('#modal [data-act=usrCongelar]')
    ok(pg.locator('#modal [data-act=usrCongelar][data-id=u_RAFA]').count() == 0, 'administrador não vê "Congelar" no próprio login')
    ok(pg.locator('#modal [data-act=usrCongelar][data-id=u_BR]').count() == 1, 'Bruno (só login, sem acesso registrado) aparece com "Congelar"')
    pg.click('#modal [data-act=usrCongelar][data-id=u_JU]'); pg.wait_for_selector('#usrDest')
    ok('2 oportunidade(s)' in pg.inner_text('#modal'), 'avisa as 2 oportunidades da Juliane e pede o destino')
    pg.select_option('#usrDest', 'u_RAFA'); pg.click('[data-act=usrConfirmar]')
    pg.wait_for_selector('#modal [data-act=usrReativar][data-id=u_JU]', timeout=8000)
    ok(chamadas[-1] == {'acao': 'congelar', 'legacy_id': 'u_JU'}, 'função "usuario" chamada para congelar a Juliane')
    ok(pg.evaluate("['o1','o2'].every(i=>window.__SB.docs.has('carteiras/u_RAFA/oportunidades\\u0000'+i))") and pg.evaluate("!window.__SB.docs.has('carteiras/u_JU/oportunidades\\u0000o1')"), 'oportunidades transferidas para o Rafael')
    ok(pg.evaluate("window.__SB.docs.has('carteiras/u_RAFA/oppativ\\u0000a1')"), 'atividade da oportunidade foi junto')
    ok(pg.evaluate("window.__SB.docs.get('carteiras/u_RAFA/oportunidades\\u0000o1').data.responsavel") == 'Rafael', 'responsável atualizado para Rafael')
    ok('Congelado' in pg.locator('#modal tr', has_text='ju@x.com').first.inner_text(), 'linha da Juliane mostra "Congelado"')
    pg.click('#modal [data-act=usrExcluir][data-id=u_JU]'); pg.wait_for_selector('#usrConf')
    pg.fill('#usrConf', 'Outra'); pg.click('[data-act=usrConfirmar]'); pg.wait_for_timeout(300)
    ok('exatamente' in pg.inner_text('#usrMsg') and chamadas[-1]['acao'] == 'congelar', 'excluir pede o nome certo antes de chamar a função')
    pg.fill('#usrConf', pg.get_attribute('[data-act=usrConfirmar]', 'data-n')); pg.click('[data-act=usrConfirmar]'); pg.wait_for_timeout(1200)
    ok(chamadas[-1] == {'acao': 'excluir', 'legacy_id': 'u_JU'}, 'excluir chama a função com a Juliane')
    ok(pg.evaluate("S.vinculos.get('u_JU')?.nome") == 'Juliane', 'histórico/vínculo da Juliane continua no HUB')
    pg.click('#modal [data-act=usrCongelar][data-id=u_BR]'); pg.wait_for_selector('[data-act=usrConfirmar]')
    ok(pg.locator('#usrDest').count() == 0, 'sem oportunidades: não pede transferência')
    pg.click('[data-act=usrConfirmar]'); pg.wait_for_selector('#modal [data-act=usrReativar][data-id=u_BR]', timeout=8000)
    pg.click('#modal [data-act=usrReativar][data-id=u_BR]'); pg.wait_for_selector('#modal [data-act=usrCongelar][data-id=u_BR]', timeout=8000)
    ok(chamadas[-1] == {'acao': 'reativar', 'legacy_id': 'u_BR'}, 'reativar chama a função')
    # ---------- 2. aviso às 10h50 e saída às 11h ----------
    pg.clock.set_system_time(BR('2026-12-04T10:52:00')); pg.evaluate("document.dispatchEvent(new Event('visibilitychange'))"); pg.wait_for_timeout(300)
    ok('faltam 8 min' in (pg.locator('#hubFaixaSexta').text_content() or ''), 'faixa às 10h52: "Às 11h o HUB vai pedir login de novo (faltam 8 min)"')
    pg.clock.set_system_time(BR('2026-12-04T11:00:30')); pg.evaluate("document.dispatchEvent(new Event('visibilitychange'))")
    pg.wait_for_selector('text=toda sexta às 11h', timeout=8000)
    ok(True, 'às 11h a sessão é encerrada e o login avisa o motivo')
    pg.close()
    # ---------- 3. login feito depois das 11h não cai; login antigo cai ao abrir ----------
    pg = pagina('uid-rafa', '2026-12-04T14:05:00Z', BR('2026-12-04T15:00:00'))
    pg.wait_for_function("document.querySelector('#conn')?.textContent.includes('Compartilhado')", timeout=15000)
    ok(True, 'login feito às 11h05 continua entrando'); pg.close()
    pg = pagina('uid-rafa', '2026-12-01T12:00:00Z', BR('2026-12-04T09:00:00'))
    pg.wait_for_function("document.querySelector('#conn')?.textContent.includes('Compartilhado')", timeout=15000)
    ok(True, 'antes da primeira sexta valendo (04/12 11h), ninguém é derrubado'); pg.close()
    pg = pagina('uid-rafa', '2026-12-03T12:00:00Z', BR('2026-12-07T09:00:00'))
    pg.wait_for_selector('text=toda sexta às 11h', timeout=10000)
    ok(pg.evaluate("window.__SB.session") is None, 'segunda-feira: login de quinta pede para entrar de novo'); pg.close()
    # ---------- 4. login congelado não entra ----------
    pg = pagina('uid-ju', '2026-12-04T14:05:00Z', BR('2026-12-04T15:00:00'), ativo_ju=False)
    pg.wait_for_selector('text=foi desativado', timeout=10000)
    ok(pg.evaluate("window.__SB.session") is None, 'login congelado volta para a tela de entrada com aviso'); pg.close()
    pg = pagina('uid-ju', '2026-12-04T14:05:00Z', BR('2026-12-04T15:00:00'))
    pg.wait_for_function("document.querySelector('#conn')?.textContent.includes('Compartilhado')", timeout=15000)
    pg.evaluate("window.__SB.perfis.find(x=>x.user_id==='uid-ju').ativo=false"); pg.clock.run_for(61000)
    pg.wait_for_selector('text=foi desativado', timeout=10000)
    ok(True, 'quem está com o HUB aberto cai em até 1 minuto ao ser congelado'); pg.close()
    ok(not erros, 'sem erros de JavaScript ' + ('' if not erros else str(erros[:3])))
    b.close()
print('\n' + ('TUDO OK' if not falhas else f'{len(falhas)} FALHA(S)'))
raise SystemExit(1 if falhas else 0)
