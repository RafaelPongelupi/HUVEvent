// Teste da função supabase/functions/proposta (página pública do cliente) com Supabase e Resend simulados.
// Uso: node tests/teste_proposta_funcao.mjs
import { build } from '../tools/node_modules/esbuild/lib/main.js';
import { fileURLToPath } from 'node:url'; import { dirname, join } from 'node:path'; import { tmpdir } from 'node:os';
const AQUI = dirname(fileURLToPath(import.meta.url)), SAIDA = join(tmpdir(), 'hub-proposta-teste.mjs');
await build({ entryPoints: [join(AQUI, '../supabase/functions/proposta/index.ts')], outfile: SAIDA, format: 'esm', platform: 'neutral', target: 'es2022', logLevel: 'warning' });
const ENV = { SUPABASE_URL:'https://sb.test', SUPABASE_SERVICE_ROLE_KEY:'srv', RESEND_API_KEY:'re_x', ALERTA_EMAIL:'rafa@bfrees.com.br' };
const hoje = new Date(Date.now()-3*36e5).toISOString().slice(0,10), D=n=>{const d=new Date(hoje+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10)};
const base = (extra={}) => ({ numero:'BF-1', versao:1, status:'enviada', validaAte:D(10), validadeDias:15, emitidaEm:Date.now(), eventoId:'e1', planilhaId:'pl1',
  enviadoPor:{id:'u_JU',nome:'Juliane',email:'ju@bfrees.com.br'}, cliente:{razao:'ACME',contato:'Mariana',cargo:'Gerente',email:'m@acme.com'}, evento:{nome:'Convenção <ACME>'},
  itens:[{k:'c',num:'1',nome:'Espaço',valor:100}], resumo:{tot:1234.5}, pagamento:['50%'], observacoes:[], op:{enc:true}, visitas:0, ajustes:[], ...extra });
const DB = new Map([
  ['propostas/TOKEN_VALIDO_0123456789', {data:base(), version:1}],
  ['propostas/TOKEN_VENCIDO_0123456789', {data:base({validaAte:D(-1)}), version:1}],
  ['propostas/TOKEN_SUBST_00123456789', {data:base({status:'substituida'}), version:1}],
]);
const ENVIADOS = [];
globalThis.fetch = async (url, init={}) => {
  const u = new URL(url), json=(o,s=200)=>new Response(JSON.stringify(o),{status:s});
  if (u.host==='api.resend.com') { ENVIADOS.push(JSON.parse(init.body)); return json({id:'x'}); }
  if (u.pathname==='/rest/v1/docs') {
    const m=init.method||'GET';
    if (m==='POST') { const b=JSON.parse(init.body),k=b.col+'/'+b.id; if(DB.has(k))return json({message:'duplicate'},409); DB.set(k,{data:b.data,version:b.version}); return new Response(null,{status:201}); }
    const col=u.searchParams.get('col').slice(3), id=u.searchParams.get('id').slice(3), k=col+'/'+id, d=DB.get(k);
    if (m==='PATCH') { const v=+u.searchParams.get('version').slice(3); if(!d||d.version!==v)return json([]); const b=JSON.parse(init.body); DB.set(k,{data:b.data,version:b.version}); return json([{id}]); }
    return json(d?[{data:d.data,version:d.version}]:[]);
  }
  return json({error:'?'+u.pathname},404);
};
globalThis.Deno = { env:{ get:k=>ENV[k] }, serve:h=>{ globalThis.H=h; } };
await import(SAIDA);
const get = (c,previa) => H(new Request(`https://f/proposta?c=${c}${previa?'&previa=1':''}`)).then(async r=>[r.status,await r.json()]);
const post = (b,ip='189.45.10.20') => H(new Request('https://f/proposta',{method:'POST',headers:{'content-type':'application/json','x-forwarded-for':ip,'user-agent':'Teste'},body:JSON.stringify(b)})).then(async r=>[r.status,await r.json()]);
let falhas=0; const ok=(c,m)=>{console.log((c?'OK   ':'FALHA')+' '+m); if(!c) falhas++;};
const T='TOKEN_VALIDO_0123456789';
ok((await get('curto'))[0]===400, 'código inválido: recusado');
ok((await get('NAO_EXISTE_0123456789'))[0]===404, 'código inexistente: não encontrada');
let [st,j] = await get(T);
ok(st===200 && j.proposta.numero==='BF-1' && !j.aceite && !j.vencida, 'cliente vê a proposta');
ok(!('eventoId' in j.proposta) && !('enviadoPor' in j.proposta) && !('planilhaId' in j.proposta), 'dados internos não vão para o cliente');
ok(DB.get('propostas/'+T).data.visitas===1, 'visita contada');
await get(T,true); ok(DB.get('propostas/'+T).data.visitas===1, 'prévia da equipe não conta visita');
[st,j] = await post({c:T,acao:'aceitar',nome:'Ma',cargo:'G',email:'x',concordo:true}); ok(st===400, 'dados incompletos: recusado');
[st,j] = await post({c:T,acao:'aceitar',nome:'Mariana Souza',cargo:'Gerente',email:'m@acme.com'}); ok(st===400, 'sem marcar "Li e aceito": recusado');
[st,j] = await post({c:T,acao:'ajuste',nome:'Mariana Souza',email:'m@acme.com',texto:'Trocar o LED\npor um menor'});
ok(st===200 && DB.get('propostas/'+T).data.status==='ajuste' && DB.get('propostas/'+T).data.ajustes[0].texto.includes('LED'), 'pedido de ajuste gravado');
ok([...DB.keys()].some(k=>k.startsWith('registros/aj_')) && ENVIADOS.length===1 && ENVIADOS[0].to.includes('ju@bfrees.com.br') && ENVIADOS[0].to.includes('rafa@bfrees.com.br'), 'ajuste: registro no job + e-mail para quem enviou e para o administrador');
ok(!ENVIADOS[0].html.includes('<ACME>') && ENVIADOS[0].html.includes('&lt;ACME&gt;'), 'e-mail escapa o texto');
ENVIADOS.length=0;
[st,j] = await post({c:T,acao:'aceitar',nome:'Mariana Souza',cargo:'Gerente de Marketing',email:'M@ACME.com',cpf:'123.456.789-00',concordo:true});
const ac = DB.get('aceites/'+T)?.data;
ok(st===200 && ac && ac.email==='m@acme.com' && ac.ip==='189.45.10.20' && ac.ipMascarado==='189.45.xxx.xxx' && /^[0-9A-F]{4}(-[0-9A-F]{4}){3}$/.test(ac.codigo) && ac.hash.length===64, 'aceite gravado com IP, código e impressão digital');
ok(ac.proposta && ac.proposta.resumo.tot===1234.5 && ac.total===1234.5, 'aceite guarda a cópia exata da proposta');
ok(DB.get('propostas/'+T).data.status==='aceita', 'proposta marcada como aceita');
ok(DB.has('registros/ac_'+T) && DB.get('registros/ac_'+T).data.eventoId==='e1', 'comprovante em Comunicação & Docs do job');
ok(ENVIADOS.length===1 && ENVIADOS[0].subject.includes('aceita'), 'e-mail de aceite para a equipe');
[st,j] = await post({c:T,acao:'aceitar',nome:'Outra Pessoa',cargo:'X',email:'o@x.com',concordo:true});
ok(st===409 && DB.get('aceites/'+T).data.nome==='Mariana Souza', 'segundo aceite recusado; vale o primeiro');
[st,j] = await get(T); ok(j.aceite && j.aceite.nome==='Mariana Souza' && j.aceite.ip==='189.45.xxx.xxx' && !j.aceite.hash, 'cliente vê o comprovante (IP mascarado)');
[st,j] = await post({c:'TOKEN_VENCIDO_0123456789',acao:'aceitar',nome:'Mariana Souza',cargo:'G',email:'m@acme.com',concordo:true}); ok(st===409 && /validade/.test(j.error), 'proposta vencida não aceita');
[st,j] = await post({c:'TOKEN_VENCIDO_0123456789',acao:'ajuste',nome:'Mariana Souza',email:'m@acme.com',texto:'Renovar'}); ok(st===200, 'vencida ainda aceita pedido de ajuste');
[st,j] = await post({c:'TOKEN_SUBST_00123456789',acao:'aceitar',nome:'Mariana Souza',cargo:'G',email:'m@acme.com',concordo:true}); ok(st===409 && /substituída/.test(j.error), 'versão substituída não aceita');
[st,j] = await get('TOKEN_SUBST_00123456789'); ok(j.substituida===true, 'cliente vê aviso de versão substituída');
console.log(falhas?`\n${falhas} FALHA(S)`:'\nTUDO OK'); process.exit(falhas?1:0);
