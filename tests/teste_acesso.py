import os, json, threading, http.server, functools
from playwright.sync_api import sync_playwright
H=functools.partial(http.server.SimpleHTTPRequestHandler, directory=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); H.log_message=lambda *a:None
srv=http.server.ThreadingHTTPServer(('127.0.0.1',8770),H); threading.Thread(target=srv.serve_forever,daemon=True).start()
M=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'mock-supabase.js')).read()
SEED=r"""(function(){const S=window.__SB;S.users=[{id:'uid-ju',email:'ju@rstcom.net',senha:'old'}];S.perfis=[{user_id:'uid-ju',legacy_id:'u_JU',nome:'Juliane',email:'ju@rstcom.net',is_admin:false}];S.docs.set('vinculos\u0000u_JU',{col:'vinculos',id:'u_JU',data:{id:'u_JU',nome:'Juliane'},version:1});})();"""
with sync_playwright() as p:
    b=p.chromium.launch()
    for tok,esperado in [('TOKBOM','ok'),('TOKRUIM','expirou')]:
        pg=b.new_page(); erros=[]; pg.on('pageerror',lambda e:erros.append(str(e)))
        pg.route('**/vendor/supabase-2.120.0.js',lambda r:r.fulfill(body=M+SEED,content_type='application/javascript'))
        pg.goto(f'http://127.0.0.1:8770/index.html#acesso={tok}&t=invite'); pg.wait_for_selector('#acOk')
        print(tok,'tela:',pg.inner_text('#hubAuth h1'),'| hash limpo:', '#' not in pg.url)
        log0=pg.evaluate("window.__SB.log.filter(l=>l[0]==='verify').length"); print('  verify antes do clique:',log0)
        pg.click('#acOk')
        if esperado=='ok':
            pg.wait_for_selector('#fSenha'); pg.fill('#sN1','senhaNova1'); pg.fill('#sN2','senhaNova1'); pg.click('#fSenha button[type=submit]')
            pg.wait_for_function("document.querySelector('#conn')?.textContent.includes('Compartilhado')",timeout=10000)
            print('  entrou como',pg.evaluate('ME'),'senha',pg.evaluate("window.__SB.users[0].senha"))
        else:
            pg.wait_for_timeout(300); print('  msg:',pg.inner_text('#acMsg'))
        print('  erros',erros); pg.close()
    b.close()
srv.shutdown()
