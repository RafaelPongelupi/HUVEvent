"""Comunicação & Docs: anexar vários arquivos a um registro, abrir/baixar, remover e editar mantendo os anexos.
Uso: python3 tests/teste_docs.py"""
import os, json, threading, http.server, functools, sys
from playwright.sync_api import sync_playwright
AQUI = os.path.dirname(os.path.abspath(__file__)); REPO = os.path.dirname(AQUI); PORTA = 8784
H = functools.partial(http.server.SimpleHTTPRequestHandler, directory=REPO); H.log_message = lambda *a: None
srv = http.server.ThreadingHTTPServer(('127.0.0.1', PORTA), H); threading.Thread(target=srv.serve_forever, daemon=True).start()
MOCK = open(os.path.join(AQUI, 'mock-supabase.js')).read()
SEED = r"""(function(){const S=window.__SB;S.users=[{id:'uid-rafa',email:'rafa@x.com',senha:'x'}];
S.perfis=[{user_id:'uid-rafa',legacy_id:'u_RAFA',nome:'Rafael',email:'rafa@x.com',is_admin:true}];
S.session={user:{id:'uid-rafa',email:'rafa@x.com'},access_token:'t'};
S.docs.set('vinculos\u0000u_RAFA',{col:'vinculos',id:'u_RAFA',data:{id:'u_RAFA',nome:'Rafael'},version:1});
S.docs.set('eventos\u0000e1',{col:'eventos',id:'e1',data:{id:'e1',nome:'Convenção ACME',cliente:'ACME',status:'Ativo',fase:'producao',data:'2027-03-10'},version:1});})();"""
falhas = []
def ok(c, msg):
    print(('OK   ' if c else 'FALHA') + ' ' + msg)
    if not c: falhas.append(msg)
with sync_playwright() as p:
    b = p.chromium.launch(); erros = []
    ctx = b.new_context(accept_downloads=True); pg = ctx.new_page(); pg.on('pageerror', lambda e: erros.append(str(e)))
    pg.route('**/vendor/supabase-2.120.0.js', lambda r: r.fulfill(body=MOCK + SEED, content_type='application/javascript'))
    pg.goto(f'http://127.0.0.1:{PORTA}/index.html#ev-e1')
    pg.wait_for_function("document.querySelector('#conn')?.textContent.includes('Compartilhado')", timeout=15000)
    pg.evaluate("UI.tab='registros';render()"); pg.wait_for_timeout(200)
    pg.click('[data-act=novoReg][data-tipo=Contrato]'); pg.wait_for_selector('#mform')
    ok(pg.locator('#mform input[type=file][multiple]').count() == 1, 'formulário do registro tem campo de arquivos (vários)')
    ok(pg.locator('#mform input[name=link]').count() == 1, 'campo de link continua')
    pg.fill('#mform input[name=titulo]', 'Contrato do hotel')
    pg.fill('#mform input[name=link]', 'https://drive.google.com/x')
    pg.set_input_files('#mform input[type=file]', files=[
        {'name': 'Contrato hotel.pdf', 'mimeType': 'application/pdf', 'buffer': b'%PDF-1.4 teste'},
        {'name': 'Planta.png', 'mimeType': 'image/png', 'buffer': b'\x89PNG teste'}])
    pg.click('#mform button[type=submit]'); pg.wait_for_function("list('registros').length===1&&(list('registros')[0].anexos||[]).length===2", timeout=10000)
    r = pg.evaluate("list('registros')[0]")
    ok([a['nome'] for a in r['anexos']] == ['Contrato hotel.pdf', 'Planta.png'] and r['link'] == 'https://drive.google.com/x', 'registro salvo com link + 2 arquivos')
    ok(pg.evaluate("[...window.__SB.files.keys()].length") == 2, 'os 2 arquivos foram para a pasta de arquivos')
    pg.wait_for_timeout(200)
    ok(pg.locator('.rec [data-act=abrirArq]').count() == 2 and 'Abrir documento' in pg.inner_text('.rec'), 'lista mostra o link e os 2 arquivos')
    with pg.expect_download(timeout=10000) as dl:
        pg.click('.rec [data-act=regBaixar][data-i="1"]')
    ok(dl.value.suggested_filename == 'Planta.png', 'baixar devolve o arquivo certo')
    # editar e adicionar mais um, mantendo os anteriores
    pg.click('.rec [data-act=editReg]'); pg.wait_for_selector('#mform')
    ok('Já anexado: Contrato hotel.pdf, Planta.png' in pg.inner_text('#mform'), 'na edição aparece o que já está anexado')
    pg.set_input_files('#mform input[type=file]', files=[{'name': 'Aditivo.docx', 'mimeType': 'application/octet-stream', 'buffer': b'docx'}])
    pg.click('#mform button[type=submit]'); pg.wait_for_function("(list('registros')[0].anexos||[]).length===3", timeout=10000)
    ok(True, 'editar adiciona o novo arquivo sem perder os anteriores')
    pg.on('dialog', lambda d: d.accept())
    pg.click('.rec [data-act=regDelAnexo][data-i="0"]'); pg.wait_for_function("(list('registros')[0].anexos||[]).length===2", timeout=10000)
    ok([a['nome'] for a in pg.evaluate("list('registros')[0].anexos")] == ['Planta.png', 'Aditivo.docx'], 'remover tira só o arquivo escolhido')
    ok(not erros, 'sem erros de JavaScript %s' % erros[:3])
    b.close()
srv.shutdown()
print(f'\n{len(falhas)} falha(s)'); sys.exit(1 if falhas else 0)
