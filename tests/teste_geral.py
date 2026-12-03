import json, threading, http.server, functools, time, sys
from playwright.sync_api import sync_playwright

import os
AQUI = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.dirname(AQUI)
PORT = 8765
Handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=REPO)
Handler.log_message = lambda *a: None
srv = http.server.ThreadingHTTPServer(('127.0.0.1', PORT), Handler)
threading.Thread(target=srv.serve_forever, daemon=True).start()

MOCK = open(os.path.join(AQUI, 'mock-supabase.js')).read()
SEED = r"""
(function(){const S=window.__SB;
S.users=[{id:'uid-rafa',email:'rafael@rstcom.com.br',senha:'senha123'},{id:'uid-ju',email:'ju@rstcom.net',senha:'ju123456'}];
S.perfis=[{user_id:'uid-rafa',legacy_id:'u_RAFA',nome:'Rafael',email:'rafael@rstcom.com.br',is_admin:true},{user_id:'uid-ju',legacy_id:'u_JU',nome:'Juliane Silveira',email:'ju@rstcom.net',is_admin:false}];
const put=(c,i,d)=>S.docs.set(c+'\u0000'+i,{col:c,id:i,data:d,version:1});
put('vinculos','u_RAFA',{id:'u_RAFA',nome:'Rafael'});put('vinculos','u_JU',{id:'u_JU',nome:'Juliane Silveira'});
put('eventos','e1',{id:'e1',nome:'Job Teste',cliente:'ACME',fase:'briefing',data:'2027-03-10',status:'Ativo',briefing:{objetivo:'Lançamento'},briefingDocs:[],criadoEm:1,atualizadoEm:1});
put('carteiras','u_JU',{uid:'u_JU',nome:'Juliane Silveira'});put('carteiras/u_JU/oportunidades','o1',{id:'o1',empresa:'Lead da Ju',titulo:'Convenção'});
put('carteiras/u_OUTRO/oportunidades','o2',{id:'o2',empresa:'Lead de outro',titulo:'X'});
for(let i=0;i<1205;i++)put('atividade','a'+String(i).padStart(4,'0'),{id:'a'+i,ts:i,eventoId:'e1',texto:'t'+i});
if(window.__SESSAO)S.session=window.__SESSAO;
})();
"""
falhas = []
REQS = []
def ok(c, msg):
    print(('OK   ' if c else 'FALHA') + ' ' + msg)
    if not c: falhas.append(msg)

def nova(p, sessao=None, hashurl=''):
    ctx = p.new_context(viewport={'width': 1300, 'height': 900}, accept_downloads=True)
    pg = ctx.new_page()
    erros = []
    pg.on('pageerror', lambda e: erros.append(str(e)))
    pg.on('request', lambda r: REQS.append(r.url))
    pg.route('**/vendor/supabase-2.120.0.js', lambda r: r.fulfill(body=MOCK + SEED, content_type='application/javascript'))
    def ia(route):
        req = json.loads(route.request.post_data)
        if req.get('json'):
            route.fulfill(status=200, content_type='application/json', body=json.dumps({'json': {'empresa': 'ACME IA', 'ok': True}}))
        elif req.get('stream'):
            sse = ''.join('data: ' + json.dumps({'type': 'content_block_delta', 'delta': {'type': 'text_delta', 'text': t}}) + '\n\n' for t in ['Olá', ', ', 'mundo'])
            route.fulfill(status=200, content_type='text/event-stream', body=sse)
        else:
            route.fulfill(status=200, content_type='application/json', body=json.dumps({'text': 'resposta simples'}))
    pg.route('**/functions/v1/ia', ia)
    if sessao:
        pg.add_init_script('window.__SESSAO=' + json.dumps(sessao))
    pg.goto(f'http://127.0.0.1:{PORT}/index.html' + hashurl)
    return ctx, pg, erros

with sync_playwright() as p:
    b = p.chromium.launch()
    # ---------- 1. Login ----------
    ctx, pg, erros = nova(b)
    pg.wait_for_selector('#hubAuth #aEmail', timeout=8000)
    ok(True, 'tela de login aparece sem sessão')
    pg.fill('#aEmail', 'rafael@rstcom.com.br'); pg.fill('#aSenha', 'errada'); pg.click('#fLogin button[type=submit]')
    pg.wait_for_timeout(300)
    ok('incorretos' in pg.inner_text('#aMsg'), 'senha errada mostra aviso')
    pg.click('#aEsqueci'); pg.wait_for_timeout(200)
    ok('receber um link' in pg.inner_text('#aMsg'), 'esqueci minha senha envia e-mail')
    pg.fill('#aSenha', 'senha123'); pg.click('#fLogin button[type=submit]')
    pg.wait_for_selector('#hubAuth', state='detached', timeout=8000)
    pg.wait_for_function("document.querySelector('#conn').textContent.includes('Compartilhado')", timeout=10000)
    ok(True, 'login certo carrega o HUB e sincroniza')
    ok(pg.evaluate('ME') == 'u_RAFA' and pg.evaluate('ISOWNER') is True, 'ME = id antigo do Rafael e admin')
    try: pg.wait_for_function("document.querySelector('#nav').innerText.includes('Job Teste')", timeout=5000)
    except Exception: pass
    ok('Job Teste' in pg.inner_text('#nav'), 'job aparece na lista')
    ok(pg.evaluate('S.atividade.size') == 400, 'atividade: ordem + limite 400 (de 1205)')
    ok(pg.evaluate("[...S.atividade.values()].some(a=>a.ts===1204)") and not pg.evaluate("[...S.atividade.values()].some(a=>a.ts===0)"), 'atividade traz as mais recentes')
    pg.wait_for_timeout(500); ok('Lead da Ju' in pg.evaluate("[...S.oportunidades.values()].map(o=>o.empresa)"), 'admin vê a carteira da Juliane (%s)' % pg.evaluate("[...S.oportunidades.values()].map(o=>o.empresa)"))
    ok(pg.is_visible('#hubSair'), 'botão Sair visível')
    # ---------- 2. Salvar briefing (gravação parcial) ----------
    pg.evaluate("location.hash='ev-e1'"); pg.wait_for_timeout(300)
    pg.evaluate("UI.tab='briefing';render()"); pg.wait_for_selector('#bf_objetivo')
    pg.fill('#bf_objetivo', 'Lançamento da cor 2027'); pg.click('h1'); pg.wait_for_timeout(800)
    srv_ev = pg.evaluate("window.__SB.docs.get('eventos\\u0000e1').data")
    ok(srv_ev['briefing']['objetivo'] == 'Lançamento da cor 2027', 'briefing salvo no servidor')
    ok(any(l[0] == 'update' for l in pg.evaluate('window.__SB.log')), 'usou gravação parcial (rpc)')
    # ---------- 3. Mudança de outra pessoa chega em tempo real ----------
    pg.evaluate("(()=>{const S=window.__SB;const d=JSON.parse(JSON.stringify(S.docs.get('eventos\\u0000e1').data));d.nome='Job Renomeado';S.gravarExterno('eventos','e1',d)})()")
    pg.wait_for_function("document.querySelector('#nav').textContent.includes('Job Renomeado')", timeout=5000)
    ok(True, 'alteração de outra pessoa aparece sozinha')
    pg.evaluate("window.__SB.gravarExterno('eventos','e2',{id:'e2',nome:'Job Novo Externo',cliente:'B',fase:'briefing',status:'Ativo',criadoEm:2,atualizadoEm:2})")
    pg.wait_for_function("document.querySelector('#nav').textContent.includes('Job Novo Externo')", timeout=5000)
    ok(True, 'job criado por outra pessoa aparece')
    pg.evaluate("window.__SB.apagarExterno('eventos','e2')")
    pg.wait_for_function("!document.querySelector('#nav').textContent.includes('Job Novo Externo')", timeout=5000)
    ok(True, 'job apagado por outra pessoa some')
    # ---------- 4. Anexo ----------
    pg.evaluate("UI.tab='briefing';render()"); pg.wait_for_timeout(200)
    pg.set_input_files('#bdIn', files=[{'name': 'Briefing Cliente.pdf', 'mimeType': 'application/pdf', 'buffer': b'%PDF-1.4 teste ' + b'x' * 3_000_000}])
    pg.wait_for_function("(ev()?.briefingDocs||[]).length===1", timeout=8000)
    an = pg.evaluate('ev().briefingDocs[0]')
    files = pg.evaluate('[...window.__SB.files.keys()]')
    ok(an.get('fid') and len(files) == 1 and files[0].startswith('e1/'), 'anexo de 3 MB foi para a pasta arquivos (%s)' % files)
    meta = pg.evaluate(f"window.__SB.docs.get('arquivos\\u0000{an['fid']}').data")
    ok(meta.get('storage') == files[0] and meta.get('partes') == 0, 'registro do anexo aponta para o arquivo')
    ok(not any(l[1] == 'arquivosparte' for l in pg.evaluate('window.__SB.log') if len(l) > 1), 'nada picado no banco')
    pg.evaluate(f"abrirArquivo('{an['fid']}')"); pg.wait_for_selector('#modal iframe', timeout=5000)
    ok('Briefing Cliente.pdf' in pg.inner_text('#modal'), 'anexo abre na tela')
    with pg.expect_download() as dl:
        pg.click('[data-act=arqBaixar]')
    ok(dl.value.suggested_filename == 'Briefing Cliente.pdf', 'botão Baixar funciona')
    pg.evaluate("fechar()")
    pg.evaluate(f"apagarArquivo('{an['fid']}')"); pg.wait_for_timeout(300)
    ok(len(pg.evaluate('[...window.__SB.files.keys()]')) == 0, 'apagar anexo remove o arquivo do armazenamento')
    # ---------- 5. IA ----------
    r = pg.evaluate("(async()=>{const s=await claude.use('sample');return await s.json('teste')})()")
    ok(r == {'empresa': 'ACME IA', 'ok': True}, 'IA em JSON')
    r = pg.evaluate("(async()=>{const s=await claude.use('sample');let parcial=[];const x=await s('oi',{onText:({text})=>parcial.push(text)});return [x.text,parcial]})()")
    ok(r[0] == 'Olá, mundo' and r[1][-1] == 'Olá, mundo' and len(r[1]) == 3, 'IA com texto aparecendo aos poucos')
    ok(pg.is_visible('.ai') or pg.evaluate("!!SAMPLE"), 'botões de IA ligados')
    # ---------- 6. Excel ----------
    ok(pg.evaluate("!!DOWNLOADS"), 'downloads disponível')
    ok(pg.evaluate("(async()=>{await loadXLSX();return !!window.XLSX})()"), 'leitor de Excel carrega do próprio site')
    ok(pg.evaluate("(async()=>{await loadExcelJS();return !!window.ExcelJS})()"), 'gerador de Excel carrega do próprio site')
    with pg.expect_download(timeout=10000) as dl:
        pg.evaluate("BASE_OK=true;exportarBase('xlsx')")  # na tela real exige o login da Base de dados
    pg.evaluate('BASE_OK=false')
    ok(dl.value.suggested_filename.startswith('base-de-dados'), 'exporta a base de dados em Excel (%s)' % dl.value.suggested_filename)
    ok(not [u for u in REQS if 'cdnjs' in u or 'googleapis' in u], 'nenhum arquivo vindo de sites de terceiros')
    ok(not erros, 'sem erros de JavaScript (Rafael): %s' % erros[:3])
    # ---------- 7. Sair ----------
    pg.click('#hubSair'); pg.wait_for_selector('#hubAuth #aEmail', timeout=8000)
    ok(True, 'Sair volta para o login')
    ctx.close()

    # ---------- 8. Juliane (comercial, não admin) ----------
    ctx, pg, erros = nova(b, sessao={'user': {'id': 'uid-ju', 'email': 'ju@rstcom.net'}, 'access_token': 't'})
    pg.wait_for_function("document.querySelector('#conn')?.textContent.includes('Compartilhado')", timeout=10000)
    ok(pg.evaluate('ME') == 'u_JU' and pg.evaluate('ISOWNER') is False, 'Juliane entra com o id antigo, sem admin')
    ops = pg.evaluate("[...S.oportunidades.values()].map(o=>o.empresa)")
    ok(ops == ['Lead da Ju'], 'Juliane vê só a própria carteira (%s)' % ops)
    r = pg.evaluate("(async()=>{try{await DB.collection('eventos').doc('e1').delete();return 'apagou'}catch(e){return e.code}})()")
    pg.wait_for_timeout(300)
    ok(pg.evaluate("window.__SB.docs.has('eventos\\u0000e1')"), 'Juliane não consegue apagar job no servidor')
    r = pg.evaluate("(async()=>{try{await DB.collection('config').doc('papeis').set({x:1});return 'gravou'}catch(e){return e.code}})()")
    ok(r == 'invalid_argument', 'Juliane não altera Configurações (%s)' % r)
    pg.wait_for_timeout(500)
    ok(not erros, 'sem erros de JavaScript (Juliane): %s' % erros[:3])
    ctx.close()

    # ---------- 9. Convite: definir senha ----------
    ctx, pg, erros = nova(b, sessao={'user': {'id': 'uid-ju', 'email': 'ju@rstcom.net'}, 'access_token': 't'}, hashurl='#access_token=abc&type=invite')
    pg.wait_for_selector('#fSenha', timeout=8000)
    ok('Bem-vindo' in pg.inner_text('#hubAuth'), 'link de convite pede para criar a senha')
    pg.fill('#sN1', 'novaSenha1'); pg.fill('#sN2', 'outraSenha9'); pg.click('#fSenha button[type=submit]'); pg.wait_for_timeout(200)
    ok('não são iguais' in pg.inner_text('#sMsg'), 'confere se as senhas batem')
    pg.fill('#sN2', 'novaSenha1'); pg.click('#fSenha button[type=submit]')
    pg.wait_for_function("document.querySelector('#conn')?.textContent.includes('Compartilhado')", timeout=10000)
    ok(pg.evaluate("window.__SB.users.find(u=>u.id==='uid-ju').senha") == 'novaSenha1' and 'access_token' not in pg.url, 'senha criada, link limpo e HUB aberto')
    ctx.close()
    b.close()

print('\n%d falha(s)' % len(falhas))
srv.shutdown()
sys.exit(1 if falhas else 0)
