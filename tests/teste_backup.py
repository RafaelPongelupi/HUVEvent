"""Backup com anexos só como registro (endereço na pasta de arquivos) e volta do backup pela página importar.html.
Uso: python3 tests/teste_backup.py"""
import os, json, threading, http.server, functools, sys
from playwright.sync_api import sync_playwright

AQUI = os.path.dirname(os.path.abspath(__file__)); REPO = os.path.dirname(AQUI); PORTA = 8777
H = functools.partial(http.server.SimpleHTTPRequestHandler, directory=REPO); H.log_message = lambda *a: None
srv = http.server.ThreadingHTTPServer(('127.0.0.1', PORTA), H); threading.Thread(target=srv.serve_forever, daemon=True).start()
MOCK = open(os.path.join(AQUI, 'mock-supabase.js')).read()
SEED = r"""(function(){const S=window.__SB;
S.users=[{id:'uid-rafa',email:'rafael@x.com',senha:'x'}];
S.perfis=[{user_id:'uid-rafa',legacy_id:'u_RAFA',nome:'Rafael',email:'rafael@x.com',is_admin:true}];
S.session={user:{id:'uid-rafa',email:'rafael@x.com'},access_token:'t'};
const put=(c,i,d)=>S.docs.set(c+'\u0000'+i,{col:c,id:i,data:d,version:1});
if(!window.__RESTAURAR){put('vinculos','u_RAFA',{id:'u_RAFA',nome:'Rafael'});
  put('eventos','e1',{id:'e1',nome:'Job do backup',cliente:'ACME',fase:'briefing',data:'2027-05-10',status:'Ativo',briefingDocs:[],criadoEm:1,atualizadoEm:1});}
else{ // banco "zerado", mas a pasta de arquivos continua com o PDF
  S.files.set(window.__RESTAURAR.caminho,new Blob([new Uint8Array(window.__RESTAURAR.bytes)],{type:'application/pdf'}));}
})();"""
falhas = []
def ok(c, msg):
    print(('OK   ' if c else 'FALHA') + ' ' + msg)
    if not c: falhas.append(msg)

with sync_playwright() as p:
    b = p.chromium.launch(); erros = []
    def pagina(init=''):
        pg = b.new_page(); pg.on('pageerror', lambda e: erros.append(str(e)))
        pg.route('**/vendor/supabase-2.120.0.js', lambda r: r.fulfill(body=MOCK + SEED, content_type='application/javascript'))
        if init: pg.add_init_script(init)
        return pg
    # 1. HUB com um anexo (PDF) e um texto grande; gera o backup
    pg = pagina(); pg.goto(f'http://127.0.0.1:{PORTA}/index.html')
    pg.wait_for_function("document.querySelector('#conn')?.textContent.includes('Compartilhado')", timeout=15000)
    info = pg.evaluate("""(async()=>{
      const bytes=new Uint8Array(5000).map((_,i)=>i%251);
      const a=await enviarArquivo(new File([bytes],'Contrato.pdf',{type:'application/pdf'}),'e1');
      await DB.collection('eventos').doc('e1').update({briefingDocs:[{fid:a.fid,nome:'Contrato.pdf'}]});
      const tfid=await guardarTexto('x'.repeat(400000),'e1','conteúdo grande');
      await DB.collection('versoes').doc('v1').set({id:'v1',eventoId:'e1',label:'V1',csvFid:tfid});
      await new Promise(r=>setTimeout(r,600));
      await fazerBackup(); const bk=JSON.parse(await BKPRONTO.blob.text());
      const meta=(await DB.collection('arquivos').doc(a.fid).get()).data();
      return {bk,fid:a.fid,tfid,caminho:meta.storage,bytes:[...bytes]}})()""")
    bk = info['bkp'] if 'bkp' in info else info['bk']
    arqs = {a['id']: a for a in bk['arquivos']}
    ok(bk['versao'] == 2, 'backup na versão nova')
    ok(info['fid'] in arqs and arqs[info['fid']].get('storage') == info['caminho'] and 'conteudo' not in arqs[info['fid']], 'anexo entra só como registro, com o endereço na pasta')
    ok(len(json.dumps(arqs[info['fid']])) < 600, 'backup não carrega o conteúdo do PDF')
    ok(info['tfid'] in arqs and len(arqs[info['tfid']].get('conteudo', '')) == 400000, 'texto grande entra inteiro')
    ok('reconhecidos' in bk['observacao'], 'observação explica os anexos')
    pg.close()
    # 2. banco zerado, pasta de arquivos intacta: importa o backup
    pg = pagina('window.__RESTAURAR=' + json.dumps({'caminho': info['caminho'], 'bytes': info['bytes']}))
    pg.goto(f'http://127.0.0.1:{PORTA}/importar.html')
    pg.wait_for_function("document.body.innerText.includes('administrador')", timeout=15000)
    pg.set_input_files('#arq', files=[{'name': 'backup-hub-eventos-teste.json', 'mimeType': 'application/json', 'buffer': json.dumps(bk).encode()}])
    pg.wait_for_function("!document.querySelector('#ir').disabled", timeout=10000)
    ok('1 anexos' in pg.inner_text('#estado') or 'Pronto' in pg.inner_text('#estado'), 'importador aceita o backup: ' + pg.inner_text('#estado'))
    pg.click('#ir'); pg.wait_for_function("document.body.innerText.includes('Conferência')", timeout=20000); pg.wait_for_timeout(500)
    log = pg.inner_text('body')
    ok('Anexos reconhecidos na pasta de arquivos: 1 de 1' in log, 'anexo reconhecido na pasta de arquivos')
    ok('FALHA' not in log, 'sem falhas na importação')
    estado = pg.evaluate("""(()=>{const S=window.__SB;const g=(c,i)=>S.docs.get(c+'\\u0000'+i);return {
      ev:!!g('eventos','e1'), arq:(g('arquivos','%s')||{}).data, partes:[...S.docs.keys()].filter(k=>k.startsWith('arquivosparte')).length}})()""" % info['fid'])
    ok(estado['ev'], 'job volta do backup')
    ok(estado['arq'] and estado['arq'].get('storage') == info['caminho'], 'registro do anexo volta apontando para o arquivo')
    ok(estado['partes'] == 3, 'texto grande volta em partes (%s)' % estado['partes'])
    # 3. o anexo restaurado abre pelo endereço guardado, e o texto grande volta inteiro
    r = pg.evaluate("""(async()=>{const db=await claude.use('db');const m=(await db.collection('arquivos').doc('%s').get()).data();
      const b=new Uint8Array(await (await HUB_ARQ.baixar(m.storage)).arrayBuffer());
      const t=(await db.collection('arquivos').doc('%s').get()).data();let txt='';for(let i=0;i<t.partes;i++)txt+=(await db.collection('arquivosparte').doc('%s_'+i).get()).data().d;
      return [b.length,b[250],txt.length]})()""" % (info['fid'], info['tfid'], info['tfid']))
    ok(r == [5000, 250, 400000], 'anexo abre e texto grande volta inteiro depois de importar (%s)' % r)
    pg.close()
    ok(not erros, 'sem erros de JavaScript %s' % erros[:3])
    b.close()
srv.shutdown()
print(f'\n{len(falhas)} falha(s)'); sys.exit(1 if falhas else 0)
