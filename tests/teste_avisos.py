"""Central de avisos: geração ao alterar tarefas, contagem do sino, leitura sincronizada, ações rápidas.
Uso: python3 tests/teste_avisos.py"""
import os, json, threading, http.server, functools, sys
from datetime import date, timedelta
from playwright.sync_api import sync_playwright

AQUI = os.path.dirname(os.path.abspath(__file__)); REPO = os.path.dirname(AQUI); PORTA = 8778
H = functools.partial(http.server.SimpleHTTPRequestHandler, directory=REPO); H.log_message = lambda *a: None
srv = http.server.ThreadingHTTPServer(('127.0.0.1', PORTA), H); threading.Thread(target=srv.serve_forever, daemon=True).start()
MOCK = open(os.path.join(AQUI, 'mock-supabase.js')).read()
hoje = date.today(); D = lambda n: (hoje + timedelta(days=n)).isoformat()
BASE = {
  ('vinculos', 'u_RAFA'): {'id': 'u_RAFA', 'nome': 'Rafael'}, ('vinculos', 'u_JU'): {'id': 'u_JU', 'nome': 'Juliane'},
  ('pessoas', 'p_rafa'): {'id': 'p_rafa', 'nome': 'Rafael', 'email': 'rafael@x.com', 'tipo': 'Equipe interna', 'eventoId': 'e1'},
  ('pessoas', 'p_ju'): {'id': 'p_ju', 'nome': 'Juliane', 'email': 'ju@x.com', 'tipo': 'Equipe interna', 'eventoId': 'e1'},
  ('eventos', 'e1'): {'id': 'e1', 'nome': 'Convenção ACME', 'cliente': 'ACME', 'fase': 'producao', 'status': 'Ativo', 'data': D(30), 'criadoEm': 1, 'atualizadoEm': 1},
  ('tarefas', 't_atr'): {'id': 't_atr', 'eventoId': 'e1', 'titulo': 'Enviar layout', 'status': 'A fazer', 'responsavelId': 'p_ju', 'prazo': D(-2), 'atualizadoEm': 1},
  ('tarefas', 't_hoje'): {'id': 't_hoje', 'eventoId': 'e1', 'titulo': 'Confirmar buffet', 'status': 'A fazer', 'responsavelId': 'p_ju', 'prazo': D(0), 'atualizadoEm': 1},
  ('tarefas', 't_fut'): {'id': 't_fut', 'eventoId': 'e1', 'titulo': 'Fechar transfer', 'status': 'A fazer', 'responsavelId': 'p_ju', 'prazo': D(10), 'atualizadoEm': 1},
}
def seed(quem, docs):
    u = {'rafa': ('uid-rafa', 'u_RAFA', 'Rafael', 'rafael@x.com', True), 'ju': ('uid-ju', 'u_JU', 'Juliane', 'ju@x.com', False)}[quem]
    return r"""(function(){const S=window.__SB;S.users=[{id:'%s',email:'%s',senha:'x'}];
S.perfis=[{user_id:'%s',legacy_id:'%s',nome:'%s',email:'%s',is_admin:%s}];
S.session={user:{id:'%s',email:'%s'},access_token:'t'};
%s.forEach(([c,i,d])=>S.docs.set(c+'\u0000'+i,{col:c,id:i,data:d,version:1}));})();""" % (u[0], u[3], u[0], u[1], u[2], u[3], 'true' if u[4] else 'false', u[0], u[3], json.dumps(docs))
falhas = []
def ok(c, msg):
    print(('OK   ' if c else 'FALHA') + ' ' + msg)
    if not c: falhas.append(msg)
DUMP = "[...window.__SB.docs.values()].map(r=>[r.col,r.id,r.data])"
SINO = "document.querySelector('#badge').textContent"

with sync_playwright() as p:
    b = p.chromium.launch(); erros = []
    def abrir(quem, docs):
        pg = b.new_page(viewport={'width': 1366, 'height': 800}); pg.on('pageerror', lambda e: erros.append(str(e)))
        corpo = MOCK + seed(quem, docs)
        pg.route('**/vendor/supabase-2.120.0.js', lambda r: r.fulfill(body=corpo, content_type='application/javascript'))
        pg.goto(f'http://127.0.0.1:{PORTA}/index.html')
        pg.wait_for_function("document.querySelector('#conn')?.textContent.includes('Compartilhado')", timeout=15000); pg.wait_for_timeout(400)
        return pg
    docs = [[c, i, d] for (c, i), d in BASE.items()]
    # 1. Rafael mexe nas tarefas da Juliane
    pg = abrir('rafa', docs)
    pg.evaluate("""(async()=>{
      await save('tarefas',{id:'t_nova',eventoId:'e1',titulo:'Reservar hotel',status:'A fazer',responsavelId:'p_ju',prazo:'%s'});
      for(let i=0;i<4;i++)await save('tarefas',{id:'t_mod'+i,eventoId:'e1',titulo:'Item do modelo '+i,status:'A fazer',responsavelId:'p_ju'});
      const f=S.tarefas.get('t_fut'); await save('tarefas',{...f,prazo:'%s'});
      await save('tarefas',{id:'t_minha',eventoId:'e1',titulo:'Minha tarefa',status:'A fazer',responsavelId:'p_rafa'});
      await new Promise(r=>setTimeout(r,500))})()""" % (D(5), D(4)))
    av = pg.evaluate("[...window.__SB.docs.values()].filter(r=>r.col==='avisos').map(r=>r.data)")
    tipos = sorted((a['tipo'], a['para'], a['tarefaId']) for a in av)
    ok(sum(1 for a in av if a['tipo'] == 'atribuida' and a['para'] == 'p_ju') == 5, 'atribuir 5 tarefas gera 5 avisos para a Juliane')
    ok(any(a['tipo'] == 'prazo' and a['tarefaId'] == 't_fut' and a['depois'] == D(4) and a['antes'] == D(10) for a in av), 'mudança de prazo gera aviso com antes/depois')
    ok(not any(a['para'] == 'p_rafa' for a in av), 'quem faz a alteração não recebe aviso de si mesmo')
    ok(all(a['porNome'] == 'Rafael' for a in av), 'aviso registra quem fez')
    # botões do administrador chamam a função "resumo"
    pedidos = []
    def fn(route):
        pedidos.append(json.loads(route.request.post_data or '{}'))
        route.fulfill(status=200, content_type='application/json', body=json.dumps({'ok': True, 'enviadoPara': 'rafael@x.com', 'pessoas': [{'nome': 'Juliane', 'email': 'ju@x.com', 'atrasadas': 1, 'hoje': 1, 'novidades': 6, 'recebe': True}]}))
    pg.route('**/functions/v1/resumo', fn)
    pg.evaluate("abrirNotif()"); pg.wait_for_selector('[data-act=resumoSimular]')
    pg.click('[data-act=resumoSimular]'); pg.wait_for_selector('#modal table')
    ok('Juliane' in pg.inner_text('#modal') and pedidos and pedidos[-1].get('modo') == 'simular', 'administrador vê quem receberia o resumo (simulação)')
    pg.click('#modal [data-act=fechar]'); pg.evaluate("abrirNotif()"); pg.wait_for_selector('[data-act=resumoTeste]')
    pg.click('[data-act=resumoTeste]'); pg.wait_for_timeout(500)
    ok(pedidos[-1].get('modo') == 'teste', 'botão de teste pede envio só para o administrador')
    docs = pg.evaluate(DUMP); pg.close()
    # 2. Juliane abre o HUB
    pg = abrir('ju', docs)
    n = int(pg.evaluate(SINO) or 0)
    ok(n == 1 + 1 + 6, f'sino conta atrasadas + hoje + avisos não lidos ({n})')
    pg.click('#notifBtn') if pg.locator('#notifBtn').count() else pg.evaluate("abrirNotif()")
    pg.wait_for_selector('#drawer .nres')
    chips = pg.inner_text('#drawer .nres')
    ok('1\nAtrasadas' in chips and '1\nPara hoje' in chips and '6\nNovas para você' in chips, 'resumo com 3 números: ' + chips.replace('\n', ' '))
    txt = pg.inner_text('#drawer')
    ok('Rafael atribuiu 5 tarefas a você' in txt, 'atribuições em sequência aparecem agrupadas: ' + txt[txt.find('O QUE MUDOU'):][:300].replace(chr(10),' / '))
    ok('Prazo alterado:' in txt and 'Fechar transfer' in txt, 'aviso de prazo aparece')
    ok(pg.locator('#n-atr [data-act=adiarMinha]').count() == 2 and pg.locator('#n-hoje [data-act=concluirMinha]').count() == 1, 'atrasadas e de hoje têm Concluir / +1 / +3')
    pg.click('[data-act=lerTodosAvisos]'); pg.wait_for_timeout(400)
    ok(pg.evaluate(SINO) == '2', 'marcar tudo como lido deixa só atrasadas + hoje no sino')
    leit = pg.evaluate("(window.__SB.docs.get('carteiras/u_JU/leituras\\u0000avisos')||{}).data")
    ok(bool(leit) and leit.get('lidoAte', 0) > 0, 'leitura salva na conta da pessoa')
    pg.click('#n-atr [data-act=adiarMinha][data-d="1"]'); pg.wait_for_timeout(500)
    ok(pg.evaluate("S.tarefas.get('t_atr').prazo") == D(1), 'adiar +1 dia leva o prazo para amanhã')
    ok(pg.evaluate(SINO) == '1', 'tarefa adiada sai das atrasadas')
    pg.click('#n-hoje [data-act=concluirMinha]'); pg.wait_for_timeout(500)
    ok(pg.evaluate("S.tarefas.get('t_hoje').status") == 'Concluída' and pg.evaluate(SINO) in ('', '0'), 'concluir pela gaveta zera o sino')
    ok('Nada atrasado e nada para hoje' in pg.inner_text('#drawer'), 'mensagem de tudo em dia')
    ok(pg.locator('[data-act=resumoTeste]').count() == 0, 'quem não é administrador não vê os botões de teste')
    pg.uncheck('[data-chg2=prefEmail]'); pg.wait_for_timeout(400)
    pref = pg.evaluate("(window.__SB.docs.get('carteiras/u_JU/leituras\\u0000email')||{}).data")
    ok(bool(pref) and pref.get('resumoDiario') is False, 'desligar o resumo diário fica salvo na conta')
    docs = pg.evaluate(DUMP); pg.close()
    # 3. outro aparelho: leitura sincronizada
    pg = abrir('ju', docs)
    ok(pg.evaluate(SINO) in ('', '0'), 'em outro aparelho os avisos continuam lidos')
    pg.evaluate("abrirNotif()"); pg.wait_for_selector('[data-chg2=prefEmail]')
    ok(not pg.is_checked('[data-chg2=prefEmail]'), 'preferência do e-mail vale no outro aparelho')
    pg.evaluate("""(()=>{const S=window.__SB;S.gravarExterno('avisos','novo1',{id:'novo1',ts:Date.now(),tipo:'bloqueada',para:'p_ju',tarefaId:'t_fut',eventoId:'e1',titulo:'Fechar transfer',porId:'u_RAFA',porNome:'Rafael'})})()""")
    pg.wait_for_timeout(800)
    ok(pg.evaluate(SINO) == '1', 'aviso novo de outra pessoa chega na hora')
    pg.close()
    ok(not erros, 'sem erros de JavaScript %s' % erros[:3])
    b.close()
srv.shutdown()
print(f'\n{len(falhas)} falha(s)'); sys.exit(1 if falhas else 0)
