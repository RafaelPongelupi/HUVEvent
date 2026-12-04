/* ============ CONSTANTES ============ */
const FASES=[
 {id:'briefing',nome:'Briefing / RFP'},
 {id:'proposta',nome:'Proposta'},
 {id:'contrato',nome:'Aprovação & Contrato'},
 {id:'preprod',nome:'Pré-produção'},
 {id:'producao',nome:'Produção'},
 {id:'execucao',nome:'Execução'},
 {id:'pos',nome:'Pós-evento'}];
const FI=id=>Math.max(0,FASES.findIndex(f=>f.id===id));
const AREAS=['Comercial','Atendimento','Criação','Conteúdo','Produção','Técnica (AV/LED)','Logística','Financeiro','Jurídico'];
const CLI=[
 {k:'razaoSocial',l:'Razão social',req:true,ph:'Nome jurídico da empresa'},
 {k:'cnpj',l:'CNPJ',ph:'00.000.000/0000-00'},
 {k:'contatoNome',l:'Contato principal',req:true,ph:'Nome e sobrenome'},
 {k:'contatoCargo',l:'Cargo',req:true,ph:'Ex.: Gerente de Marketing'},
 {k:'contatoEmail',l:'E-mail',req:true,t:'email',ph:'nome@empresa.com.br'},
 {k:'contatoTel',l:'Telefone / WhatsApp',req:true,ph:'(11) 9 0000-0000'},
 {k:'aprovador',l:'Aprovador final (nome e cargo)',ph:'Quem dá o OK final'},
 {k:'financeiro',l:'Contato financeiro / faturamento',ph:'Nome, e-mail e regras de faturamento'},
 {k:'outrosContatos',l:'Outros contatos do cliente',ph:'Nome — cargo — e-mail (um por linha)'},
 {k:'endereco',l:'Endereço / observações',ph:'Endereço, portaria, regras internas'}];
const AREAS_OBRIG=['Comercial','Atendimento','Produção'];
const ST_T=['A fazer','Em andamento','Bloqueada','Concluída'];
const ST_EV=['Ativo','Em proposta','Ganho','Stand By','Perdido','Concluído']; // status do job: mesma lista no Editar evento e no filtro do Portfólio
const TIPOS_REG=['Reunião','E-mail','Mensagem/WhatsApp','Contrato','Proposta','Relatório','Planilha','Outro'];
const BRIEF=[
 {k:'objetivo',l:'Objetivo do evento',h:'O que o cliente quer alcançar? Lançamento, relacionamento, vendas, engajamento…',req:true},
 {k:'publico',l:'Público e perfil',h:'Quem participa? Clientes, equipe, imprensa, parceiros'},
 {k:'pax',l:'Nº de participantes',h:'Estimativa de pax',req:true},
 {k:'dataLocal',l:'Data, horário e local',h:'Data confirmada? Local definido ou a definir?',req:true},
 {k:'formato',l:'Formato',h:'Presencial, híbrido, digital; duração'},
 {k:'orcamento',l:'Verba / orçamento-alvo',h:'Faixa de investimento do cliente',req:true},
 {k:'entregaveis',l:'Entregáveis esperados',h:'Cenografia, LED, conteúdo, catering, transmissão…',req:true},
 {k:'kpis',l:'KPIs / critérios de sucesso',h:'Como o cliente vai medir o resultado?'},
 {k:'prazoProposta',l:'Prazo da proposta',h:'Quando e como entregar (formato, apresentação)',req:true},
 {k:'decisores',l:'Decisores e aprovadores',h:'Quem aprova escopo, criação e verba?',req:true},
 {k:'concorrencia',l:'Concorrência / BID',h:'Outras agências no processo? Critérios de escolha'},
 {k:'marca',l:'Marca e guidelines',h:'Manual de marca, tom, restrições de comunicação'},
 {k:'restricoes',l:'Restrições e premissas',h:'Compliance, acessibilidade, sustentabilidade, horários de montagem'},
 {k:'historico',l:'Histórico / edições anteriores',h:'O que funcionou e o que não funcionou antes'}];
const MODELO={
 briefing:[['Registrar briefing/RFP no hub','Comercial'],['Reunião de entendimento com o cliente','Atendimento'],['Validar verba e decisores','Comercial'],['Visita técnica ao local','Produção'],['Definir data de entrega da proposta','Atendimento']],
 proposta:[['Conceito criativo','Criação'],['Cotações com fornecedores (mín. 3 por item crítico)','Produção'],['Orçamento detalhado e margem','Financeiro'],['Cronograma macro','Produção'],['Apresentação da proposta','Comercial'],['Follow-up pós-apresentação','Comercial']],
 contrato:[['Fechar escopo final por escrito','Atendimento'],['Contrato com cliente assinado','Jurídico'],['Condições de faturamento e pagamento','Financeiro'],['Kick-off interno (passagem do comercial para produção)','Produção'],['Kick-off com o cliente','Atendimento']],
 preprod:[['Contratar fornecedores críticos','Produção'],['Contratos de fornecedores assinados','Jurídico'],['Cronograma detalhado de produção','Produção'],['Planta, layout e projeto técnico','Técnica (AV/LED)'],['Aprovação de peças e conteúdos com o cliente','Atendimento'],['Alvarás, licenças e seguro','Jurídico'],['Plano de riscos e contingência','Produção']],
 producao:[['Produção de cenografia e conteúdo','Conteúdo'],['Ensaio técnico','Técnica (AV/LED)'],['Logística: transporte, hospedagem, credenciamento','Logística'],['Roteiro / run of show','Produção'],['Briefing da equipe de operação','Produção']],
 execucao:[['Montagem','Produção'],['Checklist técnico pré-abertura','Técnica (AV/LED)'],['Operação do evento','Produção'],['Registro de foto e vídeo','Conteúdo'],['Desmontagem e devolução','Logística']],
 pos:[['Relatório final ao cliente','Atendimento'],['Pesquisa de satisfação','Atendimento'],['Fechamento financeiro (previsto x realizado)','Financeiro'],['Pagamento de fornecedores','Financeiro'],['Reunião de lições aprendidas','Produção'],['Case e depoimento do cliente','Comercial']]};

/* ============ ESTADO ============ */
const COLLS=['eventos','tarefas','registros','pessoas','orcamento','riscos','atividade','vinculos','versoes','base','planilhas','lixeira','nps','oportunidades','oppativ','propostas','aceites','recebiveis','cotacoes','avaliacoes'];
const DADOS_EV=['tarefas','registros','pessoas','orcamento','riscos','atividade','versoes','planilhas','nps','recebiveis','cotacoes','avaliacoes']; // o que pertence a um job
const LIXO_DIAS=30;
let DATAVER=0; // muda a cada alteração de dados: invalida índices e análises em cache
class LMap extends Map{set(k,v){DATAVER++;return super.set(k,v)}delete(k){DATAVER++;return super.delete(k)}clear(){DATAVER++;return super.clear()}}
const S={}; COLLS.forEach(c=>S[c]=new LMap());
/* Comercial privado: cada vendedor tem a sua carteira em carteiras/<uid>/...; só o dono do HUB lê todas */
const PRIV=new Set(['oportunidades','oppativ']);let CARTEIRAS=new Map(),RO_JOB=false;const PRIV_SRC=new Map();
function colRef(c,o){if(DB&&PRIV.has(c)){if(o&&o._legado)return DB.collection(c);return DB.collection(`carteiras/${(o&&o._dono)||ME}/${c}`)}return DB.collection(c)}
let SIM=null,SIM_RO=false; // "Ver como": simulação do administrador
let DB=null, USER=null, SAMPLE=null, ME=null, MYEMAIL=null, ISOWNER=false, MODE='carregando', READONLY=false, loaded=new Set(), VISTO=new Set();
function iniciais(n){return String(n||'?').split(/\s+/).filter(Boolean).slice(0,2).map(w=>w[0]).join('').toUpperCase()}
let SIDEPREF=null; try{SIDEPREF=localStorage.getItem('hub.side')}catch(e){}
function sideMini(on,salvar){
  if(salvar){SIDEPREF=on?'mini':'full';try{localStorage.setItem('hub.side',SIDEPREF)}catch(e){}}
  document.body.classList.toggle('mini',!!on);
  const b=document.getElementById('colbtn'); if(b){b.title=on?'Expandir painel  ( [ )':'Recolher painel  ( [ )';b.setAttribute('aria-label',on?'Expandir painel de eventos':'Recolher painel de eventos')}
}
function sideAuto(){sideMini(SIDEPREF?SIDEPREF==='mini':innerWidth<1240)}
addEventListener('resize',()=>{clearTimeout(sideAuto._t);sideAuto._t=setTimeout(sideAuto,120)});
addEventListener('keydown',e=>{if(e.key!=='['||e.ctrlKey||e.metaKey||e.altKey)return;const t=e.target;if(t&&(/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)||t.isContentEditable))return;if(document.getElementById('scrim')?.classList.contains('on'))return;sideMini(!document.body.classList.contains('mini'),true)});
document.addEventListener('DOMContentLoaded',sideAuto); if(document.readyState!=='loading')setTimeout(sideAuto,0);
const UI={ev:null, tab:'visao', fTar:'todas', fReg:'todos', chat:{}, busy:false};

const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const brl=v=>new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL',minimumFractionDigits:2,maximumFractionDigits:2}).format(+v||0);
// padrão de números do sistema: dinheiro 15.000,00 · demais números 2,5
const fmtInNum=(v,money)=>v===''||v==null||isNaN(+v)?'':(+v).toLocaleString('pt-BR',money?{minimumFractionDigits:2,maximumFractionDigits:2}:{maximumFractionDigits:2});
const lerInNum=v=>{v=String(v??'').trim().replace(/^R\$\s*/i,'').replace(/%$/,'').trim();if(!v)return '';const n=numBR(v);return n===null?NaN:n};
const hoje=()=>{const d=new Date();d.setHours(0,0,0,0);return d};
const pd=s=>{if(!s)return null;const [y,m,d]=String(s).slice(0,10).split('-').map(Number);if(!y)return null;return new Date(y,m-1,d)};
const fd=s=>{const d=pd(s);return d?d.toLocaleDateString('pt-BR'):'—'};
const diasAte=s=>{const d=pd(s);return d?Math.round((d-hoje())/864e5):null};
const fdt=ts=>new Date(ts).toLocaleString('pt-BR',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'});
const LIDX=new Map();
function list(c,ev){if(!ev)return [...S[c].values()];
  let ix=LIDX.get(c);if(!ix||ix.v!==DATAVER||ix.m!==S[c]){const by=new Map();for(const x of S[c].values()){const k=x.eventoId;if(!k)continue;let a=by.get(k);if(!a){a=[];by.set(k,a)}a.push(x)}ix={v:DATAVER,m:S[c],by};LIDX.set(c,ix)}
  return (ix.by.get(ev)||[]).slice()}
const pessoa=id=>S.pessoas.get(id);
const pnome=id=>pessoa(id)?.nome||'';

function toast(m,ms){const t=$('#toast');t.textContent=m;t.classList.add('on');clearTimeout(t._h);t._h=setTimeout(()=>t.classList.remove('on'),ms||2600)}

/* ============ ARMAZENAMENTO ============ */
/* ===== Edição simultânea: versões conhecidas de cada documento, para mesclar em vez de sobrescrever ===== */
const META=new Set(['id','atualizadoEm','atualizadoPor','criadoEm','criadoPor','rev']);
const COLS_MESCLA=new Set(['eventos','tarefas','registros','pessoas','orcamento','riscos','versoes','base','planilhas','nps','oportunidades']);
const VERS=new Map();
function guardaVers(c,d){if(!d||!d.id||!COLS_MESCLA.has(c))return;const k=c+'/'+d.id;let m=VERS.get(k);if(!m){m=new Map();VERS.set(k,m)}const st=String(d.atualizadoEm||0);if(!m.has(st)){m.set(st,JSON.parse(JSON.stringify(d)));if(m.size>5)m.delete(m.keys().next().value)}}
const versBase=(c,id,st)=>VERS.get(c+'/'+id)?.get(String(st||0));
const igualJ=(a,b)=>JSON.stringify(a===undefined?null:a)===JSON.stringify(b===undefined?null:b);
function mesclar3(base,meu,deles,ignorar){const out={...deles},conflitos=[];
  const ks=new Set([...Object.keys(base||{}),...Object.keys(meu||{}),...Object.keys(deles||{})]);
  for(const k of ks){if(META.has(k)||(ignorar&&ignorar.has(k)))continue;
    const eu=!igualJ(meu[k],base?.[k]),eles=!igualJ(deles[k],base?.[k]);
    if(eu&&!eles){if(meu[k]===undefined)delete out[k];else out[k]=meu[k]}
    else if(eu&&eles&&!igualJ(meu[k],deles[k])){const obj=x=>x&&typeof x==='object'&&!Array.isArray(x);
      if(obj(meu[k])&&obj(deles[k])&&(base?.[k]===undefined||obj(base?.[k]))){const sub=mesclar3(base?.[k]||{},meu[k],deles[k]);out[k]=sub.out;sub.conflitos.forEach(x=>conflitos.push(k+'.'+x))}
      else conflitos.push(k)}}
  return {out,conflitos}}
const nomeUsuario=id=>(id&&S.vinculos.get(id)?.nome)||'outra pessoa';
let ROTULOS=null;
function rotuloCampo(k){if(!ROTULOS){ROTULOS={};try{[F_EVENTO,F_TAREFA,F_REG,F_PESSOA,F_ORC,F_RISCO,F_DEC].forEach(F=>{try{(typeof F==='function'?F(null):F).forEach(f=>{if(f&&f.k&&f.l&&!ROTULOS[f.k])ROTULOS[f.k]=f.l})}catch(e){}})}catch(e){}
  Object.assign(ROTULOS,{briefing:'Briefing',clienteDados:'Dados do cliente',itens:'Itens da planilha',cab:'Cabeçalho',taxas:'Percentuais',anexos:'Anexos',briefingDocs:'Arquivos de briefing'})}
  if(String(k).includes('.')){const [p,f]=k.split('.');const l=p==='briefing'?(BRIEF.find(x=>x.k===f)||{}).l:p==='clienteDados'?(CLI.find(x=>x.k===f)||{}).l:'';return `${ROTULOS[p]||p}: ${l||f}`}
  return ROTULOS[k]||k}
function perguntaConflito(c,quem,campos){return new Promise(ok=>{
  $('#modal').innerHTML=`<h2>Alguém alterou isto ao mesmo tempo</h2><p><b>${esc(quem)}</b> salvou uma alteração enquanto você editava. Os dois mudaram: <b>${esc(campos.map(rotuloCampo).join(', '))}</b>.</p><p class="small muted">O restante das alterações dos dois já foi juntado. Escolha qual versão vale para os campos acima.</p>
  <div class="row"><span class="spacer"></span><button class="btn" id="cfDeles">Manter a versão de ${esc(quem)}</button><button class="btn pri" id="cfMeu">Manter a minha</button></div>`;
  $('#scrim').classList.add('on');
  const fim=v=>{fechar();ok(v)};$('#cfMeu').onclick=()=>fim('meu');$('#cfDeles').onclick=()=>fim('deles')})}
async function msgErroSalvar(e){const cd=e?.code||'',ms=String(e?.message||'');
  if(cd==='permission_denied'||cd==='unauthenticated'){READONLY=true;render();return 'Não salvou: seu acesso a este hub é somente leitura.'}
  if(cd==='quota_exceeded')return 'Limite de armazenamento atingido. Exclua itens antigos.';
  if(cd==='invalid_argument'){let pode=null;try{pode=USER&&USER.can?await USER.can('data.write'):null}catch(_){}
    if(pode===false){READONLY=true;render();return 'Não salvou: seu acesso a este hub é somente leitura.'}
    return /size|large|bytes|limit/i.test(ms)?'Não salvou: o documento ficou grande demais. Divida o conteúdo (por exemplo, em duas planilhas) e tente de novo.':'Não salvou: o documento tem um dado que o banco não aceitou ou ficou grande demais. Tente de novo; se repetir, avise o Rafael.'}
  return 'Falha ao salvar. Verifique a conexão e tente de novo.'}
const SAVEQ=new Map(),GRAV=new Map();
function save(c,obj,logMsg,opt){const k=c+'/'+(obj&&obj.id||'');if(!obj||!obj.id)return save0(c,obj,logMsg,opt);
  const ant=SAVEQ.get(k)||Promise.resolve();const p=ant.catch(()=>{}).then(()=>save0(c,obj,logMsg,opt));const q=p.catch(()=>{});SAVEQ.set(k,q);q.then(()=>{if(SAVEQ.get(k)===q)SAVEQ.delete(k)});return p}
async function save0(c,obj,logMsg,opt){
  /* gravação parcial: só os campos alterados (o banco junta objetos aninhados), sem apagar o que outra pessoa salvou ao mesmo tempo */
  if(opt&&opt.patch&&DB&&!PRIV.has(c)&&S[c].get(obj.id)){if(READONLY){toast('Você tem acesso somente de leitura.');return false}
    const cur=S[c].get(obj.id),meta={atualizadoEm:Date.now(),atualizadoPor:ME||''},novo=JSON.parse(JSON.stringify(cur));
    const junta=(a,b)=>{Object.entries(b).forEach(([k,v])=>{if(v&&typeof v==='object'&&!Array.isArray(v)&&a[k]&&typeof a[k]==='object'&&!Array.isArray(a[k]))junta(a[k],v);else a[k]=v})};
    junta(novo,opt.patch);Object.assign(novo,meta);const pk=c+'/'+obj.id;S[c].set(obj.id,novo);GRAV.set(pk,novo);schedule();
    try{await DB.collection(c).doc(obj.id).update({...opt.patch,...meta});guardaVers(c,novo);gerarAvisos(c,cur,novo)}
    catch(e){if(GRAV.get(pk)===novo)GRAV.delete(pk);S[c].set(obj.id,cur);schedule();toast(await msgErroSalvar(e));return false}
    finally{setTimeout(()=>{if(GRAV.get(pk)===novo)GRAV.delete(pk)},4000)}
    if(logMsg&&(c==='eventos'||novo.eventoId))log(c==='eventos'?novo.id:novo.eventoId,logMsg);
    if(c!=='base')alimentarBase(c,novo).catch(()=>{});
    return novo}
  if(READONLY){toast('Você tem acesso somente de leitura.');return false}
  obj={...obj}; if(!obj.id)obj.id=uid(); const baseSt=obj.atualizadoEm;
  if(DB&&baseSt&&COLS_MESCLA.has(c)){ // alguém salvou este documento depois que eu comecei a editar?
    let fresco=null;try{const d=await colRef(c,obj).doc(obj.id).get();fresco=d.exists?d.data():null}catch(e){}
    if(fresco&&String(fresco.atualizadoEm||0)!==String(baseSt)){
      const base=versBase(c,obj.id,baseSt);let {out,conflitos}=mesclar3(base,obj,fresco);
      if(!base)conflitos=conflitos.length?conflitos:[...new Set([...Object.keys(obj),...Object.keys(fresco)])].filter(k=>!META.has(k)&&!igualJ(obj[k],fresco[k]));
      if(conflitos.length){const r=await perguntaConflito(c,nomeUsuario(fresco.atualizadoPor),conflitos);if(r==='meu')conflitos.forEach(k=>{const ps=k.split('.');let a=out,b=obj;for(let i=0;i<ps.length-1;i++){a[ps[i]]={...(a[ps[i]]||{})};a=a[ps[i]];b=b?.[ps[i]]}const u=ps[ps.length-1];if(b?.[u]===undefined)delete a[u];else a[u]=b[u]})}
      else toast(`Suas alterações foram juntadas às de ${nomeUsuario(fresco.atualizadoPor)}.`);
      obj={...out,id:obj.id,criadoEm:fresco.criadoEm||obj.criadoEm,criadoPor:fresco.criadoPor||obj.criadoPor}}}
  if(c==='eventos'&&obj.vendedorId!==undefined){const vv=vendedores().find(x=>x.id===obj.vendedorId);obj.vendedorNome=obj.vendedorId?(vv?vv.nome:obj.vendedorNome||''):''}
  if(c==='eventos'&&MODE==='db'&&soComercial()&&!S.eventos.get(obj.id)&&!obj.vendedorId){obj.vendedorId=SIM?SIM.uid:ME;obj.vendedorNome=meuNome()}
  if(PRIV.has(c)&&MODE==='db'&&!obj._dono&&!obj._legado){const op=c==='oppativ'&&S.oportunidades.get(obj.oportunidadeId);if(op&&op._legado)obj._legado=true;else obj._dono=(op&&op._dono)||ME}
  /* cadastro travado na conferência da equipe: nome e e-mail ficam ligados ao login; só o administrador muda */
  if(c==='pessoas'&&!ISOWNER){const tv=S.pessoas.get(obj.id);if(tv?.emailTravado&&(norm(obj.email)!==norm(tv.email)||norm(obj.nome)!==norm(tv.nome))){obj.email=tv.email;obj.nome=tv.nome;obj.emailTravado=true;toast('Nome e e-mail desta pessoa estão ligados ao login dela. Só o administrador altera.',6000)}}
  obj.atualizadoEm=Date.now(); if(!obj.criadoEm)obj.criadoEm=obj.atualizadoEm;
  if(ME&&!obj.criadoPor)obj.criadoPor=ME; if(ME)obj.atualizadoPor=ME;
  const prev=S[c].get(obj.id); S[c].set(obj.id,obj); schedule(); const pk=c+'/'+obj.id; GRAV.set(pk,obj);
  if(DB){
    try{await colRef(c,obj).doc(obj.id).set(obj);guardaVers(c,obj);gerarAvisos(c,prev,obj)}
    catch(e){ if(GRAV.get(pk)===obj)GRAV.delete(pk); if(prev)S[c].set(obj.id,prev); else S[c].delete(obj.id); schedule(); toast(await msgErroSalvar(e)); return false}
    finally{setTimeout(()=>{if(GRAV.get(pk)===obj)GRAV.delete(pk)},4000)}
  }
  if(logMsg&&(c==='eventos'||obj.eventoId))log(c==='eventos'?obj.id:obj.eventoId,logMsg);
  if(c!=='base')alimentarBase(c,obj).catch(()=>{});
  return obj;
}
async function excluirJob(id,o){
  const lote=uid(),extra={loteTitulo:o?.nome||'Evento',loteEvento:true};
  const alvos=[['eventos',o]];DADOS_EV.forEach(cc=>list(cc,id).forEach(x=>alvos.push([cc,x])));
  if(DB){try{const sn=await DB.collection('atividade').where('eventoId','==',id).get();(sn.docs||[]).forEach(d=>{const x={...d.data(),id:d.id};if(!alvos.some(([cc,y])=>cc==='atividade'&&y.id===x.id))alvos.push(['atividade',x])})}catch(e){}}
  toast('Movendo o job para a lixeira…');
  const feitos=[];
  for(const [cc,x] of alvos){if(!await paraLixeira(cc,x,lote,extra)){ // falhou: desfaz o que já foi para a lixeira e não exclui nada
      for(const e of [...S.lixeira.values()].filter(e=>e.lote===lote)){S.lixeira.delete(e.id);try{await DB?.collection('lixeira').doc(e.id).delete()}catch(_){}}
      toast('Não foi possível mover o job para a lixeira. Nada foi excluído.');return false}feitos.push([cc,x])}
  for(const [cc,x] of feitos){S[cc].delete(x.id);if(DB){try{await DB.collection(cc).doc(x.id).delete()}catch(e){}}}
  schedule();
  UI.ev=null;location.hash='portfolio';toastAcao('Evento movido para a lixeira.','Desfazer','restaurarLote',lote);return true}
async function paraLixeira(c,obj,lote,extra){
  let copia=JSON.parse(JSON.stringify(obj)),objFid=null;
  if(DB){const js=JSON.stringify(copia);if(js.length>600000){try{objFid=await guardarTexto(js,obj.eventoId||(c==='eventos'?obj.id:null),'lixeira '+c);copia=null}catch(e){return false}}}
  const ent={id:uid(),c,docId:obj.id,obj:copia,objFid,lote:lote||null,eventoId:obj.eventoId||(c==='eventos'?obj.id:null),
    titulo:tituloDe(c,obj),excluidoPor:ME||null,excluidoPorNome:meuNome()||MYEMAIL||'',excluidoEm:Date.now(),expiraEm:Date.now()+LIXO_DIAS*864e5,...(extra||{})};
  S.lixeira.set(ent.id,ent);
  if(DB){try{await DB.collection('lixeira').doc(ent.id).set(ent)}catch(e){S.lixeira.delete(ent.id);return false}}
  return true}
function tituloDe(c,o){return String(o.nome||o.titulo||o.item||o.descricao||o.label||o.texto||o.n||'(sem nome)').slice(0,140)}
async function remove(c,id,logMsg,evId,opt){
  if(READONLY)return false;
  const o=S[c].get(id);
  if(o&&c!=='lixeira'&&c!=='vinculos'&&!(opt&&opt.semLixeira)&&!(PRIV.has(c)&&MODE==='db')){if(!await paraLixeira(c,o,opt&&opt.lote,opt&&opt.extra)){toast('Não foi possível mover para a lixeira. Nada foi excluído.');return false}}
  S[c].delete(id); schedule();
  if(DB){try{await colRef(c,o).doc(id).delete()}catch(e){toast('Falha ao excluir.')}}
  if(logMsg&&!PRIV.has(c))log(evId,logMsg);
  return true;
}
async function log(evId,texto){
  const a={id:uid(),eventoId:evId,texto,ts:Date.now(),autor:ME||null};
  S.atividade.set(a.id,a); schedule();
  if(DB){try{await DB.collection('atividade').doc(a.id).set(a)}catch(e){}}
}

/* campos que a pessoa editou e ainda não foram salvos: o redesenho da tela não pode apagá-los */
const DIRTY=new Set();
document.addEventListener('input',e=>{const t=e.target;if(t&&t.id&&t.closest&&t.closest('#main')&&t.type!=='file')DIRTY.add(t.id)},true);
document.addEventListener('change',e=>{const t=e.target;if(t&&t.id&&t.closest&&t.closest('#main')&&t.tagName==='SELECT')DIRTY.add(t.id)},true);
document.addEventListener('focusout',e=>{const t=e.target;if(t&&t.dataset&&(t.dataset.pi||t.dataset.ptx||t.dataset.num))setTimeout(()=>DIRTY.delete(t.id),0)},true);
let rq=0,SO_DADOS=false; function schedule(){SO_DADOS=false;cancelAnimationFrame(rq);rq=requestAnimationFrame(render)}
/* Atualização vinda do servidor: se a tela ficaria idêntica, nada é redesenhado (evita piscadas) */
function scheduleDados(){if(!rq)SO_DADOS=true;cancelAnimationFrame(rq);rq=requestAnimationFrame(render)}

/* ============ MOTOR DE GAPS ============ */
const ANCACHE=new Map();
function analisar(ev){const k=ev.id+'|'+DATAVER+'|'+isoHoje();const h=ANCACHE.get(ev.id);if(h&&h.k===k)return h.g;const g=analisarCalc(ev);ANCACHE.set(ev.id,{k,g});return g}
function analisarCalc(ev){
  const g=[]; const fi=FI(ev.fase); const add=(sev,area,msg,acao,tab)=>g.push({sev,area,msg,acao,tab});
  const T=list('tarefas',ev.id), R=list('registros',ev.id), P=list('pessoas',ev.id), O=list('orcamento',ev.id), K=list('riscos',ev.id);
  const abertas=T.filter(t=>t.status!=='Concluída'); const dEv=diasAte(ev.data);
  const b=ev.briefing||{};
  // 0. Proposta e cliente
  if(!String(ev.proposta||'').trim()) add('crit','Proposta','Job sem número de proposta','Informe o nº da proposta na barra superior do job.','visao');
  else if(list('eventos').some(o=>o.id!==ev.id&&norm(o.proposta)===norm(ev.proposta))) add('alto','Proposta',`Nº de proposta ${ev.proposta} repetido em outro job`,'Confira o número correto da proposta.','visao');
  const cd=ev.clienteDados||{}; const fcli=CLI.filter(f=>f.req&&!String(cd[f.k]||'').trim());
  if(!String(ev.cliente||'').trim()) fcli.unshift({l:'Nome do cliente'});
  if(fcli.length) add('crit','Cliente',`Dados do cliente incompletos: ${fcli.map(f=>f.l).join(', ')}`,'Preencha os dados do cliente no topo da aba Briefing. Eles são obrigatórios.','briefing');
  // 1. Dono e backup do evento
  if(!ev.responsavelId) add('crit','Gestão','Evento sem responsável geral definido','Defina um líder do evento em Equipe e edite o evento.','pessoas');
  if(!ev.backupId) add('crit','Gestão','Evento sem backup do responsável: o trabalho depende de uma única pessoa','Nomeie um backup que acompanhe todas as decisões e reuniões.','pessoas');
  // 2. Briefing
  if(!(ev.briefingDocs||[]).length&&!String(ev.briefingBruto||'').trim()) add('medio','Briefing','Nenhum briefing recebido anexado ou colado','Suba o arquivo do briefing (cliente ou planner) na aba Briefing.','briefing');
  const falt=BRIEF.filter(f=>!String(b[f.k]||'').trim());
  falt.forEach(f=>{const sev=f.req&&fi>=1?'crit':f.req?'alto':'medio';add(sev,'Briefing',`Briefing sem: ${f.l}`,f.h,'briefing')});
  // 3. Tarefas
  const atras=abertas.filter(t=>t.prazo&&diasAte(t.prazo)<0);
  if(atras.length) add('alto','Tarefas',`${atras.length} tarefa(s) atrasada(s): ${atras.slice(0,3).map(t=>t.titulo).join('; ')}${atras.length>3?'…':''}`,'Renegocie prazos ou redistribua responsáveis.','tarefas');
  const semDono=abertas.filter(t=>!t.responsavelId);
  if(semDono.length) add('alto','Tarefas',`${semDono.length} tarefa(s) sem responsável`,'Toda tarefa precisa de um dono com nome.','tarefas');
  const semBk=abertas.filter(t=>t.responsavelId&&!t.backupId&&t.prioridade==='Alta');
  if(semBk.length) add('medio','Continuidade',`${semBk.length} tarefa(s) de prioridade alta sem backup`,'Defina quem assume se o responsável faltar.','tarefas');
  const semPrazo=abertas.filter(t=>!t.prazo);
  if(semPrazo.length) add('medio','Tarefas',`${semPrazo.length} tarefa(s) sem prazo`,'Sem prazo, a tarefa não entra no radar.','tarefas');
  const bloq=abertas.filter(t=>t.status==='Bloqueada');
  if(bloq.length) add('alto','Tarefas',`${bloq.length} tarefa(s) bloqueada(s)`,'Registre o motivo e quem destrava.','tarefas');
  // concentração
  if(abertas.length>=5){const cnt={};abertas.forEach(t=>{if(t.responsavelId)cnt[t.responsavelId]=(cnt[t.responsavelId]||0)+1});
    Object.entries(cnt).forEach(([id,n])=>{if(n/abertas.length>0.5)add('alto','Continuidade',`${pnome(id)||'Uma pessoa'} concentra ${n} de ${abertas.length} tarefas abertas`,'Distribua tarefas ou nomeie backups para reduzir a dependência.','tarefas')})}
  // pendências de fases anteriores
  FASES.slice(0,fi).forEach(f=>{const n=abertas.filter(t=>t.fase===f.id).length;if(n)add('alto','Fases',`${n} pendência(s) da fase "${f.nome}" ainda abertas`,'Feche ou replaneje antes de seguir.','tarefas')});
  if(!T.some(t=>t.fase===ev.fase)) add('medio','Fases',`Nenhuma tarefa planejada para a fase atual (${FASES[fi].nome})`,'Use "Gerar checklist da fase" na aba Tarefas.','tarefas');
  // 4. Contratos
  const contr=R.filter(r=>r.tipo==='Contrato');
  if(fi>=2&&!contr.some(r=>r.parte!=='Fornecedor'&&r.statusContrato==='Assinado')) add(fi>=3?'crit':'alto','Contratos','Contrato com o cliente não registrado como assinado','Registre o contrato em Comunicação & Docs com status "Assinado".','registros');
  if(fi>=3) P.filter(p=>p.tipo==='Fornecedor'&&p.contrato!=='Assinado').forEach(p=>add('alto','Contratos',`Fornecedor ${p.nome} sem contrato assinado`,'Formalize escopo, valor, prazos e multa.','pessoas'));
  // 5. Comunicação
  const reun=R.filter(r=>r.tipo==='Reunião').sort((a,b)=>(b.data||'').localeCompare(a.data||''));
  if(fi<6){ if(!reun.length) add('medio','Comunicação','Nenhuma reunião registrada','Registre atas: decisões que só existem na cabeça de alguém viram gap.','registros');
    else {const d=diasAte(reun[0].data); if(d!==null&&d<-14) add('medio','Comunicação',`Última reunião registrada há ${-d} dias`,'Agende um status com cliente ou equipe.','registros')} }
  reun.filter(r=>!String(r.proximosPassos||'').trim()).forEach(r=>add('medio','Comunicação',`Reunião "${r.titulo}" sem próximos passos`,'Toda ata precisa de ações com dono e prazo.','registros'));
  R.filter(r=>r.acaoPendente==='Sim').forEach(r=>add('medio','Comunicação',`${r.tipo} "${r.titulo}" com ação pendente`,'Responda ou transforme em tarefa.','registros'));
  // 6. Orçamento e custos
  const vendaE=vendaJob(ev).v, custoE=O.reduce((t,x)=>t+custoItem(x),0);
  if(fi>=1&&!list('versoes',ev.id).length) add('alto','Financeiro','Nenhuma versão da proposta (Excel) enviada ao cliente','Suba o Excel da proposta em Orçamento.','orcamento');
  if(fi>=3&&!O.length) add('alto','Financeiro','Nenhum custo de fornecedor lançado','Lance os valores fechados com cada fornecedor na aba Financeiro.','financeiro');
  if(vendaE&&custoE){const mg=margemJob(ev); if(mg!==null&&ev.margemMeta&&mg<+ev.margemMeta) add('alto','Financeiro',`Margem projetada de ${mg.toFixed(1).replace('.',',')}% abaixo da meta de ${ev.margemMeta}%`,'Renegocie fornecedores ou o escopo.','financeiro')}
  O.filter(x=>x.pagamento!=='Pago'&&x.dataPagamento&&diasAte(x.dataPagamento)<0).forEach(x=>add('alto','Financeiro',`Pagamento vencido: ${x.item} (${brl(custoItem(x))}, ${fd(x.dataPagamento)})`,'Pague ou renegocie a data com o fornecedor.','financeiro'));
  O.filter(x=>bvAtivo(x)&&x.bvStatus!=='Recebido'&&x.bvData&&diasAte(x.bvData)<0).forEach(x=>add('medio','Financeiro',`BV a receber atrasado: ${x.item} (${brl(bvItem(x))}, previsto ${fd(x.bvData)})`,'Cobre o fornecedor ou atualize o status do BV.','financeiro'));
  const semData=O.filter(x=>x.pagamento!=='Pago'&&!x.dataPagamento); if(semData.length) add('medio','Financeiro',`${semData.length} custo(s) sem data de pagamento`,'Registre a data combinada com o fornecedor.','financeiro');
  const semFin=O.filter(x=>x.pagamento!=='Pago'&&!x.responsavelFinId); if(semFin.length) add('medio','Financeiro',`${semFin.length} custo(s) sem responsável financeiro`,'Defina quem do financeiro cuida de cada pagamento.','financeiro');
  if(fi>=3){const semDoc=O.filter(x=>!(x.anexos||[]).length&&!x.link); if(semDoc.length) add('medio','Contratos',`${semDoc.length} custo(s) sem contrato ou proposta do fornecedor anexada`,'Anexe o documento combinado com o fornecedor.','financeiro')}
  if(npsAberto(ev)){const F=fornecedoresDoJob(ev),av=new Set(list('avaliacoes',ev.id).map(a=>norm(a.fornecedor))),f=F.filter(x=>!av.has(norm(x.nome)));if(f.length)add('medio','Fornecedores',`${f.length} fornecedor(es) sem avaliação`,'Avalie os fornecedores no pós-evento (aba Financeiro): a nota aparece nas próximas cotações.','financeiro')}
  // 7. Riscos
  const riscos=K.filter(k=>k.tipo!=='Decisão');
  if(fi>=3&&!riscos.length) add('medio','Riscos','Nenhum risco mapeado','Liste clima, fornecedor crítico, energia, internet, atrasos de aprovação.','riscos');
  riscos.filter(k=>k.status!=='Fechado'&&k.impacto==='Alto'&&(!String(k.mitigacao||'').trim()||!k.donoId)).forEach(k=>add('alto','Riscos',`Risco de alto impacto sem plano ou dono: ${k.descricao}`,'Defina mitigação, plano B e dono.','riscos'));
  // 8. Equipe por área
  AREAS_OBRIG.forEach(a=>{if(!P.some(p=>p.tipo!=='Cliente'&&p.area===a)) add('alto','Equipe',`Área obrigatória "${a}" sem responsável`,'Cadastre ao menos uma pessoa da equipe nesta área (Equipe & Fornecedores).','pessoas')});
  const semDoc=P.filter(p=>(p.tipo==='Fornecedor'||p.tipo==='Freelancer')&&!p.cnpj&&!p.cpf); if(fi>=2&&semDoc.length) add('medio','Cadastro',`${semDoc.length} fornecedor(es)/freelancer(s) sem CNPJ ou CPF: ${semDoc.slice(0,3).map(p=>p.nome).join(', ')}`,'Complete o cadastro em Equipe & Fornecedores (necessário para contrato e pagamento).','pessoas');
  const semEmail=P.filter(p=>(p.tipo==='Equipe interna'||p.tipo==='Freelancer')&&!String(p.email||'').trim());
  if(semEmail.length) add('medio','Equipe',`${semEmail.length} pessoa(s) da equipe sem e-mail: ${semEmail.slice(0,3).map(p=>p.nome).join(', ')}`,'Sem e-mail, a pessoa não vê as tarefas dela no sino de pendências.','pessoas');
  if(!P.some(p=>p.tipo==='Cliente')) add('medio','Equipe','Nenhum contato do cliente cadastrado','Cadastre o ponto focal e o aprovador do cliente.','pessoas');
  // 9. Prazo do evento
  if(!isSB(ev)&&dEv!==null&&dEv>=0&&dEv<=10){const crit=abertas.filter(t=>FI(t.fase)<=4);if(crit.length) add('crit','Prazo',`Faltam ${dEv} dias e há ${crit.length} tarefa(s) de preparação abertas`,'Faça um war room diário até o evento.','tarefas')}
  if(!isSB(ev)&&dEv!==null&&dEv<0&&fi<5) add('alto','Fases','A data do evento já passou e a fase não foi atualizada','Avance para Execução ou Pós-evento.','visao');
  if(fi===6){ if(!R.some(r=>r.tipo==='Relatório')) add('medio','Pós-evento','Relatório final não registrado','Entregue o relatório com resultados e KPIs.','registros') }
  { const dEv=ev.data?diasAte(ev.data):null,rsN=list('nps',ev.id);
    if(dEv!==null&&dEv<=-3&&!ev.npsEnvio&&!rsN.length&&stEv(ev)!=='Perdido') add('medio','Pós-evento','Pesquisa de satisfação (NPS) não enviada','Envie a pesquisa pelo quadro de Satisfação na Visão geral.','visao');
    else if(ev.npsEnvio&&!rsN.length&&(Date.now()-ev.npsEnvio.em)>=7*864e5) add('medio','Pós-evento','Pesquisa de satisfação sem resposta há mais de 7 dias','Reenvie ou ligue para o contato do cliente.','visao') }
  const ord={crit:0,alto:1,medio:2}; g.sort((a,b)=>ord[a.sev]-ord[b.sev]);
  return g;
}
function saude(gaps){const p=gaps.reduce((s,g)=>s+(g.sev==='crit'?12:g.sev==='alto'?5:2),0);return Math.max(0,100-p)}
function sclass(v){return v>=75?'ok':v>=45?'warn':'crit'}
const sevLabel={crit:'Crítico',alto:'Alto',medio:'Médio'}, sevPill={crit:'crit',alto:'warn',medio:''};

/* ============ RENDER ============ */
function ctxTela(){return `${UI.view||''}|${UI.ev||''}|${UI.tab||''}|${UI.comOpp||''}`}
function keepState(){const k={};const m=$('#main'),dom=m&&m.dataset.ctx,agora=ctxTela();
  if(dom&&dom!==agora){ // trocou de job, aba ou tela: o que foi digitado não pode ir para a tela nova
    const evAnt=dom.split('|')[1],E=evAnt&&S.eventos.get(evAnt);
    if(E&&!READONLY)DIRTY.forEach(id=>{const el=document.getElementById(id);if(!el||!id.startsWith('bf_'))return;const kk=id.slice(3),v=el.value;
      if((E.briefing||{})[kk]!==v)save('eventos',{...E,briefing:{...(E.briefing||{}),[kk]:v}},`Briefing atualizado: ${(BRIEF.find(f=>f.k===kk)||{}).l||kk}`,{patch:{briefing:{[kk]:v}}})});
    DIRTY.clear();return{k:{},f:null,s:0,e:0,sc:m.scrollTop,ks:{},ws:0,nova:true}}
  DIRTY.forEach(id=>{const el=document.getElementById(id);if(el&&el.closest('#main'))k[id]=el.value});const a=document.activeElement;if(a&&a.id&&a.closest&&a.closest('#main')&&/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)&&a.type!=='file')k[a.id]=a.value;const ks={};document.querySelectorAll('[data-keepscroll]').forEach(el=>{if(el.id)ks[el.id]=[el.scrollTop,el.scrollLeft]});const se=document.scrollingElement;return{k,f:a&&a.id,s:a&&a.selectionStart,e:a&&a.selectionEnd,sc:$('main').scrollTop,ks,ws:se?se.scrollTop:0}}
function restoreState(st){Object.entries(st.k).forEach(([id,v])=>{const el=document.getElementById(id);if(el)el.value=v});Object.entries(st.ks||{}).forEach(([id,[t,l]])=>{const el=document.getElementById(id);if(el){el.scrollTop=t;el.scrollLeft=l}});$('main').scrollTop=st.sc;const se=document.scrollingElement;if(se&&st.ws)se.scrollTop=st.ws;
  if(st.f&&(!document.activeElement||document.activeElement===document.body||!document.activeElement.isConnected)){const el=document.getElementById(st.f);if(el){try{el.focus({preventScroll:true})}catch(e){el.focus()}try{el.setSelectionRange(st.s,st.e)}catch(e){}}}}

function render(){
  const soDados=SO_DADOS; SO_DADOS=false; rq=0;
  const st=keepState();
  renderNav();
  let ev=UI.ev&&S.eventos.get(UI.ev);
  if(soComercial()&&ev&&!jobDoVendedor(ev)){ev=null;UI.ev=null}
  if(RO_JOB){READONLY=false;RO_JOB=false} // Comercial edita os próprios jobs em qualquer status
  const _html=(MODE==='carregando'||(MODE==='db'&&!VISTO.has('eventos')))?telaCarregando():'<div class="wrap">'+(UI.view==='comercial'&&verComercial()?(UI.comOpp&&S.oportunidades.get(UI.comOpp)?renderOpp(S.oportunidades.get(UI.comOpp)):renderComercial()):UI.view==='financeiro'&&verFinanceiro()?renderFinanceiro():UI.view==='base'&&!restrito()?renderBase():UI.view==='lixeira'&&!restrito()?renderLixeira():ev?renderEvento(ev):renderPortfolio())+'</div>';
  const _igual=soDados&&_html===render._h&&$('#main').dataset.ctx===ctxTela(); render._h=_html;
  // animação de entrada só no 1º desenho de cada tela: se os dados chegam e a tela redesenha logo depois, nada pisca de novo
  if(!_igual&&$('#main').dataset.ctx===ctxTela()&&$('#main').classList.contains('entra')){clearTimeout(render._ent);$('#main').classList.remove('entra')}
  if(!_igual)$('#main').innerHTML=_html;
  if(!_igual)restoreState(st);
  if($('#main').dataset.ctx!==ctxTela()){const m=$('#main');m.classList.remove('entra');void m.offsetWidth;m.classList.add('entra');clearTimeout(render._ent);render._ent=setTimeout(()=>m.classList.remove('entra'),1400)}
  $('#main').dataset.ctx=ctxTela();
  document.querySelectorAll('[data-ro]').forEach(b=>b.disabled=READONLY);
  if(!SAMPLE)document.querySelectorAll('.ai').forEach(b=>b.style.display='none');
  $('#btnNovo').disabled=READONLY; $('#btnNovo').style.display=restrito()?'none':'';
  renderNotif(); desenharOnline();
  tickCD();
  if(!_igual)ajustarKpis();
}
/* Enquanto os jobs chegam do servidor: esqueleto da tela (em vez de "Nenhum evento ainda") */
function telaCarregando(){const b=(w,h)=>`<div class="sk" style="width:${w};height:${h}px"></div>`;
  return `<div class="wrap" aria-busy="true"><div class="row" style="margin-bottom:18px">${b('260px',30)}<span class="spacer"></span>${b('120px',36)}${b('110px',36)}</div>
  <p class="small muted" style="margin:0 0 14px">Carregando os jobs…</p>
  <div class="grid g6" style="margin-bottom:16px">${Array(6).fill(`<div class="card">${b('70%',26)}${b('50%',12)}</div>`).join('')}</div>
  <div class="grid g2">${Array(4).fill(`<div class="card">${b('40%',16)}${b('100%',140)}</div>`).join('')}</div></div>`}
/* números grandes encolhem até caber no card */
/* Roda logo após o desenho (antes de a tela pintar), por isso não pisca. Os cards de um mesmo
   grupo ficam com o mesmo tamanho de número, para a linha não ficar desigual. */
function ajustarKpis(){const grupos=new Map();
  document.querySelectorAll('.kpi .v').forEach(el=>{const g=el.closest('.grid')||el.parentElement.parentElement;if(!grupos.has(g))grupos.set(g,[]);grupos.get(g).push(el)});
  grupos.forEach(els=>{els.forEach(el=>{el.style.fontSize=''});const base=parseFloat(getComputedStyle(els[0]).fontSize)||28;let menor=base;
    els.forEach(el=>{const w=el.clientWidth,sw=el.scrollWidth;if(w>0&&sw>w+1){let f=Math.max(11,Math.floor(base*w/sw*10)/10);el.style.fontSize=f+'px';let n=0;while(el.scrollWidth>el.clientWidth+1&&f>11&&n++<20){f-=.5;el.style.fontSize=f+'px'}menor=Math.min(menor,f)}});
    els.forEach(el=>{el.style.fontSize=menor<base?menor+'px':''})})}
addEventListener('resize',()=>{clearTimeout(ajustarKpis._t);ajustarKpis._t=setTimeout(ajustarKpis,100)});
if(document.fonts&&document.fonts.load)['400 1em "IBM Plex Sans"','500 1em "IBM Plex Sans"','600 1em "IBM Plex Sans"','400 1em "IBM Plex Mono"','500 1em "IBM Plex Mono"','700 1em "Bricolage Grotesque"'].forEach(f=>document.fonts.load(f).catch(()=>{})); // todas as fontes prontas desde o início: trocar de tela não troca a fonte
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(()=>ajustarKpis());
function eventosOrdenados(){return list('eventos').filter(e=>!soComercial()||jobDoVendedor(e)).sort((a,b)=>(a.data||'9').localeCompare(b.data||'9'))}
function renderNav(){
  const evs=eventosOrdenados();
  const _h=(verComercial()?`<button class="navitem ${UI.view==='comercial'?'on':''}" data-act="goCom" title="Comercial (funil)"><span class="dot" style="background:var(--warn)"></span><span class="ini">COM</span><span><span class="t">Comercial</span><br><span class="s">Funil de oportunidades</span></span></button>`:'')+(false?'':`<button class="navitem ${!UI.ev&&!['comercial','financeiro'].includes(UI.view)?'on':''}" data-act="goPort" title="Portfólio"><span class="dot" style="background:var(--accent)"></span><span class="ini">PORT</span><span><span class="t">Portfólio</span><br><span class="s">${soComercial()?'Seus jobs':'Visão de todos os eventos'}</span></span></button>`)+(verFinanceiro()?`<button class="navitem ${UI.view==='financeiro'?'on':''}" data-act="goFin" title="Financeiro"><span class="dot" style="background:var(--ok)"></span><span class="ini">FIN</span><span><span class="t">Financeiro</span><br><span class="s">A pagar, a receber e caixa</span></span></button>`:'')+
  evs.map(e=>{const s=saude(analisar(e));const d=diasAte(e.data);return `<button class="navitem ${UI.ev===e.id?'on':''}" data-act="abrir" data-id="${e.id}" title="${esc(e.nome)}${e.cliente?' · '+esc(e.cliente):''}"><span class="dot ${sclass(s)}"></span><span class="ini">${esc(e.proposta?String(e.proposta).slice(0,7):iniciais(e.nome))}</span><span><span class="t">${esc(e.nome)}</span><br><span class="s">${e.proposta?'Nº '+esc(e.proposta)+' · ':''}${esc(e.cliente||'')} · ${FASES[FI(e.fase)].nome}${isSB(e)?' · Stand By':d!==null&&d>=0?` · D-${d}`:''}</span></span></button>`}).join('');
  if(_h!==renderNav._h){$('#nav').innerHTML=_h;renderNav._h=_h}
}

const bvItem=x=>x.bvTipo==='Percentual (%)'?r2((+x.bvPercent||0)/100*custoItem(x)):x.bvTipo==='Valor fixo (R$)'?r2(+x.bvValor||0):0;
const bvAtivo=x=>bvItem(x)>0&&x.bvStatus!=='Cancelado';
const custoItem=x=>+(x.valorFechado??'')||+x.custoRealizado||+x.custoPrevisto||0;
/* Base de comparação da venda: escolhida por job em ev.baseVenda ('v:<versaoId>' | 'p:<planilhaId>'); sem escolha = última versão da proposta */
function baseVendaJob(e){const b=String(e.baseVenda||'');
  if(b.startsWith('p:')){const pl=S.planilhas.get(b.slice(2));if(pl&&pl.eventoId===e.id)return {tipo:'p',pl,v:calcPlan(pl).tot,f:`planilha do sistema: ${pl.nome||'sem nome'}`}}
  if(b.startsWith('v:')){const v=S.versoes.get(b.slice(2));if(v&&v.eventoId===e.id)return {tipo:'v',ver:v,v:+v.total||0,f:v.label+(v.origem==='hub'?' (gerada no sistema)':' (Excel enviado)')}}
  return null}
function vendaJob(e){const bs=baseVendaJob(e);if(bs)return {v:bs.v,f:bs.f};const vs=list('versoes',e.id).sort((a,b)=>a.n-b.n);const uv=vs[vs.length-1];if(uv&&uv.total)return {v:uv.total,f:uv.label};const vv=list('orcamento',e.id).reduce((s,x)=>s+(+x.valorVenda||0),0);return {v:vv,f:vv?'valores antigos de venda':''}}
function selBaseVenda(ev){const vs=list('versoes',ev.id).sort((a,b)=>b.n-a.n),pls=list('planilhas',ev.id).sort((a,b)=>(b.atualizadoEm||0)-(a.atualizadoEm||0));
  if(!vs.length&&!pls.length)return '';const cur=String(ev.baseVenda||'');
  const o=(val,txt)=>`<option value="${esc(val)}" ${cur===val?'selected':''}>${esc(txt)}</option>`;
  return `<label class="small muted" for="baseVenda" style="margin-top:8px">Base de comparação</label><select id="baseVenda" style="max-width:100%;font-size:12.5px" ${READONLY?'disabled':''}>${o('','Automático: última versão da proposta')}
    ${vs.length?`<optgroup label="Versões da proposta">${vs.map(v=>o('v:'+v.id,`${v.label}${v.origem==='hub'?' · gerada no sistema':' · Excel enviado'} · ${brl(+v.total||0)}`)).join('')}</optgroup>`:''}
    ${pls.length?`<optgroup label="Planilhas do sistema">${pls.map(pl=>o('p:'+pl.id,`${pl.nome||'Planilha'} · ${brl(calcPlan(pl).tot)}`)).join('')}</optgroup>`:''}</select>`}
document.addEventListener('change',async e=>{if(e.target.id!=='baseVenda'||READONLY)return;const ev=UI.ev&&S.eventos.get(UI.ev);if(!ev)return;
  const val=e.target.value,txt=e.target.selectedOptions[0]?.textContent||'';await save('eventos',{...ev,baseVenda:val},`Base de comparação da venda: ${val?txt:'automática (última versão)'}`);render()});
function custosJob(e){return list('orcamento',e.id).reduce((s,x)=>s+custoItem(x),0)}
function valorJob(e){const bs=baseVendaJob(e);if(bs)return {v:bs.v,f:bs.f};const vs=list('versoes',e.id).sort((a,b)=>a.n-b.n);const uv=vs[vs.length-1];if(uv&&uv.total)return {v:uv.total,f:`Excel ${uv.label}`};
  const vv=list('orcamento',e.id).reduce((s,x)=>s+(+x.valorVenda||0),0);return {v:vv,f:vv?'planilha de orçamento':'sem valor'}}
/* margens do job (a mesma conta em todo o HUB): prevista = proposta no papel; projetada = fechado nos itens com fornecedor + previsto nos demais + custos sem vínculo */
const MGCACHE=new Map();
function margensJob(e){const k=e.id+'|'+DATAVER;if(MGCACHE.has(k))return MGCACHE.get(k);if(MGCACHE.size>400)MGCACHE.clear();
  const V=vendaJob(e).v,O=list('orcamento',e.id),its=V?itensPrevistos(e):[];const porItem=new Map();O.forEach(x=>{if(x.itemProposta)porItem.set(x.itemProposta,(porItem.get(x.itemProposta)||0)+custoItem(x))});
  const chaves=new Set(its.map(l=>l.k)),semVinc=O.filter(x=>!x.itemProposta||!chaves.has(x.itemProposta)).reduce((t,x)=>t+custoItem(x),0);
  const prev=its.reduce((t,l)=>t+l.v,0),fech=O.reduce((t,x)=>t+custoItem(x),0),proj=its.reduce((t,l)=>t+(porItem.has(l.k)?porItem.get(l.k):l.v),0)+semVinc;
  const r={V,its,porItem,semVinc,prev,fech,proj,mPrev:V&&prev?(V-prev)/V*100:null,mProj:V&&(its.length||O.length)?(V-proj)/V*100:null};MGCACHE.set(k,r);return r}
function margemJob(e){return margensJob(e).mProj}
const brlS=v=>{v=+v||0;const a=Math.abs(v);return a>=1e6?(v/1e6).toFixed(1).replace('.',',')+' mi':a>=1e3?Math.round(v/1e3)+' mil':String(Math.round(v))};
const brlK=v=>{v=+v||0;const a=Math.abs(v);return a>=1e6?'R$ '+(v/1e6).toFixed(1).replace('.',',')+' mi':a>=1e3?'R$ '+Math.round(v/1e3)+' mil':brl(v)};
const tipAttr=t=>`data-tip="${esc(t)}"`;
function hbars(rows,{fmt=brlK,max,seg,meta}={}){ // rows:[{l,v,tip,act,id,extra,segs:[{v,c}]}]
  if(!rows.length)return '<p class="muted small">Sem dados.</p>';
  const mx=max||Math.max(1,...rows.map(r=>r.segs?r.segs.reduce((s,x)=>s+x.v,0):r.v));
  return `<div class="hb">${rows.map(r=>{const segs=r.segs||[{v:r.v,c:'var(--s1)'}];
    return `<span class="nm" title="${esc(r.l)}" ${r.act?`style="cursor:pointer" data-act="${r.act}" data-id="${r.id}"`:''}>${esc(r.l)}</span><span class="tr ${meta!=null?'meta':''}" ${tipAttr(r.tip||r.l+': '+fmt(r.v))}>${segs.filter(x=>x.v>0).map(x=>`<i style="width:${Math.max(0,x.v/mx*100)}%;background:${x.c}"></i>`).join('')}${meta!=null?`<span class="tick" style="left:${Math.min(100,meta/mx*100)}%"></span>`:''}</span><span class="vl">${r.extra??fmt(r.v)}</span>`}).join('')}</div>`}
function vbars(cols,fmt=brlK){const mx=Math.max(1,...cols.map(c=>c.v));
  return `<div class="vb">${cols.map(c=>`<div class="c" ${tipAttr(c.tip||c.l+': '+fmt(c.v))}>${c.v?`<b>${c.lbl??brlS(c.v)}</b>`:''}<i style="height:${c.v/mx*82}%;${c.v?'':'background:var(--line)'}"></i></div>`).join('')}</div><div class="vbx">${cols.map(c=>`<span title="${esc(c.l)}">${esc(c.l)}</span>`).join('')}</div>`}

/* gráfico de área (linha suave com preenchimento); passar o mouse mostra a guia e a legenda do ponto */
function areaChart(cols,fmt=brlK){
  if(!cols.length)return '<p class="muted small">Sem dados.</p>';
  const n=cols.length,mx=Math.max(1,...cols.map(c=>c.v)),W=1000,H=200,top=14;
  const X=i=>((i+.5)/n)*W, Y=v=>H-(v/mx)*(H-top);   // cada ponto no centro da sua coluna
  const pts=cols.map((c,i)=>[X(i),Y(c.v)]);
  let d=`M${pts[0][0]},${pts[0][1]}`;
  for(let i=1;i<n;i++){const [x0,y0]=pts[i-1],[x1,y1]=pts[i],cx=(x0+x1)/2;d+=` C${cx},${y0} ${cx},${y1} ${x1},${y1}`}
  const area=`${d} L${X(n-1)},${H} L${X(0)},${H} Z`;
  return `<div class="ac"><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="acg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--s1)" stop-opacity=".32"/><stop offset="1" stop-color="var(--s1)" stop-opacity="0"/></linearGradient></defs>
    ${[0.25,0.5,0.75].map(f=>`<line x1="0" x2="${W}" y1="${H-f*(H-top)}" y2="${H-f*(H-top)}" class="gl"/>`).join('')}
    <path d="${area}" fill="url(#acg)" class="ar"/><path d="${d}" fill="none" class="ln" pathLength="1"/></svg>
    <div class="ack">${cols.map((c,i)=>`<div class="akc" ${tipAttr(c.tip||c.l+': '+fmt(c.v))}><span class="pt" style="top:${(Y(c.v)/H)*100}%"></span>${c.v?`<b style="top:${(Y(c.v)/H)*100}%">${c.lbl??brlS(c.v)}</b>`:''}</div>`).join('')}</div></div>
    <div class="vbx">${cols.map(c=>`<span title="${esc(c.l)}">${esc(c.l)}</span>`).join('')}</div>`;
}
function marcarTema(){let t='auto';try{t=localStorage.getItem('hub-tema')||'auto'}catch(e){}document.querySelectorAll('.temas button').forEach(b=>b.classList.toggle('on',b.dataset.t===t))}
setTimeout(marcarTema,0);
/* cabeçalho de boas-vindas do portfólio */
function heroPortfolio(evs,atras,crit){
  const nome=(meuNome()||'').split(' ')[0];const h=new Date().getHours();
  const sauda=h<12?'Bom dia':h<18?'Boa tarde':'Boa noite';
  const prox30=evs.filter(e=>{const d=diasAte(e.data);return d!==null&&d>=0&&d<=30}).length;
  const ativos=evs.filter(e=>!['Perdido','Concluído'].includes(e.status)).length;
  const data=new Date().toLocaleDateString('pt-BR',{weekday:'long',day:'numeric',month:'long'});
  return `<div class="hero"><div class="hi"><span class="av">${esc((nome||'?').slice(0,1).toUpperCase())}</span><div><h1>${sauda}${nome?', '+esc(nome):''}</h1><div class="sub">${esc(data.charAt(0).toUpperCase()+data.slice(1))} · visão geral da carteira</div></div></div>
   <div class="hs"><div><b>${ativos}</b><span>jobs ativos</span></div><div><b>${prox30}</b><span>eventos nos próximos 30 dias</span></div><div class="${atras?'w':''}"><b>${atras}</b><span>tarefas atrasadas</span></div><div class="${crit?'c':''}"><b>${crit}</b><span>gaps críticos</span></div></div></div>`;
}
const DBICON='<svg viewBox="0 0 24 24" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5"/><path d="M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/></svg>';
const dbBtn=()=>restrito()?'':`<button class="dbbtn" data-act="abrirBase" title="Base de dados (login e senha)" aria-label="Base de dados">${DBICON}<span>Base de dados</span></button>`;
function renderPortfolio(){
  if(restrito())return renderPortfolioExt();
  const todos=eventosOrdenados();
  const conn=(READONLY?ROBANNER:'')+'';
  if(!todos.length) return `<div class="row"><button class="btn ghost menu" data-act="menu">☰ Eventos${menuBadge()}</button><h1>Portfólio de eventos</h1><span class="spacer"></span>${lixBtn()}${souRafael()?bkBtn():''}${dbBtn()}</div>${conn}${avisoBackup()}
   <div class="empty"><h2 style="margin-bottom:8px">Nenhum evento ainda</h2><p>Comece pelo briefing ou RFP. O hub vai apontar o que falta em cada fase.</p>
   <div class="row" style="justify-content:center"><button class="btn pri" data-act="novoEvento" data-ro>+ Novo evento</button><button class="btn" data-act="exemplo" data-ro>Carregar evento de exemplo</button></div></div>`;
  const pf=ST_EV.includes(UI.pf)?UI.pf:'todos', pc=UI.pcli||'';
  let evs=todos.filter(e=>pf==='todos'||stEv(e)===pf);
  const clientes=[...new Set(todos.map(e=>e.cliente).filter(Boolean))].sort();
  if(pc)evs=evs.filter(e=>e.cliente===pc);
  const filtros=`<div class="dfil"><label class="small muted" for="pcli">Cliente</label><select id="pcli" class="btn" data-chg="pcli"><option value="">Todos os clientes</option>${clientes.map(c=>`<option ${pc===c?'selected':''}>${esc(c)}</option>`).join('')}</select>
    <span class="small muted">${evs.length} job(s)</span><span class="spacer"></span><div class="seg2" role="group" aria-label="Status dos jobs">${[['todos','Todos',todos.length],...ST_EV.map(st=>[st,st,todos.filter(e=>stEv(e)===st).length])].map(([k,l,n])=>`<button class="${pf===k?'on':''}" data-act="pf" data-v="${k}" aria-pressed="${pf===k}">${l} <span class="num" style="opacity:.7">(${n})</span></button>`).join('')}</div></div>`;
  const head=`<div class="row"><button class="btn ghost menu" data-act="menu">☰ Eventos${menuBadge()}</button><h1>Portfólio de eventos</h1><span class="spacer"></span><div class="tbar" role="toolbar" aria-label="Ações do portfólio"><button class="btn pri" data-act="novoEvento" data-ro>+ Novo evento</button>${lixBtn()}${souRafael()?bkBtn()+acsBtn()+'<button class="btn" data-act="verComo" title="Ver o HUB como outro papel ou pessoa (simulação, sem gravar nada)">👁 Ver como</button><button class="btn" data-act="modelos" title="Tarefas padrão por tipo de evento">☰ Modelos</button>':''}${dbBtn()}</div></div>${conn}${avisoBackup()}${filtros}`;
  if(!evs.length) return head+'<div class="empty">Nenhum job com esses filtros.</div>';
  const ids=new Set(evs.map(e=>e.id));
  const all=evs.map(e=>({e,g:analisar(e),val:valorJob(e),mg:margemJob(e)}));
  const crit=all.reduce((s,x)=>s+x.g.filter(g=>g.sev==='crit').length,0);
  const T=list('tarefas').filter(t=>t.status!=='Concluída'&&ids.has(t.eventoId));
  const atras=T.filter(t=>t.prazo&&diasAte(t.prazo)<0).length;
  const semBk=evs.filter(e=>!e.backupId).length;
  const total=all.reduce((s,x)=>s+x.val.v,0), comValor=all.filter(x=>x.val.v>0);
  const mgs=all.filter(x=>x.mg!==null), mgMed=mgs.length?mgs.reduce((s,x)=>s+x.mg,0)/mgs.length:null;
  const saudeMed=Math.round(all.reduce((s,x)=>s+saude(x.g),0)/all.length);
  const prox=T.filter(t=>t.prazo&&diasAte(t.prazo)>=0&&diasAte(t.prazo)<=7).sort((a,b)=>a.prazo.localeCompare(b.prazo));
  const fila=all.flatMap(x=>x.g.filter(g=>g.sev!=='medio').map(g=>({...g,ev:x.e}))).slice(0,14);

  // 1 valor por job
  const cVal=hbars(all.slice().sort((a,b)=>b.val.v-a.val.v).slice(0,12).map(x=>({l:x.e.nome,v:x.val.v,act:'abrir',id:x.e.id,tip:`${x.e.nome}${x.e.proposta?' · Proposta '+x.e.proposta:''}\n${x.e.cliente||''}\nValor: ${brl(x.val.v)}\nFonte: ${x.val.f}`})));
  // 2 pessoas
  const pess=new Map();
  evs.forEach(e=>{list('pessoas',e.id).filter(p=>p.tipo==='Equipe interna'||p.tipo==='Freelancer'||!p.tipo).forEach(p=>{
    const k=norm(p.email)||norm(p.nome); if(!pess.has(k))pess.set(k,{nome:p.nome,jobs:new Set(),lider:0,ab:0,atr:0,pids:new Set()}); const o=pess.get(k); o.pids.add(p.id);
    const tt=list('tarefas',e.id).filter(t=>t.responsavelId===p.id||t.backupId===p.id);
    if(e.responsavelId===p.id||e.backupId===p.id||tt.length) o.jobs.add(e.id);
    if(e.responsavelId===p.id)o.lider++;
    tt.filter(t=>t.responsavelId===p.id&&t.status!=='Concluída').forEach(t=>{o.ab++;if(t.prazo&&diasAte(t.prazo)<0)o.atr++})})});
  const P=[...pess.values()].filter(o=>o.jobs.size||o.ab).sort((a,b)=>b.jobs.size-a.jobs.size||b.ab-a.ab).slice(0,10);
  const cPes=hbars(P.map(o=>({l:o.nome,v:o.jobs.size,extra:`${o.jobs.size} job${o.jobs.size>1?'s':''}`,tip:`${o.nome}\nJobs envolvidos: ${o.jobs.size}\nLidera: ${o.lider}\nTarefas abertas: ${o.ab}\nAtrasadas: ${o.atr}`})),{fmt:v=>v});
  const cCarga=hbars(P.slice().sort((a,b)=>b.ab-a.ab).filter(o=>o.ab).map(o=>({l:o.nome,v:o.ab,segs:[{v:o.ab-o.atr,c:'var(--s1)'},{v:o.atr,c:'var(--crit)'}],extra:`${o.ab}`,tip:`${o.nome}\nNo prazo: ${o.ab-o.atr}\nAtrasadas: ${o.atr}`})),{fmt:v=>v});
  // 3 fase
  const cFase=vbars(FASES.map((f,i)=>{const xs=all.filter(x=>FI(x.e.fase)===i);return {l:['Briefing','Proposta','Contrato','Pré-prod.','Produção','Execução','Pós'][i],v:xs.length,lbl:xs.length||'',tip:`${f.nome}\n${xs.length} job(s)\nValor: ${brl(xs.reduce((s,x)=>s+x.val.v,0))}${xs.length?'\n'+xs.map(x=>'• '+x.e.nome).join('\n'):''}`}}),v=>v);
  // 4 pipeline por mês
  const meses=[];const h=new Date();h.setDate(1);for(let i=-2;i<10;i++){const d=new Date(h.getFullYear(),h.getMonth()+i,1);meses.push(d)}
  const cMes=areaChart(meses.map(m=>{const xs=all.filter(x=>{const d=pd(x.e.data);return d&&d.getFullYear()===m.getFullYear()&&d.getMonth()===m.getMonth()});const v=xs.reduce((s,x)=>s+x.val.v,0);
    return {l:m.toLocaleDateString('pt-BR',{month:'short'}).replace('.','')+(m.getMonth()===0?'/'+String(m.getFullYear()).slice(2):''),v,tip:`${m.toLocaleDateString('pt-BR',{month:'long',year:'numeric'})}\n${xs.length} evento(s) · ${brl(v)}${xs.length?'\n'+xs.map(x=>'• '+x.e.nome).join('\n'):''}`}}));
  const semData=all.filter(x=>!pd(x.e.data)).length, foraJanela=all.filter(x=>{const d=pd(x.e.data);return d&&(d<meses[0]||d>=new Date(meses[11].getFullYear(),meses[11].getMonth()+1,1))}).length;
  // 5 clientes
  const cli=new Map();all.forEach(x=>{const k=x.e.cliente||'Sem cliente';const o=cli.get(k)||{v:0,n:0};o.v+=x.val.v;o.n++;cli.set(k,o)});
  const cCli=hbars([...cli.entries()].sort((a,b)=>b[1].v-a[1].v).slice(0,8).map(([k,o])=>({l:k,v:o.v,tip:`${k}\n${o.n} job(s)\nValor: ${brl(o.v)}${total?`\n${(o.v/total*100).toFixed(1).replace('.',',')}% da carteira`:''}`})));
  // 6 margem vs meta
  const mx=Math.max(40,...mgs.map(x=>x.mg),...mgs.map(x=>+x.e.margemMeta||0));
  const cMg=mgs.length?`<div class="lg"><span><i style="background:var(--s1)"></i>Margem projetada</span><span><i style="background:var(--ink);opacity:.55;width:2px"></i>Meta do job</span></div><div style="display:flex;flex-direction:column;gap:8px">${mgs.sort((a,b)=>a.mg-b.mg).map(x=>{const meta=+x.e.margemMeta||null;const ab=meta!==null&&x.mg<meta;
     return hbars([{l:x.e.nome,v:Math.max(0,x.mg),act:'abrir',id:x.e.id,extra:`${x.mg.toFixed(1).replace('.',',')}%${ab?' <small style="color:var(--crit)">▼ abaixo</small>':''}`,tip:`${x.e.nome}\nMargem prevista: ${x.mg.toFixed(1)}%\nMeta: ${meta??'—'}%`}],{max:mx,meta})}).join('')}</div>`:'<p class="muted small">Nenhum job com venda e custo lançados na planilha de orçamento.</p>';
  // 7 saúde
  const cSau=hbars(all.slice().sort((a,b)=>saude(a.g)-saude(b.g)).map(x=>{const sv=saude(x.g),c=sclass(sv);const lab={ok:'No trilho',warn:'Atenção',crit:'Em risco'}[c];
    return {l:x.e.nome,v:sv,act:'abrir',id:x.e.id,segs:[{v:sv,c:`var(--${c})`}],extra:`${sv} <small>${lab}</small>`,tip:`${x.e.nome}\nSaúde ${sv}/100 · ${lab}\n${x.g.filter(g=>g.sev==='crit').length} crítico(s), ${x.g.filter(g=>g.sev==='alto').length} alto(s)`}}),{max:100,fmt:v=>v});
  // 8 gaps por categoria
  const cat={};all.forEach(x=>x.g.filter(g=>g.sev!=='medio').forEach(g=>{cat[g.area]=cat[g.area]||{c:0,a:0};cat[g.area][g.sev==='crit'?'c':'a']++}));
  const cGap=hbars(Object.entries(cat).sort((a,b)=>(b[1].c+b[1].a)-(a[1].c+a[1].a)).map(([k,o])=>({l:k,v:o.c+o.a,segs:[{v:o.c,c:'var(--crit)'},{v:o.a,c:'var(--warn)'}],extra:`${o.c+o.a}`,tip:`${k}\nCríticos: ${o.c}\nAltos: ${o.a}`})),{fmt:v=>v});
  const card=(t,sub,body,extra)=>`<div class="card chart"><h3>${t}</h3><div class="cs">${sub}</div>${extra||''}${body}</div>`;

  // contas a pagar (todos os jobs não perdidos; respeita o filtro de cliente)
  const jobsPag=new Set(todos.filter(e=>e.status!=='Perdido'&&(!pc||e.cliente===pc)).map(e=>e.id));
  const pend=list('orcamento').filter(x=>jobsPag.has(x.eventoId)&&x.pagamento!=='Pago');
  const comD=pend.filter(x=>x.dataPagamento).map(x=>({x,d:diasAte(x.dataPagamento),v:custoItem(x)}));
  const somaAte=n=>comD.filter(o=>o.d>=0&&o.d<=n).reduce((t,o)=>t+o.v,0), qtdAte=n=>comD.filter(o=>o.d>=0&&o.d<=n).length;
  const vencidos=comD.filter(o=>o.d<0), vV=vencidos.reduce((t,o)=>t+o.v,0);
  const semDataP=pend.filter(x=>!x.dataPagamento), vSD=semDataP.reduce((t,x)=>t+custoItem(x),0);
  const lista30=comD.filter(o=>o.d<=30).sort((a,b)=>a.d-b.d);
  const tile=(lbl,v,n,cls)=>`<div class="card kpi ${cls||''}"><span class="v">${brl(v)}</span><span class="l">${lbl} · ${n} pagamento(s)</span></div>`;
  const pagar=`<div class="card"><div class="row" style="margin-bottom:10px"><h3 style="margin:0">Contas a pagar a fornecedores</h3><span class="small muted">Soma de todos os jobs${pc?' de '+esc(pc):''}, pela data de pagamento combinada. Valores acumulados a partir de hoje.</span></div>
   <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(150px,1fr))">
    ${tile('Vencidos',vV,vencidos.length,vencidos.length?'crit':'ok')}
    ${tile('Próximos 10 dias',somaAte(10),qtdAte(10),somaAte(10)?'warn':'')}
    ${tile('Próximos 15 dias',somaAte(15),qtdAte(15))}
    ${tile('Próximos 20 dias',somaAte(20),qtdAte(20))}
    ${tile('Próximos 30 dias',somaAte(30),qtdAte(30))}
   </div>
   ${semDataP.length?`<p class="small" style="color:var(--warn);margin:10px 0 0">${semDataP.length} custo(s) sem data de pagamento (${brl(vSD)}) não entram nesta conta.</p>`:''}
   ${lista30.length?`<details style="margin-top:10px"><summary class="small" style="cursor:pointer">Ver os ${lista30.length} pagamento(s) vencidos e dos próximos 30 dias</summary><div class="tblwrap"><table><thead><tr><th>Data</th><th>Job</th><th>Item</th><th>Fornecedor</th><th>Responsável (fin.)</th><th class="r">Valor</th></tr></thead><tbody>${lista30.map(o=>{const e=S.eventos.get(o.x.eventoId);return `<tr class="click" data-act="abrirCusto" data-id="${o.x.id}"><td class="mono small">${fd(o.x.dataPagamento)} ${o.d<0?`<span class="pill crit">vencido ${-o.d}d</span>`:o.d<=10?`<span class="pill warn">${o.d===0?'hoje':o.d+'d'}</span>`:`<span class="muted">${o.d}d</span>`}</td><td>${esc(e?e.nome:'')}</td><td>${esc(o.x.item)}</td><td>${esc(pnome(o.x.fornecedorId)||o.x.fornecedorNome||'')}</td><td>${esc(pnome(o.x.responsavelFinId)||'—')}</td><td class="r num"><b>${brl(o.v)}</b></td></tr>`}).join('')}</tbody></table></div></details>`:'<p class="small muted" style="margin:10px 0 0">Nenhum pagamento vencido ou nos próximos 30 dias.</p>'}
  </div>`;
  return `${head}
  ${heroPortfolio(evs,atras,crit)}
  ${pagar}
  <div class="grid g6">
   <div class="card kpi"><span class="v">${brl(total)}</span><span class="l">Valor total em carteira (${comValor.length} de ${evs.length} jobs com valor)</span></div>
   <div class="card kpi"><span class="v">${comValor.length?brl(total/comValor.length):'—'}</span><span class="l">Ticket médio por job</span></div>
   <div class="card kpi ${mgMed===null?'':mgMed<30?'warn':'ok'}"><span class="v">${mgMed===null?'—':mgMed.toFixed(1).replace('.',',')+'%'}</span><span class="l">Margem média projetada</span></div>
   <div class="card kpi ${sclass(saudeMed)}"><span class="v">${saudeMed}</span><span class="l">Saúde média dos jobs</span></div>
   <div class="card kpi ${crit?'crit':'ok'}"><span class="v">${crit}</span><span class="l">Gaps críticos</span></div>
   <div class="card kpi ${atras?'warn':'ok'}"><span class="v">${atras}</span><span class="l">Tarefas atrasadas · ${semBk} job(s) sem backup</span></div>
   ${cardNpsPortfolio()}
  </div>
  <div class="grid g2">
   ${card('Valor por job','Última versão do Excel da proposta; sem Excel, soma da venda na planilha de orçamento. Clique no nome para abrir o job.',cVal)}
   ${card('Pipeline por mês do evento','Valor dos jobs pela data do evento, de 2 meses atrás até 9 meses à frente.',cMes,(semData||foraJanela)?`<div class="small muted" style="margin-top:-6px;margin-bottom:6px">${semData?semData+' job(s) sem data · ':''}${foraJanela?foraJanela+' fora da janela':''}</div>`:'')}
   ${card('Pessoas mais envolvidas','Jobs em que a pessoa é líder, backup, responsável ou backup de tarefa.',cPes)}
   ${card('Carga de tarefas abertas por pessoa','Tarefas em que a pessoa é responsável.',cCarga,'<div class="lg"><span><i style="background:var(--s1)"></i>No prazo</span><span><i style="background:var(--crit)"></i>Atrasadas</span></div>')}
   ${card('Jobs por fase','Quantidade de jobs em cada etapa. Passe o mouse para ver valor e nomes.',cFase)}
   ${card('Valor por cliente','Concentração da carteira por cliente.',cCli)}
   ${card('Margem projetada vs. meta','Mesma conta da aba Financeiro de cada job: custo fechado nos itens com fornecedor + previsto nos demais, comparada à meta.',cMg)}
   ${card('Saúde dos jobs','Do mais crítico ao mais saudável.',cSau,'<div class="lg"><span><i style="background:var(--crit)"></i>Em risco (&lt;45)</span><span><i style="background:var(--warn)"></i>Atenção (45–74)</span><span><i style="background:var(--ok)"></i>No trilho (75+)</span></div>')}
  </div>
  ${card('Onde estão os gaps','Gaps críticos e altos somados por categoria, em todos os jobs filtrados.',cGap,'<div class="lg"><span><i style="background:var(--crit)"></i>Críticos</span><span><i style="background:var(--warn)"></i>Altos</span></div>')}
  <div class="card"><h3>Eventos por fase e saúde</h3><div class="tblwrap"><table>
   <thead><tr><th>Proposta</th><th>Evento</th><th>Cliente</th><th>Data</th><th>Fase</th><th>Líder / backup</th><th class="r">Valor</th><th class="r">Tarefas</th><th class="r">Gaps</th><th class="r">Saúde</th></tr></thead><tbody>
   ${all.map(({e,g,val})=>{const s=saude(g);const tt=list('tarefas',e.id);const done=tt.filter(t=>t.status==='Concluída').length;const d=diasAte(e.data);
    return `<tr class="click" data-act="abrir" data-id="${e.id}"><td class="mono">${e.proposta?esc(e.proposta):'<span class="pill crit">sem nº</span>'}</td><td><b>${esc(e.nome)}</b>${e.exemplo?' <span class="pill acc">exemplo</span>':''}</td><td>${esc(e.cliente)}</td><td class="num">${fd(e.data)}${d!==null&&d>=0?` <span class="muted small">D-${d}</span>`:''}</td><td><span class="pill acc">${FI(e.fase)+1}/7 ${FASES[FI(e.fase)].nome}</span></td><td>${esc(pnome(e.responsavelId)||'—')} / ${e.backupId?esc(pnome(e.backupId)):'<span class="pill crit">sem backup</span>'}</td><td class="r num">${val.v?brl(val.v):'—'}</td><td class="r num">${done}/${tt.length}</td><td class="r num">${g.filter(x=>x.sev==='crit').length?`<span class="pill crit">${g.filter(x=>x.sev==='crit').length} crít.</span> `:''}${g.length}</td><td class="r"><span class="pill ${sclass(s)}">${s}</span></td></tr>`}).join('')}
   </tbody></table></div></div>
  <div class="grid g2">
   <div class="card"><h3>Fila de atenção</h3>${fila.length?fila.map(g=>`<div class="gap"><span class="bar ${g.sev}"></span><div><div class="m">${esc(g.msg)}</div><div class="a">${esc(g.ev.nome)} · ${esc(g.acao)}</div></div><button class="btn sm" data-act="irGap" data-id="${g.ev.id}" data-tab="${g.tab}">Resolver</button></div>`).join(''):'<p class="muted">Nada crítico ou alto em aberto.</p>'}</div>
   <div class="card"><h3>Prazos dos próximos 7 dias</h3>${prox.length?`<table><tbody>${prox.map(t=>`<tr><td class="num mono small">${fd(t.prazo)}</td><td>${esc(t.titulo)}<div class="muted small">${esc(S.eventos.get(t.eventoId)?.nome||'')}</div></td><td>${esc(pnome(t.responsavelId)||'sem dono')}</td></tr>`).join('')}</tbody></table>`:'<p class="muted">Nenhum prazo nesta semana.</p>'}</div>
  </div>`;
}
// tooltip
document.addEventListener('mousemove',e=>{const t=$('#tip');const el=e.target.closest?.('[data-tip]');if(!el){t.style.display='none';return}
  if(t._src!==el.dataset.tip){t._src=el.dataset.tip;const ls=String(el.dataset.tip).split('\n');t.innerHTML=`<b>${esc(ls[0])}</b>${ls.slice(1).map(l=>`<span>${esc(l)}</span>`).join('')}`}t.style.display='flex';const w=t.offsetWidth,h=t.offsetHeight;let x=e.clientX+14,y=e.clientY+14;if(x+w>innerWidth-8)x=e.clientX-w-14;if(y+h>innerHeight-8)y=e.clientY-h-14;t.style.left=x+'px';t.style.top=y+'px'});
document.addEventListener('scroll',()=>{$('#tip').style.display='none'},true);

const ROBANNER=`<div class="banner"><b>Acesso somente leitura.</b> Você consegue ver o hub, mas o que criar ou editar não será salvo. Peça ao dono do hub para convidar seu e-mail como <b>Editor</b> e desativar o link público.</div>`;
function renderEvento(ev){
  const gaps=analisar(ev), s=saude(gaps), fi=FI(ev.fase), d=diasAte(ev.data);
  const T=list('tarefas',ev.id);
  const cntTab=t=>gaps.filter(g=>g.tab===t&&g.sev!=='medio').length;
  const tabs=[['visao','Visão geral'],['briefing','Briefing / RFP'],['tarefas','Tarefas'],['registros','Comunicação & Docs'],['pessoas','Equipe & Fornecedores'],['orcamento','Orçamento'],['financeiro','Financeiro'],['riscos','Riscos & Decisões'],['ia','Assistente IA']].filter(([k])=>!restrito()||TABS_EXT.includes(k));
  if(restrito()&&!TABS_EXT.includes(UI.tab))UI.tab='briefing';
  const body={visao:tabVisao,briefing:tabBriefing,tarefas:tabTarefas,registros:tabRegistros,pessoas:tabPessoas,orcamento:tabOrcamento,financeiro:tabFinanceiro,riscos:tabRiscos,ia:tabIA}[UI.tab]||tabVisao;
  const pr=String(ev.proposta||'').trim();
  const propbar=`<div class="propbar"><span class="pl">PROPOSTA</span>${pr?`<span class="pn">Nº ${esc(pr)}</span>`:`<span class="pn miss">sem número</span>`}${restrito()?'':`<button data-act="editProposta" data-ro>${pr?'Alterar':'Informar nº'}</button>`}<span class="sep">|</span><span><b>${esc(ev.nome)}</b></span><span class="sep">·</span><span>${esc(ev.cliente||'cliente não definido')}</span><span class="sep">·</span><span class="mono">${fd(ev.data)}${isSB(ev)?' · STAND BY':d!==null?(d>=0?` · D-${d}`:` · realizado`):''}</span><span class="sep">·</span><span>${FASES[fi].nome}</span>${dbBtn()}</div>`;
  return `${propbar}${READONLY?ROBANNER:''}<div class="evhead"><div style="flex:1;min-width:260px"><div class="row"><button class="btn ghost menu" data-act="menu">☰${menuBadge()}</button><h1>${esc(ev.nome)}</h1>${ev.exemplo?'<span class="pill acc">exemplo</span>':''}<span class="pill">${esc(ev.status||'Ativo')}</span></div>
   <div class="meta"><span>Cliente: <b>${esc(ev.cliente||'—')}</b></span><span>Data: <b class="num">${fd(ev.data)}</b>${isSB(ev)?' <span class="pill warn">Stand By · contagem pausada</span>':d!==null?` (${d>=0?'D-'+d:'há '+(-d)+' dias'})`:''}</span><span>Local: ${esc(ev.local||'—')}</span><span>Líder: <b>${esc(pnome(ev.responsavelId)||'—')}</b></span><span>Backup: ${ev.backupId?'<b>'+esc(pnome(ev.backupId))+'</b>':'<span class="pill crit">não definido</span>'}</span></div></div>
   <div class="health"><div class="ring" style="--p:${s};--c:var(--${sclass(s)})"><b>${s}</b></div><div><div style="font-weight:600">Saúde do evento</div><div class="small muted">${gaps.filter(g=>g.sev==='crit').length} crítico(s) · ${gaps.filter(g=>g.sev==='alto').length} alto(s) · ${gaps.filter(g=>g.sev==='medio').length} médio(s)</div></div></div>
   <div class="row">${restrito()?'<span class="pill">Acesso de parceiro: Briefing, Tarefas e Comunicação & Docs</span>':'<button class="btn" data-act="editEvento" data-ro>Editar evento</button><button class="btn" data-act="copiarStatus">Copiar status report</button>'}</div></div>
  <div class="phases">${FASES.map((f,i)=>{const n=T.filter(t=>t.fase===f.id);const ok=n.filter(t=>t.status==='Concluída').length;return `<button class="phase ${i<fi?'done':i===fi?'cur':''}" data-act="fase" data-f="${f.id}" data-ro title="Mudar para esta fase"><div class="n">${String(i+1).padStart(2,'0')}</div><div class="x">${f.nome}</div><div class="c">${n.length?ok+'/'+n.length+' tarefas':'sem tarefas'}</div></button>`}).join('')}</div>
  <div class="tabs" role="tablist">${tabs.map(([k,l])=>{const c=cntTab(k);return `<button class="tab ${UI.tab===k?'on':''}" data-act="tab" data-tab="${k}" role="tab">${l}${c?`<span class="cnt">${c}</span>`:''}</button>`}).join('')}</div>
  ${linhaOppNoJob(ev)}${body(ev,gaps)}`;
}

function gapList(gaps,lim){return gaps.length?gaps.slice(0,lim||999).map(g=>`<div class="gap"><span class="bar ${g.sev}"></span><div><div class="m">${esc(g.msg)} <span class="pill ${sevPill[g.sev]}">${sevLabel[g.sev]}</span> <span class="pill">${esc(g.area)}</span></div><div class="a">${esc(g.acao)}</div></div><button class="btn sm" data-act="tab" data-tab="${g.tab}">Ir</button></div>`).join(''):'<p class="muted">Sem gaps detectados. Bom trabalho.</p>'}

function alvoEvento(ev){const d=pd(ev.data);if(!d)return null;const [h,m]=String(ev.hora||'08:00').split(':').map(Number);d.setHours(h||0,m||0,0,0);return d}
const isSB=e=>e&&e.status==='Stand By';
const stEv=e=>ST_EV.includes(e&&e.status)?e.status:'Ativo';
function heroJob(ev,gaps){
  const fi=FI(ev.fase), T=list('tarefas',ev.id), ok=T.filter(t=>t.status==='Concluída').length, pct=T.length?Math.round(ok/T.length*100):0;
  const s=saude(gaps), alvo=alvoEvento(ev), crit=gaps.filter(g=>g.sev==='crit').length;
  const prox=T.filter(t=>t.status!=='Concluída'&&t.prazo).sort((a,b)=>a.prazo.localeCompare(b.prazo))[0];
  const stLabel=s>=75?['ok','No trilho']:s>=45?['warn','Atenção']:['crit','Em risco'];
  const vs=list('versoes',ev.id).sort((a,b)=>a.n-b.n), uv=vs[vs.length-1];
  const cd=isSB(ev)?`<div class="lbl">Contagem regressiva para o evento</div><div class="tiles"><div class="big"><b>0</b><span>dias</span></div><div><b>00</b><span>horas</span></div><div><b>00</b><span>min</span></div><div><b>00</b><span>seg</span></div></div><div class="sub"><span class="hchip warn">Job em Stand By</span> contagem pausada até o cliente confirmar a nova data${alvo?` · data anterior: ${fd(ev.data)}`:''}</div>${READONLY?'':'<button class="btn sm" style="margin-top:10px;background:transparent;color:#fff;border-color:rgba(255,255,255,.4)" data-act="sairSB">Retomar job (voltar para Ativo)</button>'}`
    :alvo?`<div class="lbl">Contagem regressiva para o evento</div><div id="cd" data-alvo="${alvo.getTime()}"><div class="tiles"><div class="big"><b id="cdD">–</b><span>dias</span></div><div><b id="cdH">–</b><span>horas</span></div><div><b id="cdM">–</b><span>min</span></div><div><b id="cdS">–</b><span>seg</span></div></div></div>
     <div class="sub">${alvo.toLocaleDateString('pt-BR',{weekday:'long',day:'2-digit',month:'long',year:'numeric'})} às ${esc(ev.hora||'08:00')} · ${esc(ev.local||'local a definir')}</div>`
    :`<div class="lbl">Contagem regressiva</div><div class="msgbig">Data do evento não definida</div><button class="btn sm" data-act="editEvento" data-ro>Definir data</button>`;
  return `<div class="hero"><div>${cd}</div>
   <div class="hstat">
    <div class="hchips"><span class="hchip ${stLabel[0]}">${stLabel[1]} · saúde ${s}</span><span class="hchip">${esc(ev.status||'Ativo')}</span>${crit?`<span class="hchip crit">${crit} gap(s) crítico(s)</span>`:''}</div>
    <div><div class="hrow"><span>Fase ${fi+1} de 7</span><b>${FASES[fi].nome}</b></div><div class="seg">${FASES.map((f,i)=>`<i class="${i<fi?'d':i===fi?'c':''}" title="${f.nome}"></i>`).join('')}</div></div>
    <div><div class="hrow"><span>Tarefas concluídas</span><b>${ok}/${T.length} · ${pct}%</b></div><div class="pbar"><i style="width:${pct}%"></i></div></div>
    <div class="hrow" style="margin:0"><span>Próxima entrega</span><b>${prox?esc(prox.titulo)+' · '+fd(prox.prazo):'—'}</b></div>
    <div class="hrow" style="margin:0"><span>Proposta</span><b>${ev.proposta?'Nº '+esc(ev.proposta):'sem número'}${uv?` · ${esc(uv.label)}${uv.total?' · '+brl(uv.total):''}`:''}</b></div>
   </div></div>`;
}
function tickCD(){const el=document.getElementById('cd');if(!el)return;const alvo=+el.dataset.alvo;let ms=alvo-Date.now();
  if(ms<=0){const dd=Math.floor(-ms/864e5);el.innerHTML=`<div class="msgbig">${dd<1?'O evento é hoje!':'Evento realizado há '+dd+' dia(s)'}</div>`;el.removeAttribute('id');return}
  const D=Math.floor(ms/864e5);ms-=D*864e5;const H=Math.floor(ms/36e5);ms-=H*36e5;const M=Math.floor(ms/6e4);const Sx=Math.floor((ms-M*6e4)/1e3);
  const set=(i,v)=>{const e=document.getElementById(i);if(e)e.textContent=v};set('cdD',D);set('cdH',String(H).padStart(2,'0'));set('cdM',String(M).padStart(2,'0'));set('cdS',String(Sx).padStart(2,'0'))}
setInterval(tickCD,1000);
function tabVisao(ev,gaps){
  const T=list('tarefas',ev.id), ab=T.filter(t=>t.status!=='Concluída');
  const prox=ab.filter(t=>t.prazo).sort((a,b)=>a.prazo.localeCompare(b.prazo)).slice(0,6);
  const atv=list('atividade',ev.id).sort((a,b)=>b.ts-a.ts).slice(0,12);
  const vv=vendaJob(ev).v; const mg=margemJob(ev);
  const carga={};ab.forEach(t=>{const k=t.responsavelId||'_';carga[k]=(carga[k]||0)+1});
  const maxc=Math.max(1,...Object.values(carga));
  return `${heroJob(ev,gaps)}<div class="grid g4">
   <div class="card kpi"><span class="v">${T.filter(t=>t.status==='Concluída').length}/${T.length}</span><span class="l">Tarefas concluídas</span></div>
   <div class="card kpi ${ab.filter(t=>t.prazo&&diasAte(t.prazo)<0).length?'warn':'ok'}"><span class="v">${ab.filter(t=>t.prazo&&diasAte(t.prazo)<0).length}</span><span class="l">Atrasadas</span></div>
   <div class="card kpi"><span class="v">${brl(vv)}</span><span class="l">Venda ao cliente</span></div>
   <div class="card kpi ${mg===null?'':mg<(+ev.margemMeta||0)?'crit':'ok'}"><span class="v">${mg===null?'—':mg.toFixed(1).replace('.',',')+'%'}</span><span class="l">Margem projetada${(m=>m!==null?` · prevista ${m.toFixed(1).replace('.',',')}%`:'')(margensJob(ev).mPrev)}${ev.margemMeta?` · meta ${ev.margemMeta}%`:''}</span></div>
  </div>
  ${cardNps(ev)}
  <div class="grid g2">
   <div class="card"><div class="row" style="margin-bottom:6px"><h3 style="margin:0">Gaps e recomendações</h3><span class="spacer"></span><button class="btn sm ai" data-act="tab" data-tab="ia">Pedir análise à IA</button></div>${gapList(gaps,10)}${gaps.length>10?`<p class="small muted">+${gaps.length-10} itens de menor prioridade.</p>`:''}</div>
   <div class="grid" style="align-content:start">
    <div class="card"><h3>Próximas entregas</h3>${prox.length?`<table><tbody>${prox.map(t=>{const d=diasAte(t.prazo);return `<tr class="click" data-act="editTarefa" data-id="${t.id}"><td class="mono small">${fd(t.prazo)}</td><td>${esc(t.titulo)}</td><td>${d<0?'<span class="pill crit">atrasada</span>':esc(pnome(t.responsavelId)||'sem dono')}</td></tr>`}).join('')}</tbody></table>`:'<p class="muted">Nenhuma tarefa com prazo.</p>'}</div>
    <div class="card"><h3>Carga por pessoa</h3>${Object.keys(carga).length?Object.entries(carga).sort((a,b)=>b[1]-a[1]).map(([id,n])=>`<div class="row" style="margin:5px 0"><span style="width:130px" class="small">${id==='_'?'<span style="color:var(--crit)">Sem responsável</span>':esc(pnome(id))}</span><span style="flex:1;height:8px;background:var(--bg);border-radius:4px;overflow:hidden"><span style="display:block;height:100%;width:${n/maxc*100}%;background:${id==='_'?'var(--crit)':'var(--accent)'}"></span></span><span class="num small" style="width:24px;text-align:right">${n}</span></div>`).join(''):'<p class="muted">Sem tarefas abertas.</p>'}</div>
    <div class="card"><h3>Atividade recente</h3><div class="feed" id="feed">${atv.length?atv.map(a=>`<div class="it"><time>${fdt(a.ts)}</time><span>${a.autor?`<b data-uid="${esc(a.autor)}"></b> `:''}${esc(a.texto)}</span></div>`).join(''):'<p class="muted">Nada registrado ainda.</p>'}</div></div>
   </div>
  </div>`;
}

function tabBriefing(ev){
  const b=ev.briefing||{}; const falt=BRIEF.filter(f=>!String(b[f.k]||'').trim()).length;
  const cd=ev.clienteDados||{}; const fcli=CLI.filter(f=>f.req&&!String(cd[f.k]||'').trim()).length+(String(ev.cliente||'').trim()?0:1);
  const cliCard=`<div class="card"><div class="row" style="margin-bottom:10px"><h3 style="margin:0">Dados do cliente</h3><span class="pill ${fcli?'crit':'ok'}">${fcli?fcli+' obrigatório(s) faltando':'Completo'}</span><span class="spacer"></span><span class="small muted">A IA usa estes dados para reconhecer pedidos do cliente em e-mails, mensagens e atas.</span></div>
   <form id="cliform" class="cliform">
    <div class="fld ${String(ev.cliente||'').trim()?'':'miss'}" style="grid-column:1/-1"><label for="cl_cliente">Nome do cliente (como a equipe e a IA vão se referir) *</label><input id="cl_cliente" name="cliente" value="${esc(ev.cliente||'')}" placeholder="Digite para buscar clientes já cadastrados" list="dl_cliente" data-ac="cliente" autocomplete="off" ${READONLY?'readonly':''}></div>
    ${CLI.map(f=>`<div class="fld ${f.req&&!String(cd[f.k]||'').trim()?'miss':''} ${f.k==='cnpj'||f.k==='razaoSocial'?'largo2':''}"><label for="cl_${f.k}">${f.l}${f.req?' *':''}</label>${f.k==='cnpj'&&!READONLY?'<div class="cnpjrow">':''}<input id="cl_${f.k}" name="${f.k}" type="${f.t||'text'}" value="${esc(cd[f.k]||'')}" placeholder="${esc(f.ph||'')}" ${f.k==='contatoNome'?'list="dl_contato" data-ac="contato" autocomplete="off"':''} ${READONLY?'readonly':''}>${f.k==='cnpj'&&!READONLY?'<button type="button" class="btn sm cnpjbtn" data-act="buscarCNPJ" title="Preenche os campos vazios com os dados públicos da Receita Federal">🔎 Buscar na Receita</button></div><div class="small cnpjmsg" aria-live="polite"></div>':''}</div>`).join('')}${datalists(['cliente','contato'])}
    <div class="row" style="grid-column:1/-1"><button type="submit" class="btn pri" data-ro>Salvar dados do cliente</button><span class="small muted">O contato principal também entra automaticamente em Equipe & Fornecedores como Cliente.</span></div>
   </form></div>`;
  return `${cliCard}${blocoBriefDocs(ev)}<div class="card"><div class="row"><h3 style="margin:0">Briefing estruturado</h3><span class="pill ${falt?'warn':'ok'}">${BRIEF.length-falt}/${BRIEF.length} campos preenchidos</span><span class="spacer"></span><span class="small muted">Salva ao sair de cada campo</span></div></div>
  <div class="card"><h3>Texto original do briefing, RFP ou e-mail do cliente</h3>
   <div class="fld"><textarea id="briefBruto" data-keep style="min-height:120px" placeholder="Cole aqui o briefing, o RFP ou a troca de e-mails com o cliente.">${esc(ev.briefingBruto||'')}</textarea></div>
   <div class="row" style="margin-top:10px"><button class="btn" data-act="salvarBruto" data-ro>Salvar texto</button><button class="btn ai" data-act="extrairBriefing" data-ro>Preencher campos e sugerir tarefas com IA</button></div>
   <div id="iaBrief"></div></div>
  <div class="bf">${BRIEF.map(f=>`<div class="bfi ${String(b[f.k]||'').trim()?'':'miss'}"><label for="bf_${f.k}">${f.l}${f.req?' *':''}</label><textarea id="bf_${f.k}" data-keep data-bf="${f.k}" placeholder="${esc(f.h)}" ${READONLY?'readonly':''}>${esc(b[f.k]||'')}</textarea></div>`).join('')}</div>
  <p class="small muted">* Campos obrigatórios. Campos tracejados são gaps e aparecem na visão geral.</p>`;
}

function tarefaCard(t){const d=t.prazo?diasAte(t.prazo):null;const late=d!==null&&d<0&&t.status!=='Concluída';
  return `<div class="tcard ${late?'late':t.prioridade==='Alta'?'alta':''}" data-act="editTarefa" data-id="${t.id}" tabindex="0"><div class="t">${esc(t.titulo)}</div><div class="f"><span class="pill">${FASES[FI(t.fase)].nome}</span>${t.area?`<span class="pill">${esc(t.area)}</span>`:''}${t.prioridade==='Alta'?'<span class="pill warn">Alta</span>':''}${t.obrigatoria?'<span class="pill" title="Tarefa obrigatória do modelo">obrigatória</span>':''}</div><div class="f"><span>${t.responsavelId?esc(pnome(t.responsavelId)):'<b style="color:var(--crit)">sem dono</b>'}${t.backupId?' · bk: '+esc(pnome(t.backupId)):''}</span><span class="spacer"></span><span class="mono" style="${late?'color:var(--crit)':''}">${t.prazo?fd(t.prazo):'sem prazo'}</span></div>${criadoInfo(t)?`<div class="cria">${criadoInfo(t)}${(t.avisar||[]).length?` · ${t.avisar.length} acompanhando`:''}</div>`:''}</div>`}
function tabTarefas(ev){
  let T=list('tarefas',ev.id);
  const f=UI.fTar; if(f==='fase')T=T.filter(t=>t.fase===ev.fase); else if(f==='minhas'){const ids=minhasPessoas();T=T.filter(t=>ids.has(t.responsavelId)||ids.has(t.backupId))} else if(f==='atencao')T=T.filter(t=>t.status!=='Concluída'&&(!t.responsavelId||!t.prazo||(t.prazo&&diasAte(t.prazo)<0)||t.status==='Bloqueada'));
  T.sort((a,b)=>(a.prazo||'9').localeCompare(b.prazo||'9'));
  const fasesTab=['Em proposta','Perdido'].includes(stEv(ev))?FASES_PROPOSTA:null,falta=faltamDoModelo(ev,fasesTab).length;
  const bModelo=ev.tipoEvento?(falta?`<button class="btn" data-act="aplicarModelo" data-ro>Aplicar modelo "${esc(ev.tipoEvento)}" (${falta} tarefa${falta>1?'s':''} que falta${falta>1?'m':''})</button>`:`<span class="pill ok">Modelo "${esc(ev.tipoEvento)}" aplicado</span>`)
    :`<button class="btn" data-act="modelo" data-ro>Gerar checklist da fase (${FASES[FI(ev.fase)].nome})</button><span class="small muted">Dica: escolha o tipo de evento em Editar evento para gerar todas as tarefas do modelo.</span>`;
  return `<div class="row"><button class="btn pri" data-act="novaTarefa" data-ro>+ Tarefa</button>${bModelo}<span class="spacer"></span>
   <label class="small muted" for="fTar">Mostrar</label><select id="fTar" data-chg="fTar" class="btn"><option value="todas" ${f==='todas'?'selected':''}>Todas</option><option value="fase" ${f==='fase'?'selected':''}>Só a fase atual</option><option value="atencao" ${f==='atencao'?'selected':''}>Precisam de atenção</option><option value="minhas" ${f==='minhas'?'selected':''}>Minhas (dono ou backup)</option></select></div>
  <div class="kanban">${ST_T.map(s=>{const c=T.filter(t=>(t.status||'A fazer')===s);return `<div class="col"><h4><span>${s}</span><span class="muted num">${c.length}</span></h4>${c.map(tarefaCard).join('')||'<span class="small muted" style="padding:4px">—</span>'}</div>`}).join('')}</div>`;
}

function tabRegistros(ev){
  let R=list('registros',ev.id).sort((a,b)=>(b.data||'').localeCompare(a.data||''));
  if(UI.fReg!=='todos')R=R.filter(r=>r.tipo===UI.fReg);
  return `<div class="row"><button class="btn pri" data-act="novoReg" data-ro>+ Registro</button><button class="btn" data-act="novoReg" data-tipo="Reunião" data-ro>+ Ata de reunião</button><button class="btn" data-act="novoReg" data-tipo="E-mail" data-ro>+ E-mail / mensagem</button><button class="btn" data-act="novoReg" data-tipo="Contrato" data-ro>+ Contrato</button><span class="spacer"></span>
   <select id="fReg" data-chg="fReg" class="btn"><option value="todos">Todos os tipos</option>${TIPOS_REG.map(t=>`<option ${UI.fReg===t?'selected':''}>${t}</option>`).join('')}</select></div>
  <p class="small muted" style="margin:0">Centralize aqui reuniões, e-mails, mensagens, contratos, propostas, relatórios e links de planilhas. Quem entrar no projeto amanhã encontra o histórico completo.</p>
  <div class="card">${R.length?R.map(r=>`<div class="rec" data-rid="${esc(r.id)}"><div><span class="pill acc">${esc(r.tipo)}</span><div class="mono small muted" style="margin-top:4px">${fd(r.data)}</div></div>
   <div><div style="font-weight:600">${esc(r.titulo)} ${r.tipo==='Contrato'?`<span class="pill ${r.statusContrato==='Assinado'?'ok':'warn'}">${esc(r.statusContrato||'Rascunho')}</span> <span class="pill">${esc(r.parte||'Cliente')}</span>`:''}${r.acaoPendente==='Sim'?' <span class="pill warn">ação pendente</span>':''}</div>
   ${r.participantes||r.origem?`<div class="small muted">${r.origem?`<span class="pill ${r.origem==='Cliente'?'warn':''}">${esc(r.origem==='Cliente'?'Pedido/fala do cliente':r.origem)}</span> `:''}${r.participantes?'Participantes: '+esc(r.participantes):''}</div>`:''}
   ${r.conteudo?`<div class="body">${esc(r.conteudo)}</div>`:''}
   ${r.decisoes?`<div class="small"><b>Decisões:</b> ${esc(r.decisoes)}</div>`:''}
   ${r.proximosPassos?`<div class="small"><b>Próximos passos:</b> ${esc(r.proximosPassos)}</div>`:(r.tipo==='Reunião'?'<div class="small" style="color:var(--warn)">Sem próximos passos registrados</div>':'')}
   ${r.link?`<div class="small"><a href="${esc(r.link)}" target="_blank" rel="noopener">Abrir documento</a></div>`:''}
   ${(r.avisar||[]).length?`<div class="small muted">🔔 Avisados: ${r.avisar.map(pnome).filter(Boolean).map(esc).join(', ')}</div>`:''}
   ${(r.anexos||[]).length?`<div class="row" style="gap:6px;flex-wrap:wrap;margin-top:6px">${r.anexos.map((a,i)=>`<span class="row" style="gap:2px;display:inline-flex;border:1px solid var(--line);border-radius:8px;padding:2px 4px"><button class="btn sm ghost" style="color:var(--accent);padding:0 4px" data-act="abrirArq" data-id="${esc(a.fid)}" title="Abrir ${esc(a.nome)}">📎 ${esc(a.nome.length>32?a.nome.slice(0,30)+'…':a.nome)}</button><button class="btn sm ghost" style="padding:0 6px" data-act="regBaixar" data-id="${r.id}" data-i="${i}" title="Baixar ${esc(a.nome)}" aria-label="Baixar ${esc(a.nome)}">⬇</button>${READONLY?'':`<button class="btn sm ghost" style="padding:0 6px" data-act="regDelAnexo" data-id="${r.id}" data-i="${i}" title="Remover arquivo" aria-label="Remover ${esc(a.nome)}" data-ro>✕</button>`}</span>`).join('')}</div>`:''}</div>
   <div class="row" style="align-items:flex-start"><button class="btn sm ai" data-act="acoesIA" data-id="${r.id}" data-ro>Extrair ações</button><button class="btn sm" data-act="editReg" data-id="${r.id}" data-ro>Editar</button></div></div>`).join(''):'<div class="empty">Nenhum registro. Comece pela ata da reunião de briefing.</div>'}</div>`;
}

/* registro de Comunicação & Docs: envia os arquivos escolhidos para a pasta de arquivos e guarda a lista no registro */
async function salvarRegistro(r,v,msg){
  const arqs=(Array.isArray(v.anexo)?v.anexo:[v.anexo]).filter(f=>f&&f.size); delete v.anexo;
  const evId=r?.eventoId||v.eventoId; let anexos=[...((r&&r.anexos)||[])], falhou=0;
  for(const f of arqs){const an=await enviarArquivo(f,evId);if(an)anexos.push(an);else falhou++}
  const ok=await save('registros',{...(r||{}),...v,anexos,eventoId:evId},msg);
  if(ok&&arqs.length)toast(falhou?`${arqs.length-falhou} de ${arqs.length} arquivo(s) anexado(s). Veja o aviso do que não subiu.`:`${arqs.length} arquivo(s) anexado(s).`,6000);
  return ok;
}
function tabPessoas(ev){
  const P=list('pessoas',ev.id); const T=list('tarefas',ev.id).filter(t=>t.status!=='Concluída');
  const grupo=tp=>P.filter(p=>(p.tipo||'Equipe interna')===tp);
  const tbl=(tp)=>{const L=grupo(tp);return `<div class="card"><h3>${tp==='Equipe interna'?'Equipe interna':tp==='Fornecedor'?'Fornecedores':tp==='Cliente'?'Cliente':'Freelancers'} <span class="muted num small">${L.length}</span></h3>${L.length?`<div class="tblwrap"><table><thead><tr><th>Nome</th><th>Papel / área</th><th>Contato</th>${tp==='Fornecedor'?'<th>Contrato</th><th class="r">Valor</th>':'<th class="r">Tarefas abertas</th>'}<th></th></tr></thead><tbody>${L.map(p=>`<tr><td><b>${esc(p.nome)}</b>${p.cnpj?`<div class="small muted mono">CNPJ ${esc(p.cnpj)}</div>`:p.cpf?`<div class="small muted mono">CPF ${esc(p.cpf)}</div>`:''}${ev.responsavelId===p.id?' <span class="pill acc">líder</span>':''}${ev.backupId===p.id?' <span class="pill acc">backup</span>':''}</td><td>${esc(p.papel||'')}${p.area?`<div class="small muted">${esc(p.area)}</div>`:''}</td><td class="small">${esc(p.email||'')}${p.telefone?'<br>'+esc(p.telefone):''}</td>${tp==='Fornecedor'?`<td><span class="pill ${p.contrato==='Assinado'?'ok':'warn'}">${esc(p.contrato||'Sem contrato')}</span></td><td class="r num">${p.valor?brl(p.valor):'—'}</td>`:`<td class="r num">${T.filter(t=>t.responsavelId===p.id).length} <span class="muted small">(bk ${T.filter(t=>t.backupId===p.id).length})</span></td>`}<td class="r"><button class="btn sm" data-act="editPessoa" data-id="${p.id}" data-ro>Editar</button></td></tr>`).join('')}</tbody></table></div>`:'<p class="muted small">Ninguém cadastrado.</p>'}</div>`};
  return `<div class="row"><button class="btn pri" data-act="novaPessoa" data-ro>+ Pessoa ou fornecedor</button><span class="small muted">Comercial, Atendimento e Produção precisam de ao menos 1 responsável. As demais áreas são opcionais.</span></div>
  <div class="card"><h3>Mapa de cobertura por área</h3><div class="tblwrap"><table><thead><tr><th>Área</th><th>Quem responde</th><th class="r">Tarefas abertas</th><th>Cobertura</th></tr></thead><tbody>${AREAS.map(a=>{const ps=P.filter(p=>p.tipo!=='Cliente'&&p.area===a);const n=T.filter(t=>t.area===a).length;const ob=AREAS_OBRIG.includes(a);if(!ob&&!ps.length&&!n)return'';const st=ps.length?['ok','Coberta']:ob?['crit','Obrigatória sem responsável']:['','Opcional · sem responsável'];return `<tr><td>${a}${ob?' <span class="pill acc">obrigatória</span>':''}</td><td>${ps.map(p=>esc(p.nome)).join(', ')||'—'}</td><td class="r num">${n}</td><td><span class="pill ${st[0]}">${st[1]}</span></td></tr>`}).join('')}</tbody></table></div></div>
  <div class="grid g2">${tbl('Equipe interna')}${tbl('Cliente')}</div>
  ${ISOWNER&&list('vinculos').length?`<div class="card"><h3>Contas vinculadas manualmente</h3><p class="small muted" style="margin-top:-6px">Pessoas cuja conta não compartilha e-mail e que confirmaram o próprio nome. Só o dono do hub pode desfazer um vínculo.</p><table><tbody>${list('vinculos').map(v=>`<tr><td><b>${esc(v.nome)}</b></td><td class="small">conta: <span data-uid="${esc(v.id)}" data-suf=""></span></td><td class="r"><button class="btn sm" data-act="unclaim" data-id="${esc(v.id)}">Desfazer</button></td></tr>`).join('')}</tbody></table></div>`:''}<div class="grid g2">${tbl('Fornecedor')}${tbl('Freelancer')}</div>`;
}

function tabOrcamento(ev){
  if(UI.planEdit){const pl=S.planilhas.get(UI.planEdit);if(pl&&pl.eventoId===ev.id)return editorPlanilha(ev,pl);UI.planEdit=null}
  const n=list('orcamento',ev.id).length;
  return `${blocoPlanilhas(ev)}${blocoVersoes(ev)}<div class="card small muted" style="margin-top:8px">Custos com fornecedores, margem e pagamentos ficam na aba <button class="btn sm" data-act="irTab" data-id="financeiro">Financeiro${n?` (${n})`:''}</button>.</div>`;
}
/* ===== Financeiro do job: margem prevista × projetada, item a item, e aprovação de custos ===== */
const LIMITE_APROV=0.05; // custo mais de 5% acima do item previsto precisa de um administrador
function itensPrevistos(ev){
  const todos=itensPropostaJob(ev.id),bs=baseVendaJob(ev);
  let its=bs&&bs.tipo==='p'?todos.filter(l=>l.k.startsWith(`p:${bs.pl.id}:`)):todos.filter(l=>!l.k.startsWith('p:'));
  if(!its.length&&!(bs&&bs.tipo==='v')){const pl=list('planilhas',ev.id).sort((a,b)=>(b.atualizadoEm||0)-(a.atualizadoEm||0))[0];if(pl)its=todos.filter(l=>l.k.startsWith(`p:${pl.id}:`))}
  return its.filter(l=>(+l.v||0)>0&&!l.semSub);
}
function previstoDoItem(ev,k){if(!k)return null;const l=itensPropostaJob(ev.id).find(x=>x.k===k);return l&&!l.semSub&&+l.v>0?l:null}
/* o custo precisa de aprovação? (soma dos custos do mesmo item passa 5% do previsto) */
function analisarAprov(x){const ev=S.eventos.get(x.eventoId);if(!ev)return null;const l=previstoDoItem(ev,x.itemProposta);if(!l)return null;
  const tot=list('orcamento',ev.id).filter(o=>o.itemProposta===x.itemProposta&&o.id!==x.id).reduce((t,o)=>t+custoItem(o),0)+custoItem(x);
  const pct=(tot-l.v)/l.v;return {previsto:l.v,total:tot,pct,precisa:pct>LIMITE_APROV,item:l}}
function stAprov(x){const a=x.aprovacao||{};return a.status==='pendente'?['Aguardando aprovação','warn']:a.status==='recusado'?['Recusado','crit']:a.status==='aprovado'&&!a.auto?['Aprovado','ok']:null}
function blocoMargem(ev){
  const M=margensJob(ev),V=M.V,O=list('orcamento',ev.id),its=M.its;
  if(!V)return `<div class="card small muted">${selBaseVenda(ev)}Para comparar a margem prevista com a realizada, monte a planilha ou suba o Excel da proposta na aba Orçamento.</div>`;
  const {porItem,semVinc,prev,fech,proj,mPrev}=M,mProj=M.mProj??100,meta=+ev.margemMeta||0,f1=x=>x===null?'—':x.toFixed(1).replace('.',',')+'%';
  const linhas=its.map(l=>{const c=porItem.get(l.k),d=c==null?null:c-l.v,p=d==null?null:d/l.v;
    const st=c==null?'<span class="pill warn">Sem fornecedor</span>':p>LIMITE_APROV?`<span class="pill crit">Acima ${Math.round(p*100)}%</span>`:d<0?'<span class="pill ok">Economia</span>':'<span class="pill">No previsto</span>';
    const forn=O.filter(x=>x.itemProposta===l.k).map(x=>pnome(x.fornecedorId)||x.fornecedorNome).filter(Boolean).join(', ');
    return `<tr><td>${esc(l.curto)}</td><td>${esc(forn)||'<span class="muted">—</span>'}</td><td class="r num">${brl(l.v)}</td><td class="r num">${c==null?'<span class="muted">—</span>':brl(c)}</td><td class="r num" style="color:${d==null?'':d>0?'var(--crit)':'var(--ok)'}">${d==null?'':(d>0?'+ ':'− ')+brl(Math.abs(d))}</td><td>${st}</td><td>${(n=>`<button class="btn sm ${n?'':'ghost'}" data-act="cotAbrir" data-id="${esc(l.k)}">${n?`Ver ${n} cotação(ões)`:'Cotar'}</button>`)(list('cotacoes',ev.id).filter(q=>q.itemProposta===l.k).length)}</td></tr>`}).join('');
  const acima=its.filter(l=>porItem.has(l.k)&&(porItem.get(l.k)-l.v)/l.v>LIMITE_APROV),abaixoMeta=meta&&mProj<meta;
  const alerta=acima.length||abaixoMeta?`<div class="card selo-aj" style="margin-bottom:14px"><div class="row" style="gap:12px"><div class="selo-ic">!</div><div style="flex:1"><b>${abaixoMeta?`Margem projetada ${f1(mProj)}, abaixo da meta de ${meta}%`:'Custos acima do previsto'}</b><div class="small muted">${acima.length?acima.map(l=>`${esc(l.curto)}: +${brl(porItem.get(l.k)-l.v)}`).join(' · '):''}${mPrev!==null?` · margem prevista ${f1(mPrev)}`:''}</div></div></div></div>`:'';
  const pend=O.filter(x=>(x.aprovacao||{}).status==='pendente');
  const ap=pend.length?`<div class="card" style="margin-bottom:14px;border:1px solid color-mix(in srgb,var(--warn) 45%,transparent)"><b>${pend.length} custo(s) aguardando aprovação</b> <span class="small muted">(mais de 5% acima do item previsto; só administradores aprovam)</span>
    <div style="margin-top:8px">${pend.map(x=>{const r=analisarAprov(x);return `<div class="row" style="gap:10px;padding:6px 0;border-top:1px solid var(--line)"><div style="flex:1"><b>${esc(x.item)}</b> · ${esc(pnome(x.fornecedorId)||x.fornecedorNome||'')} · ${brl(custoItem(x))}${r?` <span style="color:var(--crit)">(+${Math.round(r.pct*100)}% sobre ${brl(r.previsto)})</span>`:''}<div class="small muted">Pedido por ${esc(x.aprovacao.pedidoPor||'')}${x.justificativa?` · “${esc(x.justificativa)}”`:''}</div></div>${ISOWNER?`<button class="btn sm pri" data-act="custoAprovar" data-id="${x.id}">Analisar</button>`:'<span class="pill warn">Aguardando administrador</span>'}</div>`}).join('')}</div></div>`:'';
  return `${alerta}${ap}<div class="grid g4" style="margin-bottom:14px">
   <div class="card kpi"><span class="v">${brl(V)}</span><span class="l">Venda ao cliente</span>${selBaseVenda(ev)}</div>
   <div class="card kpi"><span class="v">${prev?brl(prev):'—'}</span><span class="l">Custo previsto · subtotal dos itens da proposta</span></div>
   <div class="card kpi ${proj>prev*1.0001&&prev?'crit':''}"><span class="v">${brl(fech)}</span><span class="l">Custo fechado até agora · ${porItem.size} de ${its.length} itens com fornecedor${prev&&proj-prev?` · projeção ${proj>prev?'+':'−'}${brl(Math.abs(proj-prev))}`:''}</span></div>
   <div class="card kpi ${abaixoMeta?'crit':meta?'ok':''}"><span class="v">${f1(mProj)}</span><span class="l">Margem projetada · prevista ${f1(mPrev)}${meta?` · meta ${meta}%`:''}</span>${meta?`<div class="mgbar"><i style="width:${Math.max(0,Math.min(100,mProj/Math.max(meta*1.5,1)*100))}%;background:${abaixoMeta?'var(--crit)':'var(--ok)'}"></i><b style="left:${Math.min(100,meta/Math.max(meta*1.5,1)*100)}%"></b></div>`:''}</div></div>
  ${its.length?`<div class="card" style="margin-bottom:14px"><h3 style="margin:0 0 8px">Previsto × fechado, item a item</h3><div class="tblwrap"><table><thead><tr><th>Item da proposta</th><th>Fornecedor</th><th class="r">Previsto</th><th class="r">Fechado</th><th class="r">Diferença</th><th>Situação</th><th>Cotações</th></tr></thead><tbody>${linhas}
   ${semVinc?`<tr><td colspan="3" class="muted">Custos sem vínculo com um item da proposta</td><td class="r num">${brl(semVinc)}</td><td></td><td><span class="pill">Vincule ao item</span></td><td></td></tr>`:''}</tbody></table></div>
   <p class="small muted" style="margin:8px 0 0">Margem projetada = venda − (custo fechado nos itens que já têm fornecedor + previsto nos demais + custos sem vínculo). Custo mais de 5% acima do item previsto vai para aprovação de um administrador.</p></div>`:'<div class="card small muted" style="margin-bottom:14px">A proposta base não tem subtotais por item (Excel sem coluna de subtotal). A comparação item a item aparece quando a venda vem da planilha do sistema ou de um Excel com subtotal.</div>'}`;
}
function modalAprovacao(x){
  const r=analisarAprov(x)||{},a=x.aprovacao||{};
  bkModal(`<h2>Custo aguardando aprovação</h2><div class="card" style="background:var(--accent-soft);margin:6px 0 12px"><div class="row" style="flex-wrap:wrap;gap:18px"><div><div class="small muted">Item</div><b>${esc(x.item)}</b></div><div><div class="small muted">Fornecedor</div><b>${esc(pnome(x.fornecedorId)||x.fornecedorNome||'—')}</b></div><div><div class="small muted">Valor</div><b>${brl(custoItem(x))}</b></div>${r.previsto?`<div><div class="small muted">Previsto na proposta</div><b>${brl(r.previsto)} <span style="color:var(--crit)">(+${Math.round(r.pct*100)}%${r.total!==custoItem(x)?`, ${brl(r.total)} somando o item`:''})</span></b></div>`:''}<div><div class="small muted">Pedido por</div><b>${esc(a.pedidoPor||'—')}${a.pedidoEm?' · '+new Date(a.pedidoEm).toLocaleString('pt-BR',{dateStyle:'short',timeStyle:'short'}):''}</b></div></div></div>
   <p class="small muted" style="margin:0 0 8px">Regra: custo mais de <b>5% acima</b> do item da proposta precisa da aprovação de um administrador. Até lá, não pode ser marcado como pago.</p>
   ${x.justificativa?`<label style="font-weight:600">Justificativa da equipe</label><div class="card" style="margin:4px 0 12px">“${esc(x.justificativa)}”</div>`:''}
   ${ISOWNER?`<label style="font-weight:600" for="aprovCom">Seu comentário (obrigatório para recusar)</label><textarea id="aprovCom" style="width:100%;min-height:60px;margin-top:4px">${esc(a.comentario||'')}</textarea><p class="small" id="aprovMsg" style="color:var(--crit);margin:4px 0 0"></p>
   <div class="row" style="margin-top:12px"><button class="btn ghost" style="color:var(--crit)" data-act="aprovNao" data-id="${x.id}">Recusar</button><span class="spacer"></span><button class="btn" data-act="fechar">Depois</button><button class="btn pri" data-act="aprovSim" data-id="${x.id}">Aprovar custo</button></div>`:'<div class="row" style="margin-top:12px"><span class="spacer"></span><button class="btn" data-act="fechar">Fechar</button></div>'}`,true);
}
/* ===== cotações por item da proposta ===== */
const F_COT=ev=>[{k:'fornecedorId',l:'Fornecedor (cadastrado em Equipe)',t:'select',o:optsPessoas(ev,p=>p.tipo==='Fornecedor'||p.tipo==='Freelancer'),larga:true},{k:'fornecedorNome',l:'Ou nome do fornecedor',ac:'fornecedor',ph:'Digite para buscar na base'},
 {k:'valor',l:'Valor cotado (R$)',t:'number',req:true},{k:'prazo',l:'Validade / prazo de entrega'},{k:'especificacao',l:'Especificação',w2:true,ph:'Ex.: P3.9 outdoor 8x4m com operador'},{k:'condicoes',l:'Condições de pagamento',w2:true,ph:'Ex.: 50% sinal, 50% no evento'},
 {k:'anexo',l:'Orçamento do fornecedor (PDF, imagem, Word ou Excel)',t:'file',w2:true},{k:'link',l:'Ou link',t:'url',w2:true},{k:'obs',l:'Observações',t:'textarea'}];
function notaFornecedor(nome){const n=norm(nome);if(!n)return null;const A=list('avaliacoes').filter(a=>norm(a.fornecedor)===n);if(!A.length)return null;
  const med=A.reduce((t,a)=>{const v=Object.values(a.notas||{}).filter(x=>+x>0);return t+(v.length?v.reduce((s,x)=>s+ +x,0)/v.length:0)},0)/A.length;
  return {media:med,jobs:new Set(A.map(a=>a.eventoId)).size,naoRec:A.some(a=>a.naoRecomendar)}}
const fmtNota=nt=>nt?`⭐ ${nt.media.toFixed(1).replace('.',',')} · ${nt.jobs} job(s)${nt.naoRec?' · <span style="color:var(--crit)">não recomendado</span>':''}`:'<span class="muted">sem avaliação</span>';
function modalCotacoes(ev,k){
  const l=itensPropostaJob(ev.id).find(x=>x.k===k),prev=l&&!l.semSub?+l.v:0,Q=list('cotacoes',ev.id).filter(q=>q.itemProposta===k).sort((a,b)=>(+a.valor||0)-(+b.valor||0));
  const menor=Q.length?Math.min(...Q.map(q=>+q.valor||0)):0,nm=q=>pnome(q.fornecedorId)||q.fornecedorNome||'Fornecedor';
  const pct=v=>prev?Math.round((v-prev)/prev*100):null,cor=p=>p===null?'':p>5?'var(--crit)':p>0?'var(--warn)':'var(--ok)';
  const lin=(rot,f)=>`<tr><td class="muted nowrap">${rot}</td>${Q.map(f).join('')}</tr>`;
  bkModal(`<h2>Cotações · ${esc(l?l.curto:'item')}</h2><p class="small muted" style="margin:0 0 10px">${prev?`Previsto na proposta: <b>${brl(prev)}</b> (subtotal do item). `:''}Compare e escolha: o custo de fornecedor é criado automaticamente, já vinculado ao item.</p>
   ${Q.length?`<div class="tblwrap"><table class="cotab"><thead><tr><th></th>${Q.map(q=>`<th>${esc(nm(q))}${q.escolhida?' <span class="pill ok">escolhida</span>':''}</th>`).join('')}</tr></thead><tbody>
   ${lin('Valor',q=>`<td class="num"><b style="${+q.valor===menor&&Q.length>1?'color:var(--ok)':''}">${brl(+q.valor||0)}</b>${+q.valor===menor&&Q.length>1?' <span class="pill ok">menor</span>':''}</td>`)}
   ${prev?lin('vs. previsto',q=>{const p=pct(+q.valor||0);return `<td style="color:${cor(p)}">${p>0?'+':''}${p}%</td>`}):''}
   ${lin('Especificação',q=>`<td>${esc(q.especificacao||'—')}</td>`)}${lin('Condições',q=>`<td>${esc(q.condicoes||'—')}</td>`)}${lin('Prazo / validade',q=>`<td>${esc(q.prazo||'—')}</td>`)}
   ${lin('Avaliação',q=>`<td class="small">${fmtNota(notaFornecedor(nm(q)))}</td>`)}
   ${lin('Arquivo',q=>`<td class="small">${(q.anexos||[]).map(a=>`<button class="btn sm ghost" style="color:var(--accent);padding:0" data-act="abrirArq" data-id="${esc(a.fid||'')}">📎 ${esc((a.nome||'arquivo').slice(0,24))}</button>`).join(' ')||(q.link?`<a href="${esc(q.link)}" target="_blank" rel="noopener">abrir link</a>`:'—')}</td>`)}
   ${READONLY?'':lin('',q=>`<td class="nowrap">${q.escolhida?'':`<button class="btn sm pri" data-act="cotEscolher" data-id="${q.id}">Escolher</button>`} <button class="btn sm ghost" data-act="cotEdit" data-id="${q.id}">Editar</button></td>`)}
   </tbody></table></div>`:'<div class="empty">Nenhuma cotação ainda. Lance 2 ou 3 orçamentos de fornecedores para comparar.</div>'}
   <div class="row" style="margin-top:12px">${READONLY?'':`<button class="btn" data-act="cotNova" data-k="${esc(k)}">+ Adicionar cotação</button>`}<span class="spacer"></span><button class="btn" data-act="fechar">Fechar</button></div>`,true);
}
async function escolherCotacao(id){
  const q=S.cotacoes.get(id);if(!q||READONLY)return;const ev=S.eventos.get(q.eventoId);if(!ev)return;
  const l=itensPropostaJob(ev.id).find(x=>x.k===q.itemProposta),nm=pnome(q.fornecedorId)||q.fornecedorNome||'fornecedor';
  const ja=list('orcamento',ev.id).filter(o=>o.itemProposta===q.itemProposta);
  const ok=await confirmar('Escolher cotação',`<p>Criar o custo <b>${esc(l?l.curto:'do item')}</b> com <b>${esc(nm)}</b> por <b>${brl(+q.valor||0)}</b>?</p>${ja.length?`<p class="small" style="color:var(--warn)">Este item já tem ${ja.length} custo(s) lançado(s) (${brl(ja.reduce((t,o)=>t+custoItem(o),0))}). O novo custo será somado; edite ou exclua o anterior se for substituição.</p>`:''}<p class="small muted">Se passar 5% do previsto, vai para aprovação de um administrador.</p>`,'Criar custo');
  if(!ok)return;UI.ev=ev.id;
  const nv=await salvarCusto(null,{item:(l?l.curto.replace(/\s*\([^)]*\)\s*$/,''):'Item')+(q.especificacao?` · ${q.especificacao}`:''),categoria:'',itemProposta:q.itemProposta,fornecedorId:q.fornecedorId||'',fornecedorNome:q.fornecedorNome||'',valorFechado:+q.valor||0,pagamento:'Pendente',obs:[q.condicoes&&`Condições: ${q.condicoes}`,q.obs].filter(Boolean).join('\n'),link:q.link||'',anexo:null});
  const custo=nv||list('orcamento',ev.id).filter(o=>o.itemProposta===q.itemProposta).sort((a,b)=>(b.criadoEm||0)-(a.criadoEm||0))[0];
  if(custo&&(q.anexos||[]).length)await save('orcamento',{...custo,anexos:[...(custo.anexos||[]),...q.anexos]},null);
  for(const o of list('cotacoes',ev.id).filter(x=>x.itemProposta===q.itemProposta))if(!!o.escolhida!==(o.id===q.id))await save('cotacoes',{...o,escolhida:o.id===q.id,custoId:o.id===q.id&&custo?custo.id:o.custoId||''},null);
  toast('Custo criado a partir da cotação.');render();
}
/* ===== avaliação dos fornecedores do job ===== */
const AV_CRIT=[['qualidade','Qualidade'],['prazo','Prazo'],['atendimento','Atendimento'],['preco','Preço']];
function fornecedoresDoJob(ev){const m=new Map();list('orcamento',ev.id).forEach(o=>{const n=pnome(o.fornecedorId)||o.fornecedorNome;if(n&&!m.has(norm(n)))m.set(norm(n),{nome:n,id:o.fornecedorId||'',item:o.item})});return [...m.values()]}
function blocoAvaliacao(ev){
  const F=fornecedoresDoJob(ev);if(!F.length)return '';const A=list('avaliacoes',ev.id),feitas=new Set(A.map(a=>norm(a.fornecedor))),falta=F.filter(f=>!feitas.has(norm(f.nome)));
  const pos=npsAberto(ev);
  return `<div class="card" style="margin-top:14px;${pos&&falta.length?'border:1px solid color-mix(in srgb,var(--warn) 45%,transparent)':''}"><div class="row" style="gap:8px;flex-wrap:wrap"><h3 style="margin:0">Avaliação dos fornecedores</h3><span class="small muted">${F.length-falta.length} de ${F.length} avaliado(s)${pos&&falta.length?' · o evento já passou: avalie enquanto está fresco':''}</span><span class="spacer"></span>${READONLY?'':`<button class="btn sm ${pos&&falta.length?'pri':''}" data-act="avalAbrir">${A.length?'Avaliar / editar':'Avaliar fornecedores'}</button>`}</div>
   <div class="row" style="gap:16px;flex-wrap:wrap;margin-top:8px">${F.map(f=>{const a=A.find(x=>norm(x.fornecedor)===norm(f.nome));const v=a?Object.values(a.notas||{}).filter(x=>+x>0):[];const m=v.length?v.reduce((s,x)=>s+ +x,0)/v.length:0;
     return `<div class="small"><b>${esc(f.nome)}</b> ${a?`<span style="color:#E8A10A">${'★'.repeat(Math.round(m))}</span><span class="muted">${'★'.repeat(5-Math.round(m))}</span>${a.naoRecomendar?' <span class="pill crit">não recomendar</span>':''}`:'<span class="muted">sem avaliação</span>'}</div>`}).join('')}</div></div>`}
function modalAvaliar(ev){
  const F=fornecedoresDoJob(ev),A=list('avaliacoes',ev.id);
  const est=(k,v)=>`<div class="estrelas" data-k="${k}" data-v="${v||0}">${[1,2,3,4,5].map(i=>`<button type="button" class="${i<=(v||0)?'on':''}" data-act="avalEstrela" data-v="${i}" aria-label="${i} de 5">★</button>`).join('')}</div>`;
  bkModal(`<h2>Avaliar fornecedores do job</h2><p class="small muted" style="margin:0 0 10px">${esc(ev.nome)}. Leva 1 minuto e alimenta a Base de dados: as próximas cotações mostram a nota.</p>
   <div class="tblwrap"><table><thead><tr><th>Fornecedor</th>${AV_CRIT.map(([,l])=>`<th>${l}</th>`).join('')}<th>Comentário</th><th>Não recomendar</th></tr></thead><tbody>
   ${F.map((f,i)=>{const a=A.find(x=>norm(x.fornecedor)===norm(f.nome))||{};return `<tr class="avl" data-nome="${esc(f.nome)}" data-fid="${esc(f.id)}" data-aid="${esc(a.id||'')}"><td><b>${esc(f.nome)}</b><div class="small muted">${esc(f.item||'')}</div></td>${AV_CRIT.map(([k])=>`<td>${est(k,(a.notas||{})[k])}</td>`).join('')}<td><input class="avCom" value="${esc(a.comentario||'')}" placeholder="Opcional" style="width:100%;min-width:180px"></td><td style="text-align:center"><input type="checkbox" class="avNao" ${a.naoRecomendar?'checked':''}></td></tr>`}).join('')}</tbody></table></div>
   <div class="row" style="margin-top:12px"><span class="spacer"></span><button class="btn" data-act="fechar">Depois</button><button class="btn pri" data-act="avalSalvar">Salvar avaliações</button></div>`,true);
}
async function salvarAvaliacoes(){
  const e=ev();if(!e||READONLY)return;let n=0;
  for(const tr of document.querySelectorAll('#modal tr.avl')){const notas={};tr.querySelectorAll('.estrelas').forEach(g=>{if(+g.dataset.v)notas[g.dataset.k]=+g.dataset.v});
    const com=tr.querySelector('.avCom').value.trim(),nao=tr.querySelector('.avNao').checked;if(!Object.keys(notas).length&&!com&&!nao)continue;
    const a=tr.dataset.aid&&S.avaliacoes.get(tr.dataset.aid);
    await save('avaliacoes',{...(a||{}),eventoId:e.id,fornecedor:tr.dataset.nome,fornecedorId:tr.dataset.fid,notas,comentario:com,naoRecomendar:nao,por:meuNome()||'',em:Date.now()},null);n++}
  fechar();if(n)log(e.id,`${n} fornecedor(es) avaliado(s)`);toast(n?`${n} avaliação(ões) salva(s).`:'Nada para salvar.');render()}
/* ===== a receber do cliente (parcelas) ===== */
const F_REC=[{k:'descricao',l:'Parcela',req:true,w2:true,larga:true,ph:'Ex.: 30% no aceite'},{k:'valor',l:'Valor (R$)',t:'number',req:true},{k:'vencimento',l:'Vencimento',t:'date'},
 {k:'status',l:'Situação',t:'select',o:['Previsto','A receber','Recebido','Cancelado']},{k:'nota',l:'Nota (NF / ND nº)'},{k:'recebidoEm',l:'Recebido em',t:'date'},{k:'obs',l:'Observações',t:'textarea'}];
function stRec(r){if(r.status==='Recebido')return ['Recebido','ok'];if(r.status==='Cancelado')return ['Cancelado',''];const d=r.vencimento?diasAte(r.vencimento):null;if(d!==null&&d<0&&r.status!=='Previsto')return [`Atrasado ${-d}d`,'crit'];return [r.status||'A receber',r.status==='Previsto'?'':'acc']}
function blocoReceber(ev){
  const R=list('recebiveis',ev.id).sort((a,b)=>(a.vencimento||'9').localeCompare(b.vencimento||'9'));
  const tot=R.filter(r=>r.status!=='Cancelado').reduce((t,r)=>t+(+r.valor||0),0),rec=R.filter(r=>r.status==='Recebido').reduce((t,r)=>t+(+r.valor||0),0),V=vendaJob(ev).v;
  const temBase=list('aceites',ev.id).length||list('propostas',ev.id).length;
  return `<div class="card" style="margin-bottom:14px"><div class="row" style="gap:8px;flex-wrap:wrap"><h3 style="margin:0">A receber do cliente</h3>${R.length?`<span class="small muted">recebido ${brl(rec)} de ${brl(tot)}${V&&Math.abs(tot-V)>1?` · <span style="color:var(--warn)">parcelas somam ${brl(tot)}, venda ${brl(V)}</span>`:''}</span>`:''}<span class="spacer"></span>
   ${READONLY?'':`${!R.length&&temBase?`<button class="btn sm" data-act="recGerar" data-id="${ev.id}">Gerar parcelas da proposta</button>`:''}<button class="btn sm pri" data-act="recNovo" data-id="${ev.id}">+ Parcela</button>`}</div>
   ${R.length?`<div class="tblwrap" style="margin-top:8px"><table><thead><tr><th>Vencimento</th><th>Parcela</th><th class="r">Valor</th><th>Nota</th><th>Situação</th><th></th></tr></thead><tbody>${R.map(r=>{const [t,c]=stRec(r);return `<tr class="click" data-act="recEdit" data-id="${r.id}"><td class="nowrap">${r.vencimento?fd(r.vencimento):'<span class="muted">sem data</span>'}</td><td>${esc(r.descricao||'')}</td><td class="r num">${brl(+r.valor||0)}</td><td class="small">${esc(r.nota||'')}</td><td><span class="pill ${c}">${t}</span></td><td class="r">${r.status!=='Recebido'&&r.status!=='Cancelado'&&!READONLY?`<button class="btn sm" data-act="recRecebido" data-id="${r.id}">Recebido</button>`:''}</td></tr>`}).join('')}</tbody></table></div>`
   :`<p class="small muted" style="margin:6px 0 0">${temBase?'Gere as parcelas a partir das condições de pagamento da proposta, ou lance manualmente.':'Lance as parcelas combinadas com o cliente (ou gere a partir da proposta, depois de enviá-la para aceite).'}</p>`}</div>`}
async function gerarParcelas(ev){
  const ac=list('aceites',ev.id).sort((a,b)=>(b.em||0)-(a.em||0))[0],pr=ac?ac.proposta:list('propostas',ev.id).filter(p=>p.status!=='substituida').sort((a,b)=>(b.versao||0)-(a.versao||0))[0];
  if(!pr){toast('Nenhuma proposta enviada para este job.');return}
  const tot=+(pr.resumo&&pr.resumo.tot)||0,base=ac?new Date(ac.em):new Date(),dEv=pd(ev.data);
  const iso=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`,mais=(d,n)=>{const x=new Date(d);x.setDate(x.getDate()+n);return x};
  const ls=(pr.pagamento||[]).map(l=>{const m=String(l).match(/(\d+(?:[.,]\d+)?)\s*%/);if(!m)return null;const pct=+m[1].replace(',','.')/100,t=norm(l),n=+(t.match(/(\d+)\s*\(?\w*\)?\s*dias?/)||[])[1]||0;
    let venc='';if(/aceite|aprova|assinatura|contrat/.test(t))venc=iso(base);else if(dEv&&/antes/.test(t))venc=iso(mais(dEv,-n));else if(dEv&&/apos|depois/.test(t))venc=iso(mais(dEv,n));else if(dEv&&/evento/.test(t))venc=iso(dEv);
    return {descricao:String(l).trim(),valor:r2(tot*pct),vencimento:venc,status:ac?'A receber':'Previsto'}}).filter(Boolean);
  if(!ls.length){toast('As condições de pagamento da proposta não têm percentuais (ex.: "50% no aceite"). Lance as parcelas manualmente.',8000);return}
  const ok=await confirmar('Gerar parcelas',`<p>${ac?'Da proposta aceita':'Da última proposta enviada (ainda sem aceite)'}: total ${brl(tot)}.</p><table style="font-size:13px">${ls.map(x=>`<tr><td>${esc(x.descricao)}</td><td class="r num">${brl(x.valor)}</td><td>${x.vencimento?fd(x.vencimento):'<span class="muted">sem data</span>'}</td></tr>`).join('')}</table><p class="small muted">Depois você ajusta datas e valores em cada parcela.</p>`,'Gerar parcelas');
  if(!ok)return;for(const x of ls)await save('recebiveis',{...x,eventoId:ev.id},null);log(ev.id,`${ls.length} parcela(s) a receber geradas da proposta ${pr.numero||''}`);toast('Parcelas geradas.');render()}
/* ===== Financeiro geral (menu): a pagar, a receber e fluxo de caixa de todos os jobs ===== */
function renderFinanceiro(){
  const jobsOk=new Set(list('eventos').filter(e=>stEv(e)!=='Perdido'&&(!soComercial()||jobDoVendedor(e))).map(e=>e.id));
  const evn=id=>(S.eventos.get(id)||{}).nome||'';
  const pagar=list('orcamento').filter(x=>jobsOk.has(x.eventoId)&&x.pagamento!=='Pago').map(x=>({x,v:custoItem(x),d:x.dataPagamento||''}));
  const receber=list('recebiveis').filter(r=>jobsOk.has(r.eventoId)&&!['Recebido','Cancelado'].includes(r.status)).map(r=>({r,v:+r.valor||0,d:r.vencimento||''}));
  const dd=d=>d?diasAte(d):null,soma=a=>a.reduce((t,y)=>t+y.v,0);
  const atr=pagar.filter(y=>dd(y.d)!==null&&dd(y.d)<0),sem=pagar.filter(y=>{const n=dd(y.d);return n!==null&&n>=0&&n<=7}),m30=pagar.filter(y=>{const n=dd(y.d);return n!==null&&n>=0&&n<=30});
  const r30=receber.filter(y=>{const n=dd(y.d);return n!==null&&n<=30}),ratr=receber.filter(y=>dd(y.d)!==null&&dd(y.d)<0&&y.r.status!=='Previsto');
  const tab=UI.finTab||'pagar',f=UI.finF||{};
  const kpi=(v,l,c)=>`<div class="card kpi ${c||''}"><span class="v">${v}</span><span class="l">${l}</span></div>`;
  const filtroJob=`<select id="finJob" style="max-width:240px"><option value="">Todos os jobs</option>${[...jobsOk].map(id=>`<option value="${esc(id)}" ${f.job===id?'selected':''}>${esc(evn(id))}</option>`).join('')}</select>`;
  let corpo='';
  if(tab==='pagar'){const L=pagar.filter(y=>!f.job||y.x.eventoId===f.job).sort((a,b)=>(a.d||'9').localeCompare(b.d||'9'));
    corpo=`<div class="card"><div class="row" style="margin-bottom:8px;gap:8px"><b>Contas a pagar</b><span class="small muted">${L.length} pagamento(s) · ${brl(soma(L))}</span><span class="spacer"></span>${filtroJob}</div>
    ${L.length?`<div class="tblwrap"><table><thead><tr><th>Vencimento</th><th>Fornecedor</th><th>Item</th><th>Job</th><th class="r">Valor</th><th>Forma</th><th>Situação</th><th></th></tr></thead><tbody>${L.map(({x,v,d})=>{const n=dd(d),ap=stAprov(x);
      return `<tr><td class="nowrap" style="${n!==null&&n<0?'color:var(--crit)':''}">${d?fd(d)+(n<0?` · ${-n}d atrasado`:n===0?' · hoje':''):'<span class="muted">sem data</span>'}</td><td>${esc(pnome(x.fornecedorId)||x.fornecedorNome||'—')}</td><td class="click" data-act="abrirCusto" data-id="${x.id}">${esc(x.item)}</td><td class="small">${esc(evn(x.eventoId))}</td><td class="r num">${brl(v)}</td><td class="small">${esc(x.formaPagamento||'')}</td>
      <td>${ap&&ap[0]!=='Aprovado'?`<span class="pill ${ap[1]}">${ap[0]}</span>`:n!==null&&n<0?'<span class="pill crit">Atrasado</span>':`<span class="pill ${x.pagamento==='Agendado'?'acc':'warn'}">${esc(x.pagamento||'Pendente')}</span>`}</td>
      <td class="r">${READONLY?'':`<button class="btn sm" data-act="custoPago" data-id="${x.id}" ${ap&&ap[0]!=='Aprovado'?'disabled title="Aguardando aprovação"':''}>Marcar pago</button>`}</td></tr>`}).join('')}</tbody></table></div>`:'<div class="empty">Nada a pagar.</div>'}</div>`}
  else if(tab==='receber'){const L=receber.filter(y=>!f.job||y.r.eventoId===f.job).sort((a,b)=>(a.d||'9').localeCompare(b.d||'9'));
    corpo=`<div class="card"><div class="row" style="margin-bottom:8px;gap:8px"><b>A receber (parcelas dos clientes)</b><span class="small muted">${L.length} parcela(s) · ${brl(soma(L))}</span><span class="spacer"></span>${filtroJob}</div>
    ${L.length?`<div class="tblwrap"><table><thead><tr><th>Vencimento</th><th>Cliente</th><th>Parcela</th><th>Job</th><th class="r">Valor</th><th>Nota</th><th>Situação</th><th></th></tr></thead><tbody>${L.map(({r,v,d})=>{const [t,c]=stRec(r),e=S.eventos.get(r.eventoId)||{};
      return `<tr><td class="nowrap">${d?fd(d):'<span class="muted">sem data</span>'}</td><td>${esc(e.cliente||'')}</td><td class="click" data-act="recEdit" data-id="${r.id}">${esc(r.descricao||'')}</td><td class="small">${esc(e.nome||'')}</td><td class="r num">${brl(v)}</td><td class="small">${esc(r.nota||'')}</td><td><span class="pill ${c}">${t}</span></td><td class="r">${READONLY?'':`<button class="btn sm" data-act="recRecebido" data-id="${r.id}">Recebido</button>`}</td></tr>`}).join('')}</tbody></table></div>`:'<div class="empty">Nenhuma parcela a receber. As parcelas são lançadas na aba Financeiro de cada job.</div>'}</div>`}
  else{const seg=new Date();seg.setHours(0,0,0,0);seg.setDate(seg.getDate()-((seg.getDay()+6)%7));
    const sems=[...Array(8)].map((_,i)=>{const a=new Date(seg);a.setDate(a.getDate()+7*i);const b=new Date(a);b.setDate(b.getDate()+6);return {a,b}});
    const naSem=(d,w,i)=>{const x=pd(d);if(!x)return false;return i===0?x<=w.b:x>=w.a&&x<=w.b};
    let acc=0;const L=sems.map((w,i)=>{const sai=soma(pagar.filter(y=>naSem(y.d,w,i))),ent=soma(receber.filter(y=>naSem(y.d,w,i)));acc+=ent-sai;return {w,sai,ent,saldo:ent-sai,acc}});
    const mx=Math.max(1,...L.map(x=>Math.max(x.sai,x.ent)));const dm=d=>d.toLocaleDateString('pt-BR',{day:'2-digit',month:'2-digit'});
    corpo=`<div class="card"><div class="row" style="margin-bottom:8px"><b>Fluxo de caixa · próximas 8 semanas</b><span class="spacer"></span><span class="leg2"><i style="background:var(--ok)"></i>Entradas</span><span class="leg2"><i style="background:var(--crit)"></i>Saídas</span></div>
     <div class="fluxo">${L.map(x=>`<div class="fc" ${tipAttr(`Semana de ${dm(x.w.a)} a ${dm(x.w.b)} · entradas ${brl(x.ent)} · saídas ${brl(x.sai)} · saldo ${brl(x.saldo)}`)}><div class="fb"><i class="e" style="height:${x.ent/mx*100}%"></i><i class="s" style="height:${x.sai/mx*100}%"></i></div><span>${dm(x.w.a)}</span></div>`).join('')}</div>
     <div class="tblwrap" style="margin-top:12px"><table><thead><tr><th>Semana</th><th class="r">Entradas</th><th class="r">Saídas</th><th class="r">Saldo da semana</th><th class="r">Acumulado</th></tr></thead><tbody>${L.map((x,i)=>`<tr><td class="nowrap">${i===0?'Atrasados + ':''}${dm(x.w.a)} a ${dm(x.w.b)}</td><td class="r num" style="color:var(--ok)">${brl(x.ent)}</td><td class="r num" style="color:var(--crit)">${brl(x.sai)}</td><td class="r num">${brl(x.saldo)}</td><td class="r num" style="${x.acc<0?'color:var(--crit)':''}"><b>${brl(x.acc)}</b></td></tr>`).join('')}</tbody></table></div>
     <p class="small muted" style="margin:8px 0 0">Entradas: parcelas a receber dos clientes. Saídas: custos com fornecedores não pagos, pela data de pagamento combinada. A primeira semana inclui o que está atrasado. Sem data não entra: ${pagar.filter(y=>!y.d).length} pagamento(s) e ${receber.filter(y=>!y.d).length} parcela(s).</p></div>`}
  return `<div class="row" style="margin-bottom:12px;flex-wrap:wrap;gap:8px"><h1 style="margin:0">Financeiro</h1><span class="spacer"></span><div class="tbar"><button class="btn sm ${tab==='pagar'?'pri':''}" data-act="finTab" data-id="pagar">A pagar</button><button class="btn sm ${tab==='receber'?'pri':''}" data-act="finTab" data-id="receber">A receber</button><button class="btn sm ${tab==='fluxo'?'pri':''}" data-act="finTab" data-id="fluxo">Fluxo de caixa</button></div></div>
   <div class="grid g4" style="margin-bottom:14px">${kpi(brl(soma(atr)),`A pagar atrasado · ${atr.length} pagamento(s)`,atr.length?'crit':'')}${kpi(brl(soma(sem)),`A pagar nos próximos 7 dias · ${sem.length}`)}${kpi(brl(soma(m30)),`A pagar em 30 dias · ${m30.length}`)}${kpi(brl(soma(r30)),`A receber em 30 dias${ratr.length?` · <b style="color:var(--crit)">${ratr.length} atrasada(s)</b>`:''} · saldo ${brl(soma(r30)-soma(m30)-soma(atr))}`,'ok')}</div>${corpo}`;
}
document.addEventListener('change',e=>{if(e.target.id==='finJob'){UI.finF={...(UI.finF||{}),job:e.target.value};render()}});
function tabFinanceiro(ev){
  const O=list('orcamento',ev.id).sort((a,b)=>(a.dataPagamento||'9').localeCompare(b.dataPagamento||'9'));
  const V=vendaJob(ev), custo=O.reduce((t,x)=>t+custoItem(x),0), mg=V.v&&custo?(V.v-custo)/V.v*100:null;
  const bvT=O.filter(bvAtivo).reduce((t,x)=>t+bvItem(x),0), bvRec=O.filter(x=>bvAtivo(x)&&x.bvStatus==='Recebido').reduce((t,x)=>t+bvItem(x),0), mgBV=(m=>m!==null&&V.v?m+bvT/V.v*100:null)(margemJob(ev));
  const pago=O.filter(x=>x.pagamento==='Pago').reduce((t,x)=>t+custoItem(x),0), aPagar=custo-pago;
  const venc=O.filter(x=>x.pagamento!=='Pago'&&x.dataPagamento&&diasAte(x.dataPagamento)<0);
  const prox30=O.filter(x=>x.pagamento!=='Pago'&&x.dataPagamento&&diasAte(x.dataPagamento)>=0&&diasAte(x.dataPagamento)<=30).reduce((t,x)=>t+custoItem(x),0);
  const itsP=new Map(itensPropostaJob(ev.id).map(l=>[l.k,l]));
  const fornNome=x=>pnome(x.fornecedorId)||x.fornecedorNome||'';
  const docs=x=>[...(x.anexos||[]).map((a,i)=>`<span class="row" style="gap:2px;display:inline-flex">${a.fid?`<button class="btn sm ghost" style="color:var(--accent);padding:0" data-act="abrirArq" data-id="${esc(a.fid)}" title="${esc(a.nome)}">📎 ${esc(a.nome.length>22?a.nome.slice(0,20)+'…':a.nome)}</button>`:`<button class="btn sm ghost" style="color:var(--accent);padding:0" data-act="abrirAsset" data-id="${esc(x.id)}" data-i="${i}" title="${esc(a.nome)}">📎 ${esc(a.nome.length>22?a.nome.slice(0,20)+'…':a.nome)}</button>`}<button class="btn sm" style="padding:2px 7px;margin-left:4px" data-act="baixarAnexo" data-id="${x.id}" data-i="${i}" title="Baixar ${esc(a.nome)}" aria-label="Baixar ${esc(a.nome)}">⬇ Baixar</button>${READONLY?'':`<button class="btn sm ghost" data-act="delAnexo" data-id="${x.id}" data-i="${i}" title="Remover anexo" aria-label="Remover anexo">✕</button>`}</span>`),...(x.link?[`<a href="${esc(x.link)}" target="_blank" rel="noopener">🔗 link</a>`]:[])].join('<br>')||'<span style="color:var(--warn)">sem documento</span>';
  const st=x=>{const ap=stAprov(x);if(ap)return `<span class="pill ${ap[1]}" ${ap[0]!=='Aprovado'&&ISOWNER?`data-act="custoAprovar" data-id="${x.id}" style="cursor:pointer" title="Analisar"`:''}>${ap[0]}</span>`+(x.pagamento==='Pago'?' <span class="pill ok">Pago</span>':'');return stPag(x)};
  const stPag=x=>{if(x.pagamento==='Pago')return '<span class="pill ok">Pago</span>';const d=x.dataPagamento?diasAte(x.dataPagamento):null;if(d!==null&&d<0)return `<span class="pill crit">Vencido há ${-d}d</span>`;if(d!==null&&d<=7)return `<span class="pill warn">${d===0?'Vence hoje':'Vence em '+d+'d'}</span>`;return `<span class="pill">${esc(x.pagamento||'Pendente')}</span>`};
  return `${blocoMargem(ev)}${blocoReceber(ev)}
  <div class="row" style="margin-top:8px"><h2 style="margin:0">Custos com fornecedores</h2><span class="spacer"></span><button class="btn pri" data-act="novoOrc" data-ro>+ Custo de fornecedor</button></div>
  <p class="small muted" style="margin:0">Lance aqui o valor fechado com cada fornecedor, a data de pagamento combinada, o responsável no financeiro e o contrato ou proposta recebida.</p>
  <div class="grid g2">
   <div class="card kpi"><span class="v">${brl(bvT)}</span><span class="l">BV de fornecedores · recebido ${brl(bvRec)} · a receber ${brl(bvT-bvRec)}${mgBV!==null&&bvT?` · margem projetada com BV ${mgBV.toFixed(1).replace('.',',')}%`:''}</span></div>
   <div class="card kpi ${venc.length?'crit':''}"><span class="v">${brl(aPagar)}</span><span class="l">A pagar · ${brl(prox30)} nos próximos 30 dias${venc.length?` · <b style="color:var(--crit)">${venc.length} vencido(s)</b>`:''} · pago ${brl(pago)}</span></div>
  </div>
  <div class="card">${O.length?`<div class="tblwrap"><table><thead><tr><th>Item / serviço</th><th>Fornecedor</th><th class="r">Valor fechado</th><th class="r">BV</th><th>Pagamento</th><th>Status</th><th>Responsável (fin.)</th><th>Contrato / proposta</th></tr></thead><tbody>
  ${O.map(x=>{const ip=x.itemProposta&&itsP.get(x.itemProposta);return `<tr class="click" data-act="editOrc" data-id="${x.id}"><td><b>${esc(x.item)}</b><div class="small muted">${esc(x.categoria||'')}${ip?` · proposta: ${esc(ip.curto)}${ip.v?` · ${ip.semSub?'venda':'subtotal'} ${brl(ip.v)}`:''}`:''}</div>${x.obs?`<div class="small muted">${esc(x.obs.slice(0,80))}</div>`:''}</td><td>${esc(fornNome(x))||'<span class="muted">—</span>'}${x.regimeTributario?`<div class="small muted">${esc(x.regimeTributario)}</div>`:''}</td><td class="r num"><b>${brl(custoItem(x))}</b></td><td class="r num small">${bvItem(x)?`${brl(bvItem(x))}${x.bvTipo==='Percentual (%)'?`<div class="muted">${fmtInNum(x.bvPercent)}%</div>`:''}<div><span class="pill ${x.bvStatus==='Recebido'?'ok':x.bvStatus==='Cancelado'?'':'acc'}">${esc(x.bvStatus||'A receber')}</span></div>`:'<span class="muted">—</span>'}</td><td class="mono small">${x.dataPagamento?fd(x.dataPagamento):'<span style="color:var(--warn)">sem data</span>'}${x.formaPagamento?`<div class="muted">${esc(x.formaPagamento)}</div>`:''}</td><td>${st(x)}</td><td>${esc(pnome(x.responsavelFinId))||'<span style="color:var(--warn)">não definido</span>'}</td><td class="small">${docs(x)}</td></tr>`}).join('')}
  <tr><td colspan="2"><b>Total de custos</b></td><td class="r num"><b>${brl(custo)}</b></td><td class="r num"><b>${brl(bvT)}</b></td><td colspan="4"></td></tr></tbody></table></div>`:'<div class="empty">Nenhum custo lançado. Clique em “+ Custo de fornecedor” para registrar o valor fechado, a data de pagamento e o contrato.</div>'}</div>
  ${blocoAvaliacao(ev)}
  <p class="small muted">BV soma as bonificações não canceladas. Vincule cada custo ao item da proposta para ver a comparação item a item e a margem projetada no topo.</p>`;
}

function tabRiscos(ev){
  const K=list('riscos',ev.id); const R=K.filter(k=>k.tipo!=='Decisão'), D=K.filter(k=>k.tipo==='Decisão').sort((a,b)=>(b.data||'').localeCompare(a.data||''));
  const nv={Baixa:1,Média:2,Alta:3,Baixo:1,Médio:2,Alto:3};
  R.sort((a,b)=>(nv[b.probabilidade]||0)*(nv[b.impacto]||0)-(nv[a.probabilidade]||0)*(nv[a.impacto]||0));
  return `<div class="row"><button class="btn pri" data-act="novoRisco" data-ro>+ Risco</button><button class="btn" data-act="novaDecisao" data-ro>+ Decisão</button></div>
  <div class="card"><h3>Matriz de riscos</h3>${R.length?`<div class="tblwrap"><table><thead><tr><th>Risco</th><th>Prob.</th><th>Impacto</th><th>Mitigação / plano B</th><th>Dono</th><th>Status</th></tr></thead><tbody>${R.map(k=>{const sc=(nv[k.probabilidade]||0)*(nv[k.impacto]||0);return `<tr class="click" data-act="editRisco" data-id="${k.id}"><td><b>${esc(k.descricao)}</b></td><td>${esc(k.probabilidade||'')}</td><td><span class="pill ${sc>=6?'crit':sc>=3?'warn':''}">${esc(k.impacto||'')}</span></td><td class="small">${esc(k.mitigacao||'')||'<span style="color:var(--warn)">sem plano</span>'}</td><td>${esc(pnome(k.donoId))||'<span style="color:var(--warn)">sem dono</span>'}</td><td><span class="pill ${k.status==='Fechado'||k.status==='Mitigado'?'ok':''}">${esc(k.status||'Aberto')}</span></td></tr>`}).join('')}</tbody></table></div>`:'<div class="empty">Nenhum risco mapeado. Pense em clima, energia, internet, fornecedor crítico, aprovação atrasada, público acima do previsto.</div>'}</div>
  <div class="card"><h3>Registro de decisões</h3><p class="small muted" style="margin-top:-6px">Toda decisão tomada por telefone ou WhatsApp vira registro aqui, com quem decidiu e por quê.</p>${D.length?`<table><tbody>${D.map(k=>`<tr class="click" data-act="editRisco" data-id="${k.id}"><td class="mono small" style="width:100px">${fd(k.data)}</td><td><b>${esc(k.descricao)}</b>${k.justificativa?`<div class="small muted">${esc(k.justificativa)}</div>`:''}</td><td class="small">${esc(k.decididoPor||'')}</td></tr>`).join('')}</tbody></table>`:'<p class="muted">Nenhuma decisão registrada.</p>'}</div>`;
}

function tabIA(ev){
  const ch=UI.chat[ev.id]||[];
  if(!SAMPLE) return `<div class="banner info">O assistente de IA está indisponível no momento. A análise de gaps automática continua disponível na Visão geral.</div>`;
  const qs=['Quais são os 5 maiores riscos para este evento agora?','O que falta para avançar para a próxima fase?','Escreva um status report para enviar ao cliente.','Monte a pauta da próxima reunião de alinhamento.','Quem está sobrecarregado e como redistribuir?','Revise o orçamento e aponte onde ganhar margem.'];
  return `<div class="card"><h3>Assistente do evento</h3><p class="small muted" style="margin-top:-6px">A IA lê todo o contexto deste evento (briefing, tarefas, registros, equipe, orçamento, riscos e gaps) a cada pergunta.</p>
   <div class="row">${qs.map(q=>`<button class="btn sm" data-act="perg" data-q="${esc(q)}">${esc(q)}</button>`).join('')}</div></div>
  <div class="chat" id="chat">${ch.map(m=>`<div class="msg ${m.role==='user'?'u':'a'}">${esc(m.content)}</div>`).join('')}</div>
  <div class="chatin"><textarea id="chatIn" data-keep placeholder="Pergunte algo sobre este evento…"></textarea><button class="btn pri" data-act="enviar" ${UI.busy?'disabled':''}>Enviar</button></div>
  ${ch.length?'<div class="row"><button class="btn sm ghost" data-act="limparChat">Limpar conversa</button></div>':''}`;
}

/* ============ MODAL / FORMULÁRIOS ============ */
let MCB=null;
function optsPessoas(ev,filtro){return [['','—'],...list('pessoas',ev).filter(p=>!filtro||filtro(p)).map(p=>[p.id,p.nome+(p.papel?' · '+p.papel:'')])]}
function modal(title,fields,vals,onSave,extra,opts){
  vals=vals||{};opts={...(opts||{})};if(fields.some(f=>f&&f.larga))opts.larga=true;$('#modal').classList.toggle('larga',!!opts.larga);
  $('#modal').innerHTML=`<div class="row"><h2>${esc(title)}</h2><span class="spacer"></span><button class="btn ghost" data-act="fechar" aria-label="Fechar">✕</button></div>
  <form class="form ${opts&&opts.larga?'f4':''}" id="mform">${fields.map(f=>{const v=vals[f.k]??f.def??'';const id='m_'+f.k;
    let inp;
    if(f.t==='select')inp=`<select id="${id}" name="${f.k}" ${f.req?'required':''}>${f.o.map(o=>{const [ov,ol]=Array.isArray(o)?o:[o,o];return `<option value="${esc(ov)}" ${String(v)===String(ov)?'selected':''}>${esc(ol)}</option>`}).join('')}</select>`;
    else if(f.t==='file')inp=`<input id="${id}" name="${f.k}" type="file" accept="${f.accept||'.pdf,image/*,.doc,.docx,.xls,.xlsx'}" ${f.multiple?'multiple':''}>${(vals.anexos||[]).length?`<div class="small muted">Já anexado: ${vals.anexos.map(a=>esc(a.nome)).join(', ')}. ${f.multiple?'Os arquivos novos são adicionados à lista.':'Um novo arquivo é adicionado à lista.'}</div>`:f.multiple?'<div class="small muted">Pode escolher vários arquivos de uma vez (até 50 MB cada).</div>':''}`;
    else if(f.t==='textarea')inp=`<textarea id="${id}" name="${f.k}" placeholder="${esc(f.ph||'')}">${esc(v)}</textarea>`;
    else if(f.t==='avisar')inp=campoAvisar(f.ev,Array.isArray(v)?v:[]);
    else if(f.t==='number'){const money=/R\$/.test(f.l)||f.money;inp=`<input id="${id}" name="${f.k}" type="text" inputmode="decimal" data-numfmt="${money?'money':'num'}" style="text-align:right" value="${esc(fmtInNum(v,money))}" placeholder="${esc(f.ph||(money?'0,00':'0'))}" ${f.req?'required':''}>`}
    else inp=`<input id="${id}" name="${f.k}" type="${f.t||'text'}" value="${esc(v)}" placeholder="${esc(f.ph||'')}" ${f.req?'required':''} ${f.ac?`list="dl_${f.ac}" data-ac="${f.ac}" autocomplete="off"`:f.dl?`list="dl_${f.dl}" autocomplete="off"`:''}>`;
    if(f.k==='cnpj'&&!READONLY)inp=`<div class="cnpjrow">${inp}<button type="button" class="btn sm cnpjbtn" data-act="buscarCNPJ" title="Preenche os campos vazios com os dados públicos da Receita Federal">🔎 Buscar na Receita</button></div><div class="small cnpjmsg" aria-live="polite"></div>`;
    const sh=f.show?` data-showk="${f.show[0]}" data-showv="${esc(f.show[1])}"`:'';
    if(f.t==='sep')return `<div class="full" style="font-weight:700;margin-top:4px;border-top:1px solid var(--line);padding-top:10px"${sh}>${esc(f.l)}${f.ph?` <span class="small muted" style="font-weight:400">${esc(f.ph)}</span>`:''}</div>`;
    return `<div class="fld ${f.full||(f.t==='textarea'&&!(opts.larga&&f.w2))?'full':''} ${f.w2?'w2':''}"${sh}><label for="${id}">${esc(f.l)}${f.req?' *':''}</label>${inp}${f.hint!==undefined?`<div class="small muted" id="${id}_h">${f.hint}</div>`:''}</div>`}).join('')}
  ${datalists(fields.filter(f=>f.ac||f.dl).map(f=>f.ac||f.dl))}<div class="full row" style="margin-top:4px">${extra||''}<span class="spacer"></span><button type="button" class="btn" data-act="fechar">Cancelar</button><button type="submit" class="btn pri" ${READONLY?'disabled':''}>Salvar</button></div></form>`;
  MCB=onSave; $('#scrim').classList.add('on'); aplicarShow(); setTimeout(()=>$('#mform [name]')?.focus(),30);
}
function aplicarShow(){document.querySelectorAll('#mform [data-showk]').forEach(el=>{const src=document.getElementById('m_'+el.dataset.showk);const ok=src&&el.dataset.showv.split('|').includes(src.value);el.style.display=ok?'':'none'})}
document.addEventListener('change',e=>{if(e.target.closest&&e.target.closest('#mform'))aplicarShow();setTimeout(()=>{const h=document.getElementById('m_bvPercent_h'),p=document.getElementById('m_bvPercent'),v=document.getElementById('m_valorFechado');if(h&&p&&v){const pc=lerInNum(p.value),vf=lerInNum(v.value);h.textContent=pc>0&&vf>0?'BV estimado: '+brl(pc/100*vf):''}},0);const t=e.target;if(t.dataset&&t.dataset.numfmt){const n=lerInNum(t.value);if(Number.isNaN(n)){t.style.outline='2px solid var(--crit)';toast('Valor não reconhecido. Use, por exemplo, 15000 ou 15.000,00.')}else{t.style.outline='';t.value=fmtInNum(n,t.dataset.numfmt==='money')}}});
function fechar(){$('#scrim').classList.remove('on');$('#modal').style.width='';MCB=null}
document.addEventListener('submit',async e=>{if(e.target.id==='cliform'){e.preventDefault();salvarCliente(Object.fromEntries(new FormData(e.target).entries()));return}
  if(e.target.id!=='mform')return;e.preventDefault();const fd=Object.fromEntries(new FormData(e.target).entries());
  for(const el of e.target.querySelectorAll('[data-numfmt]')){const n=lerInNum(el.value);if(Number.isNaN(n)){el.style.outline='2px solid var(--crit)';el.focus();toast('Valor não reconhecido. Use, por exemplo, 15000 ou 15.000,00.');return}fd[el.name]=n}
  const err=validarDocs(fd); if(err){toast(err);return}
  Object.keys(fd).forEach(k=>{if(k.startsWith('_'))delete fd[k]});
  e.target.querySelectorAll('input[type=file][multiple]').forEach(i=>{fd[i.name]=[...i.files]});
  if(e.target.querySelector('[data-avisar]'))fd.avisar=[...e.target.querySelectorAll('[data-avisar]:checked')].map(i=>i.value);
  document.querySelectorAll('#mform [data-showk]').forEach(el=>{if(el.style.display==='none')el.querySelectorAll('[name]').forEach(i=>{fd[i.name]=''})});
  if(MCB){const cb=MCB;fechar();await cb(fd)}});
// a janela só fecha por Salvar, Cancelar ou ✕ (clique fora não fecha mais)
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.dataset&&(e.target.dataset.num||e.target.dataset.ptx)){e.preventDefault();e.target.blur();return}if(e.key==='Escape'){if(!document.getElementById('mform')&&!document.querySelector('#modal form'))fechar();$('#drawer').classList.remove('on')} if(e.key==='Enter'&&e.target.classList?.contains('tcard'))e.target.click(); if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)&&e.target.id==='chatIn')enviar()});

const F_EVENTO=ev=>[
 {k:'proposta',l:'Nº da proposta',req:true,ph:'Ex.: 2026-0457'},{k:'nome',l:'Nome do evento',req:true},{k:'cliente',l:'Nome do cliente',req:true,ph:'Digite para buscar na base',ac:'cliente'},{k:'status',l:'Status',t:'select',o:ST_EV,def:'Ativo'},
 {k:'tipoEvento',l:'Tipo de evento (gera as tarefas do modelo)',t:'select',o:[['','— escolha —'],...tiposEvento()]},{k:'data',l:'Data do evento',t:'date'},{k:'hora',l:'Horário de início',t:'time',def:'08:00'},{k:'local',l:'Local',full:true},
 {k:'fase',l:'Fase atual',t:'select',o:FASES.map(f=>[f.id,f.nome]),def:'briefing'},{k:'margemMeta',l:'Meta de margem (%)',t:'number',def:30},
 {k:'responsavelId',l:'Líder do evento',t:'select',o:ev?optsPessoas(ev,p=>p.tipo!=='Cliente'):[['','Cadastre a equipe primeiro']]},
 {k:'backupId',l:'Backup do líder',t:'select',o:ev?optsPessoas(ev,p=>p.tipo!=='Cliente'):[['','Cadastre a equipe primeiro']]},
 ...(souRafael()&&MODE==='db'?[{k:'vendedorId',l:'Vendedor (Comercial): o job aparece no Portfólio dele',t:'select',o:[['','— nenhum —'],...vendedores().map(v=>[v.id,v.nome])]}]:[])];
/* nome de quem criou (id do login) */
function nomeCriador(id){if(!id)return '';if(id===ME)return meuNome()||'você';return (S.vinculos.get(id)||{}).nome||(CARTEIRAS.get(id)||{}).nome||''}
function criadoInfo(o){const n=nomeCriador(o&&o.criadoPor);if(!n&&!(o&&o.criadoEm))return '';
  return `Criada por ${esc(n||'alguém')}${o.criadoEm?' em '+new Date(o.criadoEm).toLocaleDateString('pt-BR',{day:'2-digit',month:'2-digit'}):''}`}
/* "Avisar": equipe interna e freelancers do job, com atalhos por área */
function equipeAvisavel(ev){const eu=minhasPessoas();return list('pessoas',ev).filter(p=>(p.tipo==='Equipe interna'||p.tipo==='Freelancer'||!p.tipo)&&!eu.has(p.id)).sort((a,b)=>(a.nome||'').localeCompare(b.nome||'','pt-BR'))}
function campoAvisar(ev,marcados){
  const P=equipeAvisavel(ev),ja=new Set(marcados||[]);
  if(!P.length)return '<div class="small muted">Ninguém da equipe interna cadastrado neste job ainda (aba Equipe & Fornecedores).</div>';
  const areas=[...new Set(P.map(p=>p.area).filter(Boolean))].sort((a,b)=>AREAS.indexOf(a)-AREAS.indexOf(b)),semArea=P.filter(p=>!p.area).length;
  return `<div class="avisar"><div class="row" style="gap:6px;flex-wrap:wrap;margin-bottom:6px">${areas.map(a=>`<button type="button" class="btn sm" data-act="avArea" data-area="${esc(a)}">${esc(a)} (${P.filter(p=>p.area===a).length})</button>`).join('')}<button type="button" class="btn sm" data-act="avArea" data-area="*">Toda a equipe (${P.length})</button></div>
   <div class="avchips">${P.map(p=>`<label class="avchip"><input type="checkbox" data-avisar value="${esc(p.id)}" data-area="${esc(p.area||'')}" ${ja.has(p.id)?'checked':''}> ${esc(p.nome)}${p.area?` <span class="muted">· ${esc(p.area)}</span>`:''}</label>`).join('')}</div>
   ${semArea?`<div class="small muted" style="margin-top:4px">${semArea} pessoa(s) sem área no cadastro: não entram nos botões por área, mas dá para marcar aqui.</div>`:''}
   <div class="small muted" style="margin-top:4px">Quem for marcado agora recebe um aviso no sino e no e-mail diário.</div></div>`}
const F_TAREFA=ev=>[
 {k:'titulo',l:'Tarefa',req:true,w2:true,larga:true},{k:'fase',l:'Fase',t:'select',o:FASES.map(f=>[f.id,f.nome])},{k:'area',l:'Área',t:'select',o:['',...AREAS]},
 {k:'responsavelId',l:'Responsável',t:'select',o:optsPessoas(ev,p=>p.tipo!=='Cliente')},{k:'backupId',l:'Backup',t:'select',o:optsPessoas(ev,p=>p.tipo!=='Cliente')},
 {k:'prazo',l:'Prazo',t:'date'},{k:'status',l:'Status',t:'select',o:ST_T},{k:'prioridade',l:'Prioridade',t:'select',o:['Média','Alta','Baixa']},{k:'dependeDe',l:'Depende de',w2:true},
 {k:'notas',l:'Notas, links e contexto',t:'textarea'},{k:'avisar',l:'Avisar mais pessoas (acompanham a tarefa)',t:'avisar',ev,full:true}];
const F_REG_EV=ev=>[...F_REG,{k:'avisar',l:'Avisar pessoas sobre este registro',t:'avisar',ev,full:true}];
const F_REG=[
 {k:'tipo',l:'Tipo',t:'select',o:TIPOS_REG,larga:true},{k:'data',l:'Data',t:'date'},{k:'titulo',l:'Título / assunto',req:true,w2:true},
 {k:'origem',l:'Quem originou',t:'select',o:['Cliente','Equipe interna','Fornecedor']},{k:'participantes',l:'Participantes / remetente',w2:true},{k:'conteudo',l:'Conteúdo, resumo ou texto colado',t:'textarea'},
 {k:'decisoes',l:'Decisões tomadas',t:'textarea',w2:true},{k:'proximosPassos',l:'Próximos passos (quem, o quê, quando)',t:'textarea',w2:true},
 {k:'link',l:'Link do documento (Drive, contrato, planilha)',t:'url',full:true},
 {k:'anexo',l:'Arquivos (PDF, imagem, Word, Excel, PowerPoint…)',t:'file',multiple:true,full:true,accept:'.pdf,image/*,.doc,.docx,.xls,.xlsx,.csv,.ppt,.pptx,.txt,.zip,.eml,.msg'},
 {k:'acaoPendente',l:'Ação pendente?',t:'select',o:['Não','Sim']},{k:'statusContrato',l:'Status do contrato',t:'select',o:['','Rascunho','Enviado','Em revisão','Assinado']},
 {k:'parte',l:'Contrato com',t:'select',o:['Cliente','Fornecedor']}];
const UFS=['','AC','AL','AP','AM','BA','CE','DF','ES','GO','MA','MT','MS','MG','PA','PB','PR','PE','PI','RJ','RN','RS','RO','RR','SC','SP','SE','TO'];
const REGIMES=['','Simples Nacional - Tradicional','Simples Nacional - Híbrido','MEI - Microempreendedor Individual','Lucro Presumido','Lucro Real','Lucro Arbitrado','Pessoa Física','Imune/Isento','Exterior','Não informado'];
const endFields=(pre,show)=>[{k:pre+'Cep',l:'CEP',ph:'00000-000',show},{k:pre+'Logradouro',l:'Logradouro',show,w2:true},{k:pre+'Numero',l:'Número',show},{k:pre+'Complemento',l:'Complemento',show},{k:pre+'Bairro',l:'Bairro',show},{k:pre+'Cidade',l:'Cidade',show},{k:pre+'Uf',l:'UF',t:'select',o:UFS,show}];
const PJ=['natureza','Pessoa Jurídica'], PF=['natureza','Pessoa Física'];
const F_PESSOA=[
 {k:'_colar',l:'Preencher automaticamente (opcional): cole aqui o cartão CNPJ, a assinatura de e-mail ou os dados enviados pela pessoa ou empresa',t:'textarea',ph:'Cole o texto e clique em “Preencher com IA”'},
 {k:'nome',l:'Nome / empresa',req:true,ac:'pessoa'},{k:'tipo',l:'Tipo',t:'select',o:['Equipe interna','Cliente','Fornecedor','Freelancer']},
 {k:'natureza',l:'Pessoa física ou jurídica',t:'select',o:['','Pessoa Física','Pessoa Jurídica']},
 {k:'papel',l:'Papel / função'},{k:'area',l:'Área',t:'select',o:['',...AREAS],show:['tipo','Equipe interna|Cliente|Freelancer']},{k:'email',l:'E-mail (o mesmo do login da pessoa no HUB; ativa o sino de pendências)',t:'email',w2:true},{k:'telefone',l:'Telefone / WhatsApp'},
 {k:'contrato',l:'Contrato (fornecedor)',t:'select',o:['','Sem contrato','Em negociação','Enviado','Assinado']},{k:'valor',l:'Valor contratado (R$)',t:'number'},
 {k:'_s1',t:'sep',l:'Dados da pessoa física',show:PF},
 {k:'cpf',l:'CPF',ph:'000.000.000-00',show:PF,hint:''},{k:'rg',l:'RG',show:PF},{k:'nascimento',l:'Data de nascimento',t:'date',show:PF},{k:'pix',l:'Chave PIX',show:PF},
 {k:'_s1b',t:'sep',l:'Endereço',show:PF},...endFields('pf',PF),
 {k:'_s2',t:'sep',l:'Dados da pessoa jurídica',show:PJ},
 {k:'cnpj',l:'CNPJ',ph:'00.000.000/0000-00',show:PJ,hint:'',w2:true},{k:'razaoSocial',l:'Razão social',show:PJ,w2:true},{k:'nomeFantasia',l:'Nome fantasia',show:PJ},{k:'regimeTributario',l:'Regime tributário',t:'select',o:REGIMES,show:PJ},{k:'ie',l:'Inscrição estadual',show:PJ},{k:'im',l:'Inscrição municipal',show:PJ},
 {k:'_s3',t:'sep',l:'Endereço comercial',show:PJ},...endFields('com',PJ),
 {k:'_s4',t:'sep',l:'Endereço de cobrança',show:PJ},{k:'cobIgual',l:'Endereço de cobrança',t:'select',o:['Mesmo do comercial','Outro endereço'],show:PJ},{k:'cobEmail',l:'E-mail de cobrança / financeiro',t:'email',show:PJ,w2:true},
 ...endFields('cob',['cobIgual','Outro endereço'])];
const CATS=['Locação','Cenografia','Técnica (AV/LED)','Conteúdo','Alimentação','Logística','Equipe','Brindes','Influenciadores','Ativação','Operacional','Taxas e impostos','Outros'];
/* Itens da proposta que um custo pode vincular: planilhas montadas no sistema + última versão em Excel */
function itensPropostaJob(evId){const out=[];
  list('planilhas',evId).sort((a,b)=>(b.atualizadoEm||0)-(a.atualizadoEm||0)).forEach(pl=>{const C=calcPlan(pl);C.cats.forEach(cg=>cg.rows.forEach(r=>out.push({k:`p:${pl.id}:${r.it.id}`,label:`Planilha "${pl.nome||'sem nome'}" › ${r.num} ${r.it.n||'(sem descrição)'}`,curto:`${r.num} ${r.it.n||'(sem descrição)'} (${pl.nome||'planilha'})`,v:r.sub})))}); // vínculo mostra o SUBTOTAL do item (sem honorários, custo financeiro e impostos)
  const vs=list('versoes',evId).sort((a,b)=>a.n-b.n),uv=vs[vs.length-1];
  const subDe=l=>{const c=l.c||{},k=Object.keys(c).find(x=>norm(x).replace(/[^a-z]/g,'')==='subtotal');return k!==undefined&&c[k]!==''&&!Number.isNaN(+c[k])?+c[k]:null};
  if(uv)linhasVersao(uv).linhas.filter(l=>!isTotal(l.d)).forEach(l=>{const sb=subDe(l);out.push({k:l.k,label:`Excel ${uv.label} › ${(l.it?l.it+' · ':'')+l.d}`,curto:(l.it?l.it+' ':'')+l.d,v:sb!==null?sb:(+l.v||0),semSub:sb===null})});
  return out}
const F_ORC=ev=>{const its=itensPropostaJob(ev);
 return [
 {k:'item',l:'Item / serviço contratado',req:true,w2:true,larga:true,ph:'Ex.: Painel de LED 39 m² + operação'},
 {k:'categoria',l:'Categoria',t:'select',o:CATS},
 {k:'itemProposta',l:'Item correspondente na proposta (planilha do sistema ou Excel)',w2:true,t:'select',o:[['',its.length?'— não vincular —':'— nenhuma planilha ou proposta no job ainda —'],...its.map(l=>[l.k,l.label+(l.v?` · ${l.semSub?'total':'subtotal'} `+brl(l.v):'')])]},
 {k:'fornecedorId',l:'Fornecedor (cadastrado em Equipe)',t:'select',o:optsPessoas(ev,p=>p.tipo==='Fornecedor'||p.tipo==='Freelancer')},
 {k:'fornecedorNome',l:'Ou nome do fornecedor',ph:'Digite para buscar na base',ac:'fornecedor'},
 {k:'regimeTributario',l:'Regime tributário do fornecedor',t:'select',o:['','Simples Nacional - Tradicional','Simples Nacional - Híbrido','MEI - Microempreendedor Individual','Lucro Presumido','Lucro Real','Lucro Arbitrado','Pessoa Física','Imune/Isento','Exterior','Não informado']},
 {k:'valorFechado',l:'Valor fechado com o fornecedor (R$)',t:'number',req:true},
 {k:'_sbv',t:'sep',l:'BV (bonificação do fornecedor)',ph:'comissão que o fornecedor paga sobre a venda'},
 {k:'bvTipo',l:'BV',t:'select',o:['Sem BV','Percentual (%)','Valor fixo (R$)']},
 {k:'bvPercent',l:'Percentual do BV (%)',t:'number',show:['bvTipo','Percentual (%)'],hint:''},
 {k:'bvValor',l:'Valor do BV (R$)',t:'number',show:['bvTipo','Valor fixo (R$)']},
 {k:'bvStatus',l:'Status do BV',t:'select',o:['A receber','Recebido','Cancelado'],show:['bvTipo','Percentual (%)|Valor fixo (R$)']},
 {k:'bvData',l:'Previsão de recebimento do BV',t:'date',show:['bvTipo','Percentual (%)|Valor fixo (R$)']},
 {k:'bvObs',l:'Condições do BV',ph:'Ex.: pago em até 30 dias após o evento, mediante NF',show:['bvTipo','Percentual (%)|Valor fixo (R$)'],full:true},
 {k:'dataPagamento',l:'Data de pagamento combinada',t:'date'},
 {k:'pagamento',l:'Status do pagamento',t:'select',o:['Pendente','Agendado','Pago']},
 {k:'formaPagamento',l:'Forma de pagamento',t:'select',o:['','PIX','Boleto','Transferência','Cartão','Nota de débito','Outro']},
 {k:'responsavelFinId',l:'Responsável (financeiro)',t:'select',o:optsPessoas(ev,p=>p.tipo==='Equipe interna'||p.tipo==='Freelancer'||!p.tipo)},
 {k:'anexo',l:'Contrato ou proposta do fornecedor (PDF, imagem, Word ou Excel, até 15 MB)',t:'file',full:true},
 {k:'link',l:'Ou link do documento (Drive, e-mail, Word/Excel)',t:'url',full:true},
 {k:'justificativa',l:'Justificativa (obrigatória se o custo passar 5% do item previsto: vai para aprovação)',t:'textarea'},
 {k:'obs',l:'Observações (condições, parcelas, multa)',t:'textarea'}]};
const F_RISCO=ev=>[
 {k:'descricao',l:'Risco',req:true,full:true},{k:'probabilidade',l:'Probabilidade',t:'select',o:['Baixa','Média','Alta']},{k:'impacto',l:'Impacto',t:'select',o:['Baixo','Médio','Alto']},
 {k:'donoId',l:'Dono',t:'select',o:optsPessoas(ev,p=>p.tipo!=='Cliente')},{k:'status',l:'Status',t:'select',o:['Aberto','Mitigado','Fechado']},{k:'mitigacao',l:'Mitigação e plano B',t:'textarea'}];
const F_DEC=[{k:'descricao',l:'Decisão',req:true,full:true},{k:'data',l:'Data',t:'date'},{k:'decididoPor',l:'Quem decidiu'},{k:'justificativa',l:'Por quê / contexto',t:'textarea'}];
const delBtn=(c,id)=>`<button type="button" class="btn ghost" data-act="del" data-c="${c}" data-id="${id}" style="color:var(--crit)">Excluir</button>`;
const isoHoje=()=>new Date(Date.now()-new Date().getTimezoneOffset()*6e4).toISOString().slice(0,10);
const ev=()=>S.eventos.get(UI.ev);

/* ============ AÇÕES ============ */
document.addEventListener('focusout',async e=>{
  const k=e.target.dataset?.bf; if(!k||READONLY||!e.target.isConnected)return;
  const evDom=(($('#main').dataset.ctx||'').split('|')[1])||UI.ev; const E=S.eventos.get(evDom); if(!E)return; // o job do campo, não o que está abrindo agora
  const id=e.target.id,v=e.target.value; if((E.briefing||{})[k]===v){DIRTY.delete(id);return}
  const ok=await save('eventos',{...E,briefing:{...(E.briefing||{}),[k]:v}},`Briefing atualizado: ${BRIEF.find(f=>f.k===k).l}`,{patch:{briefing:{[k]:v}}});
  if(ok){const el=document.getElementById(id);if(!el||el.value===v)DIRTY.delete(id)}
});
document.addEventListener('change',e=>{const k=e.target.dataset?.chg;if(k){UI[k]=e.target.value;render()}
  if(e.target.dataset?.chg2==='prefEmail')gravarPrefEmail(e.target.checked)});
document.addEventListener('click',async e=>{
  const lk=e.target.closest('a[href]'); if(lk&&!lk.dataset.act)return;
  const el=e.target.closest('[data-act]'); if(!el||el.disabled)return; const a=el.dataset.act, id=el.dataset.id; const E=ev();
  if(restrito()&&ACOES_BLOQ_EXT.includes(a)&&!(SIM&&['verComo','simIniciar','simSair'].includes(a))){toast('Seu acesso de parceiro não inclui esta área.');return}
  if(restrito()&&a==='del'&&el.dataset.c==='eventos')return;
  switch(a){
  case 'menu': $('#side').classList.toggle('open');break;
  case 'sideMini': if(innerWidth<=860){$('#side').classList.remove('open');break} sideMini(!document.body.classList.contains('mini'),true);break;
  case 'goFin': if(!verFinanceiro())break;fechar();UI.view='financeiro';UI.ev=null;location.hash='financeiro';$('#drawer').classList.remove('on');$('#side').classList.remove('open');render();break;
  case 'finTab': UI.finTab=id;render();break;
  case 'custoPago': {const x=S.orcamento.get(id);if(!x||READONLY)break;const ap=(x.aprovacao||{}).status;if(ap==='pendente'||ap==='recusado'){toast(ap==='pendente'?'Este custo aguarda aprovação de um administrador.':'Este custo foi recusado: não pode ser pago.');break}
    await save('orcamento',{...x,pagamento:'Pago',pagoEm:isoHoje()},`Pagamento feito: ${x.item} (${brl(custoItem(x))})`);toast('Marcado como pago.');break}
  case 'recNovo': {const e=S.eventos.get(id);if(e)modal('Parcela a receber do cliente',F_REC,{status:'A receber'},v=>save('recebiveis',{...v,valor:+v.valor||0,eventoId:e.id},`Parcela a receber: ${v.descricao} (${brl(+v.valor||0)})`));break}
  case 'recEdit': {const r=S.recebiveis.get(id);if(r)modal('Parcela a receber do cliente',F_REC,r,v=>save('recebiveis',{...r,...v,valor:+v.valor||0,...(v.status==='Recebido'&&!r.recebidoEm&&!v.recebidoEm?{recebidoEm:isoHoje()}:{})},`Parcela atualizada: ${v.descricao}`),delBtn('recebiveis',id));break}
  case 'recRecebido': {const r=S.recebiveis.get(id);if(r&&!READONLY){await save('recebiveis',{...r,status:'Recebido',recebidoEm:isoHoje()},`Recebido do cliente: ${r.descricao} (${brl(+r.valor||0)})`);toast('Marcado como recebido.')}break}
  case 'recGerar': {const e=S.eventos.get(id);if(e)await gerarParcelas(e);break}
  case 'goPort': UI.view=null;UI.ev=null;location.hash='portfolio';$('#side').classList.remove('open');render();break;
  case 'abrir': UI.view=null;UI.ev=id;UI.tab=restrito()?'briefing':'visao';location.hash='ev-'+id;$('#side').classList.remove('open');render();$('main').scrollTop=0;break;
  case 'irGap': UI.ev=id;UI.tab=el.dataset.tab;location.hash='ev-'+id;render();break;
  case 'tab': UI.tab=el.dataset.tab;UI.planEdit=null;render();break;
  case 'fechar': fechar();break;
  case 'novoEvento': modal('Novo evento',F_EVENTO(null),{fase:'briefing',margemMeta:30},async v=>{const o=await save('eventos',{...v,briefing:{}},null);if(o){log(o.id,`Evento criado: ${o.nome}`);UI.ev=o.id;UI.tab='briefing';location.hash='ev-'+o.id;render();await depoisDeSalvarEvento(o,null)}});break;
  case 'editProposta': modal('Número da proposta',[{k:'proposta',l:'Nº da proposta',req:true,full:true,ph:'Ex.: 2026-0457'}],E,v=>save('eventos',{...E,proposta:v.proposta.trim()},`Nº da proposta definido: ${v.proposta.trim()}`));break;
  case 'editEvento': modal('Editar evento',F_EVENTO(E.id),E,async v=>{const o=await save('eventos',{...E,...v},'Dados do evento atualizados');await depoisDeSalvarEvento(o,E);return o},souRafael()?delBtn('eventos',E.id):'<span class="small muted">Só o Rafael pode excluir um job.</span>');break;
  case 'fase': {const f=el.dataset.f;if(f===E.fase)break;const gaps=analisar(E).filter(g=>g.sev==='crit');
    if(FI(f)>FI(E.fase)&&gaps.length){$('#modal').innerHTML=`<h2>Avançar com gaps críticos?</h2><p>Há ${gaps.length} gap(s) crítico(s) em aberto:</p>${gapList(gaps)}<div class="row"><span class="spacer"></span><button class="btn" data-act="fechar">Voltar e resolver</button><button class="btn pri" data-act="forcaFase" data-f="${f}">Avançar mesmo assim</button></div>`;$('#scrim').classList.add('on');break}
    await save('eventos',{...E,fase:f},`Fase alterada para ${FASES[FI(f)].nome}`);break}
  case 'forcaFase': fechar();await save('eventos',{...E,fase:el.dataset.f},`Fase alterada para ${FASES[FI(el.dataset.f)].nome} com gaps críticos em aberto`);break;
  case 'buscarCNPJ': await buscarCNPJ(el);break;
  case 'avArea': {const box=el.closest('.avisar');if(!box)break;const cs=[...box.querySelectorAll('[data-avisar]')].filter(c=>el.dataset.area==='*'||c.dataset.area===el.dataset.area);const todos=cs.every(c=>c.checked);cs.forEach(c=>c.checked=!todos);break}
  case 'novaTarefa': modal('Nova tarefa',F_TAREFA(E.id),{fase:E.fase,status:'A fazer',prioridade:'Média'},v=>save('tarefas',{...v,eventoId:E.id},`Tarefa criada: ${v.titulo}`));break;
  case 'editTarefa': {const t=S.tarefas.get(id);const ci=criadoInfo(t);modal('Tarefa',F_TAREFA(t.eventoId),t,v=>{const mud=v.status!==t.status?` → ${v.status}`:'';return save('tarefas',{...t,...v},`Tarefa atualizada: ${v.titulo}${mud}`)},(ci?`<span class="small muted">${ci}</span>`:'')+delBtn('tarefas',id));break}
  case 'modelo': {const ex=new Set(list('tarefas',E.id).map(t=>t.titulo.toLowerCase()));const novos=(MODELO[E.fase]||[]).filter(([t])=>!ex.has(t.toLowerCase()));
    if(!novos.length){toast('O checklist desta fase já está no hub.');break}
    for(const [t,ar] of novos){await save('tarefas',{titulo:t,area:ar,fase:E.fase,status:'A fazer',prioridade:'Média',eventoId:E.id})}
    log(E.id,`Checklist padrão da fase ${FASES[FI(E.fase)].nome} gerado (${novos.length} tarefas)`);toast(`${novos.length} tarefas criadas. Defina dono, backup e prazo.`);break}
  case 'novoReg': modal('Novo registro',F_REG_EV(E.id),{tipo:el.dataset.tipo||'Reunião',data:isoHoje(),acaoPendente:'Não',parte:'Cliente'},v=>salvarRegistro(null,{...v,eventoId:E.id},`${v.tipo} registrado: ${v.titulo}`));break;
  case 'editReg': {const r=S.registros.get(id);modal('Registro',F_REG_EV(r.eventoId),r,v=>salvarRegistro(r,v,`${v.tipo} atualizado: ${v.titulo}`),delBtn('registros',id));break}
  case 'regBaixar': {const r=S.registros.get(id);const an=r&&(r.anexos||[])[+el.dataset.i];if(!an)break;
    if(!DOWNLOADS){toast('Download indisponível neste acesso.');break}
    const txt0=el.textContent;el.disabled=true;el.textContent='Preparando…';
    try{const arq=await blobArquivo(an.fid);if(!arq)throw new Error('não encontrado');await DOWNLOADS.save({filename:an.nome,data:arq.blob})}
    catch(err){if(!['cancelled','declined','aborted'].includes(err?.code))toast('Não foi possível baixar o arquivo'+(err?.message?` (${err.message})`:'')+'.')}
    finally{el.disabled=false;el.textContent=txt0}break}
  case 'regDelAnexo': {const r=S.registros.get(id);const i=+el.dataset.i;const an=r&&(r.anexos||[])[i];if(!an)break;
    if(!confirm(`Remover o arquivo "${an.nome}" deste registro?`))break;
    await save('registros',{...r,anexos:(r.anexos||[]).filter((_,j)=>j!==i)},`Arquivo removido de ${r.titulo}: ${an.nome}`);break}
  case 'novaPessoa': modal('Nova pessoa ou fornecedor',F_PESSOA,{tipo:'Equipe interna',cobIgual:'Mesmo do comercial'},v=>save('pessoas',{...v,eventoId:E.id},`${v.tipo} adicionado: ${v.nome}`),btnIAPessoa(),{larga:true});break;
  case 'editPessoa': {const p=S.pessoas.get(id);modal(p.nome,F_PESSOA,p,v=>save('pessoas',{...p,...v},`Cadastro atualizado: ${v.nome}`),delBtn('pessoas',id)+btnIAPessoa(),{larga:true});break}
  case 'iaPessoa': preencherPessoaIA(el);break;
  case 'cotAbrir': {const e=ev();if(e)modalCotacoes(e,id);break}
  case 'cotNova': {const e=ev();if(!e)break;const k=el.dataset.k;modal('Nova cotação',F_COT(e.id),{},async v=>{const f=v.anexo;delete v.anexo;let anexos=[];if(f&&f.size){const an=await enviarArquivo(f,e.id);if(an)anexos.push(an)}
    await save('cotacoes',{...v,valor:+v.valor||0,anexos,itemProposta:k,eventoId:e.id},`Cotação: ${pnome(v.fornecedorId)||v.fornecedorNome||'fornecedor'} · ${brl(+v.valor||0)}`);modalCotacoes(e,k)});break}
  case 'cotEdit': {const q=S.cotacoes.get(id),e=q&&S.eventos.get(q.eventoId);if(!q)break;modal('Cotação',F_COT(q.eventoId),q,async v=>{const f=v.anexo;delete v.anexo;const anexos=[...(q.anexos||[])];if(f&&f.size){const an=await enviarArquivo(f,q.eventoId);if(an)anexos.push(an)}
    await save('cotacoes',{...q,...v,valor:+v.valor||0,anexos},`Cotação atualizada: ${pnome(v.fornecedorId)||v.fornecedorNome||''}`);modalCotacoes(e,q.itemProposta)},delBtn('cotacoes',id));break}
  case 'cotEscolher': await escolherCotacao(id);break;
  case 'avalAbrir': {const e=ev();if(e)modalAvaliar(e);break}
  case 'avalEstrela': {const g=el.closest('.estrelas');g.dataset.v=el.dataset.v;g.querySelectorAll('button').forEach(b=>b.classList.toggle('on',+b.dataset.v<=+el.dataset.v));break}
  case 'avalSalvar': await salvarAvaliacoes();break;
  case 'irTab': UI.tab=id;render();$('main').scrollTop=0;break;
  case 'custoAprovar': {const x=S.orcamento.get(id);if(x)modalAprovacao(x);break}
  case 'aprovSim': case 'aprovNao': {const x=S.orcamento.get(id);if(!x||!ISOWNER)break;const ok=a==='aprovSim',com=$('#aprovCom')?.value.trim()||'';
    if(!ok&&!com){$('#aprovMsg').textContent='Escreva o motivo da recusa para a equipe.';break}
    fechar();await save('orcamento',{...x,aprovacao:{...(x.aprovacao||{}),status:ok?'aprovado':'recusado',valor:custoItem(x),por:meuNome()||'',porId:ME||'',em:Date.now(),comentario:com}},`Custo ${ok?'aprovado':'recusado'}: ${x.item} (${brl(custoItem(x))})${com?' · '+com:''}`);toast(ok?'Custo aprovado.':'Custo recusado.');break}
  case 'novoOrc': abrirCusto(null,{pagamento:'Pendente'});break;
  case 'editOrc': {const o=S.orcamento.get(id);if(o)abrirCusto(o,{...o,valorFechado:o.valorFechado??(o.custoRealizado||o.custoPrevisto||'')});break}
  case 'abrirArq': abrirArquivo(id);break;
  case 'abrirAsset': {const o=S.orcamento.get(id);const an=o&&(o.anexos||[])[+el.dataset.i];if(an)abrirAsset(an);break}
  case 'arqBaixar': baixarAtual();break;
  case 'abrirDoc': {const an=(ev().briefingDocs||[])[+el.dataset.i];if(!an)break;if(an.fid)abrirArquivo(an.fid);else abrirAsset(an);break}
  case 'baixarDoc': {const an=(ev().briefingDocs||[])[+el.dataset.i];if(!an)break;if(!DOWNLOADS){toast('Download indisponível neste acesso.');break}
    const t0=el.textContent;el.disabled=true;el.textContent='Preparando…';
    try{const arq=await arqDeAnexo(an);if(!arq)throw new Error('não encontrado');await DOWNLOADS.save({filename:an.nome,data:arq.blob})}catch(err){if(!['cancelled','declined','aborted'].includes(err?.code))toast('Não foi possível baixar o arquivo'+(err?.code||err?.message?` (${err.code||err.message})`:'')+'.')}
    finally{el.disabled=false;el.textContent=t0}break}
  case 'delDoc': {const E=ev();const i=+el.dataset.i;const an=(E.briefingDocs||[])[i];if(!an)break;
    $('#modal').innerHTML=`<h2>Remover arquivo?</h2><p><b>${esc(an.nome)}</b> sai da lista de briefings deste job.</p><div class="row"><span class="spacer"></span><button class="btn" data-act="fechar">Cancelar</button><button class="btn pri" style="background:var(--crit);border-color:var(--crit)" data-act="delDocOk" data-i="${i}">Remover</button></div>`;$('#scrim').classList.add('on');break}
  case 'delDocOk': {fechar();const E=ev();const i=+el.dataset.i;const an=(E.briefingDocs||[])[i];await save('eventos',{...E,briefingDocs:(E.briefingDocs||[]).filter((_,j)=>j!==i)},`Arquivo de briefing removido: ${an?.nome||''}`);break}
  case 'baixarAnexo': {const o=S.orcamento.get(id);const an=o&&(o.anexos||[])[+el.dataset.i];if(!an)break;
    if(!DOWNLOADS){toast('Download indisponível neste acesso.');break}
    const txt0=el.textContent;el.disabled=true;el.textContent='Preparando…';
    try{const arq=an.fid?await blobArquivo(an.fid):await blobAsset(an); if(!arq)throw new Error('não encontrado'); await DOWNLOADS.save({filename:an.nome,data:arq.blob})}
    catch(err){if(!['cancelled','declined','aborted'].includes(err?.code))toast('Não foi possível baixar o arquivo'+(err?.code||err?.message?` (${err.code||err.message})`:'')+'.')}
    finally{el.disabled=false;el.textContent=txt0}break}
  case 'delAnexo': {e.stopPropagation();const o=S.orcamento.get(id);const i=+el.dataset.i;await save('orcamento',{...o,anexos:(o.anexos||[]).filter((_,j)=>j!==i)},`Anexo removido de ${o.item}`);break}
  case 'novoRisco': modal('Novo risco',F_RISCO(E.id),{probabilidade:'Média',impacto:'Médio',status:'Aberto'},v=>save('riscos',{...v,tipo:'Risco',eventoId:E.id},`Risco mapeado: ${v.descricao}`));break;
  case 'novaDecisao': modal('Registrar decisão',F_DEC,{data:isoHoje()},v=>save('riscos',{...v,tipo:'Decisão',eventoId:E.id},`Decisão registrada: ${v.descricao}`));break;
  case 'editRisco': {const k=S.riscos.get(id);modal(k.tipo==='Decisão'?'Decisão':'Risco',k.tipo==='Decisão'?F_DEC:F_RISCO(k.eventoId),k,v=>save('riscos',{...k,...v},`${k.tipo==='Decisão'?'Decisão':'Risco'} atualizado`),delBtn('riscos',id));break}
  case 'del': {const c=el.dataset.c;const o=S[c].get(id);
    $('#modal').innerHTML=(PRIV.has(c)&&MODE==='db'?`<h2>Excluir?</h2>${o?.titulo?`<p><b>${esc(o.titulo)}</b></p>`:''}<p>${c==='oportunidades'?'A oportunidade e as atividades dela serão excluídas':'A atividade será excluída'} <b>definitivamente</b>: a carteira comercial é privada e não passa pela Lixeira compartilhada. Se o negócio não foi para frente, prefira marcar como perdida.</p><div class="row"><span class="spacer"></span><button class="btn" data-act="fechar">Cancelar</button><button class="btn pri" style="background:var(--crit);border-color:var(--crit)" data-act="delOk" data-c="${c}" data-id="${id}">Excluir</button></div>`:`<h2>Excluir?</h2>${o?.label||o?.titulo||o?.nome||o?.item?`<p><b>${esc(o.label||o.titulo||o.nome||o.item)}</b></p>`:''}<p>${c==='eventos'?'O evento e tudo o que está vinculado a ele (tarefas, custos, planilhas, versões, equipe do job…) vão para a <b>Lixeira</b>. A Base de dados não é afetada.':'O item vai para a <b>Lixeira</b>.'} Dá para restaurar por ${LIXO_DIAS} dias; depois disso é apagado de vez.</p><div class="row"><span class="spacer"></span><button class="btn" data-act="fechar">Cancelar</button><button class="btn pri" style="background:var(--crit);border-color:var(--crit)" data-act="delOk" data-c="${c}" data-id="${id}">Excluir</button></div>`);$('#scrim').classList.add('on');break}
  case 'delOk': {const c=el.dataset.c;const o=S[c].get(id);fechar();
    if(c==='oportunidades'&&MODE==='db'){for(const a of list('oppativ').filter(a=>a.oportunidadeId===id))await remove('oppativ',a.id);if(await remove(c,id)){toast('Oportunidade excluída.');if(UI.comOpp===id){UI.comOpp=null;location.hash='comercial'}}break}
    if(c==='eventos'){if(!souRafael()){toast('Só o Rafael pode excluir um job.');break}
      if(!await excluirJob(id,o))break;}
    else if(await remove(c,id,`Excluído: ${o?.titulo||o?.nome||o?.item||o?.descricao||o?.label||''}`,o?.eventoId)){const ent=[...S.lixeira.values()].find(x=>x.docId===id&&x.c===c);if(ent)toastAcao('Item movido para a lixeira.','Desfazer','restaurarItem',ent.id)}break}
  case 'salvarBruto': if(await save('eventos',{...E,briefingBruto:$('#briefBruto').value},'Texto original do briefing salvo')){DIRTY.delete('briefBruto');toast('Texto salvo.')}break;
  case 'extrairBriefing': extrairBriefing(E);break;
  case 'aplicarBrief': aplicarBrief(E);break;
  case 'acoesIA': acoesIA(S.registros.get(id));break;
  case 'aplicarAcoes': aplicarAcoes();break;
  case 'copiarStatus': copiar(statusReport(E));break;
  case 'perg': $('#chatIn').value=el.dataset.q;enviar();break;
  case 'enviar': enviar();break;
  case 'limparChat': UI.chat[E.id]=[];render();break;
  case 'exemplo': carregarExemplo();break;
  case 'notif': abrirNotif();break;
  case 'planNova': planNova(E);break;
  case 'planDup': {const b=S.planilhas.get(id);if(b)planNova(E,b);break}
  case 'planAbrir': UI.planEdit=id;render();$('main').scrollTop=0;break;
  case 'planFechar': UI.planEdit=null;render();break;
  case 'planPDF': {const pl=S.planilhas.get(id);if(pl)await escolherPDF(pl);break}
  case 'planLink': {const pl=S.planilhas.get(id);if(!pl)break;const at=propostaAtiva(pl.id);if(at)modalLink(at);else await escolherPDF(pl);break}
  case 'planLinkGerar': {const pl=S.planilhas.get(id);if(!pl||READONLY)break;const op={enc:$('#ppEnc').checked,opc:$('#ppOpc').checked,det:$('#ppDet').checked,pagamento:$('#ppPag').value};
    if(String(pl.pagamento||'')!==op.pagamento)save('planilhas',{...pl,pagamento:op.pagamento},null).catch(()=>{});el.disabled=true;el.textContent='Gerando…';await gerarLink(pl,op);break}
  case 'linkVer': {const p=S.propostas.get(id);if(p)modalLink(p);break}
  case 'linkNova': {const p=S.propostas.get(id),pl=p&&S.planilhas.get(p.planilhaId);if(pl)await escolherPDF(pl);else toast('A planilha desta proposta não existe mais.');break}
  case 'copiar': {const t=el.dataset.txt??$(el.dataset.de)?.value??'';try{await navigator.clipboard.writeText(t);toast('Copiado.')}catch(e){const i=$(el.dataset.de);if(i){i.select();document.execCommand('copy');toast('Copiado.')}}break}
  case 'aceiteComprovante': {const a=S.aceites.get(id);if(!a)break;const w=window.open('','_blank');escreverAba(w,await htmlProposta(a.proposta,{aceite:{...a,ip:a.ipMascarado||a.ip}}));break}
  case 'aceiteGanha': await moverParaGanhaPeloAceite(id);break;
  case 'planPDFgerar': {const pl=S.planilhas.get(id);const op={enc:$('#ppEnc').checked,opc:$('#ppOpc').checked,det:$('#ppDet').checked,pagamento:$('#ppPag').value};
    if(pl&&!READONLY&&String(pl.pagamento||'')!==op.pagamento)save('planilhas',{...pl,pagamento:op.pagamento},null).catch(()=>{});fechar();const w=window.open('','_blank');if(w)w.document.write('<p style="font:16px sans-serif;padding:30px">Montando a proposta…</p>');if(pl)await gerarPropostaPDF(pl,op,w);break}
  case 'propCfg': await modalPropCfg();break;
  case 'planExport': {const pl=S.planilhas.get(id);if(pl)exportarPlan(pl,el);break}
  case 'planVersao': {const pl=S.planilhas.get(id);if(pl){el.disabled=true;await gerarVersaoPlan(pl);el.disabled=false}break}
  case 'planAddItem': {const pl=plAtual();if(!pl)break;const c=el.dataset.c;const idx=pl.itens.map(i=>i.c).lastIndexOf(c);const it=novoItem(c);pl.itens.splice(idx+1,0,it);plMudou(pl,true);setTimeout(()=>plFocoNovo(it.id),30);break}
  case 'planCatMove': {const pl=plAtual();if(!pl)break;const o=plOrdemCats(pl),i=o.indexOf(el.dataset.c),j=i+(+el.dataset.d);if(i<0||j<0||j>=o.length)break;[o[i],o[j]]=[o[j],o[i]];pl.catOrdem=o;plMudou(pl,true);break}
  case 'planColsPreset': {const p=PLPRESET.find(x=>x[0]===id);if(!p)break;PLHID=new Set(p[2]);plColsSalvar();UI.plColsOpen=true;render();break}
  case 'planDelItem': {const pl=plAtual();if(!pl)break;const pos=pl.itens.findIndex(i=>i.id===id);const it=pl.itens[pos];if(!it)break;
    const ok=await paraLixeira('_plItem',{...it,eventoId:pl.eventoId,nome:(it.n||'Item sem descrição')+' · '+(PCAT[it.c]||'')},null,{plId:pl.id,plNome:pl.nome||'Planilha',pos});
    if(!ok){toast('Não foi possível mover para a lixeira.');break}
    pl.itens=pl.itens.filter(i=>i.id!==id);plMudou(pl,true);const ent=[...S.lixeira.values()].find(x=>x.docId===id&&x.c==='_plItem');if(ent)toastAcao('Item da planilha movido para a lixeira.','Desfazer','restaurarItem',ent.id);break}
  case 'planMove': {const pl=plAtual();if(!pl)break;const i=pl.itens.findIndex(x=>x.id===id),d=+el.dataset.d;const c=pl.itens[i].c;let j=i+d;while(j>=0&&j<pl.itens.length&&pl.itens[j].c!==c)j+=d;if(j<0||j>=pl.itens.length)break;[pl.itens[i],pl.itens[j]]=[pl.itens[j],pl.itens[i]];plMudou(pl,true);break}
  case 'sairSB': {const E=ev();if(E)await save('eventos',{...E,status:'Ativo'},'Job retomado: saiu de Stand By');toast('Job retomado. Confira a data do evento.');break}
  case 'abrirLixeira': UI.view='lixeira';location.hash='lixeira';$('#side').classList.remove('open');render();$('main').scrollTop=0;break;
  case 'restaurarLote': await restaurarLote(id);break;
  case 'restaurarItem': await restaurarEntradas([S.lixeira.get(id)].filter(Boolean));break;
  case 'purgarLote': {if(!souRafael())break;const ents=entradasLote(id);if(!ents.length)break;
    $('#modal').innerHTML=`<h2>Apagar de vez?</h2><p><b>${esc(ents[0].loteTitulo||ents[0].titulo)}</b>${ents.length>1?` e mais ${ents.length-1} item(ns) vinculados`:''} serão apagados definitivamente. Isso não pode ser desfeito.</p><div class="row"><span class="spacer"></span><button class="btn" data-act="fechar">Cancelar</button><button class="btn pri" style="background:var(--crit);border-color:var(--crit)" data-act="purgarOk" data-id="${esc(id)}">Apagar de vez</button></div>`;$('#scrim').classList.add('on');break}
  case 'purgarOk': {fechar();for(const x of entradasLote(id))await remove('lixeira',x.id);toast('Apagado definitivamente.');render();limparArquivosOrfaos();break}
  case 'fazerBackup': await fazerBackup();break;
  case 'acessos': if(souRafael())await modalAcessos();break;
  case 'modelos': if(souRafael())modalModelos();break;
  case 'npsEnviar': modalNpsEnviar(E);break;
  case 'npsMarcar': {const canal=$('#npsCanal').value;fechar();await save('eventos',{...ev(),npsEnvio:{em:Date.now(),por:ME||'',canal}},`Pesquisa de satisfação enviada por ${canal}`);toast('Envio registrado. O HUB avisa se não houver resposta em 7 dias.');break}
  case 'npsNova': modal('Resposta da pesquisa de satisfação',F_NPS,{data:isoHoje(),autoriza:'Não',respondente:(E.clienteDados||{}).contatoNome||'',cargo:(E.clienteDados||{}).contatoCargo||''},v=>salvarNps(E,v,null));break;
  case 'npsEditar': {const r=S.nps.get(id);if(r)modal('Resposta da pesquisa de satisfação',F_NPS,r,v=>salvarNps(S.eventos.get(r.eventoId),v,r),delBtn('nps',id));break}
  case 'npsPainel': modalNpsPainel();break;
  case 'npsConfig': if(souRafael())modalNpsConfig();break;
  case 'npsConfigSalvar': {if(!souRafael())break;const nv={link:$('#npsLinkIn').value.trim(),msg:$('#npsMsgIn').value};if(DB){try{await DB.collection('config').doc('nps').set(nv)}catch(e){toast('Não foi possível salvar.');break}}NPSCFG=nv;toast('Pesquisa configurada.');modalNpsPainel();break}
  case 'npsImportar': {const o=$('#npsImpOut');o.innerHTML='<div class="card" style="margin:8px 0"><label class="btn" for="npsIn">Escolher arquivo de respostas (.csv ou .xlsx)</label><input id="npsIn" type="file" accept=".csv,.xlsx,.xls" style="display:none"><p class="small muted" style="margin:6px 0 0">Na planilha de respostas do Google Forms: Arquivo → Fazer download → .csv. O HUB liga cada resposta ao job pelo nº da proposta e ignora as que já foram importadas.</p></div>';break}
  case 'npsImportarOk': {const xs=NPSIMP||[];NPSIMP=null;let n=0;for(const {ev,x} of xs){if(await salvarNps(ev,x,null))n++}toast(`${n} resposta(s) importada(s).`);modalNpsPainel();break}
  case 'modelosSalvar': if(souRafael()&&MODIMP){await salvarModelos(MODIMP.rows,MODIMP.arquivo);MODIMP=null}break;
  case 'modelosPadrao': if(souRafael())await salvarModelos(null);break;
  case 'aplicarModelo': {const n=await aplicarModelo(E,['Em proposta','Perdido'].includes(stEv(E))?FASES_PROPOSTA:null);toast(n?`${n} tarefas do modelo criadas.`:'Todas as tarefas do modelo já estão no job.');break}
  case 'salvarAcessos': if(souRafael())await salvarAcessos();break;
  case 'verOnline': modalOnline();break;
  case 'verComo': if(adminReal())modalVerComo();break;
  case 'simIniciar': if(adminReal())simIniciar(el.dataset.papel,el.dataset.uid,el.dataset.n);break;
  case 'simSair': simSair();break;
  case 'addPessoaEquipe': {if(!souRafael())break;const n=($('#novaPessoaNome')?.value||'').trim().replace(/\s+/g,' '),em=($('#novaPessoaEmail')?.value||'').trim();if(!n){toast('Informe o nome.');break}
    if(nomesEquipe().some(x=>norm(x)===norm(n))){const b=list('base').find(x=>x.tipo==='equipe'&&!x.excluido&&norm(x.nome)===norm(n));if(b&&em&&!b.email)await save('base',{...b,email:em});
      toast(`${n} já faz parte da equipe do HUB${b&&em&&!b.email?' (e-mail incluído)':''}. Não precisa cadastrar de novo: libere o login dela (pré-cadastro + convite no Supabase) e, no primeiro acesso, ela escolhe o nome no sino.`,8000);$('#novaPessoaNome').value='';$('#novaPessoaEmail').value='';break}
    if(await save('base',{tipo:'equipe',nome:n,email:em,area:'Comercial'})){toast(`${n} adicionado(a) à equipe. Agora libere o login dela (pré-cadastro + convite no Supabase).`);$('#novaPessoaNome').value='';$('#novaPessoaEmail').value=''}break}
  case 'baixarBackup': await baixarBackup();break;
  case 'abrirBase': UI.view='base';location.hash='base';$('#side').classList.remove('open');render();$('main').scrollTop=0;break;
  case 'baseTab': UI.baseTab=el.dataset.v;render();break;
  case 'baseEdit': {if(!BASE_OK)break;const b=S.base.get(id);if(!b)break;const A=afetados(b);const n=A.pes.length+A.custos.length+A.evs.length;
    modal(`Editar ${({cliente:'cliente',contato:'contato',fornecedor:'fornecedor',equipe:'pessoa da equipe'})[b.tipo]}`,CAMPOS_BASE[b.tipo],b,v=>editarBase(b,v),`<span class="small muted">As alterações também serão aplicadas em <b>${n}</b> registro(s) nos jobs${A.evs.length?` (${A.evs.length} job(s))`:''}.</span>`);break}
  case 'baseDel': {if(!BASE_OK)break;const b=S.base.get(id);if(!b)break;const A=afetados(b);const nP=A.pes.length;
    $('#modal').innerHTML=`<h2>Excluir “${esc(b.nome)}”?</h2>
     ${b.tipo==='cliente'?`<p>O cadastro sai da base de dados. Os ${A.evs.length} job(s) deste cliente continuam existindo com o nome do cliente; para apagar um job, use “Editar evento” dentro dele.</p>`
      :`<p>O cadastro sai da base de dados.</p>${nP||A.evs.length?`<label class="chk"><input type="checkbox" id="delJobs" checked><span>Remover também dos jobs: ${nP} cadastro(s) em Equipe & Fornecedores${A.evs.length?` e o contato de ${A.evs.length} job(s)`:''}. Tarefas, riscos e custos ligados a ele ficam sem responsável; os custos são mantidos com o nome do fornecedor.</span></label>`:''}`}
     <p class="small muted">Esta ação não pode ser desfeita.</p>
     <div class="row"><span class="spacer"></span><button class="btn" data-act="fechar">Cancelar</button><button class="btn pri" style="background:var(--crit);border-color:var(--crit)" data-act="baseDelOk" data-id="${esc(id)}">Excluir</button></div>`;$('#scrim').classList.add('on');break}
  case 'baseDelOk': {const b=S.base.get(id);const dj=!!$('#delJobs')?.checked;fechar();if(b)await excluirBase(b,dj);break}
  case 'baseSair': BASE_OK=false;render();break;
  case 'baseExport': exportarBase(el.dataset.v);break;
  case 'trocarSenha': if(!podeTrocarSenha())break;$('#modal').innerHTML=`<div class="row"><h2 style="flex:1">Alterar login e senha</h2><button class="btn ghost" data-act="fechar" aria-label="Fechar">✕</button></div>
    <form id="trocaSenha" class="form"><div class="fld full"><label for="ts_login">Login</label><input id="ts_login" value="${esc(CFG?.login||'')}" required></div><div class="fld"><label for="ts_nova">Nova senha</label><input id="ts_nova" type="password" autocomplete="new-password" required></div><div class="fld"><label for="ts_conf">Confirmar senha</label><input id="ts_conf" type="password" autocomplete="new-password" required></div>
    <div class="full row"><span id="ts_msg" class="small" style="color:var(--crit)"></span><span class="spacer"></span><button class="btn pri" type="submit">Salvar</button></div></form>`;$('#scrim').classList.add('on');break;
  case 'pf': UI.pf=el.dataset.v;render();break;
  case 'goCom': if(!verComercial())break;fechar();UI.view='comercial';UI.ev=null;UI.comOpp=null;location.hash='comercial';$('#drawer').classList.remove('on');$('#side').classList.remove('open');render();$('main').scrollTop=0;break;
  case 'comView': UI.comView=el.dataset.v;render();break;
  case 'novaOpp': novaOppCom();break;
  case 'novaOppPara': novaOppCom({responsavel:el.dataset.n});break;
  case 'verCarteira': UI.comF={...(UI.comF||{}),resp:el.dataset.n,minhas:false};UI.comView='lista';render();break;
  case 'migrarCarteiras': await migrarCarteiras();break;
  case 'moverCarteira': {const o=S.oportunidades.get(id),d=$('#selCarteira')?.value;if(!o||!d)break;if(!o._legado&&o._dono===d){toast('Já está nesta carteira.');break}if(await moverParaCarteira(o,d))toast(`Oportunidade transferida para ${nomeCarteira(d)}.`);break}
  case 'colarLead': modalColarLead();break;
  case 'colarLeadIA': await colarLeadIA(el);break;
  case 'importarLeads': modalImportLeads();break;
  case 'importarLeadsOk': await importarLeads(el);break;
  case 'confSim': case 'confNao': {const r=CONFRES;CONFRES=null;fechar();if(r)r(a==='confSim');break}
  case 'verOpp': if(!verComercial())break;fechar();$('#drawer').classList.remove('on');UI.view='comercial';UI.ev=null;UI.comOpp=id;location.hash='opp-'+id;render();$('main').scrollTop=0;break;
  case 'oppConcluir': {const o=S.oportunidades.get(id);if(o)modalAtividade(o,true);break}
  case 'oppAtv': {const o=S.oportunidades.get(id);if(o)modalAtividade(o,false);break}
  case 'oppProx': {const o=S.oportunidades.get(id);if(o)modalProximo(o);break}
  case 'comPer': UI.comPer=el.dataset.v;render();break;
  case 'comCfg': modalComCfg();break;
  case 'comCfgSalvar': if(souRafael())await salvarComCfg();break;
  case 'comCfgPadrao': ABERTAS.forEach(et=>{const t=document.querySelector(`[data-cad="${et}"]`);if(t)t.value=CAD_PADRAO[et].map(c=>c.join(' | ')).join('\n');const i=document.querySelector(`[data-esfr="${et}"]`);if(i)i.value=ESFRIAR_PADRAO[et]});break;
  case 'editOpp': {const o=S.oportunidades.get(id);if(!o)break;const fechada=!ABERTAS.includes(o.etapa);
    const F=F_OPP().map(f=>f.k==='etapa'&&fechada?{...f,o:[[o.etapa,ETAPA[o.etapa].nome],...f.o]}:fechada&&f.req&&/^proximo/.test(f.k)?{...f,req:false}:f);
    const extra=`${!fechada?`<button type="button" class="btn" style="color:var(--ok)" data-act="oppGanha" data-id="${o.id}">Marcar como ganha</button><button type="button" class="btn" style="color:var(--crit)" data-act="oppPerdida" data-id="${o.id}">Marcar como perdida</button>`:''}${o.jobId&&S.eventos.get(o.jobId)&&(!soComercial()||jobDoVendedor(S.eventos.get(o.jobId)))?`<button type="button" class="btn" data-act="abrir" data-id="${o.jobId}">Abrir job</button>`:!o.jobId&&o.etapa!=='perdida'?`<button type="button" class="btn" data-act="oppAbrirJob" data-id="${o.id}">Abrir job</button>`:''}${delBtn('oportunidades',o.id)}`;
    modal(`${o.empresa||''} · ${o.titulo||''}`,F,o,async v=>{const mudouProx=v.proximoPasso!==o.proximoPasso||v.proximoData!==o.proximoData;const nv=await save('oportunidades',{...o,...v,etapa:o.etapa,...(mudouProx?{proximoOrigem:'manual'}:{})},'');
      if(nv&&comPrivado()&&souRafael()&&norm(v.responsavel)!==norm(o.responsavel)){const d=donoPorNome(v.responsavel);if(d&&(d!==nv._dono||nv._legado)&&await moverParaCarteira(nv,d))toast(`Oportunidade transferida para a carteira de ${nomeCarteira(d)}.`)}if(nv&&v.etapa&&v.etapa!==o.etapa)await moverOpp(o.id,v.etapa)},extra);break}
  case 'oppGanha': fechar();await moverOpp(id,'ganha');break;
  case 'oppPerdida': {fechar();const o=S.oportunidades.get(id);if(o)modalPerda(o);break}
  case 'oppAbrirJob': {fechar();const o=S.oportunidades.get(id);if(o)abrirJobDaOpp(o,o.etapa==='ganha');break}
  case 'migrarOpps': if(souRafael())await migrarOpps();break;
  case 'cmpF': UI.cmp.f=el.dataset.v;render();break;
  case 'ajustarMapa': e.preventDefault();abrirMapa(null,'');break;
  case 'mpTestar': {const m=lerMapa();const r=extrairLinhas(UPL.sheets,m);$('#mpRes').innerHTML=r.linhas.length?`<b style="color:var(--ok)">${r.linhas.length} itens lidos</b> · total ${brl(r.total)} · ex.: ${esc(r.linhas.slice(0,3).map(l=>l.d+' '+brl(l.v)).join('; '))}`:'<b style="color:var(--crit)">Nenhum item lido com essas colunas.</b>';break}
  case 'mpOk': {const m=lerMapa();if(m.cfg.cNome<0||m.cfg.cTot<0){toast('Escolha a coluna do nome e a do valor.');break}const r=extrairLinhas(UPL.sheets,m);if(!r.linhas.length){$('#mpRes').innerHTML='<b style="color:var(--crit)">Nenhum item lido com essas colunas. Confira a linha do cabeçalho e a coluna do valor.</b>';break}$('#modal').style.width='';confirmarVersao(r,m);break}
  case 'cmpIA': cmpIA();break;
  case 'claim': {const n=el.dataset.n;$('#modal').innerHTML=`<h2>Você é ${esc(n)}?</h2><p>Seu nome fica vinculado ao seu login e não pode ser trocado depois. Só o dono do hub pode desfazer.</p><div class="row"><span class="spacer"></span><button class="btn" data-act="fechar">Cancelar</button><button class="btn pri" data-act="claimOk" data-n="${esc(n)}">Sim, sou eu</button></div>`;$('#scrim').classList.add('on');break}
  case 'claimNovo': {const n=($('#idNome')?.value||'').trim().replace(/\s+/g,' ');if(n.length<3){toast('Digite seu nome e sobrenome.');break}
    if(S.vinculos.get(ME)){fechar();toast('Sua conta já está vinculada.');break}if(nomesJaVinculados().has(norm(n))){toast('Esse nome já está ligado a outra conta. Fale com o administrador.');break}
    if(!nomesEquipe().some(x=>norm(x)===norm(n)))await save('base',{tipo:'equipe',nome:n,area:'',email:''});
    if(await save('vinculos',{id:ME,nome:n})){fechar();toast(`Pronto, ${n}.`);registrarCarteira._f=0;registrarCarteira();render()}break}
  case 'claimOk': {const n=el.dataset.n;fechar();if(S.vinculos.get(ME)){toast('Sua conta já está vinculada.');break}if(nomesJaVinculados().has(norm(n))){toast('Esse nome já foi vinculado a outra conta.');break}const ok=await save('vinculos',{id:ME,nome:n});if(ok){toast(`Pronto, ${n}. Suas pendências aparecem no sino.`);abrirNotif();registrarCarteira._f=0;registrarCarteira()}break}
  case 'unclaim': {const v=S.vinculos.get(id);$('#modal').innerHTML=`<h2>Desfazer vínculo de ${esc(v?.nome||'')}?</h2><p>A conta poderá escolher um nome de novo.</p><div class="row"><span class="spacer"></span><button class="btn" data-act="fechar">Cancelar</button><button class="btn pri" data-act="unclaimOk" data-id="${esc(id)}">Desfazer</button></div>`;$('#scrim').classList.add('on');break}
  case 'unclaimOk': fechar();await remove('vinculos',id);toast('Vínculo desfeito.');break;
  case 'fecharNotif': $('#drawer').classList.remove('on');break;
  case 'concluirMinha': {const t=S.tarefas.get(id);if(t){await save('tarefas',{...t,status:'Concluída'},`Tarefa concluída: ${t.titulo}`);abrirNotif()}break}
  case 'adiarMinha': {const t=S.tarefas.get(id);if(!t)break;const n=+el.dataset.d||1,novo=somaDias(isoHoje(),n);
    if(await save('tarefas',{...t,prazo:novo},`Prazo adiado para ${fd(novo)}: ${t.titulo}`))toast(`Novo prazo: ${fd(novo)}`);abrirNotif();break}
  case 'lerAviso': marcarAvisosLidos(String(el.dataset.av||'').split(',').filter(Boolean));break;
  case 'lerTodosAvisos': marcarTodosLidos();break;
  case 'tema': {const t=el.dataset.t;try{if(t==='auto')localStorage.removeItem('hub-tema');else localStorage.setItem('hub-tema',t)}catch(e){}
    if(t==='auto')delete document.documentElement.dataset.theme;else document.documentElement.dataset.theme=t;marcarTema();break}
  case 'equipeConf': await modalEquipe();break;
  case 'usrCongelar': if(ISOWNER)modalUsuario('congelar',id,el.dataset.n);break;
  case 'usrExcluir': if(ISOWNER)modalUsuario('excluir',id,el.dataset.n);break;
  case 'usrConfirmar': if(ISOWNER)await executarUsuario(el.dataset.a,id,el.dataset.n,el);break;
  case 'usrReativar': {if(!ISOWNER)break;el.disabled=true;try{await chamarFuncao('usuario',{acao:'reativar',legacy_id:id});toast(`${el.dataset.n}: acesso reativado.`,5000);await modalAcessos()}catch(e){toast('Não foi possível reativar: '+e.message,8000);el.disabled=false}break}
  case 'eqLigar': {el.disabled=true;if(await ligarEquipe(id,el.dataset.n))toast(`Login ligado a ${el.dataset.n} e travado.`);desenharEquipe();break}
  case 'eqLigarSel': {const nm=document.querySelector(`[data-eqsel="${id}"]`)?.value;if(!nm){toast('Escolha o nome na equipe.');break}el.disabled=true;if(await ligarEquipe(id,nm))toast(`Login ligado a ${nm} e travado.`);desenharEquipe();break}
  case 'eqTravar': {const c=analisarEquipe(EQ_PERFIS||[]).contas.find(c=>c.pf.legacy_id===id);if(!c)break;el.disabled=true;if(await ligarEquipe(id,c.nomeEq))toast(`${c.nomeEq}: travado.`);desenharEquipe();break}
  case 'eqTravarTodos': {el.disabled=true;const ps=analisarEquipe(EQ_PERFIS||[]).contas.filter(c=>c.status==='parcial');let k=0;for(const c of ps){if(await ligarEquipe(c.pf.legacy_id,c.nomeEq))k++}toast(`${k} login(s) travado(s).`);desenharEquipe();break}
  case 'resumoHist': await modalHistResumo();break;
  case 'versaoAtualizar': location.reload();break;
  case 'resumoTeste': {el.disabled=true;toast('Enviando o teste…',8000);try{const j=await chamarResumo('teste');toast(`Teste enviado para ${j.enviadoPara}. Confira a caixa de entrada (e o spam).`,8000)}catch(e){toast('Não foi possível enviar: '+e.message,9000)}finally{el.disabled=false}break}
  case 'resumoSimular': {el.disabled=true;try{const j=await chamarResumo('simular');const ps=(j.pessoas||[]).sort((a,b)=>(b.recebe-a.recebe)||String(a.nome).localeCompare(String(b.nome)));
      bkModal(`<div class="row"><h2 style="flex:1">Resumo de hoje: quem receberia</h2><button class="btn ghost" data-act="fechar" aria-label="Fechar">✕</button></div><p class="small muted">Simulação, nada foi enviado. Quem desligou o resumo não aparece. Quem está com 0 em tudo pode estar com o login solto da equipe: <button class="btn sm" data-act="equipeConf">Conferir ligações da equipe</button></p><table class="tbl"><thead><tr><th>Pessoa</th><th class="n">Atrasadas</th><th class="n">Hoje</th><th class="n">Novidades</th><th>Recebe?</th></tr></thead><tbody>${ps.map(p=>`<tr><td>${esc(p.nome||p.email)}<div class="small muted">${esc(p.email)}</div></td><td class="n">${p.atrasadas}</td><td class="n">${p.hoje}</td><td class="n">${p.novidades}</td><td>${p.recebe?'Sim':'<span class="muted">Não (nada pendente)</span>'}</td></tr>`).join('')||'<tr><td colspan="5" class="muted">Ninguém cadastrado.</td></tr>'}</tbody></table>`)}
    catch(e){toast('Não foi possível simular: '+e.message,9000)}finally{el.disabled=false}break}
  case 'abrirAviso': {marcarAvisosLidos(String(el.dataset.av||'').split(',').filter(Boolean));
    if(el.dataset.reg){const r=S.registros.get(el.dataset.reg);if(!r){toast('Este registro não existe mais.');break}
      $('#drawer').classList.remove('on');UI.ev=r.eventoId;UI.tab='registros';UI.fReg='todos';location.hash='ev-'+r.eventoId;render();
      setTimeout(()=>{const c=document.querySelector(`.rec[data-rid="${CSS.escape(r.id)}"]`);if(c){c.scrollIntoView({behavior:'smooth',block:'center'});c.classList.add('destaque');setTimeout(()=>c.classList.remove('destaque'),2600)}},60);break}
    const t=S.tarefas.get(id);if(!t){toast('Esta tarefa não existe mais.');break}
    $('#drawer').classList.remove('on');UI.ev=t.eventoId;UI.tab='tarefas';location.hash='ev-'+t.eventoId;render();setTimeout(()=>{const c=document.querySelector(`.tcard[data-id="${id}"]`);c?.click()},50);break}
  case 'irNotif': {const alvo=document.getElementById(el.dataset.alvo);if(alvo)alvo.scrollIntoView({behavior:'smooth',block:'start'});break}
  case 'abrirTarefa': {const t=S.tarefas.get(id);if(!t)break;$('#drawer').classList.remove('on');UI.ev=t.eventoId;UI.tab='tarefas';location.hash='ev-'+t.eventoId;render();setTimeout(()=>{const c=document.querySelector(`.tcard[data-id="${id}"]`);c?.click()},50);break}
  case 'abrirCusto': {const x=S.orcamento.get(id);if(!x)break;$('#drawer').classList.remove('on');UI.ev=x.eventoId;UI.tab='financeiro';location.hash='ev-'+x.eventoId;render();break}
  case 'abrirRisco': {const k=S.riscos.get(id);if(!k)break;$('#drawer').classList.remove('on');UI.ev=k.eventoId;UI.tab='riscos';location.hash='ev-'+k.eventoId;render();break}
  }
});

async function copiar(t){try{await navigator.clipboard.writeText(t);toast('Copiado para a área de transferência.')}catch(e){$('#modal').innerHTML=`<div class="row"><h2>Copie o texto</h2><span class="spacer"></span><button class="btn ghost" data-act="fechar">✕</button></div><p class="small muted">O navegador não deixou copiar sozinho. Selecione o texto abaixo (Ctrl+A) e copie (Ctrl+C).</p><div class="fld"><textarea id="txtCopia" style="min-height:300px" readonly>${esc(t)}</textarea></div>`;$('#scrim').classList.add('on');try{$('#txtCopia').select()}catch(_){}}}
function statusReport(E){const g=analisar(E),T=list('tarefas',E.id),ab=T.filter(t=>t.status!=='Concluída');
  const prox=ab.filter(t=>t.prazo).sort((a,b)=>a.prazo.localeCompare(b.prazo)).slice(0,6);
  const dec=list('riscos',E.id).filter(k=>k.tipo==='Decisão').slice(-5);
  return `STATUS — ${E.nome} (${E.cliente})\nData do evento: ${fd(E.data)} · Fase: ${FASES[FI(E.fase)].nome} · Saúde: ${saude(g)}/100\nLíder: ${pnome(E.responsavelId)||'—'} · Backup: ${pnome(E.backupId)||'—'}\n\nProgresso: ${T.length-ab.length}/${T.length} tarefas concluídas\n\nPróximas entregas:\n${prox.map(t=>`• ${fd(t.prazo)} — ${t.titulo} (${pnome(t.responsavelId)||'sem dono'})`).join('\n')||'• —'}\n\nPontos de atenção:\n${g.filter(x=>x.sev!=='medio').slice(0,8).map(x=>`• ${x.msg}`).join('\n')||'• Nenhum'}\n\nDecisões recentes:\n${dec.map(d=>`• ${d.descricao}`).join('\n')||'• —'}`}

async function salvarCliente(v){
  const E=ev(); if(!E)return; const {cliente,...dados}=v; const nome=String(cliente||'').trim();
  const faltam=[...(nome?[]:['Nome do cliente']),...CLI.filter(f=>f.req&&!String(dados[f.k]||'').trim()).map(f=>f.l)];
  if(dados.contatoEmail&&!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(dados.contatoEmail.trim())){toast('E-mail do cliente inválido.');return}
  let pid=E.clientePessoaId&&S.pessoas.get(E.clientePessoaId)?E.clientePessoaId:'';
  if(dados.contatoNome){const base=pid?S.pessoas.get(pid):{};const o=await save('pessoas',{...base,id:pid||undefined,nome:dados.contatoNome.trim(),tipo:'Cliente',papel:dados.contatoCargo||'',email:dados.contatoEmail||'',telefone:dados.contatoTel||'',eventoId:E.id});if(o)pid=o.id}
  const ok=await save('eventos',{...ev(),cliente:nome,clienteDados:dados,clientePessoaId:pid},'Dados do cliente atualizados',{patch:{cliente:nome,clienteDados:dados,clientePessoaId:pid||''}});
  if(ok){[...DIRTY].filter(id=>id.startsWith('cl_')).forEach(id=>DIRTY.delete(id));render()}
  if(ok)toast(faltam.length?`Salvo. Ainda faltam: ${faltam.join(', ')}.`:'Dados do cliente salvos.');
}

/* ============ PLANILHA DO CLIENTE (montada no hub) ============ */
// Mesma estrutura e lógica da planilha gerada pela calculadora "Quanto Custa Meu Evento"
const PCATS=[['esp','Espaço e locação'],['ceno','Cenografia'],['tec','Técnica e equipamentos'],['ab','Alimentos e bebidas'],['ops','Operação e serviços'],['obr','Serviços obrigatórios e documentação'],['cont','Conteúdo audiovisual'],['atr','Atrações / Ativações'],['cred','Credenciamento e ativações'],['brin','Produção'],['log','Logística de convidados'],['eq','Equipe para execução'],['plan','Planejamento e criação'],['extra','Extra']];
const PCAT=Object.fromEntries(PCATS);
const TIPOS_UN=['unid','diária','verba','projeto','m²','pessoa','refeição','cachê','vídeo','slide','kVA','ponto','ambiente','estande','ativação','trecho','apólice','mês','hora'];
const r2=v=>Math.round((+v||0)*100)/100;
const brl2=v=>(+v||0).toLocaleString('pt-BR',{style:'currency',currency:'BRL',minimumFractionDigits:2,maximumFractionDigits:2});
const fmtNumPl=(k,v)=>v===''||v==null||isNaN(+v)?'':(+v).toLocaleString('pt-BR',k==='u'?{minimumFractionDigits:2,maximumFractionDigits:2}:{maximumFractionDigits:2});
const lerNumPl=v=>{v=String(v||'').trim();if(!v)return '';const n=numBR(v.replace(/^R\$\s*/i,''));return n===null?NaN:n};
const cfDe=it=>it.cf==='S'||it.cf==='N'?it.cf:(it.c!=='plan'&&it.nota==='NF'?'S':'N'); // itens antigos seguem a regra anterior
function calcItem(it,tx){
  const inc=it.inc!=='OPCIONAL', sub=inc?r2((+it.q||0)*(+it.p||0)*(+it.u||0)):0;
  const fee=it.c==='eq'||it.c==='plan'?0:r2(sub*tx.fee), fin=cfDe(it)==='S'?r2(sub*tx.fin):0;
  const tax=r2(it.nota==='NF'?(sub+fee+fin)*tx.tax/(1-tx.tax):(fee+fin)*tx.tax/(1-tx.tax));
  return {sub,fee,fin,tax,tot:r2(sub+fee+fin+tax),inc};
}
const PLCOLS=[['nota','NOTA',70],['cf','C. FIN.',62],['num','Nº',44],['n','DESCRIÇÃO',220],['d','DETALHAMENTO',260],['q','QTD.',80],['t','TIPO',96],['p','PER.',64],['u','VALOR UNIT.',130],['inc','ITEM',118],['sub','SUBTOTAL',124],['fee','HONORÁRIOS',116],['fin','CUSTO FIN.',108],['tax','IMPOSTOS',116],['tot','TOTAL GERAL',132]];
const PLVAL=['sub','fee','fin','tax','tot'], PLFIXAS=['n','tot'];
const PLPRESET=[['todas','Todas as colunas',[]],['valores','Foco em valores',['cf','d','q','t','p','inc']],['totais','Só descrição e totais',['nota','cf','d','q','t','p','u','inc','fee','fin','tax']]];
let PLHID=new Set(); try{PLHID=new Set(JSON.parse(localStorage.getItem('hub.plcols')||'[]').filter(k=>!PLFIXAS.includes(k)))}catch(e){}
function plColsSalvar(){try{localStorage.setItem('hub.plcols',JSON.stringify([...PLHID]))}catch(e){}}
function plOrdemCats(pl){const usados=new Set((pl.itens||[]).map(i=>i.c));const ord=(pl.catOrdem||[]).filter((k,i,a)=>PCAT[k]&&usados.has(k)&&a.indexOf(k)===i);PCATS.forEach(([k])=>{if(usados.has(k)&&!ord.includes(k))ord.push(k)});return ord}
function plMoverCat(pl,ck,alvo,depois){const o=plOrdemCats(pl).filter(k=>k!==ck);let i=o.indexOf(alvo);if(i<0)return false;o.splice(depois?i+1:i,0,ck);pl.catOrdem=o;return true}
function calcPlan(pl){
  const tx={fee:(+pl.taxas?.fee||0)/100,fin:(+pl.taxas?.fin||0)/100,tax:Math.min(.95,(+pl.taxas?.tax||0)/100)};
  const cats=[];let n=0;
  plOrdemCats(pl).forEach(ck=>{const cn=PCAT[ck];const its=(pl.itens||[]).filter(i=>i.c===ck);if(!its.length)return;n++;
    const rows=its.map((it,ii)=>({it,num:`${n}.${ii+1}`,...calcItem(it,tx)}));
    const sm=k=>rows.reduce((t,r)=>t+r[k],0);
    cats.push({ck,cn,num:String(n),rows,sub:sm('sub'),fee:sm('fee'),fin:sm('fin'),tax:sm('tax'),tot:sm('tot')})});
  const S2=k=>cats.reduce((t,c)=>t+c[k],0); const all=cats.flatMap(c=>c.rows);
  return {tx,cats,sub:S2('sub'),fee:S2('fee'),fin:S2('fin'),tax:S2('tax'),tot:S2('tot'),nf:all.filter(r=>r.it.nota==='NF').reduce((t,r)=>t+r.tot,0),nd:all.filter(r=>r.it.nota!=='NF').reduce((t,r)=>t+r.tot,0),itens:all.length};
}
function cabPadrao(ev){const b=ev.briefing||{},d=diasAte(ev.data);
  return {emissor:'BFrees',cliente:(ev.clienteDados||{}).razaoSocial||ev.cliente||'',evento:ev.nome||'',proposta:ev.proposta||'',dataEvento:ev.data?fd(ev.data):'',prazo:d===null?'':d>180?'Mais de 6 meses':d>90?'De 3 a 6 meses':d>30?'De 1 a 3 meses':'Menos de 1 mês',local:ev.local||'',diasEvento:'',montagem:'',desmontagem:'',publico:b.pax||'',area:'',padrao:''}}
const CAB=[['emissor','Empresa emissora'],['cliente','Cliente'],['evento','Evento'],['proposta','Proposta Nº'],['dataEvento','Data do evento'],['prazo','Prazo até o evento'],['local','Local'],['diasEvento','Dias de evento'],['montagem','Dias de montagem'],['desmontagem','Dias de desmontagem'],['publico','Público estimado'],['area','Área da estrutura'],['padrao','Padrão de entrega']];
/* ============ PROPOSTA EM PDF (BFrees) a partir da planilha do HUB ============ */
const PROP_PADRAO={
  empresa:'BFREES CRIACAO E EXECUCAO LTDA',cnpj:'58.257.464/0001-68',site:'www.bfrees.com.br',endereco:'',email:'',telefone:'',
  validadeDias:15,
  apresentacao:'Agradecemos a oportunidade de apresentar esta proposta. A seguir estão os itens, quantidades e valores para a realização do evento, de acordo com o briefing recebido. Estamos à disposição para ajustar o que for necessário.',
  pagamento:'50% na aprovação da proposta e 50% até 5 (cinco) dias antes da data do evento.\nPagamento por transferência bancária, PIX ou boleto, mediante emissão de nota fiscal e/ou nota de débito.',
  observacoes:'Valores em reais (R$). O total geral já inclui honorários, custo financeiro e impostos, conforme o resumo.\nItens marcados como NF são faturados por nota fiscal de serviço; itens ND, por nota de débito (reembolso de despesas).\nItens opcionais não estão somados ao total e podem ser incluídos mediante aprovação.\nAlterações de escopo, quantidades, datas ou local após a aprovação podem alterar os valores.\nNão estão inclusos, salvo quando descritos nesta proposta: taxas do local, ECAD, alvarás e licenças, energia elétrica e gerador.\nA reserva de fornecedores e datas é confirmada somente após o aceite e o pagamento da primeira parcela.\nEm caso de cancelamento, os custos já assumidos com fornecedores serão cobrados conforme o contrato.'};
async function lerPropCfg(){let c={};if(DB){try{const d=await DB.collection('config').doc('proposta').get();if(d.exists)c=d.data()||{}}catch(e){}}return {...PROP_PADRAO,...c}}
async function modalPropCfg(){
  if(!ISOWNER)return;const c=await lerPropCfg();
  modal('Padrões da proposta (BFrees)',[
    {k:'_a',t:'sep',l:'Rodapé e dados da empresa',larga:true},
    {k:'empresa',l:'Razão social',w2:true},{k:'cnpj',l:'CNPJ'},{k:'site',l:'Site'},
    {k:'endereco',l:'Endereço (opcional)',w2:true},{k:'email',l:'E-mail comercial (opcional)',t:'email'},{k:'telefone',l:'Telefone (opcional)'},
    {k:'_b',t:'sep',l:'Textos padrão'},
    {k:'validadeDias',l:'Validade da proposta (dias)',t:'number'},
    {k:'apresentacao',l:'Apresentação (abre a proposta)',t:'textarea'},
    {k:'pagamento',l:'Condições de pagamento padrão (ponto de partida; cada proposta pode ajustar as suas)',t:'textarea'},
    {k:'observacoes',l:'Observações gerais (uma por linha)',t:'textarea'}],c,async v=>{
      const nv={...c,...v,validadeDias:Math.max(1,parseInt(v.validadeDias,10)||15),atualizadoEm:Date.now()};
      try{await DB.collection('config').doc('proposta').set(nv);toast('Padrões da proposta salvos.')}catch(e){toast('Não foi possível salvar. Só o administrador pode alterar.');return false}});
}
async function escolherPDF(pl){
  const cfg=await lerPropCfg(),pag=pl.pagamento!=null&&String(pl.pagamento).trim()?pl.pagamento:cfg.pagamento;
  bkModal(`<h2>Proposta em PDF</h2><p class="small muted" style="margin-top:0">Gerada a partir da planilha <b>${esc(pl.nome||'sem nome')}</b>. Custo interno e margem nunca aparecem.</p>
   <label class="row" style="gap:8px;margin:10px 0"><input type="checkbox" id="ppEnc" checked> Mostrar honorários, custo financeiro e impostos separados no resumo</label>
   <label class="row" style="gap:8px;margin:10px 0"><input type="checkbox" id="ppOpc" checked> Listar os itens opcionais (sem somar ao total)</label>
   <label class="row" style="gap:8px;margin:10px 0"><input type="checkbox" id="ppDet" checked> Mostrar o detalhamento de cada item</label>
   <label for="ppPag" style="display:block;font-weight:600;margin:14px 0 4px">Condições de pagamento desta proposta <span class="small muted" style="font-weight:400">(uma por linha; fica salva nesta planilha)</span></label>
   <textarea id="ppPag" style="width:100%;min-height:90px">${esc(pag||'')}</textarea>
   <div class="small muted" style="margin-top:4px">${pl.pagamento!=null&&String(pl.pagamento).trim()?'Texto já ajustado para esta planilha.':'Começa com o texto padrão. Ajuste o prazo e a forma combinados com este cliente.'}</div>
   <div class="row" style="margin-top:14px"><span class="spacer"></span><button class="btn" data-act="fechar">Cancelar</button><button class="btn" data-act="planPDFgerar" data-id="${esc(pl.id)}">📄 Gerar PDF</button>${READONLY?'':`<button class="btn pri" data-act="planLinkGerar" data-id="${esc(pl.id)}" title="Congela esta proposta e gera um link para o cliente ver e aceitar">🔗 Gerar link para aceite</button>`}</div>`);
}
const DATAURL={};
async function comoDataUrl(cam){if(DATAURL[cam])return DATAURL[cam];try{const r=await fetch(cam);if(!r.ok)throw 0;const b=await r.blob();
  DATAURL[cam]=await new Promise(ok=>{const f=new FileReader();f.onload=()=>ok(f.result);f.readAsDataURL(b)})}catch(e){DATAURL[cam]=new URL(cam,location.href).href}return DATAURL[cam]}
/* dados da proposta: a mesma estrutura vai para o PDF e, congelada, para o link de aceite do cliente */
function montarProposta(pl,op,cfg){
  const ev=S.eventos.get(pl.eventoId)||{},C=calcPlan(pl),cab={...cabPadrao(ev),...(pl.cab||{})},cd=ev.clienteDados||{};
  const linhasTxt=t=>String(t||'').split('\n').map(x=>x.trim()).filter(Boolean);
  const hoje=new Date(),val=new Date(hoje.getTime()+(+cfg.validadeDias||15)*864e5),iso=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
  const itens=[];let opcTot=0;
  C.cats.forEach(cg=>{const rows=cg.rows.filter(r=>r.inc||op.opc);if(!rows.length)return;const soOpc=rows.every(r=>!r.inc);
    itens.push({k:'c',num:cg.num,nome:cg.cn,valor:soOpc?null:(op.enc?cg.sub:cg.tot)});
    rows.forEach(r=>{const it=r.it,opc=!r.inc,v=opc?r2((+it.q||0)*(+it.p||0)*(+it.u||0)):(op.enc?r.sub:r.tot);if(opc)opcTot+=v;
      itens.push({k:'i',num:r.num,n:it.n||'',d:op.det?(it.d||''):'',nota:it.nota||'',q:+it.q||0,t:it.t||'',p:+it.p||0,u:+it.u||0,valor:v,opc})})});
  return {numero:cab.proposta||ev.proposta||'',emitidaEm:Date.now(),validaAte:iso(val),validadeDias:+cfg.validadeDias||15,
    empresa:{nome:cfg.empresa||'',cnpj:cfg.cnpj||'',site:cfg.site||'',endereco:cfg.endereco||'',email:cfg.email||'',telefone:cfg.telefone||''},
    cliente:{razao:cd.razaoSocial||cab.cliente||ev.cliente||'',contato:cd.contatoNome||'',cargo:cd.contatoCargo||'',email:cd.contatoEmail||''},
    evento:{nome:cab.evento||ev.nome||'',data:cab.dataEvento||'',local:cab.local||'',publico:String(cab.publico||'')},
    apresentacao:cfg.apresentacao||'',op:{enc:!!op.enc,det:!!op.det,opc:!!op.opc},itens,
    resumo:{sub:C.sub,fee:C.fee,fin:C.fin,tax:C.tax,feePct:+pl.taxas?.fee||0,finPct:+pl.taxas?.fin||0,tot:C.tot,nf:C.nf,nd:C.nd,opcTot},
    pagamento:linhasTxt(op.pagamento??cfg.pagamento),observacoes:linhasTxt(cfg.observacoes)}}
async function htmlProposta(D,extra){
  const R=v=>'R$ '+(+v||0).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2}),qf=v=>(+v||0).toLocaleString('pt-BR',{maximumFractionDigits:2});
  const dt=x=>{if(typeof x==='number')return new Date(x).toLocaleDateString('pt-BR');const [y,m,d]=String(x).split('-');return `${d}/${m}/${y}`};
  const F={};for(const f of ['bricolage-latin.woff2','plex-sans-400.woff2','plex-sans-500.woff2','plex-sans-600.woff2'])F[f]=await comoDataUrl('/fonts/'+f);
  const logo=await comoDataUrl('/marca/bfrees-logo.png'),fonte=p=>F[p],r=D.resumo,op=D.op;
  const linhas=D.itens.map(x=>x.k==='c'?`<tr class="cat"><td>${esc(x.num)}</td><td colspan="4">${esc(x.nome)}</td><td class="r">${x.valor==null?'<small>opcional</small>':R(x.valor)}</td></tr>`
    :x.opc?`<tr class="opc"><td>${esc(x.num)}</td><td><b>${esc(x.n)}</b> <span class="tag">Opcional</span>${x.d?`<div class="det">${esc(x.d)}</div>`:''}</td><td class="r">${qf(x.q)}${x.t?` <small>${esc(x.t)}</small>`:''}</td><td class="r">${qf(x.p)}</td><td class="r">${R(x.u)}</td><td class="r"><small>não somado</small><br>${R(x.valor)}</td></tr>`
    :`<tr><td>${esc(x.num)}</td><td><b>${esc(x.n)}</b>${x.nota?` <span class="tag">${esc(x.nota)}</span>`:''}${x.d?`<div class="det">${esc(x.d)}</div>`:''}</td><td class="r">${qf(x.q)}${x.t?` <small>${esc(x.t)}</small>`:''}</td><td class="r">${qf(x.p)}</td><td class="r">${R(x.u)}</td><td class="r">${R(x.valor)}</td></tr>`).join('');
  const res=op.enc?`<tr><td>Subtotal dos itens</td><td class="r">${R(r.sub)}</td></tr>${r.fee?`<tr><td>Honorários${r.feePct?` (${qf(r.feePct)}%)`:''}</td><td class="r">${R(r.fee)}</td></tr>`:''}${r.fin?`<tr><td>Custo financeiro${r.finPct?` (${qf(r.finPct)}%)`:''}</td><td class="r">${R(r.fin)}</td></tr>`:''}${r.tax?`<tr><td>Impostos</td><td class="r">${R(r.tax)}</td></tr>`:''}`:'';
  const c=D.cliente,e=D.evento,emp=D.empresa;
  const info=[['Cliente',c.razao],['Contato',[c.contato,c.cargo].filter(Boolean).join(' · ')],['E-mail',c.email],['Evento',e.nome],['Data do evento',e.data],['Local',e.local],['Público estimado',e.publico]].filter(([,v])=>v);
  const rod=[emp.nome,emp.cnpj&&('CNPJ '+emp.cnpj),emp.endereco,emp.telefone,emp.email,emp.site].filter(Boolean).map(esc).join('  ·  ');
  return `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><title>Proposta ${esc(D.numero)}${D.versao?' v'+D.versao:''} · ${esc(e.nome)} · BFrees</title><style>
@font-face{font-family:"Bricolage Grotesque";font-weight:200 800;src:url(${fonte('bricolage-latin.woff2')}) format("woff2")}
@font-face{font-family:"IBM Plex Sans";font-weight:400;src:url(${fonte('plex-sans-400.woff2')}) format("woff2")}
@font-face{font-family:"IBM Plex Sans";font-weight:500;src:url(${fonte('plex-sans-500.woff2')}) format("woff2")}
@font-face{font-family:"IBM Plex Sans";font-weight:600;src:url(${fonte('plex-sans-600.woff2')}) format("woff2")}
@page{size:A4;margin:14mm 14mm 20mm}
*{box-sizing:border-box}body{margin:0;font:400 10pt/1.45 "IBM Plex Sans",system-ui,sans-serif;color:#24204E;-webkit-print-color-adjust:exact;print-color-adjust:exact;background:#f1f1f5}
.pg{max-width:210mm;margin:0 auto;background:#fff;padding:0 0 10mm}
.cab{background:#24204E;color:#fff;display:flex;align-items:center;justify-content:space-between;padding:9mm 10mm;border-bottom:4px solid #E8810A}
.cab img{height:22mm}.cab .t{text-align:right}.cab .t h1{font:700 17pt/1.1 "Bricolage Grotesque",sans-serif;margin:0 0 2mm;letter-spacing:.02em}
.cab .t div{font-size:9pt;opacity:.85}
.cnt{padding:7mm 10mm 0}
.info{display:grid;grid-template-columns:repeat(3,1fr);gap:3mm 6mm;border:1px solid #e3e2ee;border-radius:3mm;padding:4mm 5mm;margin-bottom:6mm}
.info div small{display:block;font-size:7.5pt;text-transform:uppercase;letter-spacing:.06em;color:#77787B}.info div b{font-weight:500}
h2{font:700 12pt "Bricolage Grotesque",sans-serif;margin:7mm 0 3mm;color:#24204E;display:flex;align-items:center;gap:3mm}
h2:before{content:"";width:4mm;height:4mm;background:#E8810A;border-radius:1mm}
p{margin:0 0 3mm}
table{width:100%;border-collapse:collapse;font-size:9pt}
th{font-size:7.5pt;text-transform:uppercase;letter-spacing:.05em;color:#77787B;text-align:left;border-bottom:1.5px solid #24204E;padding:2mm 1.5mm;font-weight:600}
td{padding:2mm 1.5mm;border-bottom:1px solid #ececf3;vertical-align:top}
.r{text-align:right;white-space:nowrap}
tr.cat td{background:#f3f2f9;font-weight:600;border-bottom:none}
tr.opc td{color:#77787B;font-style:italic}
.det{color:#55566a;font-size:8.3pt;margin-top:.8mm;white-space:pre-line}
small{font-size:7.5pt;color:#77787B}
.tag{display:inline-block;font:600 6.8pt/1 "IBM Plex Sans";letter-spacing:.04em;color:#E8810A;border:1px solid #E8810A;border-radius:1mm;padding:.6mm 1.2mm;margin-left:1mm;vertical-align:1px;font-style:normal}
.res{width:92mm;margin:5mm 0 0 auto}.res td{font-size:9.5pt}
.tot{background:#24204E;color:#fff;border-radius:2mm;display:flex;justify-content:space-between;align-items:center;padding:4mm 5mm;margin:2mm 0 0 auto;width:92mm}
.tot span{font-size:8pt;text-transform:uppercase;letter-spacing:.08em;opacity:.85}.tot b{font:700 15pt "Bricolage Grotesque",sans-serif}
.mini{font-size:8pt;color:#77787B;text-align:right;margin-top:2mm}
ul{margin:0;padding-left:5mm}li{margin:0 0 1.5mm}
.ass{display:grid;grid-template-columns:1fr 1fr;gap:12mm;margin-top:16mm}.ass div{border-top:1px solid #24204E;padding-top:2mm;font-size:8.5pt;color:#55566a}
.pgw{width:100%;border-collapse:collapse}.pgw>tbody>tr>td,.pgw>tfoot>tr>td{padding:0;border:0}
.rod{text-align:center;font-size:7.5pt;color:#77787B;border-top:1px solid #e3e2ee;padding:2mm 10mm 0;margin-top:6mm}
.barra{position:sticky;top:0;background:#24204E;color:#fff;padding:10px 16px;display:flex;gap:10px;align-items:center;justify-content:center;font:500 13px "IBM Plex Sans",sans-serif;z-index:5}
.barra button{font:600 13px "IBM Plex Sans";background:#E8810A;color:#fff;border:0;border-radius:8px;padding:8px 16px;cursor:pointer}
@media print{.barra{display:none}body{background:#fff}.pg{max-width:none;padding:0}}
tr,.info,.tot,.res{break-inside:avoid}h2{break-after:avoid}
.aceite{border:1.5px solid #1F9254;background:#EAF7EF;border-radius:3mm;padding:4mm 5mm;margin-top:6mm;break-inside:avoid}.aceite b{color:#1F9254}
</style></head><body>
<div class="barra">Confira a proposta e clique em <b>Salvar em PDF</b> (no destino da impressão, escolha "Salvar como PDF").<button onclick="print()">Salvar em PDF</button></div>
<div class="pg"><table class="pgw"><tfoot><tr><td><div class="rod">${rod}</div></td></tr></tfoot><tbody><tr><td><div class="cab"><img src="${logo}" alt="BFrees"><div class="t"><h1>${extra&&extra.aceite?'COMPROVANTE DE ACEITE':'PROPOSTA COMERCIAL'}</h1>${D.numero?`<div>Nº <b>${esc(D.numero)}</b>${D.versao?` · versão ${esc(D.versao)}`:''}</div>`:''}<div>Emitida em ${dt(D.emitidaEm)} · válida até ${dt(D.validaAte)}</div></div></div>
<div class="cnt">
${extra&&extra.aceite?`<div class="aceite"><b>✓ Proposta aceita eletronicamente</b><br>Por ${esc(extra.aceite.nome)} (${esc(extra.aceite.cargo)}, ${esc(extra.aceite.email)}${extra.aceite.cpf?`, CPF ${esc(extra.aceite.cpf)}`:''}) em ${new Date(extra.aceite.em).toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo'})} (horário de Brasília).<br><small>Código de verificação ${esc(extra.aceite.codigo)} · IP ${esc(extra.aceite.ip||'')} · impressão digital (SHA-256) ${esc(extra.aceite.hash||'')}</small></div>`:''}
<div class="info">${info.map(([k,v])=>`<div><small>${k}</small><b>${esc(v)}</b></div>`).join('')}</div>
${D.apresentacao?`<p>${esc(D.apresentacao)}</p>`:''}
<h2>Itens da proposta</h2>
<table><thead><tr><th style="width:9mm">Nº</th><th>Descrição</th><th class="r">Qtd.</th><th class="r">Per.</th><th class="r">Valor unit.</th><th class="r">${op.enc?'Subtotal':'Total'}</th></tr></thead><tbody>${linhas}</tbody></table>
${op.enc?`<table class="res"><tbody>${res}</tbody></table>`:''}
<div class="tot"><span>Total geral</span><b>${R(r.tot)}</b></div>
${r.nf&&r.nd?`<p class="mini">Faturamento: ${R(r.nf)} por nota fiscal (NF) e ${R(r.nd)} por nota de débito (ND).</p>`:''}${r.opcTot?`<p class="mini">Itens opcionais listados (não somados): ${R(r.opcTot)}.</p>`:''}
${D.pagamento.length?`<h2>Condições de pagamento</h2><ul>${D.pagamento.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`:''}
<h2>Validade</h2><p>Esta proposta é válida por ${D.validadeDias} dias, até ${dt(D.validaAte)}.</p>
${D.observacoes.length?`<h2>Observações</h2><ul>${D.observacoes.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`:''}
${extra&&extra.aceite?'':`<div style="break-inside:avoid"><h2>De acordo</h2><p class="mini" style="text-align:left">Ao assinar, o cliente aprova os itens, valores e condições desta proposta.</p>
<div class="ass"><div>${esc(emp.nome)}</div><div>${esc(c.razao||'Cliente')}<br>Nome, cargo e data</div></div></div>`}
</div></td></tr></tbody></table></div></body></html>`}
function escreverAba(w,html){if(!w){toast('O navegador bloqueou a nova aba. Permita pop-ups para o HUB e tente de novo.',8000);return}w.document.open();w.document.write(html);w.document.close()}
async function gerarPropostaPDF(pl,op,w){const cfg=await lerPropCfg();escreverAba(w,await htmlProposta(montarProposta(pl,op,cfg)))}
/* ===== link de aceite: proposta congelada + página do cliente (proposta.html) ===== */
const LINK_ST={enviada:['Aguardando aceite','warn'],ajuste:['Ajuste pedido','warn'],aceita:['Aceita','ok'],substituida:['Substituída','']};
function urlProposta(p,previa){return `${location.origin}/proposta?c=${encodeURIComponent(p.id)}${previa?'&previa=1':''}`}
function vencidaProp(p){return !!p.validaAte&&isoHoje()>p.validaAte}
function stProp(p){if(S.aceites.get(p.id))return LINK_ST.aceita;if(p.status==='substituida')return LINK_ST.substituida;if(vencidaProp(p))return ['Vencida','crit'];return LINK_ST[p.status]||LINK_ST.enviada}
function propostaAtiva(plId){return list('propostas').filter(p=>p.planilhaId===plId&&p.status!=='substituida').sort((a,b)=>(b.versao||0)-(a.versao||0))[0]||null}
function tokenAleatorio(){const b=new Uint8Array(18);crypto.getRandomValues(b);return btoa(String.fromCharCode(...b)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')}
async function gerarLink(pl,op){
  const ev=S.eventos.get(pl.eventoId);if(!ev)return;const cfg=await lerPropCfg(),D=montarProposta(pl,op,cfg);
  if(!D.itens.length){toast('A planilha está vazia: inclua itens antes de enviar.');fechar();return}
  const ant=list('propostas',ev.id),versao=Math.max(0,...ant.map(p=>+p.versao||0))+1;
  let email='';try{const {data}=await window.HUB_SB.auth.getSession();email=data?.session?.user?.email||''}catch(e){}
  const p={...D,id:tokenAleatorio(),eventoId:ev.id,planilhaId:pl.id,planilhaNome:pl.nome||'',versao,status:'enviada',visitas:0,ajustes:[],enviadoPor:{id:ME||'',nome:meuNome()||'',email}};
  const nv=await save('propostas',p,`Proposta ${D.numero||''} versão ${versao} enviada para aceite (${pl.nome||'planilha'})`);
  if(!nv){toast('Não foi possível gerar o link.');return}
  for(const a of ant)if(a.status!=='substituida'&&!S.aceites.get(a.id))await save('propostas',{...a,status:'substituida',substituidaPor:p.id},null);
  modalLink(S.propostas.get(p.id)||p);
}
function modalLink(p){
  const ev=S.eventos.get(p.eventoId)||{},url=urlProposta(p),R=v=>brl(+v||0),[st,cor]=stProp(p);
  const nomeCli=(p.cliente&&p.cliente.contato||'').split(' ')[0];
  const msg=`Olá${nomeCli?', '+nomeCli:''}! Segue a proposta ${p.numero||''} para ${p.evento&&p.evento.nome||ev.nome||'o evento'}. Você pode conferir os itens e aceitar pelo link: ${url}\nSe precisar de algum ajuste, é só pedir por lá mesmo. Obrigado!`;
  const vers=list('propostas',p.eventoId).sort((a,b)=>(b.versao||0)-(a.versao||0));
  const fdh=ts=>ts?new Date(ts).toLocaleString('pt-BR',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'}):'—';
  bkModal(`<h2>Enviar proposta para aceite</h2>
   <div class="card" style="background:var(--accent-soft);margin:6px 0 12px"><div class="row" style="flex-wrap:wrap;gap:18px"><div><div class="small muted">Proposta</div><b>${esc(p.numero||'sem nº')} · versão ${p.versao}</b></div><div><div class="small muted">Planilha</div><b>${esc(p.planilhaNome||'')}</b></div><div><div class="small muted">Total geral</div><b>${R(p.resumo&&p.resumo.tot)}</b></div><div><div class="small muted">Válida até</div><b>${fd(p.validaAte)}</b></div><div><div class="small muted">Situação</div><span class="pill ${cor}">${st}</span></div></div></div>
   ${p.status==='substituida'?`<p class="small" style="color:var(--crit)">Esta versão foi substituída. O link dela avisa o cliente que existe uma versão mais nova.</p>`:`<p class="small muted" style="margin:0 0 8px">O link mostra uma cópia congelada desta proposta. Se a planilha mudar, gere uma nova versão: o link anterior passa a avisar que foi substituído.</p>`}
   <label style="font-weight:600" for="lkUrl">Link para o cliente</label>
   <div class="cnpjrow" style="margin:4px 0 12px"><input id="lkUrl" readonly value="${esc(url)}"><button class="btn pri" data-act="copiar" data-de="#lkUrl">Copiar link</button></div>
   <label style="font-weight:600" for="lkMsg">Mensagem pronta (e-mail ou WhatsApp)</label>
   <textarea id="lkMsg" style="width:100%;min-height:96px;margin-top:4px">${esc(msg)}</textarea>
   <div class="row" style="margin-top:8px;gap:8px;flex-wrap:wrap"><button class="btn" data-act="copiar" data-de="#lkMsg">Copiar mensagem</button><a class="btn" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(msg)}">Abrir no WhatsApp</a><a class="btn" href="mailto:${esc(p.cliente&&p.cliente.email||'')}?subject=${encodeURIComponent('Proposta '+(p.numero||'')+' · '+(p.evento&&p.evento.nome||''))}&body=${encodeURIComponent(msg)}">Abrir e-mail</a><span class="spacer"></span><a class="btn ghost" target="_blank" rel="noopener" href="${esc(urlProposta(p,true))}">Ver como o cliente vê ↗</a></div>
   <h3 style="margin:16px 0 6px;font-size:14px">Versões enviadas</h3>
   <table style="font-size:13px"><tbody>${vers.map(v=>{const [s2,c2]=stProp(v),a=S.aceites.get(v.id),aj=(v.ajustes||[]).length;return `<tr><td class="nowrap">v${v.versao} · ${fdh(v.criadoEm||v.emitidaEm)}</td><td class="num">${R(v.resumo&&v.resumo.tot)}</td><td><span class="pill ${c2}">${s2}</span></td><td class="small muted">${a?`aceita por ${esc(a.nome)} em ${fdh(a.em)}`:aj?`${aj} pedido(s) de ajuste`:`aberta ${+v.visitas||0}× pelo cliente`}</td><td class="r">${v.id===p.id?'':`<button class="btn sm" data-act="linkVer" data-id="${esc(v.id)}">Ver</button>`}</td></tr>`}).join('')}</tbody></table>
   <div class="row" style="margin-top:14px">${READONLY||S.aceites.get(p.id)?'':`<button class="btn" data-act="linkNova" data-id="${esc(p.id)}">Gerar nova versão</button>`}<span class="spacer"></span><button class="btn" data-act="fechar">Fechar</button></div>`,true);
}
function oppDoJob(evId){return list('oportunidades').find(o=>o.jobId===evId&&!o._legado)||null}
function seloAceite(ev){
  const ac=list('aceites',ev.id).sort((a,b)=>(b.em||0)-(a.em||0))[0];
  const aj=list('propostas',ev.id).filter(p=>p.status==='ajuste'&&!S.aceites.get(p.id)).sort((a,b)=>(b.versao||0)-(a.versao||0));
  let h='';
  if(ac){const o=oppDoJob(ev.id),ganha=o?o.etapa==='ganha':stEv(ev)==='Ativo';
    h+=`<div class="card selo-ok" style="margin-bottom:14px"><div class="row" style="gap:14px;flex-wrap:wrap"><div class="selo-ic">✓</div>
     <div style="flex:1;min-width:260px"><b style="font-size:16px">Proposta ${esc(ac.numero||'')} aceita pelo cliente</b><div class="small muted">${esc(ac.nome)} · ${esc(ac.cargo)} · ${esc(ac.email)} · ${new Date(ac.em).toLocaleString('pt-BR',{dateStyle:'short',timeStyle:'short'})} · ${brl(+ac.total||0)} (versão ${esc(ac.versao)})</div></div>
     <button class="btn" data-act="aceiteComprovante" data-id="${esc(ac.id)}">Ver comprovante</button>${ganha?'<span class="pill ok">Ganha</span>':READONLY?'':`<button class="btn pri" data-act="aceiteGanha" data-id="${esc(ac.id)}">Mover para Ganha</button>`}</div>
     <p class="small muted" style="margin:8px 0 0">O comprovante também ficou salvo em Comunicação &amp; Docs.${ganha?'':' A oportunidade só muda de etapa quando você confirmar.'}</p></div>`}
  aj.forEach(p=>{const u=(p.ajustes||[])[p.ajustes.length-1]||{};
    h+=`<div class="card selo-aj" style="margin-bottom:14px"><div class="row" style="gap:14px;flex-wrap:wrap"><div class="selo-ic">✎</div>
     <div style="flex:1;min-width:260px"><b style="font-size:16px">Cliente pediu ajustes na proposta (versão ${esc(p.versao)})</b><div class="small muted">${esc(u.nome||'')} · ${u.em?new Date(u.em).toLocaleString('pt-BR',{dateStyle:'short',timeStyle:'short'}):''}${p.ajustes.length>1?` · ${p.ajustes.length} pedidos`:''}</div><div style="margin-top:6px;white-space:pre-line">“${esc(u.texto||'')}”</div></div>
     ${READONLY?'':`<button class="btn" data-act="linkNova" data-id="${esc(p.id)}">Responder com nova versão</button>`}</div></div>`});
  return h;
}
async function moverParaGanhaPeloAceite(acId){
  const ac=S.aceites.get(acId);if(!ac||READONLY)return;const ev=S.eventos.get(ac.eventoId);if(!ev)return;const o=oppDoJob(ev.id);
  const ok=await confirmar('Mover para Ganha',`<p>A proposta ${esc(ac.numero||'')} foi aceita por <b>${esc(ac.nome)}</b>.</p><p>${o?`A oportunidade <b>${esc(o.empresa||'')} · ${esc(o.titulo||'')}</b> vai para <b>Ganha</b> e o job fica <b>Ativo</b>.`:'Este job não tem oportunidade no Comercial. O job vai ficar <b>Ativo</b>.'}</p>`,'Mover para Ganha');
  if(!ok)return;
  if(o)await moverOpp(o.id,'ganha');else await save('eventos',{...ev,status:'Ativo'},`Proposta ${ac.numero||''} aceita pelo cliente: job ativo`);
  toast('Pronto: proposta ganha.');render();
}
function blocoPlanilhas(ev){
  const P=list('planilhas',ev.id).sort((a,b)=>(b.atualizadoEm||0)-(a.atualizadoEm||0));
  return `${seloAceite(ev)}<div class="card"><div class="row" style="margin-bottom:10px"><h3 style="margin:0">Planilha do cliente (montar no hub)</h3><span class="pill acc">${P.length}</span><span class="spacer"></span>${ISOWNER?'<button class="btn" data-act="propCfg" title="Logo, rodapé, condições de pagamento, validade e observações">Padrões da proposta</button>':''}<button class="btn pri" data-act="planNova" data-ro>+ Nova planilha</button></div>
   <p class="small muted" style="margin:0 0 10px">Monte o orçamento on-line no mesmo modelo da planilha BFrees (NF/ND, honorários, custo financeiro e impostos) e exporte o Excel para enviar ao cliente.</p>
   ${P.length?`<div class="tblwrap"><table><thead><tr><th>Planilha</th><th class="r">Itens</th><th class="r">Total geral</th><th>Criada por</th><th>Última atualização por</th><th>Atualizada em</th><th></th></tr></thead><tbody>${P.map(pl=>{const c=calcPlan(pl);return `<tr><td><button class="btn sm ghost" style="color:var(--accent);padding:0;font-weight:600" data-act="planAbrir" data-id="${pl.id}">${esc(pl.nome)}</button>${pl.versaoN?`<div class="small muted">gerou a versão v${pl.versaoN}</div>`:''}</td><td class="r num">${c.itens}</td><td class="r num"><b>${brl2(c.tot)}</b></td><td class="small">${pl.criadoPor?`<span data-uid="${esc(pl.criadoPor)}" data-suf=""></span>`:'—'}<div class="muted mono">${pl.criadoEm?fdt(pl.criadoEm):''}</div></td><td class="small">${(pl.atualizadoPor||pl.criadoPor)?`<span data-uid="${esc(pl.atualizadoPor||pl.criadoPor)}" data-suf=""></span>`:'—'}</td><td class="small mono">${fdt(pl.atualizadoEm||Date.now())}</td>
     <td class="r" style="white-space:nowrap"><button class="btn sm" data-act="planAbrir" data-id="${pl.id}">Abrir</button><button class="btn sm" data-act="planExport" data-id="${pl.id}">⬇ Excel</button><button class="btn sm" data-act="planPDF" data-id="${pl.id}">📄 Proposta PDF</button><button class="btn sm" data-act="planLink" data-id="${pl.id}">🔗 ${propostaAtiva(pl.id)?'Link de aceite':'Enviar para aceite'}</button>${(a=>a?(([t,c])=>`<span class="pill ${c}" style="margin:0 4px">${t}</span>`)(stProp(a)):'')(propostaAtiva(pl.id))}<button class="btn sm" data-act="planDup" data-id="${pl.id}" data-ro>Duplicar</button><button class="btn sm ghost" style="color:var(--crit)" data-act="del" data-c="planilhas" data-id="${pl.id}" data-ro>Excluir</button></td></tr>`}).join('')}</tbody></table></div>`:'<p class="muted small" style="margin:0">Nenhuma planilha montada ainda.</p>'}
  </div>`;
}
function catalogoItens(){ // itens já usados em outras planilhas: autopreenchimento
  const m=new Map(); list('planilhas').sort((a,b)=>(a.atualizadoEm||0)-(b.atualizadoEm||0)).forEach(pl=>(pl.itens||[]).forEach(it=>{if(it.n)m.set(norm(it.n),it)})); return m;
}
function editorPlanilha(ev,pl){
  const C=calcPlan(pl), ro=READONLY, cab={...cabPadrao(ev),...(pl.cab||{})};
  const usados=new Set((pl.itens||[]).map(i=>i.c)); const cat=catalogoItens();
  const inp=(it,k,type,extra)=>type==='number'?`<input id="pi_${it.id}_${k}" data-pi="${it.id}" data-pk="${k}" data-num="1" data-keep type="text" inputmode="decimal" style="text-align:right" value="${esc(fmtNumPl(k,it[k]))}" placeholder="${k==='u'?'0,00':'0'}" ${ro?'readonly':''}>`
    :`<input id="pi_${it.id}_${k}" data-pi="${it.id}" data-pk="${k}" type="${type||'text'}" value="${esc(it[k]??'')}" ${extra||''} ${ro?'readonly':''}>`;
  const sel=(it,k,opts)=>`<select id="pi_${it.id}_${k}" data-pi="${it.id}" data-pk="${k}" ${ro?'disabled':''}>${opts.map(o=>`<option ${it[k]===o?'selected':''}>${o}</option>`).join('')}</select>`;
  const vis=PLCOLS.filter(([k])=>!PLHID.has(k)), nv=vis.filter(([k])=>!PLVAL.includes(k)).length, vv=vis.filter(([k])=>PLVAL.includes(k)).map(([k])=>k);
  const largura=vis.reduce((t,c)=>t+c[2],0)+92;
  const cel=(r,k)=>{const it=r.it;switch(k){
    case 'nota':return `<td>${sel(it,'nota',['NF','ND'])}</td>`;
    case 'cf':return `<td><select id="pi_${it.id}_cf" data-pi="${it.id}" data-pk="cf" title="Aplicar custo financeiro neste item" ${ro?'disabled':''}>${['S','N'].map(o=>`<option ${cfDe(it)===o?'selected':''}>${o}</option>`).join('')}</select></td>`;
    case 'num':return `<td class="mono small" style="padding-top:9px">${r.num}</td>`;
    case 'n':return `<td class="desc">${inp(it,'n','text','list="dl_itensPl" autocomplete="off" placeholder="Descrição do item"')}</td>`;
    case 'd':return `<td><textarea id="pi_${it.id}_d" data-pi="${it.id}" data-pk="d" rows="1" placeholder="Detalhamento" ${ro?'readonly':''}>${esc(it.d||'')}</textarea></td>`;
    case 'q':case 'p':case 'u':return `<td>${inp(it,k,'number')}</td>`;
    case 't':return `<td>${inp(it,'t','text','list="dl_tiposUn"')}</td>`;
    case 'inc':return `<td>${sel(it,'inc',['INCLUSO','OPCIONAL'])}</td>`;
    case 'tot':return `<td class="r" id="pv_${it.id}_tot"><b>${brl2(r.tot)}</b></td>`;
    default:return `<td class="r" id="pv_${it.id}_${k}">${brl2(r[k])}</td>`}};
  const nCats=C.cats.length;
  const linhas=C.cats.map((c,ci)=>`<tr class="cat" data-c="${c.ck}" ${ro?'':'draggable="true"'}><td colspan="${nv}"><div class="catcell">${ro?'':'<span class="grip" title="Arraste para mudar a ordem da categoria" aria-hidden="true">⠿</span>'}<span class="mono">${c.num}</span><span class="cn">${esc(c.cn.toUpperCase())}</span>${c.ck==='eq'||c.ck==='plan'?`<span class="small muted" style="font-weight:400">· sem honorários</span>`:''}${ro?'':`<button class="btn sm pri" data-act="planAddItem" data-c="${c.ck}" title="Adicionar item nesta categoria">+ item</button>`}</div></td>
      ${vv.map(k=>`<td class="r" id="pc_${c.ck}_${k}">${brl2(c[k])}</td>`).join('')}<td style="white-space:nowrap">${ro?'':`<button class="btn sm ghost" data-act="planCatMove" data-c="${c.ck}" data-d="-1" title="Subir categoria" aria-label="Subir categoria" ${ci===0?'disabled':''}>↑</button><button class="btn sm ghost" data-act="planCatMove" data-c="${c.ck}" data-d="1" title="Descer categoria" aria-label="Descer categoria" ${ci===nCats-1?'disabled':''}>↓</button>`}</td></tr>`
    +c.rows.map(r=>`<tr class="${r.inc?'':'opc'}" id="pr_${r.it.id}" data-c="${c.ck}">${vis.map(([k])=>cel(r,k)).join('')}
      <td style="white-space:nowrap">${ro?'':`<button class="btn sm ghost" data-act="planMove" data-id="${r.it.id}" data-d="-1" title="Subir" aria-label="Subir">↑</button><button class="btn sm ghost" data-act="planMove" data-id="${r.it.id}" data-d="1" title="Descer" aria-label="Descer">↓</button><button class="btn sm ghost" style="color:var(--crit)" data-act="planDelItem" data-id="${r.it.id}" title="Remover item" aria-label="Remover item">✕</button>`}</td></tr>`).join('')).join('');
  const ocultas=PLCOLS.filter(([k])=>PLHID.has(k)).length;
  const colsel=`<details class="colsel" id="plCols" ${UI.plColsOpen?'open':''}><summary class="btn">▦ Colunas${ocultas?` <span class="pill">${ocultas} oculta(s)</span>`:''}</summary><div class="colpop">
     <div class="row" style="gap:6px">${PLPRESET.map(([id,l,h])=>{const on=h.length===PLHID.size&&h.every(k=>PLHID.has(k));return `<button class="btn sm ${on?'pri':''}" data-act="planColsPreset" data-id="${id}">${l}</button>`}).join('')}</div>
     <div class="colchk">${PLCOLS.map(([k,l])=>`<label class="${PLFIXAS.includes(k)?'muted':''}"><input type="checkbox" data-plcol="${k}" ${PLHID.has(k)?'':'checked'} ${PLFIXAS.includes(k)?'disabled title="Coluna sempre visível"':''}> ${l}</label>`).join('')}</div>
     <p class="small muted" style="margin:0">Ocultar colunas só muda a sua visualização. Os cálculos e o Excel exportado continuam completos.</p></div></details>`;
  const tabela=`<div class="pl-wrap" id="plWrap" data-keepscroll><table class="pl-tbl" style="min-width:${largura}px"><colgroup>${vis.map(c=>`<col style="width:${c[2]}px">`).join('')}<col style="width:92px"></colgroup><thead><tr>${vis.map(([k,l])=>`<th ${k==='cf'?'title="Custo financeiro: S = aplica, N = não aplica"':''}>${l}</th>`).join('')}<th></th></tr></thead><tbody>${linhas}
    <tr class="tot"><td colspan="${nv}">TOTAIS</td>${vv.map(k=>`<td class="r" id="pt2_${k}">${brl2(C[k])}</td>`).join('')}<td></td></tr></tbody></table></div>`;
  return `<div class="row"><button class="btn ghost" data-act="planFechar">← Orçamento</button><input id="plNome" class="btn" style="font-weight:700;font-size:16px;min-width:280px" value="${esc(pl.nome)}" ${ro?'readonly':''} aria-label="Nome da planilha"><span class="savest" id="plSave">${PLSAVE.txt||'Salvo'}</span><span class="small muted">${pl.criadoPor?`Criada por <b data-uid="${esc(pl.criadoPor)}" data-suf=""></b>`:''}${pl.atualizadoPor?` · última atualização por <b data-uid="${esc(pl.atualizadoPor)}" data-suf=""></b>`:''}</span><span class="spacer"></span>
    <button class="btn" data-act="planExport" data-id="${pl.id}">⬇ Exportar Excel</button><button class="btn" data-act="planPDF" data-id="${pl.id}">📄 Proposta PDF</button>${ro?'':`<button class="btn pri" data-act="planVersao" data-id="${pl.id}" title="Registra esta planilha como nova versão da proposta, para comparar">Gerar versão da proposta</button>`}</div>
   <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(160px,1fr))">
    <div class="card kpi"><span class="v" id="pt_tot">${brl2(C.tot)}</span><span class="l">Total geral (com taxas e impostos)</span></div>
    <div class="card kpi"><span class="v" id="pt_sub">${brl2(C.sub)}</span><span class="l">Subtotal dos itens inclusos</span></div>
    <div class="card kpi"><span class="v" id="pt_nf">${brl2(C.nf)}</span><span class="l">Total nota fiscal (NF)</span></div>
    <div class="card kpi"><span class="v" id="pt_nd">${brl2(C.nd)}</span><span class="l">Total nota de débito (ND)</span></div>
   </div>
   <details class="card" id="plCab" ${(UI.plCabOpen??!(pl.itens&&pl.itens.length))?'open':''}><summary style="cursor:pointer;font-weight:600">Cabeçalho e percentuais</summary>
    <div class="pl-cab" style="margin-top:12px">${CAB.map(([k,l])=>`<div class="fld"><label for="pc_${k}">${l}</label><input id="pc_${k}" data-pc="${k}" value="${esc(cab[k]||'')}" ${ro?'readonly':''}></div>`).join('')}</div>
    <div class="pl-cab" style="margin-top:12px">${[['fee','Honorários (%)'],['fin','Custo financeiro (%)'],['tax','Impostos (%)']].map(([k,l])=>`<div class="fld"><label for="ptx_${k}">${l}</label><input id="ptx_${k}" data-ptx="${k}" data-keep type="text" inputmode="decimal" value="${esc(pl.taxas?.[k]==null?'':(+pl.taxas[k]).toLocaleString('pt-BR',{maximumFractionDigits:2}))}" ${ro?'readonly':''}></div>`).join('')}</div>
    <p class="small muted" style="margin:8px 0 0">Mesma lógica da planilha BFrees: NF recebe impostos por dentro sobre subtotal + honorários + custo financeiro; ND (repasse) tem impostos só sobre honorários + custo financeiro. A coluna C. FIN. define, item a item, se o custo financeiro do cabeçalho é aplicado (S) ou não (N). Equipe para execução e Planejamento e criação não recebem honorários. Item OPCIONAL fica fora do total.</p>
   </details>
   <div class="row">${ro?'':`<label class="small muted" for="plAddCat">Adicionar categoria</label><select id="plAddCat" class="btn"><option value="">Escolha…</option>${PCATS.filter(([k])=>!usados.has(k)).map(([k,n])=>`<option value="${k}">${n}</option>`).join('')}</select>`}${C.cats.length?colsel:''}<span class="spacer"></span><span class="small muted">Células em amarelo são editáveis. ${ro?'':'Arraste a categoria pelo ⠿ para mudar a ordem. '}A planilha salva sozinha.</span></div>
   ${C.cats.length?tabela:'<div class="empty">Escolha uma categoria acima para começar a montar a planilha.</div>'}
   <datalist id="dl_itensPl">${[...cat.values()].map(it=>`<option value="${esc(it.n)}">${esc(PCAT[it.c]||'')}${it.u?' · '+brl(it.u):''}</option>`).join('')}</datalist><datalist id="dl_tiposUn">${TIPOS_UN.map(t=>`<option value="${t}">`).join('')}</datalist>`;
}
let PLSAVE={t:0,txt:''};
document.addEventListener('click',e=>{const sm=e.target.closest&&e.target.closest('#plCab > summary');if(sm)UI.plCabOpen=!document.getElementById('plCab').open;
  const cs=e.target.closest&&e.target.closest('#plCols > summary');if(cs)UI.plColsOpen=!document.getElementById('plCols').open;
  else if(UI.plColsOpen&&!(e.target.closest&&e.target.closest('#plCols'))){UI.plColsOpen=false;const d=document.getElementById('plCols');if(d)d.open=false}},true);
/* arrastar categorias da planilha */
let PLDRAG=null;
const plLimpaDrop=()=>document.querySelectorAll('.pl-tbl tr.dropb,.pl-tbl tr.dropa').forEach(x=>x.classList.remove('dropb','dropa'));
document.addEventListener('dragstart',e=>{const tr=e.target.closest&&e.target.closest('.pl-tbl tr.cat[draggable=true]');if(!tr)return;PLDRAG=tr.dataset.c;try{e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain',PLDRAG)}catch(_){}
  document.querySelectorAll(`.pl-tbl tr[data-c="${PLDRAG}"]`).forEach(x=>x.classList.add('dragging'))});
document.addEventListener('dragover',e=>{if(!PLDRAG)return;const tr=e.target.closest&&e.target.closest('.pl-tbl tr[data-c]');if(!tr)return;e.preventDefault();
  const ck=tr.dataset.c;plLimpaDrop();if(ck===PLDRAG)return;const pl=plAtual();if(!pl)return;const o=plOrdemCats(pl);const depois=o.indexOf(PLDRAG)<o.indexOf(ck);
  const alvo=document.querySelector(`.pl-tbl tr.cat[data-c="${ck}"]`);if(alvo)alvo.classList.add(depois?'dropa':'dropb')});
document.addEventListener('drop',e=>{if(!PLDRAG)return;const tr=e.target.closest&&e.target.closest('.pl-tbl tr[data-c]');const ck=tr&&tr.dataset.c,de=PLDRAG;PLDRAG=null;plLimpaDrop();if(!ck||ck===de)return;e.preventDefault();
  const pl=plAtual();if(!pl||READONLY)return;const o=plOrdemCats(pl);if(plMoverCat(pl,de,ck,o.indexOf(de)<o.indexOf(ck)))plMudou(pl,true)});
document.addEventListener('dragend',()=>{PLDRAG=null;plLimpaDrop();document.querySelectorAll('.pl-tbl tr.dragging').forEach(x=>x.classList.remove('dragging'))});
function plAtual(){if(!UI.planEdit)return null;let pl=S.planilhas.get(UI.planEdit);if(pl&&(Object.isFrozen(pl)||Object.isFrozen(pl.itens||[])||(pl.itens||[]).some(Object.isFrozen))){pl=JSON.parse(JSON.stringify(pl));S.planilhas.set(pl.id,pl)}return pl}
function plFocoNovo(id){const el=document.getElementById(`pi_${id}_n`);if(!el)return;try{el.focus({preventScroll:true})}catch(e){el.focus()}
  const w=document.getElementById('plWrap'),tr=document.getElementById('pr_'+id);if(!w||!tr)return;
  const wr=w.getBoundingClientRect(),r=tr.getBoundingClientRect(),th=(w.querySelector('thead')||{}).offsetHeight||0;
  if(r.bottom>wr.bottom-8)w.scrollTop+=r.bottom-wr.bottom+12; else if(r.top<wr.top+th)w.scrollTop-=wr.top+th-r.top+4;
  const mr=w.getBoundingClientRect(),m=$('main');if(m&&(mr.bottom>innerHeight||mr.top<0)&&(r.bottom>innerHeight||r.top<0)){const r2=tr.getBoundingClientRect();if(r2.bottom>innerHeight)m.scrollTop+=r2.bottom-innerHeight+16}}
const PLBASE=new Map(), PLDIRTY=new Set();
const clonar=o=>JSON.parse(JSON.stringify(o));
function mesclarPlanilha(base,meu,deles){
  if(!base)return {pl:meu,conf:0};
  const {out}=mesclar3(base,meu,deles,new Set(['itens']));let conf=0;
  const mapa=a=>new Map((a||[]).map(i=>[i.id,i])),B=mapa(base.itens),M=mapa(meu.itens),D=mapa(deles.itens);
  const res=new Map();
  for(const id of new Set([...B.keys(),...M.keys(),...D.keys()])){const b=B.get(id),m=M.get(id),d=D.get(id);
    if(b&&!m&&!d)continue;
    if(b&&!m&&d){if(!igualJ(d,b))res.set(id,d);continue}
    if(b&&m&&!d){if(!igualJ(m,b))res.set(id,m);continue}
    if(!d){res.set(id,m);continue} if(!m){res.set(id,d);continue}
    const r=mesclar3(b||{},m,d);r.conflitos.forEach(k=>{r.out[k]=m[k];conf++});res.set(id,{...r.out,id})}
  // ordem: a dos outros, e os meus itens novos logo depois do item que os antecede na minha lista
  const ordem=(deles.itens||[]).map(i=>i.id).filter(id=>res.has(id));
  (meu.itens||[]).forEach((i,ix)=>{if(!res.has(i.id)||ordem.includes(i.id))return;const ant=(meu.itens[ix-1]||{}).id,p=ordem.indexOf(ant);ordem.splice(p<0?ordem.length:p+1,0,i.id)});
  [...res.keys()].forEach(id=>{if(!ordem.includes(id))ordem.push(id)});
  out.itens=ordem.map(id=>res.get(id));out.rev=Math.max(meu.rev||0,deles.rev||0);
  return {pl:out,conf}}
function plMudou(pl,estrutura){
  pl.rev=(pl.rev||0)+1; pl.atualizadoEm=Date.now(); if(ME)pl.atualizadoPor=ME; S.planilhas.set(pl.id,pl); PLDIRTY.add(pl.id);
  if(estrutura)render(); else plRecalc(pl);
  PLSAVE.txt='Salvando…'; const st=$('#plSave'); if(st)st.textContent=PLSAVE.txt;
  clearTimeout(PLSAVE.t); PLSAVE.t=setTimeout(async()=>{const cur=S.planilhas.get(pl.id); if(!cur)return;
    if(DB){try{let alvo=cur;
        try{const d=await DB.collection('planilhas').doc(cur.id).get();const fr=d.exists?d.data():null,b=PLBASE.get(cur.id);
          if(fr&&b&&(fr.rev||0)!==(b.rev||0)){const m=mesclarPlanilha(b,S.planilhas.get(cur.id)||cur,fr);alvo={...m.pl,rev:Math.max(fr.rev||0,cur.rev||0)+1,atualizadoEm:Date.now(),atualizadoPor:ME||cur.atualizadoPor};
            S.planilhas.set(cur.id,alvo);render();toast(`Planilha juntada com as alterações de ${nomeUsuario(fr.atualizadoPor)}${m.conf?` (${m.conf} campo(s) editado(s) pelos dois: ficou o seu)`:''}.`)}}catch(e){}
        await DB.collection('planilhas').doc(alvo.id).set(alvo);PLBASE.set(alvo.id,clonar(alvo));{const atual=S.planilhas.get(alvo.id);if(!atual||igualJ({...atual,atualizadoEm:0,rev:0,atualizadoPor:0},{...alvo,atualizadoEm:0,rev:0,atualizadoPor:0}))PLDIRTY.delete(alvo.id)}PLSAVE.txt='Salvo'}
      catch(e){PLSAVE.txt=await msgErroSalvar(e)}}
    const s2=$('#plSave'); if(s2)s2.textContent=PLSAVE.txt},900);
}
function plRecalc(pl){
  const C=calcPlan(pl), set=(id,v)=>{const e=document.getElementById(id);if(e)e.textContent=brl2(v)};
  C.cats.forEach(c=>{['sub','fee','fin','tax','tot'].forEach(k=>set(`pc_${c.ck}_${k}`,c[k]));c.rows.forEach(r=>{['sub','fee','fin','tax'].forEach(k=>set(`pv_${r.it.id}_${k}`,r[k]));const t=document.getElementById(`pv_${r.it.id}_tot`);if(t)t.innerHTML=`<b>${brl2(r.tot)}</b>`;const tr=document.getElementById('pr_'+r.it.id);if(tr)tr.classList.toggle('opc',!r.inc)})});
  ['sub','fee','fin','tax','tot'].forEach(k=>set('pt2_'+k,C[k])); set('pt_tot',C.tot);set('pt_sub',C.sub);set('pt_nf',C.nf);set('pt_nd',C.nd);
}
function novoItem(c){return {id:uid(),c,cf:c==='plan'?'N':'S',nota:'NF',n:'',d:'',q:1,t:c==='eq'||c==='plan'?'projeto':'unid',p:1,u:'',inc:'INCLUSO'}}
document.addEventListener('input',e=>{const t=e.target,pl=plAtual();if(!pl||READONLY)return;
  if(t.dataset.num||t.dataset.ptx)return; // números só são aplicados ao sair do campo ou com Enter
  if(t.dataset.pi){const it=(pl.itens||[]).find(i=>i.id===t.dataset.pi);if(!it)return;const k=t.dataset.pk;it[k]=t.value;
    if(k==='n'){const ref=catalogoItens().get(norm(t.value));if(ref&&ref!==it){const fill=(kk)=>{if((it[kk]===''||it[kk]==null||(kk==='t'&&it.t==='unid'))&&ref[kk]!==''&&ref[kk]!=null){it[kk]=ref[kk];const el=document.getElementById(`pi_${it.id}_${kk}`);if(el)el.value=kk==='u'?fmtNumPl('u',ref[kk]):ref[kk]}};['d','t','u'].forEach(fill);toast('Detalhamento, tipo e valor preenchidos de uma planilha anterior.')}}
    plMudou(pl,false);return}
  if(t.dataset.pc){pl.cab={...(pl.cab||{}),[t.dataset.pc]:t.value};plMudou(pl,false);return}
  if(t.id==='plNome'){pl.nome=t.value||'Planilha';plMudou(pl,false)}
});
document.addEventListener('change',e=>{const t=e.target;if(t.dataset&&t.dataset.plcol){const k=t.dataset.plcol;if(PLFIXAS.includes(k))return;t.checked?PLHID.delete(k):PLHID.add(k);plColsSalvar();UI.plColsOpen=true;render();return}
  const pl=plAtual();if(!pl||READONLY)return;
  if(t.dataset.num&&t.dataset.pi){const it=pl.itens.find(i=>i.id===t.dataset.pi);if(!it)return;const k=t.dataset.pk;const n=lerNumPl(t.value);
    if(Number.isNaN(n)){t.style.outline='2px solid var(--crit)';toast('Valor não reconhecido. Use, por exemplo, 15000 ou 15.000,00.');return}
    t.style.outline='';it[k]=n;t.value=fmtNumPl(k,n);plMudou(pl,false);return}
  if(t.dataset.ptx){const n=lerNumPl(t.value);if(Number.isNaN(n)){toast('Percentual não reconhecido.');return}pl.taxas={...(pl.taxas||{}),[t.dataset.ptx]:n===''?0:Math.min(95,n)};t.value=(pl.taxas[t.dataset.ptx]).toLocaleString('pt-BR',{maximumFractionDigits:2});plMudou(pl,false);return}
  if(t.tagName==='SELECT'&&t.dataset.pi){const it=pl.itens.find(i=>i.id===t.dataset.pi);if(it){it[t.dataset.pk]=t.value;plMudou(pl,false)}}
  if(t.id==='plAddCat'&&t.value){pl.itens=[...(pl.itens||[]),novoItem(t.value)];plMudou(pl,true)}
});
async function planNova(E,base){
  const pl=base?{...JSON.parse(JSON.stringify(base)),id:uid(),nome:base.nome+' (cópia)',versaoId:'',versaoN:'',rev:0,criadoEm:0,criadoPor:'',atualizadoPor:''}
    :{eventoId:E.id,nome:`Planilha ${E.proposta?'proposta '+E.proposta:E.nome}`,cab:cabPadrao(E),taxas:{fee:10,fin:3,tax:18},itens:[],rev:0};
  pl.itens=(pl.itens||[]).map(i=>({...i,id:uid()}));
  const o=await save('planilhas',pl,base?`Planilha duplicada: ${pl.nome}`:`Planilha do cliente criada: ${pl.nome}`); if(o){UI.planEdit=o.id;render()}
}
function carregarScript(src,teste){return teste()?Promise.resolve():new Promise((ok,no)=>{const sc=document.createElement('script');sc.src=src;sc.onload=()=>teste()?ok():no(new Error('lib'));sc.onerror=()=>no(new Error('lib'));document.head.appendChild(sc)})}
/* bibliotecas de planilha: só quando são usadas (ficam guardadas no navegador depois da 1ª vez) */
function loadExcelJS(){return carregarScript('/vendor/exceljs-4.4.0.min.js',()=>!!window.ExcelJS)}
function loadXLSX(){return loadXLSX._p||(loadXLSX._p=carregarScript('/vendor/xlsx-0.20.3.full.min.js',()=>!!window.XLSX).catch(e=>{loadXLSX._p=null;throw e}))}
async function workbookPlan(pl,E){
  await loadExcelJS(); const C=calcPlan(pl), cab={...cabPadrao(E),...(pl.cab||{})}, wb=new ExcelJS.Workbook(); wb.creator=cab.emissor||'BFrees';
  const NAVY='FF24214D',ORG='FFEA8100',LORG='FFFFF1DF',GRY='FFECEBF5',BRL='"R$" #,##0.00;[Red]-"R$" #,##0.00',W='FFFFFFFF',fill=c=>({type:'pattern',pattern:'solid',fgColor:{argb:c}});
  /* padrão visual aprovado (modelo Midea 27/11/26): bordas finas, tudo centralizado na vertical, descrição e detalhamento à esquerda */
  const BD={top:{style:'thin'},left:{style:'thin'},bottom:{style:'thin'},right:{style:'thin'}},CEN={horizontal:'center',vertical:'middle'},ESQ={horizontal:'left',vertical:'middle'};
  const moldura=(R,txt)=>{for(let i=1;i<=15;i++){const c=R.getCell(i);c.border=BD;c.alignment=(i===4||i===5)?{...ESQ,...(txt?{wrapText:true}:{})}:{...CEN,...(txt?{wrapText:true}:{})}}};
  const linhasTxt=(t,lp)=>String(t||'').split('\n').reduce((n,seg)=>{let cur=0,l=1;seg.split(' ').forEach(w=>{const ad=w.length+(cur?1:0);if(cur+ad>lp&&cur>0){l++;cur=w.length}else cur+=ad});return n+l},0); // quebra por palavra, como o Excel
  const res=wb.addWorksheet('Resumo',{views:[{showGridLines:false}]}), ws=wb.addWorksheet('Orçamento',{views:[{showGridLines:false,state:'frozen',ySplit:16}]});
  // Colunas: A NOTA · B C.FIN (S/N) · C Nº · D DESCRIÇÃO · E DETALHAMENTO · F QTD · G TIPO · H PER · I VALOR UNIT · J ITEM · K SUBTOTAL · L HONORÁRIOS · M CUSTO FIN · N IMPOSTOS · O TOTAL
  [7,8,7,34,48,8,10,7,14.9,11,15,14,13,14,16].forEach((w,i)=>ws.getColumn(i+1).width=w);
  ws.mergeCells('A1:O1');ws.getCell('A1').value=`${cab.emissor||'BFrees'} · Proposta de investimento do evento`;ws.getCell('A1').font={bold:true,size:16,color:{argb:W}};ws.getCell('A1').fill=fill(NAVY);ws.getRow(1).height=30;ws.getCell('A1').alignment={vertical:'middle',indent:1};
  const head=CAB.filter(([k])=>k!=='emissor').map(([k,l])=>[l.toUpperCase(),cab[k]||'']);
  head.forEach(([k,v],i)=>{const rr=3+i;ws.getCell('D'+rr).value=k;ws.getCell('D'+rr).font={bold:true,size:11,color:{argb:NAVY}};ws.getCell('D'+rr).alignment=ESQ;ws.getCell('E'+rr).value=v;ws.getCell('E'+rr).alignment=ESQ;ws.getCell('E'+rr).font={size:11}});
  const HR=16, nLin=C.cats.reduce((t,c)=>t+1+c.rows.length,0), tr=HR+nLin+2, PX=tr+6, PF=PX+1, PFI=PX+2, PT=PX+3;
  const $F=`$E$${PF}`,$FI=`$E$${PFI}`,$T=`$E$${PT}`;
  ws.getRow(HR).values=['NOTA','C. FIN. (S/N)','Nº','DESCRIÇÃO','DETALHAMENTO','QTD.','TIPO','PER.','VALOR UNIT.','ITEM','SUBTOTAL','HONORÁRIOS','CUSTO FIN.','IMPOSTOS','TOTAL GERAL'];
  ws.getRow(HR).eachCell(c=>{c.font={bold:true,color:{argb:W},size:10};c.fill=fill(NAVY)});moldura(ws.getRow(HR),true);ws.getRow(HR).height=30;
  let row=HR+1;const catRows=[];
  C.cats.forEach(cg=>{const hr=row++,first=row;
    cg.rows.forEach(r=>{const n=row++,it=r.it,noFee=cg.ck==='eq'||cg.ck==='plan',R=ws.getRow(n);
      R.values=[it.nota==='NF'?'NF':'ND',cfDe(it),r.num,it.n||'',it.d||'',+it.q||0,it.t||'',+it.p||0,+it.u||0,it.inc==='OPCIONAL'?'OPCIONAL':'INCLUSO',
        {formula:`IF(J${n}="INCLUSO",F${n}*H${n}*I${n},0)`,result:r.sub},{formula:noFee?'0':`K${n}*${$F}`,result:r.fee},{formula:`IF(B${n}="S",K${n}*${$FI},0)`,result:r.fin},
        {formula:`IF(A${n}="NF",(K${n}+L${n}+M${n})*${$T}/(1-${$T}),(L${n}+M${n})*${$T}/(1-${$T}))`,result:r.tax},{formula:`K${n}+L${n}+M${n}+N${n}`,result:r.tot}];
      ['I','K','L','M','N','O'].forEach(k=>R.getCell(k).numFmt=BRL);R.getCell('F').numFmt='General';['A','B','F','H','I','J'].forEach(k=>R.getCell(k).fill=fill(LORG));
      R.getCell('A').dataValidation={type:'list',allowBlank:false,formulae:['"NF,ND"']};R.getCell('B').dataValidation={type:'list',allowBlank:false,formulae:['"S,N"']};R.getCell('J').dataValidation={type:'list',allowBlank:false,formulae:['"INCLUSO,OPCIONAL"']};
      R.font={size:10};moldura(R,false);['D','E'].forEach(k=>R.getCell(k).alignment={...ESQ,wrapText:true});
      const nl=Math.max(linhasTxt(it.n,34),linhasTxt(it.d,57));if(nl>1)R.height=Math.round(nl*13.8*10)/10});
    const last=row-1,H2=ws.getRow(hr);H2.getCell('C').value=cg.num;H2.getCell('D').value=cg.cn.toUpperCase();
    [['K','sub'],['L','fee'],['M','fin'],['N','tax'],['O','tot']].forEach(([k,f])=>{const c=H2.getCell(k);c.value={formula:`SUM(${k}${first}:${k}${last})`,result:cg[f]};c.numFmt=BRL});
    for(let i=1;i<=15;i++){const c=H2.getCell(i);c.fill=fill(GRY);c.font={bold:true,color:{argb:NAVY},size:10}}moldura(H2,false);catRows.push({hr,cn:cg.cn,tot:cg.tot})});
  const refs=k=>catRows.map(c=>k+c.hr).join('+')||'0';
  ws.getCell('D'+tr).value='TOTAIS';
  [['K','sub'],['L','fee'],['M','fin'],['N','tax'],['O','tot']].forEach(([k,f])=>{const c=ws.getCell(k+tr);c.value={formula:refs(k),result:C[f]};c.numFmt=BRL});
  for(let i=1;i<=15;i++){const c=ws.getRow(tr).getCell(i);c.fill=fill(NAVY);c.font={bold:true,color:{argb:W},size:11}}moldura(ws.getRow(tr),false);
  const rng=k=>`${k}${HR+1}:${k}${Math.max(HR+1,row-1)}`;
  [['TOTAL NOTA FISCAL DE SERVIÇOS','NF',C.nf],['TOTAL NOTA DE DÉBITO','ND',C.nd]].forEach(([lab,nt,v],i)=>{const rr=tr+2+i;ws.getCell('M'+rr).value=lab;ws.getCell('M'+rr).font={bold:true};ws.getCell('M'+rr).alignment=CEN;ws.getCell('M'+rr).border=BD;const c=ws.getCell('O'+rr);c.value={formula:`SUMIF(${rng('A')},"${nt}",${rng('O')})`,result:v};c.numFmt=BRL;c.alignment=CEN;c.border=BD});
  // Percentuais: no fim da planilha, à esquerda
  ws.getCell('D'+PX).value='PERCENTUAIS';ws.getCell('D'+PX).font={bold:true,color:{argb:W}};ws.getCell('D'+PX).fill=fill(NAVY);ws.getCell('E'+PX).fill=fill(NAVY);['D','E'].forEach(k=>{ws.getCell(k+PX).border=BD;ws.getCell(k+PX).alignment=ESQ});
  [['HONORÁRIOS',C.tx.fee,PF],['CUSTO FINANCEIRO',C.tx.fin,PFI],['IMPOSTOS',C.tx.tax,PT]].forEach(([k,v,rr])=>{ws.getCell('D'+rr).value=k;ws.getCell('D'+rr).font={bold:true,color:{argb:NAVY}};ws.getCell('D'+rr).border=BD;ws.getCell('D'+rr).alignment=ESQ;const c=ws.getCell('E'+rr);c.value=v;c.numFmt='0.0%';c.fill=fill(LORG);c.font={bold:true};c.alignment=ESQ;c.border=BD});
  ws.getCell('D'+(PT+1)).value='Edite as células em laranja-claro. Os totais recalculam.';ws.getCell('D'+(PT+1)).font={italic:true,size:9,color:{argb:'FF666666'}};ws.getCell('D'+(PT+1)).border=BD;ws.getCell('D'+(PT+1)).alignment=ESQ;
  if(row-1>HR)ws.autoFilter={from:'A'+HR,to:'O'+(row-1)};
  // Resumo (sem o quadro por categoria)
  [3,40,18,18,18].forEach((w,i)=>res.getColumn(i+1).width=w);
  res.mergeCells('B1:E1');res.getCell('B1').value='Proposta de investimento';res.getCell('B1').font={bold:true,size:18,color:{argb:NAVY}};
  res.getCell('B2').value=`${cab.evento||''}${cab.proposta?' · Proposta Nº '+cab.proposta:''}`;res.getCell('B2').font={italic:true,color:{argb:'FF666666'}};
  let y=4;[...head,['DATA DA PROPOSTA',new Date().toLocaleDateString('pt-BR')]].forEach(([k,v])=>{res.getCell('B'+y).value=k;res.getCell('B'+y).font={bold:true};res.getCell('C'+y).value=v;y++});
  y++;const ty=y;res.getCell('B'+ty).value='Investimento total';const ct=res.getCell('C'+ty);ct.value={formula:`'Orçamento'!O${tr}`,result:C.tot};ct.numFmt=BRL;
  ['B','C'].forEach(k=>{const c=res.getCell(k+ty);c.font={bold:true,color:{argb:W}};c.fill=fill(ORG)});
  y=ty+2;[['Total nota fiscal de serviços (NF)',C.nf,tr+2],['Total nota de débito (ND)',C.nd,tr+3]].forEach(([k,v,rr])=>{res.getCell('B'+y).value=k;const c=res.getCell('C'+y);c.value={formula:`'Orçamento'!O${rr}`,result:v};c.numFmt=BRL;y++});
  const pax=parseFloat(String(cab.publico).replace(/[^\d,.]/g,'').replace(/\./g,'').replace(',','.'));
  if(pax>0){res.getCell('B'+y).value='Valor por participante (referência)';const pc=res.getCell('C'+y);pc.value={formula:`C${ty}/${pax}`,result:C.tot/pax};pc.numFmt=BRL;y++}
  [res,ws].forEach(sh=>sh.eachRow({includeEmpty:true},r=>r.eachCell({includeEmpty:true},c=>{c.font={size:11,...(c.font||{}),name:'Calibri'}}))); // fonte do modelo aprovado
  return {wb,C};
}
const nomeArq=s=>String(s||'planilha').normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^\w]+/g,'-').replace(/^-|-$/g,'');
async function exportarPlan(pl,btn){
  const E=S.eventos.get(pl.eventoId); if(!DOWNLOADS){toast('Download indisponível neste acesso.');return}
  const t0=btn?btn.textContent:'';if(btn){btn.disabled=true;btn.textContent='Gerando…'}
  try{const {wb}=await workbookPlan(pl,E);const buf=await wb.xlsx.writeBuffer();await DOWNLOADS.save({filename:`${nomeArq(pl.nome)}.xlsx`,data:new Blob([buf],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'})})}
  catch(e){if(!['cancelled','declined','aborted'].includes(e?.code))toast('Não foi possível gerar o Excel'+(e?.code?` (${e.code})`:'')+'.')}
  finally{if(btn){btn.disabled=false;btn.textContent=t0}}
}
async function gerarVersaoPlan(pl){
  const E=S.eventos.get(pl.eventoId); const C=calcPlan(pl); if(!C.itens){toast('A planilha está vazia.');return}
  let csv='';try{const {wb}=await workbookPlan(pl,E);const buf=await wb.xlsx.writeBuffer();await loadXLSX().catch(()=>{});if(window.XLSX){const w2=XLSX.read(buf,{type:'array'});csv=w2.SheetNames.map(n=>`### Aba: ${n}\n`+XLSX.utils.sheet_to_csv(w2.Sheets[n],{blankrows:false})).join('\n').slice(0,150000)}}catch(e){}
  const COLS=[['qtd.','QTD.'],['per.','PER.'],['valor unit.','VALOR UNIT.'],['subtotal','SUBTOTAL'],['honorarios','HONORÁRIOS'],['custo fin.','CUSTO FIN.'],['impostos','IMPOSTOS'],['total geral','TOTAL GERAL']];
  const vistos={};const linhas=C.cats.flatMap(c=>c.rows.filter(r=>r.inc).map(r=>{let k=norm(r.it.n||'item');vistos[k]=(vistos[k]||0)+1;if(vistos[k]>1)k+='#'+vistos[k];
    return {k,a:c.cn,it:r.num,d:r.it.n||'(sem descrição)',v:r.tot,q:+r.it.q||0,c:{'qtd.':+r.it.q||0,'per.':+r.it.p||0,'valor unit.':+r.it.u||0,'subtotal':r.sub,'honorarios':r.fee,'custo fin.':r.fin,'impostos':r.tax,'total geral':r.tot}}}));
  const n=Math.max(0,...list('versoes',E.id).map(v=>v.n||0))+1;
  const cxh=await csvParaVersao(csv,E.id,pl.nome);if(!cxh)return;
  const o=await save('versoes',{eventoId:E.id,n,origem:'hub',planilhaId:pl.id,label:`${E.proposta?'Proposta '+E.proposta:'Proposta'} v${n}`,nota:`Gerada no hub a partir de "${pl.nome}"`,arquivo:`${pl.nome} (hub)`,data:isoHoje(),total:C.tot,origemTotal:'Totais da planilha do hub',linhas,colunas:COLS.map(([k,l])=>({k,l})),totKey:'total geral',...cxh},`Versão v${n} da proposta gerada pela planilha "${pl.nome}" — total ${brl(C.tot)}`);
  if(o){const cur=S.planilhas.get(pl.id);await save('planilhas',{...cur,versaoId:o.id,versaoN:n,rev:(cur.rev||0)+1});toast(`Versão v${n} registrada. Ela já aparece na comparação de versões.`)}
}

/* ============ VERSÕES DO EXCEL ============ */
const numBR=c=>{if(typeof c==='number')return isFinite(c)?c:null;if(typeof c!=='string')return null;let t=c.replace(/[\s ]/g,'').replace(/^R\$/i,'').replace(/^-R\$/i,'-');
  let neg=false; if(/^\(.*\)$/.test(t)){neg=true;t=t.slice(1,-1).replace(/^R\$/i,'')}
  if(!/^-?[\d.,]+$/.test(t)||!/\d/.test(t))return null;
  let x=t; if(/,\d{1,2}$/.test(x))x=x.replace(/\./g,'').replace(',','.'); else if(/\.\d{3}(\.|$)/.test(x)&&!/,/.test(x))x=x.replace(/\./g,''); else x=x.replace(/,/g,'');
  const n=parseFloat(x);return isFinite(n)?(neg?-n:n):null};
const isTotal=d=>/\btotal\b|subtotal|investimento\s+total|valor\s+final/i.test(d);
const RXN=/descri|discrimina|especifica|produto|servi[cç]o|nome|escopo|detalh|material|equipamento|^item$|^itens$/;
const RX={item:/^item$|^itens$|^c[oó]d|^n[º°o]?\.?$|^#$|^ref/,tot:/total/,val:/valor|pre[cç]o|r\$/,qtd:/^qtd|quant/,unit:/unit/};
const colL=i=>{let s='';i++;while(i>0){const m=(i-1)%26;s=String.fromCharCode(65+m)+s;i=Math.floor((i-1)/26)}return s};
// cfg: {h, cNome, cItem, cTot, cQtd} ou null (leitura livre)
const RXDI=/descri[cç][aã]o\s*(de|dos|do|das)?\s*ite/;
const HK=/descri|qtd|quant|tipo|^per\.?$|valor|subtotal|total|imposto|taxa|^item$|n[º°o]\.?\s*item|unit|di[aá]ria|honor|custo/;
// rótulos de coluna: junta as linhas de cabeçalho (inclusive cabeçalhos repetidos por seção)
function colLabels(rows,h){
  const lab=[];
  rows.slice(0,Math.max(60,(h||0)+1)).forEach(r=>{r=r||[];const st=r.map(x=>typeof x==='string'?x.replace(/\s+/g,' ').trim():'');
    if(st.filter(x=>x&&HK.test(norm(x))).length<3)return;
    st.forEach((x,j)=>{if(!x||numBR(x)!==null)return;if(RXDI.test(norm(x))||!lab[j])lab[j]=x})});
  return lab;
}
function extrairSheet(aba,rows,cfg){
  const linhas=[],tots=[]; let hdr=[];
  if(cfg){hdr=colLabels(rows,cfg.h); if(cfg.h>=0)(rows[cfg.h]||[]).forEach((x,j)=>{if(typeof x==='string'&&x.trim()&&!hdr[j])hdr[j]=x.trim()})}
  rows.forEach((r,ri)=>{r=r||[];
    const txt=r.filter(c=>typeof c==='string'&&c.trim()&&numBR(c)===null).map(c=>c.trim()); const nums=r.map(numBR).filter(n=>n!==null);
    const tl=txt.find(t=>isTotal(t)); if(tl&&nums.length&&(!cfg||ri>cfg.h)){const v=cfg&&cfg.cTot>=0&&numBR(r[cfg.cTot])!==null?numBR(r[cfg.cTot]):nums[nums.length-1];tots.push({d:tl,v});return}
    let it='',d='',v=null,q=null,c={};
    if(cfg){ if(ri<=cfg.h)return; d=String(r[cfg.cNome]??'').replace(/\s+/g,' ').trim(); if(!d||numBR(d)!==null||RXDI.test(norm(d)))return; v=numBR(r[cfg.cTot]); if(v===null)return;
      it=cfg.cItem>=0?String(r[cfg.cItem]??'').trim():''; q=cfg.cQtd>=0?numBR(r[cfg.cQtd]):null;
      hdr.forEach((hname,j)=>{if(!hname||j===cfg.cNome||j===cfg.cItem)return;const n=numBR(r[j]);if(n!==null)c[norm(hname)]=n}); }
    else { if(!txt.length||!nums.length)return; d=txt.slice(0,2).join(' — ').slice(0,160); v=nums[nums.length-1]; const f=r.find(c=>c!==null&&c!==undefined&&String(c).trim()!=='');it=(typeof f==='number'||(typeof f==='string'&&f.trim().length<=6&&f.trim()!==d))?String(f).trim():''}
    linhas.push({a:aba,it,d:d.slice(0,200),v,q,c});
  });
  const colunas=cfg?hdr.map((hname,j)=>({k:norm(hname||''),l:hname,j})).filter(x=>x.k&&x.j!==cfg.cNome&&x.j!==cfg.cItem&&linhas.some(l=>l.c[x.k]!==undefined)):[];
  const totKey=cfg&&hdr[cfg.cTot]?norm(hdr[cfg.cTot]):'';
  return {linhas,tots,colunas,totKey};
}
function cfgModelo(rows){ // planilhas com coluna "Descrição de Itens" (modelo RSTCOM/BFREES)
  let iD=-1,cN=-1;
  for(let i=0;i<Math.min(rows.length,80);i++){const j=(rows[i]||[]).findIndex(x=>typeof x==='string'&&RXDI.test(norm(x)));if(j>=0){iD=i;cN=j;break}}
  if(iD<0)return null;
  const lab=colLabels(rows,iD).map(x=>norm(x||''));
  let h=iD; for(let i=0;i<iD;i++){const r=rows[i]||[];if(r.filter(x=>typeof x==='string'&&HK.test(norm(x))).length>=3){h=i;break}}
  const usaveis=j=>rows.slice(h+1).filter(r=>r&&typeof r[cN]==='string'&&r[cN].trim()&&!RXDI.test(norm(r[cN]))&&numBR(r[j])!==null).length;
  let cTot=lab.findIndex(x=>/total\s*geral/.test(x)); if(cTot<0||!usaveis(cTot)){cTot=-1;lab.forEach((x,j)=>{if(/total/.test(x)&&usaveis(j))cTot=j})}
  if(cTot<0)lab.forEach((x,j)=>{if(/valor|pre[cç]o/.test(x)&&usaveis(j))cTot=j});
  if(cTot<0)return null;
  let cItem=lab.findIndex(x=>/n[º°o]\.?\s*item/.test(x)); if(cItem<0)cItem=lab.findIndex((x,j)=>j!==cN&&RX.item.test(x));
  return {h,cNome:cN,cItem,cTot,cQtd:lab.findIndex(x=>RX.qtd.test(x))};
}
function cfgAuto(rows){
  const mod=cfgModelo(rows); if(mod&&extrairSheet('',rows,mod).linhas.length)return mod;
  const cands=[null];
  for(let i=0;i<Math.min(rows.length,40);i++){const c=(rows[i]||[]).map(x=>typeof x==='string'?norm(x):'');
    if(!c.some(x=>RXN.test(x)))continue; const temV=c.some(x=>RX.tot.test(x)||RX.val.test(x)); if(!temV)continue;
    const pref=c.findIndex(x=>RXDI.test(x)); const pref2=c.findIndex(x=>/^descri/.test(x));
    const nomes=pref>=0?[pref]:pref2>=0?[pref2]:c.map((x,j)=>RXN.test(x)?j:-1).filter(j=>j>=0); const vals=[];c.forEach((x,j)=>{if(RX.tot.test(x))vals.unshift(j);else if(RX.val.test(x))vals.push(j)});
    const ci=c.findIndex(x=>RX.item.test(x)), cq=c.findIndex(x=>RX.qtd.test(x));
    nomes.forEach(n=>vals.forEach(t=>{if(t!==n)cands.push({h:i,cNome:n,cItem:ci!==n?ci:-1,cTot:t,cQtd:cq})}));
  }
  let best=null,bn=-1;
  cands.forEach(cfg=>{const r=extrairSheet('',rows,cfg);const n=r.linhas.length+(cfg?0.5:0);if(n>bn){bn=n;best=cfg}});
  return best;
}
function extrairLinhas(sheets,map){ // sheets:[{nome,rows}], map opcional {aba:cfg}
  let linhas=[],tots=[]; const usados={}; let colunas=[],totKey='';
  for(const {nome:aba,rows} of sheets){
    const cfg=map&&map.aba===aba?map.cfg:(map&&map.aba?undefined:cfgAuto(rows)); if(cfg===undefined)continue;
    const r=extrairSheet(aba,rows,cfg); usados[aba]=cfg; linhas=linhas.concat(r.linhas); tots=tots.concat(r.tots);
    r.colunas.forEach(x=>{if(!colunas.some(y=>y.k===x.k))colunas.push({k:x.k,l:x.l})}); if(!totKey&&r.linhas.length)totKey=r.totKey;
  }
  const vistos={}; linhas=linhas.slice(0,1500).map(l=>{let k=norm(l.d);vistos[k]=(vistos[k]||0)+1;if(vistos[k]>1)k+='#'+vistos[k];return {...l,k}});
  const geral=tots.filter(t=>/total\s*geral|valor\s*total|investimento\s*total|valor\s*final|total\s*final/i.test(t.d));
  let total,origemTotal;
  if(geral.length){total=Math.max(...geral.map(t=>t.v));origemTotal=geral.find(t=>t.v===total).d}
  else if(tots.length){total=Math.max(...tots.map(t=>t.v));origemTotal=tots.find(t=>t.v===total).d}
  else {total=linhas.reduce((s,l)=>s+l.v,0);origemTotal='soma das linhas (nenhuma linha "Total" encontrada)'}
  return {linhas,total,origemTotal,usados,colunas,totKey};
}
async function lerSheets(file){
  await loadXLSX();
  const wb=XLSX.read(await file.arrayBuffer(),{type:'array'}); let csv=''; const sheets=[];
  for(const nome of wb.SheetNames){const ws=wb.Sheets[nome]; if(!ws)continue;
    csv+=`### Aba: ${nome}\n`+XLSX.utils.sheet_to_csv(ws,{blankrows:false,strip:true})+'\n';
    sheets.push({nome,rows:XLSX.utils.sheet_to_json(ws,{header:1,raw:true,blankrows:false})})}
  return {sheets,csv};
}
const LCACHE=new Map();
function linhasVersao(v){ // relê do CSV guardado para versões antigas aproveitarem o leitor novo
  if(v.origem==='hub')return {linhas:v.linhas||[],colunas:v.colunas||[],totKey:v.totKey||''};
  const ck=v.id+':'+(v.atualizadoEm||''); if(LCACHE.has(ck))return LCACHE.get(ck);
  let out={linhas:v.linhas||[],colunas:[],totKey:''};
  if(!window.XLSX&&v.csv&&!v.csvTruncado){loadXLSX().then(()=>{LCACHE.clear();schedule()}).catch(()=>{});return out}  // ainda carregando o leitor: redesenha quando chegar
  if(window.XLSX&&v.csv&&!v.csvTruncado&&v.csv.length<150000){try{const parts=v.csv.split(/^### Aba: /m).filter(Boolean).map(sec=>{const i=sec.indexOf('\n');const nome=sec.slice(0,i);const wb=XLSX.read(sec.slice(i+1),{type:'string',raw:false});const ws=wb.Sheets[wb.SheetNames[0]];return {nome,rows:XLSX.utils.sheet_to_json(ws,{header:1,raw:true,blankrows:false})}});
    const mod=parts.some(pp=>cfgModelo(pp.rows)); const r=extrairLinhas(parts,mod?null:(v.map||null)); if(r.linhas.length)out=r}catch(e){}}
  LCACHE.set(ck,out); return out;
}
function diffVersoes(A,B){
  const LA=linhasVersao(A), LB=linhasVersao(B);
  const la=LA.linhas.filter(l=>!isTotal(l.d)), lb=LB.linhas.filter(l=>!isTotal(l.d));
  const ma=new Map(la.map(l=>[l.k,l])), mb=new Map(lb.map(l=>[l.k,l]));
  const mk=(st,a,b)=>{const base=b||a;const va=a?a.v:null,vb=b?b.v:null;const dif=(vb||0)-(va||0);
    return {st,it:(b&&b.it)||(a&&a.it)||'',d:base.d,a:va,b:vb,ca:a?a.c||{}:{},cb:b?b.c||{}:{},qa:a?a.q:null,qb:b?b.q:null,dif,pct:st==='incluido'?null:st==='retirado'?-100:(va?dif/Math.abs(va)*100:null)}};
  // ordem do Excel: segue a versão nova; itens retirados entram logo após o item que os antecedia na versão anterior
  const apos=new Map(); let prev='__inicio';
  la.forEach(l=>{if(mb.has(l.k))prev=l.k;else{if(!apos.has(prev))apos.set(prev,[]);apos.get(prev).push(l)}});
  const rows=[]; const pushRem=k=>(apos.get(k)||[]).forEach(l=>rows.push(mk('retirado',l,null)));
  pushRem('__inicio');
  lb.forEach(l=>{const a=ma.get(l.k); if(!a)rows.push(mk('incluido',null,l)); else {const dif=l.v-a.v; rows.push(mk(Math.abs(dif)<=0.005?'manteve':dif>0?'aumentou':'diminuiu',a,l))} pushRem(l.k)});
  // colunas com o mesmo nome nas duas versões, na ordem do Excel enviado
  const kA=new Set(LA.colunas.map(c=>c.k)); const colunas=LB.colunas.filter(c=>kA.has(c.k));
  const totKey=LB.totKey&&kA.has(LB.totKey)?LB.totKey:(colunas.length?colunas[colunas.length-1].k:'');
  const c=k=>rows.filter(r=>r.st===k);
  const tA=A.total||0,tB=B.total||0;
  return {rows,colunas,totKey,mud:[...c('aumentou'),...c('diminuiu')].sort((x,y)=>Math.abs(y.dif)-Math.abs(x.dif)),add:c('incluido'),rem:c('retirado'),man:c('manteve'),tA,tB,dif:tB-tA,pct:tA?(tB-tA)/Math.abs(tA)*100:null,subiram:c('aumentou').length,caíram:c('diminuiu').length};
}
const pctTxt=p=>p===null||!isFinite(p)?'—':(p>0?'+':'')+p.toFixed(1).replace('.',',')+'%';
const difTxt=v=>(v>0?'+':'')+brl(v);
function blocoVersoes(ev){
  const vs=list('versoes',ev.id).sort((a,b)=>a.n-b.n);
  if(!UI.cmp||UI.cmp.ev!==ev.id||!vs.some(v=>v.id===UI.cmp.a)||!vs.some(v=>v.id===UI.cmp.b)) UI.cmp={ev:ev.id,a:vs[vs.length-2]?.id||'',b:vs[vs.length-1]?.id||'',ia:''};
  const A=S.versoes.get(UI.cmp.a), B=S.versoes.get(UI.cmp.b);
  const linhasV=vs.map((v,i)=>{const prev=vs[i-1];const p=prev&&prev.total?(v.total-prev.total)/Math.abs(prev.total)*100:null;
    return `<tr><td class="mono"><b>v${v.n}</b></td><td><b>${esc(v.label)}</b>${v.nota?`<div class="small muted">${esc(v.nota)}</div>`:''}</td><td class="small">${esc(v.arquivo)}${v.link?`<br><a href="${esc(v.link)}" target="_blank" rel="noopener">abrir original</a>`:''}</td><td class="mono small">${fdt(v.criadoEm)}</td><td class="small">${v.criadoPor?`<span data-uid="${esc(v.criadoPor)}" data-suf=""></span>`:'—'}</td><td class="r num"><b>${brl(v.total)}</b></td><td class="r num delta ${p>0?'up1':p<0?'dn1':''}">${prev?pctTxt(p):'—'}</td><td class="r"><button class="btn sm ghost" data-act="del" data-c="versoes" data-id="${v.id}" data-ro>Excluir</button></td></tr>`}).join('');
  let cmp='';
  if(vs.length>=2&&A&&B){const D=diffVersoes(A,B);
    const opt=sel=>vs.map(v=>`<option value="${v.id}" ${v.id===sel?'selected':''}>v${v.n} — ${esc(v.label)}</option>`).join('');
    const ST={aumentou:['ok','▲ Aumentou'],diminuiu:['crit','▼ Diminuiu'],manteve:['','= Manteve'],incluido:['ok','+ Incluído'],retirado:['crit','✕ Retirado']};
    const cor=v=>v>0.005?'var(--ok)':v<-0.005?'var(--crit)':'var(--muted)';
    const f=UI.cmp.f||'todos'; const cnt={todos:D.rows.length,aumentou:D.subiram,diminuiu:D.caíram,manteve:D.man.length,incluido:D.add.length,retirado:D.rem.length};
    const filtrados=f==='todos'?D.rows:D.rows.filter(r=>r.st===f);
    const temIt=D.rows.some(r=>r.it);
    const qtxt=r=>r.qa!=null&&r.qb!=null&&r.qa!==r.qb?`<div class="small muted">qtd ${r.qa} → ${r.qb}</div>`:'';
    cmp=`<div class="card"><div class="row" style="margin-bottom:12px"><h3 style="margin:0">Comparar versões</h3><span class="spacer"></span>
      <label class="small muted" for="cmpA">De</label><select id="cmpA" class="btn" data-cmp="a">${opt(UI.cmp.a)}</select>
      <label class="small muted" for="cmpB">Para</label><select id="cmpB" class="btn" data-cmp="b">${opt(UI.cmp.b)}</select></div>
     <div class="grid g4">
      <div class="kpi"><span class="v">${brl(D.tA)}</span><span class="l">Total v${A.n}</span></div>
      <div class="kpi"><span class="v">${brl(D.tB)}</span><span class="l">Total v${B.n}</span></div>
      <div class="kpi"><span class="v" style="color:${cor(D.dif)}">${difTxt(D.dif)}</span><span class="l">Diferença em R$</span></div>
      <div class="kpi"><span class="v" style="color:${cor(D.dif)}">${pctTxt(D.pct)}</span><span class="l">Variação do total</span></div></div>
     <div class="seg2" role="group" aria-label="Filtrar itens" style="margin:14px 0 10px;flex-wrap:wrap">${[['todos','Todos'],['aumentou','Aumentaram'],['diminuiu','Diminuíram'],['manteve','Mantidos'],['incluido','Incluídos'],['retirado','Retirados']].map(([k,l])=>`<button class="${f===k?'on':''}" data-act="cmpF" data-v="${k}">${l} (${cnt[k]})</button>`).join('')}</div>
     ${(()=>{const COLS0=D.colunas.length?D.colunas:[{k:'__v',l:'Valor'}]; const COLS=[...COLS0.filter(c=>c.k===D.totKey),...COLS0.filter(c=>c.k!==D.totKey)]; const isTot=k=>k===D.totKey||k==='__v';
       const val=(r,lado,k)=>k==='__v'?(lado==='a'?r.a:r.b):(lado==='a'?r.ca[k]:r.cb[k]);
       const nf=(k,v)=>v==null?'<span class="muted">—</span>':(k==='__v'||/valor|pre[cç]o|total|taxa|custo|imposto|honor|r\$/.test(k)?(Math.abs(v)<1000&&v%1?v.toLocaleString('pt-BR',{style:'currency',currency:'BRL'}):brl(v)):v.toLocaleString('pt-BR',{maximumFractionDigits:2}));
       const head1=`<tr>${temIt?'<th rowspan="2">Item</th>':''}<th rowspan="2">Descrição de Itens</th>${COLS.map(c=>`<th class="r" colspan="${isTot(c.k)?4:2}" style="border-left:1px solid var(--line);text-align:center">${esc(c.l)}</th>`).join('')}<th rowspan="2">Situação</th></tr>`;
       const head2=`<tr>${COLS.map(c=>`<th class="r" style="border-left:1px solid var(--line)">v${A.n}</th><th class="r">v${B.n}</th>${isTot(c.k)?'<th class="r">Diferença</th><th class="r">%</th>':''}`).join('')}</tr>`;
       const body=filtrados.map(r=>`<tr>${temIt?`<td class="mono small">${esc(r.it||'')}</td>`:''}<td>${esc(r.d)}${qtxt(r)}</td>${COLS.map(c=>{const va=val(r,'a',c.k),vb=val(r,'b',c.k);const ch=va!=null&&vb!=null&&Math.abs(vb-va)>0.005;
           return `<td class="r num" style="border-left:1px solid var(--line)">${nf(c.k,va)}</td><td class="r num" style="${ch?`color:${cor(vb-va)};font-weight:600`:''}">${nf(c.k,vb)}</td>${isTot(c.k)?`<td class="r num" style="color:${cor(r.dif)};font-weight:600">${Math.abs(r.dif)<=0.005?'R$ 0':difTxt(r.dif)}</td><td class="r num" style="color:${cor(r.dif)};font-weight:600">${r.st==='incluido'?'novo':r.st==='retirado'?'-100%':pctTxt(r.pct)}</td>`:''}`}).join('')}<td><span class="pill ${ST[r.st][0]}">${ST[r.st][1]}</span></td></tr>`).join('')||`<tr><td colspan="30" class="muted">Nenhum item nesta situação.</td></tr>`;
       const ti=COLS.findIndex(c=>isTot(c.k)); const antes=COLS.slice(0,ti).length*2;
       const total=f==='todos'?`<tr><td colspan="${(temIt?2:1)+antes}"><b>Total da proposta</b> <span class="small muted">(linha de total da planilha)</span></td><td class="r num" style="border-left:1px solid var(--line)"><b>${brl(D.tA)}</b></td><td class="r num"><b>${brl(D.tB)}</b></td><td class="r num" style="color:${cor(D.dif)};font-weight:700">${difTxt(D.dif)}</td><td class="r num" style="color:${cor(D.dif)};font-weight:700">${pctTxt(D.pct)}</td><td colspan="${(COLS.length-ti-1)*2+1}"></td></tr>`:'';
       return `<div class="tblwrap"><table><thead>${head1}${head2}</thead><tbody>${body}${total}</tbody></table></div>`})()}
     <p class="small muted">Itens na ordem do Excel enviado e comparados pela Descrição de Itens; as colunas com o mesmo nome nas duas versões aparecem lado a lado. Verde = valor subiu ou item incluído; vermelho = valor caiu ou item retirado.</p>
     <div class="row" style="margin-top:8px"><button class="btn ai" data-act="cmpIA" ${UI.busy?'disabled':''}>Analisar a comparação com IA</button></div>
     <div class="aiout" id="cmpOut">${UI.cmp.ia?esc(UI.cmp.ia):''}</div></div>`}
  return `<div class="card"><div class="row" style="margin-bottom:10px"><h3 style="margin:0">Versões da proposta enviadas ao cliente (Excel)</h3><span class="pill acc">${vs.length} versão(ões)</span>${ev.proposta?`<span class="pill">Proposta Nº ${esc(ev.proposta)}</span>`:''}</div>
   <label class="up" for="xlsIn"><span style="font-size:22px">⬆</span><span><b>Subir nova versão</b><br><span class="small muted">Arquivo .xlsx, .xls ou .csv. A planilha é lida aqui no navegador e o hub guarda o conteúdo para comparar.</span></span><input id="xlsIn" type="file" accept=".xlsx,.xls,.xlsm,.csv" style="display:none" ${READONLY?'disabled':''}></label>
   ${vs.length?`<div class="tblwrap" style="margin-top:12px"><table class="vtbl"><thead><tr><th>Versão</th><th>Descrição</th><th>Arquivo</th><th>Enviado em</th><th>Por</th><th class="r">Total</th><th class="r">vs. anterior</th><th></th></tr></thead><tbody>${linhasV}</tbody></table></div>`:'<p class="muted small" style="margin:10px 0 0">Nenhuma versão ainda. Suba o Excel da proposta enviada ao cliente.</p>'}
   ${vs.length===1?'<p class="small muted">Suba uma segunda versão para comparar.</p>':''}</div>${cmp}`;
}
let UPL=null; // {f, sheets, csv}
document.addEventListener('change',async e=>{
  if(e.target.dataset?.cmp){UI.cmp[e.target.dataset.cmp]=e.target.value;UI.cmp.ia='';render();return}
  if(e.target.id==='mpAba'){desenharMapa(e.target.value);return}
  if(e.target.id!=='xlsIn')return; const f=e.target.files?.[0]; e.target.value=''; const E=ev(); if(!f||!E)return;
  if(f.size>15e6){toast('Arquivo muito grande (máx. 15 MB).');return}
  toast('Lendo a planilha…');
  let x; try{x=await lerSheets(f)}catch(err){toast(err?.message==='lib'?'O leitor de Excel não carregou. Recarregue a página.':'Não consegui abrir esse arquivo. Se tiver senha, salve uma cópia sem proteção.');return}
  if(!x.sheets.some(s=>s.rows.length)){toast('A planilha está vazia.');return}
  UPL={f,...x};
  const temModelo=x.sheets.some(sh=>cfgModelo(sh.rows));
  const mapa=E.mapaExcel; let r=null,usado=null;
  if(!temModelo&&mapa&&x.sheets.some(s=>s.nome===mapa.aba)){r=extrairLinhas(x.sheets,mapa);usado=mapa}
  if(!r||!r.linhas.length){r=extrairLinhas(x.sheets);usado=null}
  if(!r.linhas.length){abrirMapa(null,'Não consegui identificar sozinho as colunas desta planilha. Indique abaixo onde estão o nome do item e o valor.');return}
  confirmarVersao(r,usado);
});
const CSV_MAX_DOC=120000;
async function csvParaVersao(csv,evId,nome){csv=csv||'';if(csv.length<=CSV_MAX_DOC)return {csv};
  toast('Planilha grande: guardando o conteúdo completo em partes…');
  try{const fid=await guardarTexto(csv,evId,'conteúdo de '+(nome||'versão'));return fid?{csv:'',csvFid:fid}:{csv:'',csvTruncado:true}}
  catch(e){toast('Não foi possível guardar o conteúdo completo da planilha. Tente de novo.');return null}}
function confirmarVersao(r,map){
  const E=ev(), {f,csv}=UPL; const n=Math.max(0,...list('versoes',E.id).map(v=>v.n||0))+1;
  modal(`Nova versão — v${n}`,[{k:'label',l:'Nome da versão',req:true,full:true},{k:'nota',l:'O que mudou / contexto (opcional)',t:'textarea'},{k:'link',l:'Link do arquivo original no Drive/SharePoint (opcional)',t:'url',full:true}],
    {label:`${E.proposta?'Proposta '+E.proposta:'Proposta'} v${n}`},
    async v=>{const cx=await csvParaVersao(csv,E.id,f.name);if(!cx)return;const o=await save('versoes',{eventoId:E.id,n,label:v.label,nota:v.nota,link:v.link,arquivo:f.name,data:isoHoje(),total:r.total,origemTotal:r.origemTotal,linhas:r.linhas,...cx,map:map||null},`Versão v${n} da proposta enviada (${f.name}) — total ${brl(r.total)}`);
      if(o){if(map)await save('eventos',{...ev(),mapaExcel:map});UPL=null;UI.cmp={ev:E.id,a:list('versoes',E.id).sort((a,b)=>a.n-b.n).slice(-2)[0].id,b:o.id,ia:''};toast(`v${n} salva. Total: ${brl(r.total)}.`);render()}},
    `<span class="small muted">${r.linhas.length} itens lidos · total <b>${brl(r.total)}</b> (${esc(r.origemTotal)}) · <a href="#" data-act="ajustarMapa">ajustar colunas</a></span>`);
}
function abrirMapa(_,aviso){
  const {sheets}=UPL; const aba=(ev().mapaExcel&&sheets.find(s=>s.nome===ev().mapaExcel.aba))?ev().mapaExcel.aba:(sheets.find(s=>s.rows.length)||sheets[0]).nome;
  $('#modal').innerHTML=`<div class="row"><h2>Indicar colunas da planilha</h2><span class="spacer"></span><button class="btn ghost" data-act="fechar">✕</button></div>
   ${aviso?`<p class="banner">${esc(aviso)}</p>`:''}<div id="mpBody"></div>`;
  $('#scrim').classList.add('on'); $('#modal').style.width='min(1000px,100%)'; desenharMapa(aba);
}
function desenharMapa(aba){
  const sh=UPL.sheets.find(s=>s.nome===aba)||UPL.sheets[0]; const rows=sh.rows.slice(0,25); const nc=Math.min(26,Math.max(1,...rows.map(r=>(r||[]).length)));
  const auto=(ev().mapaExcel&&ev().mapaExcel.aba===aba?ev().mapaExcel.cfg:null)||cfgAuto(sh.rows)||{h:-1,cNome:-1,cItem:-1,cTot:-1,cQtd:-1};
  const sel=(id,lbl,val,opt)=>`<div class="fld"><label for="${id}">${lbl}</label><select id="${id}">${opt?'<option value="-1">— nenhuma —</option>':''}${Array.from({length:nc},(_,i)=>`<option value="${i}" ${val===i?'selected':''}>Coluna ${colL(i)}${typeof (rows[Math.max(0,auto.h)]||[])[i]==='string'&&auto.h>=0?' · '+esc(String(rows[auto.h][i]).slice(0,24)):''}</option>`).join('')}</select></div>`;
  const cell=c=>{if(c===null||c===undefined)return '';const n=typeof c==='number'?c:null;return n!==null?n.toLocaleString('pt-BR'):esc(String(c).slice(0,40))};
  $('#mpBody').innerHTML=`<div class="form" style="grid-template-columns:repeat(auto-fit,minmax(170px,1fr))">
     ${UPL.sheets.length>1?`<div class="fld"><label for="mpAba">Aba</label><select id="mpAba">${UPL.sheets.map(s=>`<option ${s.nome===sh.nome?'selected':''}>${esc(s.nome)}</option>`).join('')}</select></div>`:''}
     <div class="fld"><label for="mpH">Linha do cabeçalho</label><select id="mpH"><option value="-1">Sem cabeçalho</option>${rows.map((_,i)=>`<option value="${i}" ${auto.h===i?'selected':''}>Linha ${i+1}</option>`).join('')}</select></div>
     ${sel('mpNome','Nome do item *',auto.cNome)}${sel('mpItem','Nº / código do item',auto.cItem,true)}${sel('mpTot','Valor (total da linha) *',auto.cTot)}${sel('mpQtd','Quantidade',auto.cQtd,true)}</div>
   <p class="small muted">Prévia das primeiras linhas da aba "${esc(sh.nome)}" (as linhas da planilha começam em 1, sem contar linhas vazias):</p>
   <div class="tblwrap" style="max-height:300px;overflow:auto;border:1px solid var(--line);border-radius:6px"><table class="small"><thead><tr><th></th>${Array.from({length:nc},(_,i)=>`<th>${colL(i)}</th>`).join('')}</tr></thead><tbody>${rows.map((r,i)=>`<tr><td class="muted">${i+1}</td>${Array.from({length:nc},(_,j)=>`<td style="white-space:nowrap">${cell((r||[])[j])}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
   <div class="row"><span id="mpRes" class="small muted"></span><span class="spacer"></span><button class="btn" data-act="mpTestar">Testar leitura</button><button class="btn pri" data-act="mpOk">Usar estas colunas</button></div>`;
}
function lerMapa(){const g=id=>+($('#'+id)?.value??-1);const aba=$('#mpAba')?.value||UPL.sheets.find(s=>s.rows.length)?.nome||UPL.sheets[0].nome;
  return {aba,cfg:{h:g('mpH'),cNome:g('mpNome'),cItem:g('mpItem'),cTot:g('mpTot'),cQtd:g('mpQtd')}}}
async function cmpIA(){
  const A=S.versoes.get(UI.cmp.a),B=S.versoes.get(UI.cmp.b),E=ev(); if(!A||!B||!SAMPLE||UI.busy)return;
  const D=diffVersoes(A,B); UI.busy=true; UI.cmp.ia='Analisando…'; render();
  const resumo=`Total v${A.n}: ${brl(D.tA)} | Total v${B.n}: ${brl(D.tB)} | Diferença: ${difTxt(D.dif)} (${pctTxt(D.pct)})\nItens alterados (top 30): ${D.mud.slice(0,30).map(m=>`${m.d}: ${brl(m.a)} → ${brl(m.b)} (${pctTxt(m.pct)})`).join('; ')}\nIncluídos: ${D.add.slice(0,20).map(l=>l.d+' '+brl(l.b)).join('; ')||'nenhum'}\nRemovidos: ${D.rem.slice(0,20).map(l=>l.d+' '+brl(l.a)).join('; ')||'nenhum'}`;
  const prompt=`${SYS}\n\nCompare duas versões da proposta comercial (planilha Excel enviada ao cliente) do evento "${E.nome}" para o cliente ${E.cliente||''}, proposta Nº ${E.proposta||'—'}.\nEscreva em texto simples (sem tabelas markdown), com estas seções:\n1. RESUMO: total de cada versão, diferença em R$ e em %.\n2. O QUE AUMENTOU: itens, valor antes e depois e % de aumento.\n3. O QUE DIMINUIU: idem.\n4. INCLUÍDOS E REMOVIDOS.\n5. MUDANÇAS DE ESCOPO, QUANTIDADES, DIÁRIAS, IMPOSTOS OU CONDIÇÕES que aparecem nas planilhas.\n6. LEITURA COMERCIAL: o que a mudança sinaliza na negociação e riscos para a margem.\nUse os números da comparação calculada abaixo como base e confira nas planilhas. Se a detecção do total parecer errada, diga isso.\n\nCOMPARAÇÃO CALCULADA:\n${resumo}\n\nVERSÃO A — ${A.label} (${A.arquivo}), nota: ${A.nota||'—'}\n${A.csv.slice(0,45000)}\n\nVERSÃO B — ${B.label} (${B.arquivo}), nota: ${B.nota||'—'}\n${B.csv.slice(0,45000)}`;
  try{const r=await SAMPLE(prompt,{cache:false,modelTier:'default',onText:({text})=>{UI.cmp.ia=text;const o=document.getElementById('cmpOut');if(o)o.textContent=text}});UI.cmp.ia=r.text}
  catch(e){UI.cmp.ia=e?.code==='rate_limited'?'Limite de uso atingido. Tente em instantes.':'Não foi possível analisar agora.'}
  UI.busy=false; render();
}

let ASSETS=null, DOWNLOADS=null;
const b64=buf=>{let s='';const u=new Uint8Array(buf);for(let i=0;i<u.length;i+=0x8000)s+=String.fromCharCode.apply(null,u.subarray(i,i+0x8000));return btoa(s)};
const unb64=t=>{const s=atob(t);const u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return u};
let UPLOADS=0;
const mb=n=>(n/1e6).toLocaleString('pt-BR',{maximumFractionDigits:1})+' MB';
async function enviarArquivo(f,evId){
  UPLOADS++;try{
  { // todo anexo vai para a pasta "arquivos" do Supabase
    if(f.size>HUB_ARQ.limite){toast(`${f.name} tem ${mb(f.size)}. O limite por arquivo é ${mb(HUB_ARQ.limite)}.`,8000);return null}
    try{const sn=await DB.collection('arquivos').where('eventoId','==',evId).get();const ja=(sn.docs||[]).map(d=>d.data()).find(m=>m&&m.nome===f.name&&m.tamanho===f.size);
      if(ja&&!await confirmar('Arquivo já enviado',`<p><b>${esc(f.name)}</b> (${mb(f.size)}) já foi enviado para este job${ja.criadoEm?' em '+new Date(ja.criadoEm).toLocaleString('pt-BR',{dateStyle:'short',timeStyle:'short'}):''}.</p><p class="small muted">Enviar de novo cria uma segunda cópia.</p>`,'Enviar mesmo assim')){toast('Envio cancelado.');return null}}catch(e){}
    toast(`Enviando ${f.name}…`,120000);
    try{const fid=uid();const caminho=await HUB_ARQ.enviar(f,evId||'geral',fid);
      await DB.collection('arquivos').doc(fid).set({id:fid,nome:f.name,tipo:f.type||'',tamanho:f.size,partes:0,storage:caminho,eventoId:evId||null,criadoEm:Date.now(),criadoPor:ME||null});
      toast(`${f.name} enviado.`);return {fid,nome:f.name,tipo:f.type||'',data:isoHoje()};
    }catch(e){toast('Não foi possível enviar o arquivo'+(e?.code?` (${e.code})`:'')+'. Tente de novo.',8000);return null}
  }
  }finally{UPLOADS--}
}
/* não deixa começar outro envio enquanto um arquivo ainda está subindo */
document.addEventListener('click',e=>{if(!UPLOADS)return;const t=e.target.closest&&e.target.closest('label[for],input[type=file]');if(!t)return;
  const inp=t.tagName==='INPUT'?t:document.getElementById(t.getAttribute('for'));if(inp&&inp.type==='file'){e.preventDefault();e.stopPropagation();toast('Aguarde: ainda há um arquivo sendo enviado.')}},true);
document.addEventListener('submit',e=>{if(UPLOADS&&e.target.querySelector&&e.target.querySelector('input[type=file]')&&[...e.target.querySelectorAll('input[type=file]')].some(i=>i.files&&i.files.length)){e.preventDefault();e.stopImmediatePropagation();toast('Aguarde: ainda há um arquivo sendo enviado.')}},true);
async function sincronizarUmaVez(){if(!souRafael()||READONLY)return;const k='hub-sync-base-20261201';try{if(localStorage.getItem(k))return}catch(e){}
  try{await sincronizarBase();try{localStorage.setItem(k,'1')}catch(e){}}catch(e){}}
/* Partes de arquivos: leitura em paralelo (O4) e textos grandes guardados fora do documento (M2) */
async function lerPartes(fid,m){const L=6,out=new Array(m.partes||0);
  for(let i=0;i<out.length;i+=L)await Promise.all(Array.from({length:Math.min(L,out.length-i)},(_,j)=>DB.collection('arquivosparte').doc(fid+'_'+(i+j)).get().then(d=>{out[i+j]=d.data()?.d||''})));
  return out.join('')}
async function guardarTexto(txt,evId,nome){if(!DB)return null;const N=180000,partes=Math.ceil(txt.length/N),fid=uid();
  for(let i=0;i<partes;i+=6)await Promise.all(Array.from({length:Math.min(6,partes-i)},(_,j)=>DB.collection('arquivosparte').doc(fid+'_'+(i+j)).set({fid,i:i+j,d:txt.slice((i+j)*N,(i+j+1)*N),eventoId:evId||null})));
  await DB.collection('arquivos').doc(fid).set({id:fid,nome:nome||'texto',tipo:'text/plain',texto:true,tamanho:txt.length,partes,eventoId:evId||null,criadoEm:Date.now(),criadoPor:ME||null});return fid}
async function lerTexto(fid){if(!DB||!fid)return null;const m=(await DB.collection('arquivos').doc(fid).get()).data();if(!m)return null;return lerPartes(fid,m)}
async function apagarArquivo(fid){if(!DB||!fid)return;try{const m=(await DB.collection('arquivos').doc(fid).get()).data();const n=m?.partes||0;
  if(m?.storage&&window.HUB_ARQ){try{await HUB_ARQ.apagar(m.storage)}catch(e){}}
  for(let i=0;i<n;i+=6)await Promise.all(Array.from({length:Math.min(6,n-i)},(_,j)=>DB.collection('arquivosparte').doc(fid+'_'+(i+j)).delete().catch(()=>{})));
  await DB.collection('arquivos').doc(fid).delete()}catch(e){}}
const refsArquivos=dados=>{const f=new Set();JSON.stringify(dados,(k,v)=>{if(typeof v==='string'&&/fid$/i.test(k))f.add(v);return v});return f};
/* M3: apaga anexos e textos que nenhum documento usa mais (com 2 dias de carência) */
async function limparArquivosOrfaos(){if(!DB||READONLY||!souRafael()||loaded.size!==COLLS.length)return 0;
  let metas=[];try{const sn=await DB.collection('arquivos').get();metas=(sn.docs||[]).map(d=>({...d.data(),id:d.id}))}catch(e){return 0}
  const dados={};COLLS.forEach(c=>dados[c]=[...S[c].values()]);const usados=refsArquivos(dados);let n=0;
  for(const m of metas){if(usados.has(m.id)||(Date.now()-(m.criadoEm||0))<2*864e5)continue;await apagarArquivo(m.id);n++}
  return n}
async function blobArquivo(fid){
  const m=(await DB.collection('arquivos').doc(fid).get()).data(); if(!m)return null;
  if(m.storage&&window.HUB_ARQ){const b=await HUB_ARQ.baixar(m.storage);return {nome:m.nome,tipo:m.tipo||b.type,blob:new Blob([b],{type:m.tipo||b.type||'application/octet-stream'})}}
  return null;
}
async function blobAsset(an){
  if(window.HUB_ARQ&&String(an.url||'').startsWith('storage:')){const b=await HUB_ARQ.baixar(an.url.slice(8));return {nome:an.nome,tipo:b.type||(/\.pdf$/i.test(an.nome)?'application/pdf':''),blob:b}}
  const url=an.url||('/_blob/'+an.id); const r=await fetch(url,{credentials:'include'}); if(!r.ok)throw new Error('http '+r.status);
  const blob=await r.blob(); return {nome:an.nome,tipo:blob.type||(/\.pdf$/i.test(an.nome)?'application/pdf':''),blob};
}
let ARQ_ATUAL=null;
function mostrarArquivo(arq){
  ARQ_ATUAL=arq; const pdf=/pdf/.test(arq.tipo)||/\.pdf$/i.test(arq.nome), img=/^image\//.test(arq.tipo);
  const blob=pdf&&arq.blob.type!=='application/pdf'?new Blob([arq.blob],{type:'application/pdf'}):arq.blob; const url=URL.createObjectURL(blob);
  $('#modal').innerHTML=`<div class="row"><h2 style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis">${esc(arq.nome)}</h2>${DOWNLOADS?`<button class="btn pri" data-act="arqBaixar">Baixar</button>`:''}<button class="btn ghost" data-act="fechar" aria-label="Fechar">✕</button></div>
   ${pdf?`<iframe src="${url}" title="${esc(arq.nome)}" style="width:100%;height:72vh;border:1px solid var(--line);border-radius:6px"></iframe><p class="small muted" style="margin:0">Se a prévia não aparecer, use “Baixar”.</p>`:img?`<img src="${url}" alt="${esc(arq.nome)}" style="max-width:100%">`:`<p class="muted">Pré-visualização indisponível para este tipo de arquivo.${DOWNLOADS?' Use “Baixar”.':''}</p>`}`;
  $('#modal').style.width='min(1000px,100%)'; $('#scrim').classList.add('on');
}
async function baixarAtual(){
  if(!ARQ_ATUAL)return; if(!DOWNLOADS){toast('Download indisponível neste acesso.');return}
  try{await DOWNLOADS.save({filename:ARQ_ATUAL.nome,data:ARQ_ATUAL.blob})}catch(e){if(e?.code&&e.code!=='cancelled'&&e.code!=='declined')toast('Não foi possível baixar ('+e.code+').')}
}
async function abrirArquivo(fid){
  if(!DB)return; toast('Carregando arquivo…');
  try{const a=await blobArquivo(fid); if(!a){toast('Arquivo não encontrado.');return} mostrarArquivo(a)}catch(e){toast('Não foi possível abrir o arquivo.')}
}
async function abrirAsset(an){
  toast('Carregando arquivo…');
  try{mostrarArquivo(await blobAsset(an))}catch(e){const url=an.url||('/_blob/'+an.id);ARQ_ATUAL=null;
    $('#modal').innerHTML=`<div class="row"><h2 style="flex:1">${esc(an.nome)}</h2><button class="btn ghost" data-act="fechar" aria-label="Fechar">✕</button></div><iframe src="${esc(url)}" title="${esc(an.nome)}" style="width:100%;height:72vh;border:1px solid var(--line);border-radius:6px"></iframe><p class="small muted" style="margin:0">Se o documento não aparecer, anexe-o de novo ou use o campo de link.</p>`;
    $('#modal').style.width='min(1000px,100%)';$('#scrim').classList.add('on')}
}

/* formulário de custo: mostra na hora se passa 5% do previsto (justificativa obrigatória + aprovação) */
let CUSTO_FORM=null;
function abrirCusto(o,vals,aviso){const evId=(o&&o.eventoId)||UI.ev;CUSTO_FORM={id:o?o.id:'__novo',eventoId:evId};
  modal(o?'Custo de fornecedor':'Novo custo de fornecedor',F_ORC(evId),vals,v=>salvarCusto(o,v),o?delBtn('orcamento',o.id):'');
  const j=$('#m_justificativa');if(j&&!$('#custoRegra'))j.closest('.fld').insertAdjacentHTML('beforebegin','<div id="custoRegra" class="full small" role="status"></div>');
  conferirRegraCusto();if(aviso){const r=$('#custoRegra');if(r)r.scrollIntoView({block:'center'});$('#m_justificativa')?.focus()}}
function conferirRegraCusto(){const box=$('#custoRegra');if(!box||!CUSTO_FORM)return;
  const k=$("#m_itemProposta")?.value,val=+lerNumPl($("#m_valorFechado")?.value)||0;
  const r=k?analisarAprov({id:CUSTO_FORM.id,eventoId:CUSTO_FORM.eventoId,itemProposta:k,valorFechado:val}):null;
  const lbl=$('#m_justificativa')?.closest('.fld')?.querySelector('label');
  const outros=r?r2(r.total-val):0,lim=r?r2(r.previsto*(1+LIMITE_APROV)):0;
  const conta=r?(outros>0?`este custo ${brl(val)} + outros já lançados neste item ${brl(outros)} = <b>${brl(r.total)}</b>`:`este custo <b>${brl(val)}</b>`)+` · previsto na proposta ${brl(r.previsto)} · limite sem aprovação ${brl(lim)}`:'';
  if(r&&r.precisa){box.innerHTML=`<div class="regra-aviso">⚠ <b>${(r.pct*100).toFixed(1).replace('.',',').replace(',0','')}% acima do previsto</b>: ${conta}.<br>A <b>justificativa é obrigatória</b> e o custo ${ISOWNER?'fica registrado como aprovado por você':'vai para aprovação de um administrador'}.${outros>0?` <span class="muted">Se este custo substitui um anterior, edite ou exclua o anterior.</span>`:''}</div>`;if(lbl)lbl.innerHTML='Justificativa <b style="color:var(--crit)">*</b> (obrigatória: o item passa 5% do previsto)'}
  else{box.innerHTML=r?`<span class="muted">${r.pct>0?`${(r.pct*100).toFixed(1).replace('.',',')}% acima do previsto`:'Dentro do previsto'}: ${conta}.</span>`:'';if(lbl)lbl.textContent='Justificativa (obrigatória se o custo passar 5% do item previsto: vai para aprovação)'}}
document.addEventListener('input',e=>{if(e.target.id==='m_valorFechado'&&$('#custoRegra'))conferirRegraCusto()});
document.addEventListener('change',e=>{if((e.target.id==='m_itemProposta'||e.target.id==='m_valorFechado')&&$('#custoRegra'))conferirRegraCusto()});
async function salvarCusto(o,v){
  const E=ev(); const f=v.anexo; delete v.anexo; let anexos=[...((o&&o.anexos)||[])];
  if(f&&f.size){ const an=await enviarArquivo(f,(o&&o.eventoId)||E.id); if(an)anexos.push(an); }
  const dados={...(o||{}),...v,valorFechado:v.valorFechado===''?'':+v.valorFechado||0,anexos,eventoId:(o&&o.eventoId)||E.id};
  const r=analisarAprov({...dados,id:dados.id||'__novo'}),a=dados.aprovacao||{};
  if(r&&r.precisa&&!String(dados.justificativa||'').trim()&&!(a.status==='aprovado'&&custoItem(dados)<=+a.valor+0.009)){
    toast(`Este item fica ${Math.round(r.pct*100)}% acima do previsto: escreva a justificativa para salvar.`,8000);
    const vals={...dados};if(o)vals.anexos=o.anexos;abrirCusto(o,vals,true);return null}
  if(r&&r.precisa){const jaAprov=a.status==='aprovado'&&custoItem(dados)<=+a.valor+0.009;
    if(!jaAprov){if(ISOWNER)dados.aprovacao={status:'aprovado',auto:true,valor:custoItem(dados),por:meuNome()||'',porId:ME||'',em:Date.now()};
      else{dados.aprovacao={status:'pendente',valor:custoItem(dados),pedidoPor:meuNome()||'',pedidoPorId:ME||'',pedidoEm:Date.now()};
        if(dados.pagamento==='Pago'){dados.pagamento=(o&&o.pagamento!=='Pago'&&o.pagamento)||'Pendente';}
        setTimeout(()=>toast(`Custo ${Math.round(r.pct*100)}% acima do previsto para o item: foi para aprovação de um administrador${dados.justificativa?'':'. Explique o motivo no campo Justificativa'}.`,9000),300)}}}
  else if(a.status==='pendente')dados.aprovacao={...a,status:'dispensado',em:Date.now()};
  if(dados.pagamento==='Pago'&&(dados.aprovacao||{}).status==='recusado'&&!ISOWNER){dados.pagamento=(o&&o.pagamento!=='Pago'&&o.pagamento)||'Pendente';setTimeout(()=>toast('Este custo foi recusado por um administrador: não pode ser marcado como pago.',8000),300)}
  return save('orcamento',dados,o?`Custo atualizado: ${v.item}`:`Custo lançado: ${v.item} — ${brl(dados.valorFechado)} (${pnome(v.fornecedorId)||v.fornecedorNome||'fornecedor não informado'})`);
}

/* ============ BRIEFINGS RECEBIDOS (arquivos) ============ */
function blocoBriefDocs(ev){
  const D=(ev.briefingDocs||[]).map((d,i)=>({...d,i})).sort((a,b)=>(b.data||'').localeCompare(a.data||''));
  const ic=n=>/\.(pdf)$/i.test(n)?'📄':/\.(xlsx?|xlsm|csv)$/i.test(n)?'📊':/\.(png|jpe?g|gif|webp|heic)$/i.test(n)?'🖼️':/\.(docx?)$/i.test(n)?'📝':'📎';
  return `<div class="card"><div class="row" style="margin-bottom:10px"><h3 style="margin:0">Briefings recebidos (arquivos)</h3><span class="pill ${D.length?'ok':''}">${D.length} arquivo(s)</span></div>
   <div class="row" style="gap:10px;align-items:flex-end">
    <div class="fld" style="min-width:200px"><label for="bdOrigem">Recebido de</label><select id="bdOrigem" data-keep><option>Cliente</option><option>Planner interno</option><option>Outro</option></select></div>
    <div class="fld" style="flex:1;min-width:220px"><label for="bdNota">Observação (opcional)</label><input id="bdNota" data-keep placeholder="Ex.: briefing v2 enviado pela Marina por e-mail"></div>
    <label class="btn pri" for="bdIn" style="${READONLY?'opacity:.45;pointer-events:none':''}">⬆ Subir arquivos</label><input id="bdIn" type="file" multiple accept=".pdf,image/*,.xls,.xlsx,.xlsm,.csv,.doc,.docx" style="display:none" ${READONLY?'disabled':''}>
   </div>
   <p class="small muted" style="margin:6px 0 0">PDF, fotos, Excel (.xls/.xlsx) ou Word, até 15 MB cada. Dá para selecionar vários de uma vez.</p>
   ${D.length?`<div class="tblwrap" style="margin-top:10px"><table><thead><tr><th>Arquivo</th><th>Recebido de</th><th>Data</th><th>Observação</th><th></th></tr></thead><tbody>${D.map(d=>`<tr>
     <td><button class="btn sm ghost" style="color:var(--accent);padding:0;text-align:left" data-act="abrirDoc" data-i="${d.i}">${ic(d.nome)} ${esc(d.nome)}</button></td>
     <td><span class="pill ${d.origem==='Cliente'?'warn':'acc'}">${esc(d.origem||'—')}</span></td><td class="mono small">${fd(d.data)}</td><td class="small">${esc(d.nota||'')}</td>
     <td class="r" style="white-space:nowrap"><button class="btn sm" data-act="baixarDoc" data-i="${d.i}">⬇ Baixar</button>${READONLY?'':`<button class="btn sm ghost" data-act="delDoc" data-i="${d.i}" aria-label="Remover ${esc(d.nome)}" title="Remover">✕</button>`}</td></tr>`).join('')}</tbody></table></div>`:'<p class="muted small" style="margin:10px 0 0">Nenhum arquivo de briefing ainda.</p>'}
  </div>`;
}
async function arqDeAnexo(an){return an.fid?await blobArquivo(an.fid):await blobAsset(an)}
document.addEventListener('change',async e=>{
  if(e.target.id!=='bdIn')return; const fs=[...(e.target.files||[])]; e.target.value=''; const E=ev(); if(!fs.length||!E)return;
  const origem=$('#bdOrigem')?.value||'Cliente', nota=$('#bdNota')?.value||''; const novos=[];
  for(const f of fs){const an=await enviarArquivo(f,E.id); if(an)novos.push({...an,origem,nota,data:isoHoje(),por:ME||null})}
  if(!novos.length)return;
  const ok=await save('eventos',{...ev(),briefingDocs:[...(ev().briefingDocs||[]),...novos]},`Briefing recebido (${origem}): ${novos.map(n=>n.nome).join(', ')}`);
  if(ok){const n=$('#bdNota');if(n)n.value='';toast(`${novos.length} arquivo(s) de briefing salvo(s).`)}
});

/* ============ consulta de CNPJ (dados públicos da Receita: BrasilAPI; reserva: CNPJ.ws) ============ */
async function consultarCNPJ(c){
  const tenta=async u=>{const r=await fetch(u,{headers:{Accept:'application/json'}});if(r.status===404)return {naoExiste:true};if(!r.ok)throw new Error('http '+r.status);return r.json()};
  try{const j=await tenta(`https://brasilapi.com.br/api/cnpj/v1/${c}`);if(j.naoExiste)return j;
    return {razao:j.razao_social,fantasia:j.nome_fantasia,situacao:j.descricao_situacao_cadastral,logradouro:[j.descricao_tipo_de_logradouro,j.logradouro].filter(Boolean).join(' '),numero:j.numero,complemento:j.complemento,bairro:j.bairro,cidade:j.municipio,uf:j.uf,cep:j.cep,cnae:j.cnae_fiscal_descricao,porte:j.porte||j.descricao_porte,email:j.email,telefone:j.ddd_telefone_1}}
  catch(e){const j=await tenta(`https://publica.cnpj.ws/cnpj/${c}`);if(j.naoExiste)return j;const e2=j.estabelecimento||{};
    return {razao:j.razao_social,fantasia:e2.nome_fantasia,situacao:e2.situacao_cadastral,logradouro:[e2.tipo_logradouro,e2.logradouro].filter(Boolean).join(' '),numero:e2.numero,complemento:e2.complemento,bairro:e2.bairro,cidade:e2.cidade?.nome,uf:e2.estado?.sigla,cep:e2.cep,cnae:e2.atividade_principal?.descricao,porte:j.porte?.descricao,email:e2.email,telefone:e2.ddd1&&e2.telefone1?e2.ddd1+e2.telefone1:''}}
}
const tituloCaso=t=>String(t||'').toLowerCase().replace(/(^|[\s\-\/(])([a-zà-ú])/g,(m,a,b)=>a+b.toUpperCase()).replace(/\b(De|Da|Do|Das|Dos|E|Em)\b/g,w=>w.toLowerCase()).replace(/\b(Ltda|S\.?a|Me|Epp|Eireli)\b\.?/gi,w=>w.toUpperCase());
async function buscarCNPJ(btn){
  const box=btn.closest('.fld')||btn.parentElement,inp=box.querySelector('input'),msg=box.querySelector('.cnpjmsg'),form=btn.closest('form');
  const c=dig(inp.value);const diz=(t,cor)=>{if(msg){msg.innerHTML=t;msg.style.color=cor||''}else toast(t.replace(/<[^>]+>/g,''))};
  if(c.length!==14||!cnpjOk(c)){diz('Digite um CNPJ válido (14 números) antes de buscar.','var(--crit)');inp.focus();return}
  btn.disabled=true;const txt=btn.textContent;btn.textContent='Buscando…';
  try{const d=await consultarCNPJ(c);
    if(d.naoExiste){diz('CNPJ não encontrado na Receita.','var(--crit)');return}
    inp.value=fmtCNPJ(c);
    const end=[[d.logradouro,d.numero].filter(Boolean).join(', '),d.complemento,d.bairro,[d.cidade,d.uf].filter(Boolean).join(' / '),d.cep?'CEP '+String(d.cep).replace(/^(\d{5})(\d{3})$/,'$1-$2'):''].filter(Boolean).map(x=>tituloCaso(x).replace(/\/ ([a-z]{2})$/i,(m,u)=>'/ '+u.toUpperCase()).replace(/Cep /,'CEP ')).join(' · ');
    const nome=tituloCaso(d.fantasia||d.razao),pequena=/micro|pequeno|^me$|^epp$/i.test(d.porte||'');
    const tel=String(d.telefone||'').replace(/\D/g,''),telF=tel.length>=10?`(${tel.slice(0,2)}) ${tel.slice(2,-4)}-${tel.slice(-4)}`:'';
    const V={razaoSocial:d.razao,nomeFantasia:tituloCaso(d.fantasia),empresa:nome,nome:nome,cliente:nome,endereco:end,cidade:tituloCaso(d.cidade),uf:d.uf,segmento:d.cnae?tituloCaso(d.cnae):'',porte:pequena?'Pequena':'',
      comCep:d.cep?String(d.cep).replace(/^(\d{5})(\d{3})$/,'$1-$2'):'',comLogradouro:tituloCaso(d.logradouro),comNumero:d.numero,comComplemento:tituloCaso(d.complemento),comBairro:tituloCaso(d.bairro),comCidade:tituloCaso(d.cidade),comUf:d.uf,
      email:String(d.email||'').toLowerCase(),telefone:telF};
    const feitos=[];
    Object.entries(V).forEach(([k,v])=>{if(!v)return;const el=form&&form.querySelector(`[name="${k}"]`);if(!el||el===inp||String(el.value||'').trim())return;
      const blk=el.closest('[data-showk]');if(blk&&blk.style.display==='none')return;
      if(el.tagName==='SELECT'){const op=[...el.options].find(o=>norm(o.value)===norm(v));if(!op)return;el.value=op.value}else el.value=v;
      el.dispatchEvent(new Event('input',{bubbles:true}));feitos.push((el.closest('.fld')?.querySelector('label')?.textContent||k).replace(/\s*\*$/,'').replace(/\s*\(.*\)$/,''))});
    const ativa=/ativa/i.test(d.situacao||'');
    diz(`<b>${esc(d.razao||'')}</b>${d.situacao?` · situação: <b style="color:${ativa?'var(--ok)':'var(--crit)'}">${esc(d.situacao)}</b>`:''}<br>${feitos.length?`Preenchido: ${esc(feitos.join(', '))}.`:'Nenhum campo vazio para preencher (o que já estava escrito foi mantido).'}`);
    if(!ativa&&d.situacao)toast(`Atenção: CNPJ com situação "${d.situacao}" na Receita.`,7000);
  }catch(e){diz('Não foi possível consultar a Receita agora. Tente de novo em alguns segundos.','var(--crit)')}
  finally{btn.disabled=false;btn.textContent=txt}
}
/* ============ CPF / CNPJ / CEP ============ */
const dig=v=>String(v||'').replace(/\D/g,'');
function cpfOk(v){const d=dig(v);if(d.length!==11||/^(\d)\1+$/.test(d))return false;const c=n=>{let s=0;for(let i=0;i<n;i++)s+=+d[i]*(n+1-i);const r=s*10%11;return r===10?0:r};return c(9)===+d[9]&&c(10)===+d[10]}
function cnpjOk(v){const d=dig(v);if(d.length!==14||/^(\d)\1+$/.test(d))return false;const c=n=>{const w=n===12?[5,4,3,2,9,8,7,6,5,4,3,2]:[6,5,4,3,2,9,8,7,6,5,4,3,2];const s=w.reduce((t,x,i)=>t+x*d[i],0)%11;return s<2?0:11-s};return c(12)===+d[12]&&c(13)===+d[13]}
const fmtCPF=v=>{const d=dig(v).slice(0,11);return d.replace(/(\d{3})(\d)/,'$1.$2').replace(/(\d{3})(\d)/,'$1.$2').replace(/(\d{3})(\d{1,2})$/,'$1-$2')};
const fmtCNPJ=v=>{const d=dig(v).slice(0,14);return d.replace(/^(\d{2})(\d)/,'$1.$2').replace(/^(\d{2})\.(\d{3})(\d)/,'$1.$2.$3').replace(/\.(\d{3})(\d)/,'.$1/$2').replace(/(\d{4})(\d)/,'$1-$2')};
const fmtCEP=v=>{const d=dig(v).slice(0,8);return d.length>5?d.slice(0,5)+'-'+d.slice(5):d};
function validarDocs(fd){
  const vis=k=>{const el=document.getElementById('m_'+k);const w=el&&el.closest('[data-showk]');return el&&(!w||w.style.display!=='none')};
  if(fd.cpf&&vis('cpf')&&!cpfOk(fd.cpf))return 'CPF inválido. Confira os números.';
  if(fd.cnpj&&vis('cnpj')&&!cnpjOk(fd.cnpj))return 'CNPJ inválido. Confira os números.';
  return '';
}
document.addEventListener('input',e=>{const t=e.target;if(!t.id||!t.id.startsWith('m_'))return;const k=t.id.slice(2);
  if(k==='cpf'){t.value=fmtCPF(t.value);const h=$('#m_cpf_h');if(h)h.innerHTML=dig(t.value).length===11?(cpfOk(t.value)?'<span style="color:var(--ok)">CPF válido</span>':'<span style="color:var(--crit)">CPF inválido</span>'):''}
  else if(k==='cnpj'){t.value=fmtCNPJ(t.value);const h=$('#m_cnpj_h');if(h)h.innerHTML=dig(t.value).length===14?(cnpjOk(t.value)?'<span style="color:var(--ok)">CNPJ válido</span>':'<span style="color:var(--crit)">CNPJ inválido</span>'):''}
  else if(/Cep$/.test(k))t.value=fmtCEP(t.value);
});
const btnIAPessoa=()=>SAMPLE&&!READONLY?`<button type="button" class="btn ai" data-act="iaPessoa">Preencher com IA</button>`:'';
async function preencherPessoaIA(btn){
  const txt=($('#m__colar')?.value||'').trim(); if(!txt){toast('Cole o texto com os dados no primeiro campo.');$('#m__colar')?.focus();return}
  const campos=['nome','natureza (Pessoa Física ou Pessoa Jurídica)','email','telefone','papel','cpf','rg','pix','cnpj','razaoSocial','nomeFantasia','ie','im','regimeTributario (um de: '+REGIMES.filter(Boolean).join(', ')+')','comCep','comLogradouro','comNumero','comComplemento','comBairro','comCidade','comUf (sigla)','cobEmail','cobCep','cobLogradouro','cobNumero','cobComplemento','cobBairro','cobCidade','cobUf','pfCep','pfLogradouro','pfNumero','pfComplemento','pfBairro','pfCidade','pfUf'];
  const t0=btn.textContent;btn.disabled=true;btn.textContent='Lendo…';
  try{const r=await SAMPLE.json(`Extraia dados cadastrais do texto abaixo e devolva SOMENTE um JSON com as chaves que o texto informar, entre: ${campos.join(', ')}. Use só o que está escrito no texto; não invente nem complete CEP, endereço, CNPJ ou CPF. Para pessoa jurídica, o endereço vai em com*; endereço de cobrança só se estiver explícito (cob*). Para pessoa física, o endereço vai em pf*. Mantenha CPF/CNPJ/CEP como escritos.\n\nTEXTO:\n${txt.slice(0,6000)}`);
    let n=0;Object.entries(r||{}).forEach(([k,v])=>{const el=document.getElementById('m_'+k);if(!el||v==null||v==='')return;v=String(v).trim();
      if(el.tagName==='SELECT'){const op=[...el.options].find(o=>norm(o.value)===norm(v));if(!op)return;el.value=op.value}else el.value=k==='cpf'?fmtCPF(v):k==='cnpj'?fmtCNPJ(v):/Cep$/.test(k)?fmtCEP(v):v;n++});
    if(r&&(r.cobCep||r.cobLogradouro)){const s=$('#m_cobIgual');if(s)s.value='Outro endereço'}
    aplicarShow(); ['cpf','cnpj'].forEach(k=>{const el=$('#m_'+k);if(el&&el.value)el.dispatchEvent(new Event('input',{bubbles:true}))});
    toast(n?`${n} campo(s) preenchido(s). Confira antes de salvar.`:'Não encontrei dados cadastrais no texto.');
  }catch(e){toast(e?.code==='rate_limited'?'Limite de uso atingido. Tente em instantes.':'Não foi possível ler o texto agora.')}
  finally{btn.disabled=false;btn.textContent=t0}
}

/* ============ IA ============ */
function contexto(E){const strip=o=>{const {criadoPor,criadoEm,atualizadoEm,...r}=o;return r};
  const nm=o=>{const r=strip(o);['responsavelId','backupId','donoId','fornecedorId'].forEach(k=>{if(r[k])r[k]=pnome(r[k])});return r};
  const custosForn=list('orcamento',E.id).map(x=>({item:x.item,fornecedor:pnome(x.fornecedorId)||x.fornecedorNome||'',valorFechado:custoItem(x),bv:bvItem(x)||0,bvStatus:bvItem(x)?x.bvStatus||'A receber':'',dataPagamento:x.dataPagamento||'',status:x.pagamento||'Pendente',responsavelFinanceiro:pnome(x.responsavelFinId)||'',documentos:(x.anexos||[]).map(a=>a.nome)}));
  const vs=list('versoes',E.id).sort((a,b)=>a.n-b.n).map(v=>({versao:v.label,data:fd(v.data),arquivo:v.arquivo,totalDetectado:v.total,nota:v.nota||''}));
  return JSON.stringify({hoje:isoHoje(),cliente:{nome:E.cliente,...(E.clienteDados||{})},propostaNumero:E.proposta||null,arquivosDeBriefing:(E.briefingDocs||[]).map(d=>({arquivo:d.nome,recebidoDe:d.origem,data:d.data,obs:d.nota||''})),versoesDaProposta:vs,custosFornecedores:custosForn,evento:nm(E),fases:FASES.map(f=>f.nome),tarefas:list('tarefas',E.id).map(nm),registros:list('registros',E.id).map(r=>({...strip(r),conteudo:String(r.conteudo||'').slice(0,1500)})),equipe:list('pessoas',E.id).map(strip),orcamento:list('orcamento',E.id).map(nm),riscosEDecisoes:list('riscos',E.id).map(nm),gapsDetectados:analisar(E).map(g=>`[${sevLabel[g.sev]}] ${g.msg}`)})}
const SYS='Você é um gerente de projetos sênior de uma agência de eventos brasileira (RSTCOM). Em registros, mensagens vindas do cliente (pelo nome do cliente, dos contatos cadastrados ou dos domínios de e-mail deles) são pedidos do cliente: trate-os como prioridade e cite quem pediu. Responda em português do Brasil, de forma direta e prática, com ações que tenham dono e prazo sempre que possível. Aponte gaps, riscos e dependências de uma única pessoa ou área. Não invente dados que não estão no contexto: quando faltar informação, diga o que falta.';
async function enviar(){
  const E=ev(); const inp=$('#chatIn'); if(!E||!inp||UI.busy)return; const q=inp.value.trim(); if(!q)return;
  const ch=UI.chat[E.id]=UI.chat[E.id]||[]; ch.push({role:'user',content:q}); inp.value=''; UI.busy=true; ch.push({role:'assistant',content:'Pensando…'}); render();
  const hist=ch.slice(0,-2).slice(-8).map(m=>`${m.role==='user'?'Usuário':'Assistente'}: ${m.content}`).join('\n\n');
  const prompt=`${SYS}\n\nCONTEXTO DO EVENTO (JSON):\n${contexto(E)}\n\n${hist?'CONVERSA ATÉ AQUI:\n'+hist+'\n\n':''}PERGUNTA: ${q}`;
  const bubbles=()=>document.querySelectorAll('#chat .msg.a');
  try{const r=await SAMPLE(prompt,{cache:false,onText:({text})=>{ch[ch.length-1].content=text;const b=bubbles();if(b.length)b[b.length-1].textContent=text}});ch[ch.length-1].content=r.text}
  catch(e){ch[ch.length-1].content=e?.code==='rate_limited'?'Muitas perguntas seguidas. Aguarde um minuto e tente de novo.':e?.code==='not_granted'?'A IA não está liberada nesta visualização.':'Não consegui responder agora. Tente de novo.'}
  UI.busy=false; render();
}
let PEND=null;
async function extrairBriefing(E){
  const txt=$('#briefBruto').value.trim(); const out=$('#iaBrief'); if(!txt){toast('Cole o texto do briefing primeiro.');return}
  out.innerHTML='<p class="muted">Lendo o briefing…</p>';
  const campos=BRIEF.map(f=>`"${f.k}": ${f.l}`).join('; ');
  const p=`${SYS}\n\nLeia o briefing/RFP abaixo e devolva SOMENTE um JSON com o formato:\n{"campos":{<chave>:"texto"},"tarefas":[{"titulo":"","area":"","fase":""}],"perguntas":["..."]}\nChaves possíveis em campos: ${campos}. Inclua só os campos que o texto responde, com informações do próprio texto.\nEm tarefas, sugira até 10 ações concretas; area deve ser uma de: ${AREAS.join(', ')}; fase uma de: ${FASES.map(f=>f.id).join(', ')}.\nEm perguntas, liste o que falta perguntar ao cliente para fechar o escopo (até 8).\n\nBRIEFING:\n${txt.slice(0,12000)}`;
  try{const r=await SAMPLE.json(p,{modelTier:'default'});PEND={tipo:'brief',r};
    const c=r.campos||{},t=r.tarefas||[],q=r.perguntas||[];
    out.innerHTML=`<div style="margin-top:14px;display:flex;flex-direction:column;gap:10px"><h3>Sugestões da IA — revise e aplique</h3>
     ${Object.keys(c).length?`<div><b class="small">Campos do briefing</b>${Object.entries(c).filter(([k])=>BRIEF.some(f=>f.k===k)).map(([k,v])=>`<label class="chk"><input type="checkbox" checked data-pc="${esc(k)}"><span><b>${esc(BRIEF.find(f=>f.k===k).l)}:</b> ${esc(v)}</span></label>`).join('')}</div>`:''}
     ${t.length?`<div><b class="small">Tarefas sugeridas</b>${t.map((x,i)=>`<label class="chk"><input type="checkbox" checked data-pt="${i}"><span>${esc(x.titulo)} <span class="pill">${esc(x.area||'')}</span></span></label>`).join('')}</div>`:''}
     ${q.length?`<div><b class="small">Perguntas para o cliente</b><ul>${q.map(x=>`<li>${esc(x)}</li>`).join('')}</ul><button class="btn sm" data-act="copiaPerg">Copiar perguntas</button></div>`:''}
     <div class="row"><button class="btn pri" data-act="aplicarBrief" data-ro>Aplicar selecionados</button></div></div>`;
    out.querySelector('[data-act="copiaPerg"]')?.addEventListener('click',()=>copiar(q.map(x=>'• '+x).join('\n')));
  }catch(e){out.innerHTML=`<p class="banner">${e?.code==='rate_limited'?'Limite de uso atingido. Tente em instantes.':'Não foi possível analisar o texto agora.'}</p>`}
}
async function aplicarBrief(E){
  if(!PEND||PEND.tipo!=='brief')return; const {r}=PEND; const b={...(E.briefing||{})};
  document.querySelectorAll('[data-pc]:checked').forEach(c=>b[c.dataset.pc]=r.campos[c.dataset.pc]);
  await save('eventos',{...E,briefing:b,briefingBruto:$('#briefBruto').value},'Briefing preenchido com apoio da IA');
  let n=0; for(const c of document.querySelectorAll('[data-pt]:checked')){const x=r.tarefas[+c.dataset.pt];await save('tarefas',{titulo:x.titulo,area:AREAS.includes(x.area)?x.area:'',fase:FASES.some(f=>f.id===x.fase)?x.fase:E.fase,status:'A fazer',prioridade:'Média',eventoId:E.id});n++}
  if(n)log(E.id,`${n} tarefa(s) criadas a partir do briefing`); PEND=null; toast('Aplicado. Agora defina donos e prazos.'); render();
}
async function acoesIA(r){
  const E=S.eventos.get(r.eventoId); const ps=list('pessoas',E.id).map(p=>`${p.nome} (${p.tipo||'Equipe interna'}${p.papel?', '+p.papel:''})`).join('; ');
  const cd=E.clienteDados||{}; const cliInfo=`Cliente: ${E.cliente||'—'} (razão social: ${cd.razaoSocial||'—'}). Contato principal: ${cd.contatoNome||'—'}, ${cd.contatoCargo||''}, ${cd.contatoEmail||''}. Aprovador: ${cd.aprovador||'—'}. Outros contatos: ${cd.outrosContatos||'—'}.`;
  $('#modal').innerHTML='<h2>Extraindo ações…</h2><p class="muted">Lendo o registro.</p>';$('#scrim').classList.add('on');
  const p=`${SYS}\n\nDo registro abaixo (${r.tipo}), extraia SOMENTE um JSON: {"resumo":"2-3 frases","decisoes":["..."],"acoes":[{"titulo":"","responsavel":"nome ou vazio","prazo":"AAAA-MM-DD ou vazio","area":"","pedidoDoCliente":true}]}. Marque pedidoDoCliente=true quando a ação nasce de um pedido do cliente. Hoje é ${isoHoje()}. ${cliInfo} Pessoas do projeto: ${ps||'nenhuma cadastrada'}. Origem do registro: ${r.origem||'não informada'}. Áreas: ${AREAS.join(', ')}.\n\nREGISTRO:\nTítulo: ${r.titulo}\nParticipantes: ${r.participantes||''}\n${r.conteudo||''}\nDecisões: ${r.decisoes||''}\nPróximos passos: ${r.proximosPassos||''}`;
  try{const x=await SAMPLE.json(p);PEND={tipo:'acoes',x,r};
    $('#modal').innerHTML=`<div class="row"><h2>Ações encontradas</h2><span class="spacer"></span><button class="btn ghost" data-act="fechar">✕</button></div>
    ${x.resumo?`<p>${esc(x.resumo)}</p>`:''}
    ${(x.decisoes||[]).length?`<div><b class="small">Decisões (vão para o registro de decisões)</b>${x.decisoes.map((d,i)=>`<label class="chk"><input type="checkbox" checked data-pd="${i}"><span>${esc(d)}</span></label>`).join('')}</div>`:''}
    ${(x.acoes||[]).length?`<div><b class="small">Ações (viram tarefas)</b>${x.acoes.map((a,i)=>`<label class="chk"><input type="checkbox" checked data-pa="${i}"><span>${a.pedidoDoCliente?'<span class="pill warn">pedido do cliente</span> ':''}${esc(a.titulo)} <span class="muted small">${esc(a.responsavel||'sem dono')}${a.prazo?' · '+fd(a.prazo):''}</span></span></label>`).join('')}</div>`:'<p class="muted">Nenhuma ação clara encontrada.</p>'}
    <div class="row"><span class="spacer"></span><button class="btn" data-act="fechar">Cancelar</button><button class="btn pri" data-act="aplicarAcoes" data-ro>Criar selecionados</button></div>`;
  }catch(e){$('#modal').innerHTML=`<h2>Não foi possível extrair</h2><p class="muted">Tente novamente em instantes.</p><div class="row"><span class="spacer"></span><button class="btn" data-act="fechar">Fechar</button></div>`}
}
async function aplicarAcoes(){
  if(!PEND||PEND.tipo!=='acoes')return; const {x,r}=PEND; const P=list('pessoas',r.eventoId); const E=S.eventos.get(r.eventoId);
  const achar=n=>{if(!n)return '';n=n.toLowerCase();return (P.find(p=>p.nome.toLowerCase().includes(n)||n.includes(p.nome.toLowerCase().split(' ')[0]))||{}).id||''};
  const sel=(a)=>[...$('#modal').querySelectorAll(`[${a}]:checked`)].map(c=>+c.getAttribute(a));
  const pa=sel('data-pa'), pdd=sel('data-pd'); fechar();
  for(const i of pa){const a=x.acoes[i];await save('tarefas',{titulo:a.titulo,responsavelId:achar(a.responsavel),prazo:/^\d{4}-\d{2}-\d{2}$/.test(a.prazo||'')?a.prazo:'',area:AREAS.includes(a.area)?a.area:'',fase:E.fase,status:'A fazer',eventoId:r.eventoId,prioridade:a.pedidoDoCliente?'Alta':'Média',notas:`${a.pedidoDoCliente?'PEDIDO DO CLIENTE. ':''}Origem: ${r.tipo} "${r.titulo}"`})}
  for(const i of pdd)await save('riscos',{tipo:'Decisão',descricao:x.decisoes[i],data:r.data||isoHoje(),decididoPor:r.participantes||'',justificativa:`Registrado a partir de: ${r.titulo}`,eventoId:r.eventoId});
  if(pa.length||pdd.length)log(r.eventoId,`${pa.length} tarefa(s) e ${pdd.length} decisão(ões) extraídas de "${r.titulo}"`);
  PEND=null; toast('Criado. Confira donos e prazos em Tarefas.');
}

/* ============ EXEMPLO ============ */
async function carregarExemplo(){
  const evId='ex-'+uid(); const d=n=>{const x=new Date();x.setDate(x.getDate()+n);return x.toISOString().slice(0,10)};
  const p={}; const pess=[['ana','Ana Ribeiro','Equipe interna','Gerente de contas','Atendimento'],['bruno','Bruno Lima','Equipe interna','Produtor executivo','Produção'],['carla','Carla Souza','Equipe interna','Diretora de criação','Criação'],['diego','Diego Alves','Equipe interna','Coordenador técnico','Técnica (AV/LED)'],['marina','Marina Costa','Cliente','Gerente de marketing (aprovadora)',''],['ledpro','LED Pro Locações','Fornecedor','Painéis de LED','Técnica (AV/LED)'],['sabor','Sabor & Arte Buffet','Fornecedor','Catering','Logística']];
  for(const [k,n,t,pp,a] of pess){const o=await save('pessoas',{nome:n,tipo:t,papel:pp,area:a,eventoId:evId,contrato:k==='ledpro'?'Enviado':k==='sabor'?'Em negociação':'',valor:k==='ledpro'?48000:k==='sabor'?36000:''});p[k]=o.id}
  await save('eventos',{id:evId,exemplo:true,proposta:'2026-0457',hora:'08:00',clienteDados:{razaoSocial:'Indústria Exemplo S.A.',contatoNome:'Marina Costa',contatoCargo:'Gerente de Marketing',contatoEmail:'marina.costa@exemplo.com.br',contatoTel:'(11) 98888-0000',aprovador:'Diretor Comercial'},nome:'Convenção de Vendas 2027',cliente:'Indústria Exemplo S.A.',status:'Ativo',data:d(38),local:'São Paulo Expo — Sala 3',fase:'preprod',margemMeta:30,responsavelId:p.ana,backupId:'',
    briefing:{objetivo:'Engajar 600 vendedores no lançamento das metas 2027 e da nova linha de produtos.',publico:'Força de vendas nacional, diretoria e 40 distribuidores convidados.',pax:'600 pessoas',dataLocal:`${fd(d(38))}, das 8h às 18h, São Paulo Expo`,formato:'Presencial, um dia, com transmissão interna',orcamento:'R$ 900 mil a R$ 1,1 milhão',entregaveis:'Cenografia de palco, LED 12x4 m, conteúdos de abertura, coffee e almoço, credenciamento',prazoProposta:'Entregue',decisores:'Marina Costa (marketing) e diretor comercial',marca:'Manual 2026 enviado por e-mail'},
    briefingBruto:'RFP recebido por e-mail: convenção anual, 600 pax, foco nas metas 2027 e lançamento de produto. Verba indicativa até R$ 1,1 mi.'});
  const T=[['Reunião de entendimento com o cliente','briefing','Atendimento','ana','',-40,'Concluída'],['Conceito criativo','proposta','Criação','carla','',-25,'Concluída'],['Orçamento detalhado e margem','proposta','Financeiro','ana','',-24,'Concluída'],['Contrato com cliente assinado','contrato','Jurídico','ana','',-10,'Concluída'],['Kick-off com o cliente','contrato','Atendimento','ana','bruno',-8,'Concluída'],
   ['Contratar fornecedores críticos','preprod','Produção','bruno','',-2,'Em andamento'],['Contratos de fornecedores assinados','preprod','Jurídico','ana','',3,'A fazer'],['Planta, layout e projeto técnico','preprod','Técnica (AV/LED)','diego','',5,'Em andamento'],['Aprovação de peças e conteúdos com o cliente','preprod','Atendimento','ana','',9,'A fazer'],['Alvarás, licenças e seguro','preprod','Jurídico','','',12,'A fazer'],['Roteiro / run of show','producao','Produção','ana','',20,'A fazer'],['Vídeo de abertura','producao','Conteúdo','carla','',18,'Bloqueada']];
  for(const [t,f,a,r,b,pz,s] of T)await save('tarefas',{titulo:t,fase:f,area:a,responsavelId:p[r]||'',backupId:p[b]||'',prazo:d(pz),status:s,prioridade:['Contratar fornecedores críticos','Alvarás, licenças e seguro','Planta, layout e projeto técnico'].includes(t)?'Alta':'Média',eventoId:evId,notas:t==='Vídeo de abertura'?'Aguardando aprovação do roteiro pelo cliente':''});
  await save('registros',{tipo:'Reunião',titulo:'Kick-off com o cliente',data:d(-8),participantes:'Ana, Bruno, Marina',conteudo:'Alinhamos cronograma macro, aprovadores e prazos de peças. Cliente pediu ativação para distribuidores no almoço.',decisoes:'Palco frontal com LED 12x4 m. Almoço servido no foyer.',proximosPassos:'Bruno envia cronograma até sexta. Ana manda proposta da ativação de distribuidores.',eventoId:evId,acaoPendente:'Não'});
  await save('registros',{tipo:'Contrato',titulo:'Contrato de prestação de serviços — cliente',data:d(-10),parte:'Cliente',statusContrato:'Assinado',eventoId:evId,acaoPendente:'Não'});
  await save('registros',{tipo:'E-mail',titulo:'Marina: mudança no horário da abertura',data:d(-1),participantes:'Marina Costa',conteudo:'A diretoria pediu para antecipar a abertura para 8h30 e incluir um painel de 20 min com o novo VP.',eventoId:evId,acaoPendente:'Sim'});
  await save('registros',{tipo:'Reunião',titulo:'Status interno de produção',data:d(-3),participantes:'Ana, Bruno, Diego',conteudo:'Revisão de fornecedores e planta.',eventoId:evId,acaoPendente:'Não'});
  const O=[['Técnica (AV/LED)','Painel de LED 12x4 m + operação','ledpro',72000,48000,0],['Alimentação','Coffee e almoço 600 pax','sabor',58000,36000,0],['Cenografia','Palco e cenografia','',180000,121000,0],['Conteúdo','Vídeo de abertura e vinhetas','',60000,32000,0],['Locação','Sala 3 São Paulo Expo','',140000,128000,128000],['Equipe','Produção e recepção','',85000,58000,0]];
  for(const [c,i,f,v,cp,cr] of O)await save('orcamento',{categoria:c,item:i,fornecedorId:p[f]||'',valorVenda:v,custoPrevisto:cp,custoRealizado:cr||'',pagamento:cr?'Pago':'Pendente',eventoId:evId});
  await save('riscos',{tipo:'Risco',descricao:'Atraso na aprovação do vídeo de abertura',probabilidade:'Alta',impacto:'Alto',mitigacao:'',donoId:p.carla,status:'Aberto',eventoId:evId});
  await save('riscos',{tipo:'Risco',descricao:'Queda de energia no pavilhão',probabilidade:'Baixa',impacto:'Alto',mitigacao:'Gerador de backup contratado com a LED Pro',donoId:p.diego,status:'Mitigado',eventoId:evId});
  await save('riscos',{tipo:'Decisão',descricao:'Almoço servido no foyer, não no salão',data:d(-8),decididoPor:'Marina Costa',justificativa:'Liberar o salão para remontagem do palco da tarde',eventoId:evId});
  log(evId,'Evento de exemplo carregado');
  UI.ev=evId;UI.tab='visao';location.hash='ev-'+evId;render();
}

/* ============ BASE DE DADOS CENTRAL ============ */
const slug=x=>norm(x).replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,100)||uid();
const TIPOS_BASE={cliente:'Clientes',contato:'Contatos de clientes',fornecedor:'Fornecedores',equipe:'Equipe e freelancers'};
function baseLista(tipo){return list('base').filter(b=>b.tipo===tipo&&!b.excluido).sort((a,b)=>(a.nome||'').localeCompare(b.nome||''))}
function baseAchar(tipo,nome){const n=norm(nome);if(!n)return null;const tipos=tipo==='pessoa'?['equipe','fornecedor','contato']:[tipo];return list('base').find(b=>tipos.includes(b.tipo)&&!b.excluido&&norm(b.nome)===n)||null}
let BASEQ=Promise.resolve();
let SEM_BASE=false;
function baseUpsert(tipo,rec,evId,lote){
  BASEQ=BASEQ.then(async()=>{
    const chave=norm(rec.email)||norm(rec.nome); if(!chave)return;
    let cur=list('base').find(b=>b.tipo===tipo&&((rec.email&&norm(b.email)===norm(rec.email))||norm(b.nome)===norm(rec.nome)));
    let id=cur?cur.id:tipo+'_'+slug(rec.email||rec.nome); if(!cur)cur=S.base.get(id);
    if(cur&&cur.excluido){if(lote)return; cur={...cur};delete cur.excluido;cur.jobs=[]}
    const limpo={};Object.entries(rec).forEach(([k,v])=>{if(v!==''&&v!==null&&v!==undefined)limpo[k]=typeof v==='string'?v.trim():v});
    const jobs=[...new Set([...((cur&&cur.jobs)||[]),...(evId?[evId]:[])])];
    const novo={...(cur||{}),...limpo,id,tipo,jobs};
    const comp=o=>{const {atualizadoEm,criadoEm,criadoPor,...r}=o||{};return JSON.stringify(r)};
    if(cur&&comp(cur)===comp(novo))return;
    novo.atualizadoEm=Date.now(); if(!novo.criadoEm)novo.criadoEm=novo.atualizadoEm;
    S.base.set(id,novo); if(DB){try{await DB.collection('base').doc(id).set(novo)}catch(e){}}
  }); return BASEQ;
}
async function alimentarBase(c,o,lote){
  if(SEM_BASE)return;
  if(c==='pessoas'){const E=S.eventos.get(o.eventoId);const t=o.tipo==='Fornecedor'?'fornecedor':o.tipo==='Cliente'?'contato':'equipe';
    const extra={};Object.keys(o).filter(k=>/^(natureza|cpf|rg|nascimento|pix|cnpj|razaoSocial|nomeFantasia|regimeTributario|ie|im|cobIgual|cobEmail|(pf|com|cob)(Cep|Logradouro|Numero|Complemento|Bairro|Cidade|Uf))$/.test(k)).forEach(k=>extra[k]=o[k]);
    await baseUpsert(t,{nome:o.nome,papel:o.papel,area:o.area,email:o.email,telefone:o.telefone,empresa:t==='contato'?(E&&E.cliente)||'':undefined,tipoPessoa:o.tipo,...extra},o.eventoId,lote)}
  if(c==='eventos'&&(o.cliente||o.clienteDados)){const cd=o.clienteDados||{};
    if(o.cliente)await baseUpsert('cliente',{nome:o.cliente,razaoSocial:cd.razaoSocial,cnpj:cd.cnpj,endereco:cd.endereco,financeiro:cd.financeiro,aprovador:cd.aprovador,contatoNome:cd.contatoNome,contatoCargo:cd.contatoCargo,contatoEmail:cd.contatoEmail,contatoTel:cd.contatoTel},o.id,lote);
    if(cd.contatoNome)await baseUpsert('contato',{nome:cd.contatoNome,papel:cd.contatoCargo,email:cd.contatoEmail,telefone:cd.contatoTel,empresa:o.cliente},o.id,lote)}
  if(c==='orcamento'){const nome=pnome(o.fornecedorId)||o.fornecedorNome; if(nome)await baseUpsert('fornecedor',{nome,area:o.categoria,regimeTributario:o.regimeTributario&&o.regimeTributario!=='Não informado'?o.regimeTributario:undefined},o.eventoId,lote)}
}
async function sincronizarBase(){
  for(const e of list('eventos'))await alimentarBase('eventos',e,true);
  for(const p of list('pessoas'))await alimentarBase('pessoas',p,true);
  for(const o of list('orcamento'))await alimentarBase('orcamento',o,true);
}
function datalists(tipos){const nomes=t=>t==='pessoa'?[...baseLista('equipe'),...baseLista('fornecedor'),...baseLista('contato')]:baseLista(t);
  return [...new Set(tipos)].map(t=>`<datalist id="dl_${t}">${nomes(t).map(b=>`<option value="${esc(b.nome)}">${esc([b.papel||b.area,b.empresa].filter(Boolean).join(' · '))}</option>`).join('')}</datalist>`).join('')}
// autopreenchimento: ao escolher um nome da base, completa os campos vazios
document.addEventListener('input',e=>{const t=e.target;const ac=t.dataset?.ac;if(!ac)return;const b=baseAchar(ac,t.value);if(!b)return;
  const fill=(id,v)=>{const el=document.getElementById(id);if(el&&v&&!el.value){el.value=v;DIRTY.add(id);el.dispatchEvent(new Event('change',{bubbles:true}))}};
  if(t.id==='cl_cliente'){fill('cl_razaoSocial',b.razaoSocial);fill('cl_cnpj',b.cnpj);fill('cl_endereco',b.endereco);fill('cl_financeiro',b.financeiro);fill('cl_aprovador',b.aprovador);fill('cl_contatoNome',b.contatoNome);fill('cl_contatoCargo',b.contatoCargo);fill('cl_contatoEmail',b.contatoEmail);fill('cl_contatoTel',b.contatoTel)}
  else if(t.id==='m_empresa'){fill('m_contatoNome',b.contatoNome);fill('m_contatoCargo',b.contatoCargo);fill('m_contatoEmail',b.contatoEmail);fill('m_contatoTel',b.contatoTel);fill('m_segmento',b.segmento)}
  else if(t.id==='cl_contatoNome'){fill('cl_contatoCargo',b.papel);fill('cl_contatoEmail',b.email);fill('cl_contatoTel',b.telefone)}
  else if(t.id==='m_nome'){Object.keys(b).forEach(k=>{if(/^(natureza|cpf|rg|nascimento|pix|cnpj|razaoSocial|nomeFantasia|regimeTributario|ie|im|cobIgual|cobEmail|(pf|com|cob)(Cep|Logradouro|Numero|Complemento|Bairro|Cidade|Uf))$/.test(k)){const el=document.getElementById('m_'+k);if(el&&!el.value)el.value=b[k]}});aplicarShow();const sel=document.getElementById('m_tipo');if(sel)sel.value=b.tipo==='fornecedor'?'Fornecedor':b.tipo==='contato'?'Cliente':(b.tipoPessoa||'Equipe interna');fill('m_papel',b.papel);fill('m_area',b.area);fill('m_email',b.email);fill('m_telefone',b.telefone)}
  else if(t.id==='m_fornecedorNome'){const sel=document.getElementById('m_categoria');if(sel&&b.area&&CATS.includes(b.area))sel.value=b.area;const rg=document.getElementById('m_regimeTributario');if(rg&&b.regimeTributario&&!rg.value)rg.value=b.regimeTributario}
  toast('Dados preenchidos a partir da base.');
});

// acesso com login e senha
let BASE_OK=false, CFG=null;
async function pbkdf2(senha,salt,iter){const k=await crypto.subtle.importKey('raw',new TextEncoder().encode(senha),'PBKDF2',false,['deriveBits']);
  const bits=await crypto.subtle.deriveBits({name:'PBKDF2',salt:new TextEncoder().encode(salt),iterations:iter,hash:'SHA-256'},k,256);return [...new Uint8Array(bits)].map(x=>x.toString(16).padStart(2,'0')).join('')}
async function lerCfg(){if(!DB)return null;try{const d=await DB.collection('config').doc('acesso').get();return d.exists?d.data():null}catch(e){return null}}
function podeTrocarSenha(){return ISOWNER}
function renderBase(){
  const head=`<div class="row"><button class="btn ghost" data-act="goPort">← Portfólio</button><h1>Base de dados</h1><span class="spacer"></span>${BASE_OK?`${podeTrocarSenha()?'<button class="btn" data-act="trocarSenha">Alterar login e senha</button>':''}<button class="btn" data-act="baseSair">Bloquear</button>`:''}</div>`;
  if(!BASE_OK) return head+`<form id="loginBase" class="card lock"><h2>Acesso restrito</h2><p class="small muted" style="margin:0">Informe o login e a senha da base de dados.</p>
    <div class="fld"><label for="lb_user">Login</label><input id="lb_user" autocomplete="username" required></div>
    <div class="fld"><label for="lb_pass">Senha</label><input id="lb_pass" type="password" autocomplete="current-password" required></div>
    <button class="btn pri" type="submit">Entrar</button><div id="lb_msg" class="small" style="color:var(--crit)"></div></form>`;
  const tab=UI.baseTab||'cliente', q=norm(UI.baseQ||'');
  const evn=ids=>(ids||[]).map(id=>S.eventos.get(id)).filter(Boolean);
  const custoF=nome=>list('orcamento').filter(o=>norm(pnome(o.fornecedorId)||o.fornecedorNome)===norm(nome));
  let rows=tab==='itens'?itensBase():baseLista(tab);
  if(q)rows=rows.filter(r=>norm(Object.values(r).filter(v=>typeof v==='string').join(' ')).includes(q));
  const cols={cliente:[['nome','Cliente'],['razaoSocial','Razão social'],['cnpj','CNPJ'],['contatoNome','Contato'],['contatoEmail','E-mail'],['contatoTel','Telefone']],
    contato:[['nome','Nome'],['papel','Cargo'],['empresa','Empresa'],['email','E-mail'],['telefone','Telefone']],
    fornecedor:[['nome','Fornecedor'],['cnpj','CNPJ'],['cpf','CPF'],['area','Categoria / serviço'],['regimeTributario','Regime tributário'],['email','E-mail'],['telefone','Telefone']],
    equipe:[['nome','Nome'],['tipoPessoa','Tipo'],['papel','Função'],['area','Área'],['email','E-mail'],['telefone','Telefone']],
    itens:[['d','Item'],['it','Nº'],['job','Job'],['cliente','Cliente'],['versao','Versão'],['v','Valor']]}[tab];
  const cnt=t=>t==='itens'?itensBase().length:baseLista(t).length;
  const extra=r=>tab==='fornecedor'?(()=>{const c=custoF(r.nome);return `<td class="r num">${c.length}</td><td class="r num">${brl(c.reduce((s,x)=>s+custoItem(x),0))}</td><td class="small nowrap">${fmtNota(notaFornecedor(r.nome))}</td>`})():'';
  return head+`<p class="small muted" style="margin:0">Alimentada automaticamente por tudo o que é cadastrado nos jobs: dados de cliente, equipe, fornecedores, custos e planilhas de proposta. Os formulários usam esta base para autopreencher.</p>
  <div class="row"><div class="seg2" role="group">${[...Object.entries(TIPOS_BASE),['itens','Itens e preços']].map(([k,l])=>`<button class="${tab===k?'on':''}" data-act="baseTab" data-v="${k}">${l} (${cnt(k)})</button>`).join('')}</div><span class="spacer"></span>
   <input id="baseQ" class="btn" data-keep placeholder="Buscar…" value="${esc(UI.baseQ||'')}" style="min-width:200px"><button class="btn" data-act="baseExport" data-v="xls-aba">Exportar XLS (esta aba)</button><button class="btn pri" data-act="baseExport" data-v="xls">Exportar XLS (tudo)</button><button class="btn ghost" data-act="baseExport" data-v="csv">CSV</button></div>
  <div class="card"><div class="tblwrap"><table><thead><tr>${cols.map(c=>`<th class="${c[0]==='v'?'r':''}">${c[1]}</th>`).join('')}${tab==='fornecedor'?'<th class="r">Contratações</th><th class="r">Total contratado</th><th>Avaliação</th>':''}${tab!=='itens'?'<th>Jobs</th><th></th>':''}</tr></thead><tbody>
  ${rows.slice(0,500).map(r=>`<tr>${cols.map(c=>`<td class="${c[0]==='v'?'r num':''}">${c[0]==='v'?brl(r.v):esc(r[c[0]]||'')}</td>`).join('')}${extra(r)}${tab!=='itens'?`<td class="small">${evn(r.jobs).map(e=>`<a href="#ev-${e.id}">${esc(e.proposta?e.proposta+' · ':'')}${esc(e.nome)}</a>`).join('<br>')||'—'}</td><td class="r" style="white-space:nowrap">${READONLY?'':`<button class="btn sm" data-act="baseEdit" data-id="${esc(r.id)}">Editar</button><button class="btn sm ghost" style="color:var(--crit)" data-act="baseDel" data-id="${esc(r.id)}">Excluir</button>`}</td>`:''}</tr>`).join('')||`<tr><td colspan="10" class="muted">Nada encontrado.</td></tr>`}
  </tbody></table></div>${rows.length>500?`<p class="small muted">Mostrando 500 de ${rows.length}. Use a busca ou exporte.</p>`:''}</div>`;
}
function itensBase(){const out=[];list('versoes').forEach(v=>{const e=S.eventos.get(v.eventoId);linhasVersao(v).linhas.filter(l=>!isTotal(l.d)).forEach(l=>out.push({d:l.d,it:l.it||'',job:e?e.nome:'',cliente:e?e.cliente||'':'',versao:v.label,v:l.v}))});return out.sort((a,b)=>a.d.localeCompare(b.d))}
async function exportarBase(fmt){
  if(!BASE_OK)return; const tab=UI.baseTab||'cliente';
  const conjunto=t=>t==='itens'?itensBase():baseLista(t).map(({id,tipo,jobs,criadoPor,criadoEm,atualizadoEm,...r})=>({...r,jobs:(jobs||[]).map(j=>S.eventos.get(j)?.nome).filter(Boolean).join(' | ')}));
  let blob,nome;
  const ROT={nome:'Nome',razaoSocial:'Razão social',cnpj:'CNPJ',endereco:'Endereço',financeiro:'Financeiro',aprovador:'Aprovador',contatoNome:'Contato',contatoCargo:'Cargo do contato',contatoEmail:'E-mail do contato',contatoTel:'Telefone do contato',papel:'Cargo / função',empresa:'Empresa',email:'E-mail',telefone:'Telefone',area:'Categoria / área',tipoPessoa:'Tipo',regimeTributario:'Regime tributário',natureza:'Natureza',cpf:'CPF',rg:'RG',nascimento:'Nascimento',pix:'Chave PIX',nomeFantasia:'Nome fantasia',ie:'Inscrição estadual',im:'Inscrição municipal',comCep:'CEP comercial',comLogradouro:'Logradouro comercial',comNumero:'Nº comercial',comComplemento:'Compl. comercial',comBairro:'Bairro comercial',comCidade:'Cidade comercial',comUf:'UF comercial',cobIgual:'Cobrança',cobEmail:'E-mail de cobrança',cobCep:'CEP cobrança',cobLogradouro:'Logradouro cobrança',cobNumero:'Nº cobrança',cobComplemento:'Compl. cobrança',cobBairro:'Bairro cobrança',cobCidade:'Cidade cobrança',cobUf:'UF cobrança',pfCep:'CEP',pfLogradouro:'Logradouro',pfNumero:'Número',pfComplemento:'Complemento',pfBairro:'Bairro',pfCidade:'Cidade',pfUf:'UF',obs:'Observações',jobs:'Jobs',d:'Item',it:'Nº',job:'Job',cliente:'Cliente',versao:'Versão',v:'Valor (R$)'};
  const rotular=rs=>rs.map(r=>Object.fromEntries(Object.entries(r).map(([k,v])=>[ROT[k]||k,v])));
  if(fmt==='xls'||fmt==='xls-aba'||fmt==='xlsx'){try{await loadXLSX()}catch(e){toast('Leitor de Excel não carregou. Verifique a conexão e tente de novo.');return}const wb=XLSX.utils.book_new();
    (fmt==='xls-aba'?[tab]:[...Object.keys(TIPOS_BASE),'itens']).forEach(t=>{const ws=XLSX.utils.json_to_sheet(rotular(conjunto(t)));ws['!cols']=Object.keys(ws).filter(k=>/^[A-Z]+1$/.test(k)).map(()=>({wch:24}));XLSX.utils.book_append_sheet(wb,ws,(TIPOS_BASE[t]||'Itens e preços').slice(0,31))});
    blob=new Blob([XLSX.write(wb,{bookType:'xls',type:'array'})],{type:'application/vnd.ms-excel'});nome=`base-de-dados${fmt==='xls-aba'?'-'+tab:''}-${isoHoje()}.xls`}
  else{const rs=conjunto(tab);const ks=[...new Set(rs.flatMap(r=>Object.keys(r)))];const cel=v=>`"${String(v??'').replace(/"/g,'""')}"`;
    blob=new Blob(['﻿'+[ks.join(';'),...rs.map(r=>ks.map(k=>cel(r[k])).join(';'))].join('\r\n')],{type:'text/csv'});nome=`base-${tab}-${isoHoje()}.csv`}
  if(DOWNLOADS){try{await DOWNLOADS.save({filename:nome,data:blob})}catch(e){if(!['cancelled','declined','aborted'].includes(e?.code))toast('Não foi possível exportar'+(e?.code?` (${e.code})`:'')+'.')}} else toast('Download indisponível neste acesso.');
}
/* edição e exclusão de cadastros, refletindo nos jobs */
const CAMPOS_BASE={
  cliente:[{k:'nome',l:'Nome do cliente (como aparece nos jobs)',req:true,full:true},{k:'razaoSocial',l:'Razão social'},{k:'cnpj',l:'CNPJ'},{k:'contatoNome',l:'Contato principal'},{k:'contatoCargo',l:'Cargo do contato'},{k:'contatoEmail',l:'E-mail do contato',t:'email'},{k:'contatoTel',l:'Telefone do contato'},{k:'aprovador',l:'Aprovador final'},{k:'financeiro',l:'Contato financeiro / faturamento'},{k:'endereco',l:'Endereço / observações',full:true}],
  contato:[{k:'nome',l:'Nome',req:true},{k:'papel',l:'Cargo'},{k:'empresa',l:'Empresa'},{k:'email',l:'E-mail',t:'email'},{k:'telefone',l:'Telefone / WhatsApp'}],
  fornecedor:[{k:'nome',l:'Fornecedor',req:true},{k:'area',l:'Categoria / serviço'},{k:'papel',l:'Contato / descrição'},{k:'email',l:'E-mail',t:'email'},{k:'telefone',l:'Telefone / WhatsApp'},{k:'cnpj',l:'CNPJ'},{k:'regimeTributario',l:'Regime tributário',t:'select',o:['','Simples Nacional - Tradicional','Simples Nacional - Híbrido','MEI - Microempreendedor Individual','Lucro Presumido','Lucro Real','Lucro Arbitrado','Pessoa Física','Imune/Isento','Exterior','Não informado']},{k:'obs',l:'Observações',t:'textarea'}],
  equipe:[{k:'nome',l:'Nome',req:true},{k:'tipoPessoa',l:'Tipo',t:'select',o:['Equipe interna','Freelancer']},{k:'papel',l:'Função'},{k:'area',l:'Área',t:'select',o:['',...AREAS]},{k:'email',l:'E-mail',t:'email'},{k:'telefone',l:'Telefone / WhatsApp'}]};
const TIPO_PES={fornecedor:['Fornecedor'],contato:['Cliente'],equipe:['Equipe interna','Freelancer','']};
const casa=(nome,email,b)=>norm(nome)===norm(b.nome)||(!!b.email&&!!email&&norm(email)===norm(b.email));
function afetados(b){
  const pes=b.tipo==='cliente'?[]:list('pessoas').filter(p=>TIPO_PES[b.tipo].includes(p.tipo||'')&&casa(p.nome,p.email,b));
  const custos=b.tipo==='fornecedor'?list('orcamento').filter(o=>!o.fornecedorId&&norm(o.fornecedorNome)===norm(b.nome)):[];
  const evs=b.tipo==='cliente'?list('eventos').filter(e=>norm(e.cliente)===norm(b.nome)):b.tipo==='contato'?list('eventos').filter(e=>e.clienteDados&&casa(e.clienteDados.contatoNome,e.clienteDados.contatoEmail,b)):[];
  return {pes,custos,evs};
}
async function editarBase(b,v){
  const A=afetados(b); SEM_BASE=true; let n=0;
  try{
    for(const p of A.pes){await save('pessoas',{...p,nome:v.nome,email:v.email??p.email,telefone:v.telefone??p.telefone,papel:v.papel??p.papel,...(b.tipo==='equipe'?{area:v.area??p.area,tipo:v.tipoPessoa||p.tipo}:{})});n++}
    for(const o of A.custos){await save('orcamento',{...o,fornecedorNome:v.nome});n++}
    for(const e of A.evs){const cd={...(e.clienteDados||{})};
      if(b.tipo==='cliente'){['razaoSocial','cnpj','endereco','financeiro','aprovador'].forEach(k=>{if(v[k]!==undefined)cd[k]=v[k]});
        if(!cd.contatoNome||norm(cd.contatoNome)===norm(b.contatoNome))['contatoNome','contatoCargo','contatoEmail','contatoTel'].forEach(k=>{if(v[k]!==undefined)cd[k]=v[k]});
        await save('eventos',{...e,cliente:v.nome,clienteDados:cd},`Cliente atualizado pela base de dados`)}
      else {cd.contatoNome=v.nome;cd.contatoCargo=v.papel;cd.contatoEmail=v.email;cd.contatoTel=v.telefone;await save('eventos',{...e,clienteDados:cd},`Contato do cliente atualizado pela base de dados`)}
      n++}
    await save('base',{...b,...v});
  }finally{SEM_BASE=false}
  toast(`Cadastro salvo. ${n} registro(s) atualizado(s) nos jobs.`);
}
async function excluirBase(b,dosJobs){
  const A=afetados(b); let n=0; SEM_BASE=true;
  try{
    if(dosJobs&&b.tipo!=='cliente'){
      const ids=new Set(A.pes.map(p=>p.id));
      for(const e of list('eventos'))if(ids.has(e.responsavelId)||ids.has(e.backupId))await save('eventos',{...e,responsavelId:ids.has(e.responsavelId)?'':e.responsavelId,backupId:ids.has(e.backupId)?'':e.backupId});
      for(const t of list('tarefas'))if(ids.has(t.responsavelId)||ids.has(t.backupId))await save('tarefas',{...t,responsavelId:ids.has(t.responsavelId)?'':t.responsavelId,backupId:ids.has(t.backupId)?'':t.backupId});
      for(const k of list('riscos'))if(ids.has(k.donoId))await save('riscos',{...k,donoId:''});
      for(const o of list('orcamento'))if(ids.has(o.fornecedorId)||ids.has(o.responsavelFinId))await save('orcamento',{...o,fornecedorNome:ids.has(o.fornecedorId)?(pnome(o.fornecedorId)||o.fornecedorNome||''):o.fornecedorNome,fornecedorId:ids.has(o.fornecedorId)?'':o.fornecedorId,responsavelFinId:ids.has(o.responsavelFinId)?'':o.responsavelFinId});
      for(const p of A.pes){await remove('pessoas',p.id,`Removido pela base de dados: ${p.nome}`,p.eventoId);n++}
      if(b.tipo==='contato')for(const e of A.evs){const cd={...(e.clienteDados||{})};['contatoNome','contatoCargo','contatoEmail','contatoTel'].forEach(k=>cd[k]='');await save('eventos',{...e,clienteDados:cd,clientePessoaId:''});n++}
    }
    await save('base',{...b,excluido:true,jobs:[]});
  }finally{SEM_BASE=false}
  toast(dosJobs&&b.tipo!=='cliente'?`Cadastro excluído e removido de ${n} registro(s) nos jobs.`:'Cadastro excluído da base.');
}
document.addEventListener('submit',async e=>{
  if(e.target.id==='loginBase'){e.preventDefault();const u=$('#lb_user').value.trim(),pw=$('#lb_pass').value;const msg=$('#lb_msg');
    CFG=CFG||await lerCfg(); if(!CFG){msg.textContent='Acesso ainda não configurado.';return}
    const h=await pbkdf2(pw,CFG.salt,CFG.iter);
    if(norm(u)===norm(CFG.login)&&h===CFG.hash){BASE_OK=true;render();sincronizarBase()}else{msg.textContent='Login ou senha incorretos.';$('#lb_pass').value=''}}
  if(e.target.id==='trocaSenha'){e.preventDefault();if(!podeTrocarSenha())return;const l=$('#ts_login').value.trim(),a=$('#ts_nova').value,b=$('#ts_conf').value;
    if(a.length<8){$('#ts_msg').textContent='A senha precisa ter ao menos 8 caracteres.';return} if(a!==b){$('#ts_msg').textContent='As senhas não conferem.';return}
    const salt=uid()+uid(),iter=150000,hash=await pbkdf2(a,salt,iter);
    try{await DB.collection('config').doc('acesso').set({login:l,salt,iter,hash,alteradoEm:Date.now()});CFG={login:l,salt,iter,hash};fechar();toast('Login e senha alterados.')}catch(err){$('#ts_msg').textContent='Não foi possível salvar. Só o dono do hub pode alterar a senha.'}}
});
document.addEventListener('input',e=>{if(e.target.id==='baseQ'){UI.baseQ=e.target.value;clearTimeout(UI._bq);UI._bq=setTimeout(render,250)}});

/* ============ MINHAS PENDÊNCIAS ============ */
const norm=x=>String(x||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase();
function meuId(){return ME||'local'}
function minhasPessoas(){
  if(SIM){const v=SIM.uid&&S.vinculos.get(SIM.uid);return v?new Set(list('pessoas').filter(p=>norm(p.nome)===norm(v.nome)).map(p=>p.id)):new Set()}
  if(MYEMAIL){const byMail=list('pessoas').filter(p=>norm(p.email)===MYEMAIL);if(byMail.length)return new Set(byMail.map(p=>p.id))}
  const v=ME&&S.vinculos.get(ME); if(!v)return new Set();
  return new Set(list('pessoas').filter(p=>norm(p.nome)===norm(v.nome)).map(p=>p.id));
}
function nomesEquipe(){return [...new Map([...list('base').filter(b=>b.tipo==='equipe'&&!b.excluido&&b.nome),...list('pessoas').filter(p=>p.tipo==='Equipe interna'||p.tipo==='Freelancer'||!p.tipo)].map(p=>[norm(p.nome),p.nome])).values()].sort((a,b)=>a.localeCompare(b))}
/* primeiro acesso: a pessoa diz qual nome da equipe é o dela (liga a conta ao nome usado em tarefas e atividades) */
function pedirIdentificacao(){if(MODE!=='db'||!ME||READONLY||S.vinculos.get(ME)||minhasPessoas().size||pedirIdentificacao._f)return;pedirIdentificacao._f=1;
  const usados=nomesJaVinculados(),livres=nomesEquipe().filter(n=>!usados.has(norm(n)));
  bkModal(`<h2>Bem-vindo(a) ao HUB de Eventos</h2><p>Antes de começar, diga quem você é. Seu nome fica ligado à sua conta e é como a equipe vê você em tarefas, atividades e pendências.</p>
  ${livres.length?`<p class="small muted" style="margin-bottom:6px">Escolha o seu nome:</p><div class="row" style="flex-wrap:wrap;gap:6px">${livres.map(n=>`<button class="btn" data-act="claimOk" data-n="${esc(n)}">${esc(n)}</button>`).join('')}</div>`:''}
  <p class="small muted" style="margin:14px 0 6px">${livres.length?'Seu nome não está na lista? Digite:':'Digite seu nome:'}</p><div class="row" style="gap:8px;flex-wrap:wrap"><input id="idNome" placeholder="Nome e sobrenome" style="flex:1;min-width:200px"><button class="btn pri" data-act="claimNovo">Confirmar</button></div>
  <p class="small muted" style="margin-top:10px">Escolheu errado? O administrador do HUB corrige em Acessos.</p>`)}
function nomesJaVinculados(){return new Set(list('vinculos').filter(v=>v.id!==ME).map(v=>norm(v.nome)))}
function meuNome(){if(SIM)return SIM.nome||'';const id=[...minhasPessoas()][0];return id?pnome(id):((ME&&S.vinculos.get(ME)||{}).nome||'')}
/* ============ AVISOS (central de notificações) ============
   - "avisos": o que mudou para cada pessoa (atribuição, prazo, bloqueio…), gravado no momento da alteração
   - leitura sincronizada entre aparelhos em carteiras/<id>/leituras (só a própria pessoa grava)
   - o sino conta só o que pede ação agora: atrasadas + para hoje + avisos não lidos */
let AVISOS=[], LEIT={lidoAte:0,lidos:[]}, LEIT_OK=false, PREF_EMAIL={resumoDiario:true};
const AV_DIAS=60;
function gerarAvisos(c,a,d){
  try{
    if(!['tarefas','registros'].includes(c)||!DB||SIM||!d)return;
    const e=S.eventos.get(d.eventoId); if(!e||['Perdido','Concluído'].includes(e.status))return;
    const eu=minhasPessoas(), out=[];
    const add=(tipo,pid,extra)=>{if(pid&&!eu.has(pid)&&!out.some(x=>x.para===pid&&x.tipo===tipo))out.push({tipo,para:pid,...(extra||{})})};
    if(c==='registros'){const antes=new Set(a?.avisar||[]);(d.avisar||[]).filter(p=>!antes.has(p)).forEach(p=>add('marcado',p));
      const ts=Date.now();out.forEach(x=>{const av={id:uid(),ts,...x,alvo:'registro',registroId:d.id,eventoId:d.eventoId,titulo:d.titulo||'',porId:ME||'',porNome:meuNome()||''};DB.collection('avisos').doc(av.id).set(av).catch(()=>{})});return}
    if(d.status==='Concluída'&&a?.status==='Concluída')return;
    if(d.status!=='Concluída'){
      if(d.responsavelId&&d.responsavelId!==a?.responsavelId)add('atribuida',d.responsavelId);
      if(d.backupId&&d.backupId!==a?.backupId)add('backup',d.backupId);
    }
    if(a&&d.responsavelId&&d.responsavelId===a.responsavelId){
      if(d.status!=='Concluída'&&(a.prazo||'')!==(d.prazo||'')&&d.prazo)add('prazo',d.responsavelId,{antes:a.prazo||'',depois:d.prazo});
      if(d.status==='Bloqueada'&&a.status!=='Bloqueada')add('bloqueada',d.responsavelId);
      if(a.status==='Bloqueada'&&!['Bloqueada','Concluída'].includes(d.status))add('desbloqueada',d.responsavelId);
      if(a.status==='Concluída'&&d.status!=='Concluída')add('reaberta',d.responsavelId);
    }
    if(d.status!=='Concluída'){const antes=new Set(a?.avisar||[]);(d.avisar||[]).filter(p=>!antes.has(p)&&p!==d.responsavelId&&p!==d.backupId).forEach(p=>add('marcado',p))}
    const ts=Date.now();
    out.forEach(x=>{const av={id:uid(),ts,...x,tarefaId:d.id,eventoId:d.eventoId,titulo:d.titulo||'',porId:ME||'',porNome:meuNome()||''};
      DB.collection('avisos').doc(av.id).set(av).catch(()=>{})});
  }catch(err){console.warn('avisos',err)}
}
function iniciarAvisos(){
  if(!DB)return;
  DB.collection('avisos').orderBy('ts','desc').limit(500).onSnapshot(sn=>{AVISOS=(sn.docs||[]).map(d=>({...d.data(),id:d.id}));scheduleDados()},()=>{});
  if(ME)DB.collection(`carteiras/${ME}/leituras`).doc('email').onSnapshot(d=>{const v=d&&d.exists?d.data():null;PREF_EMAIL={resumoDiario:v?.resumoDiario!==false};if($('#drawer').classList.contains('on'))desenharNotif(pendencias())},()=>{});
  if(ME)DB.collection(`carteiras/${ME}/leituras`).doc('avisos').onSnapshot(d=>{const v=d&&d.exists?d.data():null;LEIT={lidoAte:+(v?.lidoAte||0),lidos:Array.isArray(v?.lidos)?v.lidos:[]};LEIT_OK=true;scheduleDados()},()=>{LEIT_OK=true});
}
function avisoLido(av){return av.ts<=LEIT.lidoAte||LEIT.lidos.includes(av.id)}
async function gravarLeitura(novo){
  LEIT=novo; scheduleDados(); if(!DB||!ME||SIM)return;
  try{await DB.collection(`carteiras/${ME}/leituras`).doc('avisos').set({id:'avisos',lidoAte:novo.lidoAte,lidos:novo.lidos.slice(-300),atualizadoEm:Date.now()})}catch(e){}
}
async function gravarPrefEmail(on){PREF_EMAIL={resumoDiario:!!on};if(!DB||!ME||SIM)return;
  try{await DB.collection(`carteiras/${ME}/leituras`).doc('email').set({id:'email',resumoDiario:!!on,atualizadoEm:Date.now()});toast(on?'Resumo diário por e-mail ligado.':'Resumo diário por e-mail desligado.')}catch(e){toast('Não foi possível salvar a preferência.')}}
/* chama uma função do Supabase com o login de quem está usando */
async function chamarFuncao(nome,corpo){
  const cfg=window.HUB_CONFIG||{};const {data}=await window.HUB_SB.auth.getSession();const tk=data?.session?.access_token;
  let r;try{r=await fetch(`${cfg.supabaseUrl}/functions/v1/${nome}`,{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+tk,apikey:cfg.supabaseKey},body:JSON.stringify(corpo||{})})}
  catch(e){throw new Error(`a função "${nome}" não respondeu. Confira no Supabase se ela foi publicada com esse nome e com "Verify JWT" desligado.`)}
  let j={};try{j=await r.json()}catch(e){}
  if(!r.ok)throw new Error(j.error||('erro '+r.status));return j}
/* chama a função "resumo" do Supabase (só administrador): teste para si mesmo ou simulação de quem receberia */
/* histórico do e-mail diário: quem recebeu em cada dia (gravado pela função "resumo"; só o administrador lê) */
async function modalHistResumo(){
  if(!ISOWNER)return;let ds=[];
  try{const q=await DB.collection('resumos').get();ds=q.docs.map(d=>d.data()).filter(d=>d&&d.dia).sort((a,b)=>b.dia.localeCompare(a.dia)).slice(0,30)}catch(e){toast('Não foi possível ler o histórico agora.');return}
  const dia=d=>{const [y,m,dd]=d.split('-');const w=new Date(+y,+m-1,+dd).toLocaleDateString('pt-BR',{weekday:'short'});return `${dd}/${m}/${y} <span class="muted">${w}</span>`};
  bkModal(`<h2>Histórico do e-mail diário</h2><p class="small muted" style="margin-top:0">Quem recebeu o resumo de pendências em cada dia (últimos 30 envios). O resumo sai nos dias úteis às 8h, só para quem tem algo pendente.</p>
   ${ds.length?ds.map((d,i)=>{const E=d.enviados||[],falhas=E.filter(x=>!x.ok).length;return `<details class="hist" ${i===0?'open':''}><summary><b>${dia(d.dia)}</b><span class="pill ok">${E.length-falhas} enviado(s)</span>${falhas?`<span class="pill crit">${falhas} falha(s)</span>`:''}<span class="small muted">${(d.semPendencias||[]).length} sem pendências</span></summary>
     ${E.length?`<table style="font-size:13px;margin:6px 0"><thead><tr><th>Pessoa</th><th>E-mail</th><th class="r">Atrasadas</th><th class="r">Para hoje</th><th class="r">Novidades</th><th></th></tr></thead><tbody>${E.map(x=>`<tr><td>${esc(x.nome||'')}</td><td class="small">${esc(x.email)}</td><td class="r num">${x.atrasadas}</td><td class="r num">${x.hoje}</td><td class="r num">${x.novidades}</td><td>${x.ok?'<span class="pill ok">Enviado</span>':`<span class="pill crit" title="${esc(x.erro||'')}">Falhou</span>`}</td></tr>`).join('')}</tbody></table>`:'<p class="small muted">Ninguém tinha pendências neste dia.</p>'}
     ${(d.semPendencias||[]).length?`<p class="small muted" style="margin:4px 0 8px">Sem pendências (não receberam): ${d.semPendencias.map(esc).join(', ')}</p>`:''}</details>`}).join('')
   :'<p class="muted">Ainda não há histórico. Ele começa a ser gravado no próximo envio automático (dias úteis às 8h), depois que a função "resumo" for republicada.</p>'}
   <div class="row" style="margin-top:12px"><span class="spacer"></span><button class="btn" data-act="fechar">Fechar</button></div>`,true);
}
/* versão nova publicada: avisa e atualiza sozinho quando ninguém está mexendo */
const VERSAO_ATUAL=(document.querySelector('script[src*="/assets/app."]')?.getAttribute('src')||'').match(/app\.([\w]+)\.js/)?.[1]||'';
let VERSAO_NOVA=false,ULTIMO_TOQUE=Date.now();
['pointerdown','keydown','wheel','touchstart'].forEach(e=>addEventListener(e,()=>{ULTIMO_TOQUE=Date.now()},{passive:true,capture:true}));
function podeRecarregarSozinho(){const ocupado=$('#scrim')?.classList.contains('on')||document.activeElement&&/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)&&document.activeElement.closest('#main');
  return !ocupado&&(document.hidden||Date.now()-ULTIMO_TOQUE>3*60e3)}
async function conferirVersao(){
  if(!VERSAO_ATUAL||!DB)return;
  if(!VERSAO_NOVA){try{const r=await fetch(location.pathname+'?v='+Date.now(),{cache:'no-store'});if(!r.ok)return;const h=(await r.text()).match(/\/assets\/app\.([\w]+)\.js/)?.[1];if(h&&h!==VERSAO_ATUAL)VERSAO_NOVA=true}catch(e){return}}
  if(!VERSAO_NOVA)return;
  if(podeRecarregarSozinho()){location.reload();return}
  if(!$('#faixaVersao'))document.body.insertAdjacentHTML('beforeend',`<div id="faixaVersao" role="status"><span>✨ Há uma versão nova do HUB.</span><button class="btn sm pri" data-act="versaoAtualizar">Atualizar agora</button><span class="small">ou ela entra sozinha quando você parar de mexer</span></div>`);
}
setInterval(conferirVersao,2*60e3);
document.addEventListener('visibilitychange',()=>{if(document.hidden)conferirVersao();else setTimeout(conferirVersao,1500)});
async function chamarResumo(modo){
  const cfg=window.HUB_CONFIG||{};const {data}=await window.HUB_SB.auth.getSession();const tk=data?.session?.access_token;
  let r;try{r=await fetch(`${cfg.supabaseUrl}/functions/v1/resumo`,{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+tk,apikey:cfg.supabaseKey},body:JSON.stringify({modo})})}
  catch(e){throw new Error('a função "resumo" não respondeu. Confira no Supabase se ela foi publicada com esse nome e com "Verify JWT" desligado.')}
  let j={};try{j=await r.json()}catch(e){}
  if(!r.ok)throw new Error(j.error||('erro '+r.status));return j}
function marcarAvisosLidos(ids){const set=new Set(LEIT.lidos);ids.forEach(i=>set.add(i));gravarLeitura({lidoAte:LEIT.lidoAte,lidos:[...set]})}
function marcarTodosLidos(){gravarLeitura({lidoAte:Date.now(),lidos:[]})}
function meusAvisos(ids){
  const lim=Date.now()-AV_DIAS*864e5;
  return AVISOS.filter(av=>ids.has(av.para)&&av.ts>=lim&&av.porId!==ME).sort((x,y)=>y.ts-x.ts);
}
/* junta atribuições da mesma pessoa, no mesmo job, em até 10 min (ex.: um modelo que criou 12 tarefas) */
function agruparAvisos(lista){
  const g=[];
  lista.forEach(av=>{const u=av.tipo==='atribuida'&&g.find(x=>x.tipo==='atribuida'&&x.porId===av.porId&&x.eventoId===av.eventoId&&Math.abs(x.ts-av.ts)<10*6e4);
    if(u)u.itens.push(av); else g.push({...av,itens:[av]})});
  return g;
}
function quandoFoi(ts){const m=Math.round((Date.now()-ts)/6e4);if(m<1)return 'agora';if(m<60)return `há ${m} min`;const h=Math.round(m/60);if(h<24)return `há ${h} h`;const d=Math.round(h/24);return d===1?'ontem':`há ${d} dias`}
function pendencias(){
  const ids=minhasPessoas(); if(!ids.size)return null; const com=pendComercial();
  const ativos=new Set(list('eventos').filter(e=>!['Perdido','Concluído'].includes(e.status)).map(e=>e.id));
  const ab=list('tarefas').filter(t=>t.status!=='Concluída'&&ativos.has(t.eventoId));
  const minhas=ab.filter(t=>ids.has(t.responsavelId)), backup=ab.filter(t=>ids.has(t.backupId)&&!ids.has(t.responsavelId));
  const d=t=>t.prazo?diasAte(t.prazo):null;
  const g={atrasadas:[],hoje:[],vencendo:[],bloqueadas:[],outras:[],backup:[],riscos:[]};
  minhas.forEach(t=>{const x=d(t);if(x!==null&&x<0)g.atrasadas.push(t);else if(x===0)g.hoje.push(t);else if(t.status==='Bloqueada')g.bloqueadas.push(t);else if(x!==null&&x<=3)g.vencendo.push(t);else g.outras.push(t)});
  g.backup=backup.filter(t=>{const x=d(t);return (x!==null&&x<=3)||t.status==='Bloqueada'||!t.responsavelId});
  g.riscos=list('riscos').filter(k=>k.tipo!=='Decisão'&&k.status==='Aberto'&&ids.has(k.donoId)&&ativos.has(k.eventoId)&&(k.impacto==='Alto'||!String(k.mitigacao||'').trim()));
  const sortP=a=>a.sort((x,y)=>(x.prazo||'9').localeCompare(y.prazo||'9')); Object.values(g).forEach(sortP);
  g.pagamentos=list('orcamento').filter(x=>ids.has(x.responsavelFinId)&&x.pagamento!=='Pago'&&ativos.has(x.eventoId)&&x.dataPagamento&&diasAte(x.dataPagamento)<=7).sort((a,b)=>a.dataPagamento.localeCompare(b.dataPagamento));
  g.comercial=com;
  const passo=o=>temProximo(o)&&o.proximoData?diasAte(o.proximoData):null;
  g.avisos=meusAvisos(ids); g.naoLidos=g.avisos.filter(av=>!avisoLido(av));
  g.nAtr=g.atrasadas.length+g.pagamentos.filter(x=>diasAte(x.dataPagamento)<0).length+com.filter(o=>{const x=passo(o);return x!==null&&x<0}).length;
  g.nHoje=g.hoje.length+g.pagamentos.filter(x=>diasAte(x.dataPagamento)===0).length+com.filter(o=>passo(o)===0).length;
  g.nNovas=g.naoLidos.length;
  g.contador=g.nAtr+g.nHoje+g.nNovas;
  g.minhas=minhas; return g;
}
function menuBadge(){const g=pendencias();return g&&g.contador?`<span class="mbadge">${g.contador}</span>`:''}
function renderNotif(){
  const g=pendencias(); const b=$('#badge'); const n=g?g.contador:0;
  b.textContent=n>99?'99+':n; b.classList.toggle('zero',!n);
  document.title=(n?`(${n}) `:'')+'Hub de Eventos RSTcom - Bfrees';
  const nm=meuNome();
  $('#me').innerHTML=nm?`<span>Você: <b>${esc(nm)}</b></span>`:'';
  if($('#drawer').classList.contains('on'))desenharNotif(g);
}
function abrirNotif(){ $('#drawer').classList.add('on'); desenharNotif(pendencias()); }
function desenharNotif(g){
  const dr=$('#drawer');
  const head=`<div class="hd"><h2 style="flex:1">Minhas pendências</h2><button class="btn ghost" data-act="fecharNotif" aria-label="Fechar">✕</button></div>`;
  if(!g){
    if(!ME){dr.innerHTML=head+`<div class="bd"><div class="empty"><p>Não foi possível identificar sua conta neste acesso. Saia e entre de novo com o seu e-mail e senha.</p></div></div>`;return}
    const usados=nomesJaVinculados(); const livres=nomesEquipe().filter(n=>!usados.has(norm(n)));
    const intro=MYEMAIL?`O e-mail da sua conta (<b>${esc(MYEMAIL)}</b>) não está em nenhum cadastro de equipe.`:'Não foi possível identificar a sua conta automaticamente.';
    dr.innerHTML=head+`<div class="bd"><p style="margin:0">${intro}</p>
     <div class="card"><h3>Confirme quem você é</h3><p class="small muted" style="margin-top:-4px">Feito uma única vez. Seu nome fica travado ao seu login e só o dono do hub pode desfazer.</p>
     ${READONLY?'<p class="banner">Seu acesso é somente leitura, então não é possível vincular.</p>':livres.length?`<div class="row">${livres.map(n=>`<button class="btn" data-act="claim" data-n="${esc(n)}">${esc(n)}</button>`).join('')}</div>`:'<p class="muted">Nenhum nome disponível. Peça para cadastrarem você em Equipe & Fornecedores.</p>'}</div></div>`;return}
  const evn=id=>S.eventos.get(id)?.nome||'';
  const novaTarefa=new Set(g.naoLidos.map(av=>av.tarefaId));
  const acoes=t=>READONLY?'':`<div class="nac"><button class="btn sm" data-act="concluirMinha" data-id="${t.id}" title="Marcar como concluída">✓ Concluir</button><button class="btn sm ghost" data-act="adiarMinha" data-id="${t.id}" data-d="1" title="Novo prazo: amanhã">+1 dia</button><button class="btn sm ghost" data-act="adiarMinha" data-id="${t.id}" data-d="3" title="Novo prazo: daqui a 3 dias">+3 dias</button></div>`;
  const item=(t,cls,extra,comAcoes)=>{const x=t.prazo?diasAte(t.prazo):null;const quando=x===null?'sem prazo':x<0?`atrasada ${-x} dia(s)`:x===0?'vence hoje':x===1?'vence amanhã':`vence em ${x} dias`;
    return `<div class="nit"><span class="bar ${cls}"></span><div><div class="t" data-act="abrirTarefa" data-id="${t.id}">${esc(t.titulo)}${novaTarefa.has(t.id)?'<span class="new">NOVA</span>':''}</div><div class="s">${esc(evn(t.eventoId))} · ${quando}${t.prazo?' ('+fd(t.prazo)+')':''}${extra||''}</div>${comAcoes?acoes(t):''}</div>${!comAcoes&&!READONLY?`<button class="btn sm" data-act="concluirMinha" data-id="${t.id}" title="Marcar como concluída">✓</button>`:'<span></span>'}</div>`};
  const grp=(titulo,arr,cls,extra,comAcoes,ancora)=>arr.length?`<div class="ngrp"${ancora?` id="${ancora}"`:''}><h4>${titulo} <span class="pill ${cls==='acc'?'acc':cls}">${arr.length}</span></h4>${arr.map(t=>item(t,cls,extra?extra(t):'',comAcoes)).join('')}</div>`:'';
  // o que mudou para você
  const frase=av=>{const n=av.itens?av.itens.length:1;const quem=esc(av.porNome||'Alguém');
    switch(av.tipo){
      case 'atribuida': return n>1?`${quem} atribuiu <b>${n} tarefas</b> a você`:`${quem} atribuiu a você`;
      case 'backup': return `${quem} colocou você como backup`;
      case 'prazo': return `Prazo alterado: ${av.antes?fd(av.antes):'sem prazo'} → <b>${fd(av.depois)}</b>`;
      case 'bloqueada': return `${quem} marcou como <b>bloqueada</b>`;
      case 'desbloqueada': return `Tarefa <b>desbloqueada</b> por ${quem}`;
      case 'reaberta': return `${quem} <b>reabriu</b> a tarefa`;
      case 'marcado': return av.registroId?`${quem} marcou você em <b>Comunicação & Docs</b>`:`${quem} marcou você para <b>acompanhar</b> a tarefa`;
      default: return 'Atualização';}};
  const ico={atribuida:'acc',backup:'acc',prazo:'warn',bloqueada:'crit',desbloqueada:'ok',reaberta:'warn'};
  const avGr=agruparAvisos(g.avisos).slice(0,25);
  const avIt=av=>{const lido=av.itens.every(avisoLido);const ids=av.itens.map(x=>x.id).join(',');const tit=av.itens.length>1?av.itens.slice(0,3).map(x=>esc(x.titulo)).join(' · ')+(av.itens.length>3?` · +${av.itens.length-3}`:''):esc(av.titulo);
    return `<div class="nav-av ${lido?'lido':''}"><span class="dot ${ico[av.tipo]||'acc'}"></span><div><div class="f">${frase(av)}</div><div class="t" data-act="abrirAviso" data-id="${av.tarefaId||''}" data-reg="${esc(av.registroId||'')}" data-av="${ids}">${tit}</div><div class="s">${esc(evn(av.eventoId))} · ${quandoFoi(av.ts)}</div></div>${lido?'<span></span>':`<button class="btn sm ghost" data-act="lerAviso" data-av="${ids}" title="Marcar como lido" aria-label="Marcar como lido">✓</button>`}</div>`};
  const mudou=`<div class="ngrp" id="n-novas"><h4>O que mudou para você ${g.nNovas?`<span class="pill acc">${g.nNovas} nova(s)</span>`:''}<span class="spacer"></span>${g.nNovas?'<button class="btn sm ghost" data-act="lerTodosAvisos">Marcar tudo como lido</button>':''}</h4>
    ${avGr.length?avGr.map(avIt).join(''):'<p class="small muted" style="margin:4px 0">Nada novo. Quando alguém atribuir uma tarefa a você, mudar um prazo ou bloquear algo seu, aparece aqui.</p>'}</div>`;
  const riscos=g.riscos.length?`<div class="ngrp"><h4>Riscos sob sua responsabilidade <span class="pill warn">${g.riscos.length}</span></h4>${g.riscos.map(k=>`<div class="nit"><span class="bar warn"></span><div><div class="t" data-act="abrirRisco" data-id="${k.id}">${esc(k.descricao)}</div><div class="s">${esc(evn(k.eventoId))} · impacto ${esc(k.impacto||'')}${String(k.mitigacao||'').trim()?'':' · sem plano B'}</div></div><span></span></div>`).join('')}</div>`:'';
  const comIt=(g.comercial||[]).length?`<div class="ngrp"><h4>Comercial: oportunidades <span class="pill warn">${g.comercial.length}</span></h4>${g.comercial.map(o=>{const x=o.proximoData?diasAte(o.proximoData):null;const q=!temProximo(o)?'sem próximo passo':x<0?`passo vencido há ${-x} dia(s)`:x===0?'passo para hoje':`esfriando: ${diasParado(o)} dias sem contato`;
    return `<div class="nit"><span class="bar ${!temProximo(o)||x<0?'crit':'warn'}"></span><div><div class="t" data-act="verOpp" data-id="${o.id}">${esc(o.empresa||'')} · ${esc(o.titulo||'')}</div><div class="s">${q}${o.proximoPasso?' · '+esc(o.proximoPasso):''}</div></div>${READONLY||!temProximo(o)?'':`<button class="btn sm" data-act="oppConcluir" data-id="${o.id}">✓</button>`}</div>`}).join('')}</div>`:'';
  const pags=g.pagamentos.length?`<div class="ngrp"><h4>Pagamentos a fornecedores <span class="pill warn">${g.pagamentos.length}</span></h4>${g.pagamentos.map(x=>{const d=diasAte(x.dataPagamento);return `<div class="nit"><span class="bar ${d<0?'crit':d===0?'warn':''}"></span><div><div class="t" data-act="abrirCusto" data-id="${x.id}">${esc(x.item)} · ${brl(custoItem(x))}</div><div class="s">${esc(evn(x.eventoId))} · ${esc(pnome(x.fornecedorId)||x.fornecedorNome||'')} · ${d<0?'vencido há '+(-d)+' dia(s)':d===0?'vence hoje':'vence em '+d+' dia(s)'} (${fd(x.dataPagamento)})</div></div><span></span></div>`}).join('')}</div>`:'';
  const resumo=`<div class="nres">
    <button class="nk crit ${g.nAtr?'':'zero'}" data-act="irNotif" data-alvo="n-atr"><b>${g.nAtr}</b><span>Atrasadas</span></button>
    <button class="nk warn ${g.nHoje?'':'zero'}" data-act="irNotif" data-alvo="n-hoje"><b>${g.nHoje}</b><span>Para hoje</span></button>
    <button class="nk acc ${g.nNovas?'':'zero'}" data-act="irNotif" data-alvo="n-novas"><b>${g.nNovas}</b><span>Novas para você</span></button></div>`;
  const fazer=grp('Atrasadas',g.atrasadas,'crit','',true,'n-atr')+grp('Para hoje',g.hoje,'warn','',true,'n-hoje');
  const apv=ISOWNER?list('orcamento').filter(x=>(x.aprovacao||{}).status==='pendente'&&S.eventos.get(x.eventoId)):[];
  const aprovBloco=apv.length?`<div class="ngrp"><h4>Custos para aprovar <span class="pill warn">${apv.length}</span></h4>${apv.map(x=>`<div class="nit"><span class="bar warn"></span><div><div class="t" data-act="custoAprovar" data-id="${x.id}">${esc(x.item)} · ${brl(custoItem(x))}</div><div class="s">${esc((S.eventos.get(x.eventoId)||{}).nome||'')} · pedido por ${esc(x.aprovacao.pedidoPor||'')}</div></div></div>`).join('')}</div>`:'';
  const acompanhar=comIt+pags+grp('Próximos 3 dias',g.vencendo,'',null,false)+grp('Bloqueadas',g.bloqueadas,'warn',t=>t.notas?' · '+esc(t.notas.slice(0,60)):'')
   +grp('Como backup: precisam de atenção',g.backup,'warn',t=>' · dono: '+esc(pnome(t.responsavelId)||'ninguém'))+riscos;
  const demais=g.outras.length?`<details class="ngrp"><summary><h4 style="display:inline-flex">Demais tarefas abertas <span class="pill">${g.outras.length}</span></h4></summary>${g.outras.map(t=>item(t,'','',false)).join('')}</details>`:'';
  const tudoEmDia=!g.nAtr&&!g.nHoje?'<p class="small" style="margin:6px 0 2px;color:var(--ok)">✓ Nada atrasado e nada para hoje.</p>':'';
  dr.innerHTML=head+`<div class="bd">${resumo}${tudoEmDia}${aprovBloco}${fazer}${mudou}${acompanhar?`<div class="nsep">Acompanhar</div>${acompanhar}`:''}${demais}
    <div class="nfoot"><label class="nchk"><input type="checkbox" data-chg2="prefEmail" ${PREF_EMAIL.resumoDiario?'checked':''} ${READONLY||SIM?'disabled':''}> <span><b>Resumo diário por e-mail</b><br><span class="small muted">Dias úteis, às 8h, só quando houver algo atrasado, para hoje ou novo${MYEMAIL?` · ${esc(MYEMAIL)}`:''}</span></span></label>
    ${ISOWNER?`<div class="row" style="margin-top:8px"><button class="btn sm" data-act="resumoTeste">Enviar um teste para mim</button><button class="btn sm ghost" data-act="resumoSimular">Quem receberia hoje?</button><button class="btn sm ghost" data-act="equipeConf">Conferência da equipe</button><button class="btn sm ghost" data-act="resumoHist">Histórico de envios</button></div>`:''}
    <div class="small muted" style="margin-top:10px">${esc(meuNome())} · ${g.minhas.length} tarefa(s) aberta(s) como responsável</div></div></div>`;
}

/* ============ INICIALIZAÇÃO ============ */
/* ============ CONFERÊNCIA: LOGIN ↔ EQUIPE ============
   O sino e o resumo por e-mail só funcionam quando o login da pessoa está ligado ao nome dela na equipe dos jobs
   (pelo e-mail do cadastro ou pelo nome confirmado). Esta tela mostra quem está ligado, quem não está e
   os nomes com tarefas que não têm login, e deixa o administrador corrigir e travar as ligações. */
let EQ_PERFIS=null;
async function lerPerfisEquipe(){let {data,error}=await window.HUB_SB.from('perfis').select('legacy_id,nome,email,is_admin,ativo').order('nome');
  if(error&&/ativo/.test(error.message||''))({data,error}=await window.HUB_SB.from('perfis').select('legacy_id,nome,email,is_admin').order('nome'));if(error)throw error;return (data||[]).filter(p=>p.legacy_id)}
function tokensNome(x){return norm(x).replace(/[^a-z0-9 ]/g,' ').split(/\s+/).filter(t=>t.length>1)}
function pareceMesmaPessoa(nomeEquipe,perfil){
  const a=tokensNome(nomeEquipe); if(!a.length)return false;
  const b=new Set([...tokensNome(perfil.nome),...tokensNome(String(perfil.email||'').split('@')[0].replace(/[._-]/g,' '))]);
  return a.filter(t=>b.has(t)).length>=Math.min(2,a.length);   // "Juliane" ↔ Juliane Silveira; "Bruno Albertini" ↔ bruno.albertini@
}
function analisarEquipe(perfis){
  const ativos=new Set(list('eventos').filter(e=>!['Perdido','Concluído'].includes(e.status)).map(e=>e.id));
  const abertas=list('tarefas').filter(t=>t.status!=='Concluída'&&ativos.has(t.eventoId));
  const pessoas=list('pessoas'); const nTar=ids=>abertas.filter(t=>ids.has(t.responsavelId)||ids.has(t.backupId)).length;
  const porNome=new Map(); pessoas.forEach(p=>{const k=norm(p.nome);if(!k)return;if(!porNome.has(k))porNome.set(k,{nome:p.nome,regs:[]});porNome.get(k).regs.push(p)});
  const ligados=new Set(), contas=perfis.map(pf=>{
    const v=S.vinculos.get(pf.legacy_id), porEmail=pessoas.filter(p=>pf.email&&norm(p.email)===norm(pf.email));
    const porVinc=v?.nome?(porNome.get(norm(v.nome))?.regs||[]):[];
    const regs=porEmail.length?porEmail:porVinc, ids=new Set(regs.map(p=>p.id));
    const nomeEq=v?.nome||porEmail[0]?.nome||'';
    if(nomeEq)ligados.add(norm(nomeEq)); porEmail.forEach(p=>ligados.add(norm(p.nome)));
    const outrosEmails=[...new Set((porNome.get(norm(nomeEq))?.regs||[]).map(p=>String(p.email||'').trim()).filter(e=>e&&norm(e)!==norm(pf.email)))];
    const semEmail=(porNome.get(norm(nomeEq))?.regs||[]).filter(p=>!String(p.email||'').trim()).length;
    const destrav=(porNome.get(norm(nomeEq))?.regs||[]).filter(p=>!p.emailTravado).length;
    const status=!regs.length?'solto':(!v?.nome||outrosEmails.length||semEmail||destrav)?'parcial':'ok';
    return {pf,v,nomeEq,via:porEmail.length?'email':v?.nome?'nome':'',tarefas:nTar(ids),status,outrosEmails,semEmail,cadastros:regs.length};
  });
  const nomesSemLogin=[...porNome.values()].map(x=>({...x,ids:new Set(x.regs.map(p=>p.id))})).filter(x=>!ligados.has(norm(x.nome))).map(x=>({nome:x.nome,tipo:x.regs[0].tipo||'',tarefas:nTar(x.ids)})).filter(x=>x.tarefas>0).sort((a,b)=>b.tarefas-a.tarefas);
  contas.forEach(c=>{if(c.status==='solto')c.sugestoes=[...porNome.values()].filter(x=>!ligados.has(norm(x.nome))&&pareceMesmaPessoa(x.nome,c.pf)).map(x=>x.nome).slice(0,3)});
  return {contas:contas.sort((a,b)=>({solto:0,parcial:1,ok:2}[a.status]-{solto:0,parcial:1,ok:2}[b.status])||String(a.pf.nome||'').localeCompare(String(b.pf.nome||''),'pt-BR')),nomesSemLogin};
}
async function modalEquipe(){
  if(!ISOWNER)return;
  bkModal(`<h2>Conferência da equipe</h2><p class="muted">Carregando os logins…</p>`);
  try{EQ_PERFIS=await lerPerfisEquipe()}catch(e){bkModal(`<h2>Conferência da equipe</h2><p class="banner">Não foi possível ler a lista de logins: ${esc(e.message||e)}</p><div class="row"><span class="spacer"></span><button class="btn" data-act="fechar">Fechar</button></div>`);return}
  desenharEquipe();
}
function desenharEquipe(){
  const {contas,nomesSemLogin}=analisarEquipe(EQ_PERFIS||[]);
  const n={solto:contas.filter(c=>c.status==='solto').length,parcial:contas.filter(c=>c.status==='parcial').length,ok:contas.filter(c=>c.status==='ok').length};
  const nomes=nomesEquipe(), usados=nomesJaVinculados();
  const linha=c=>{const pf=c.pf, ico=c.status==='ok'?'<span style="color:var(--ok)">✔ Ligado e travado</span>':c.status==='parcial'?'<span style="color:var(--warn)">◐ Ligado, falta travar</span>':'<span style="color:var(--crit)">✖ Não ligado</span>';
    let det='',acao='';
    if(c.status==='solto'){
      det=`O e-mail do login não está em nenhum cadastro da equipe e a pessoa não confirmou o nome. <b>Sino e resumo por e-mail ficam vazios.</b>`;
      const sug=(c.sugestoes||[]);
      acao=`<div class="row" style="gap:6px;flex-wrap:wrap;margin-top:6px">${sug.map(nm=>`<button class="btn sm pri" data-act="eqLigar" data-id="${esc(pf.legacy_id)}" data-n="${esc(nm)}">Ligar a ${esc(nm)}</button>`).join('')}
        <select data-eqsel="${esc(pf.legacy_id)}" aria-label="Nome na equipe para ${esc(pf.nome||pf.email)}"><option value="">${sug.length?'Outro nome…':'Escolha o nome na equipe…'}</option>${nomes.filter(nm=>!usados.has(norm(nm))).map(nm=>`<option>${esc(nm)}</option>`).join('')}</select>
        <button class="btn sm" data-act="eqLigarSel" data-id="${esc(pf.legacy_id)}">Ligar</button></div>`;
    } else {
      const falta=[]; if(!c.v?.nome)falta.push('nome não confirmado'); if(c.semEmail)falta.push(`${c.semEmail} cadastro(s) sem e-mail`); if(c.outrosEmails.length)falta.push(`e-mail diferente no cadastro: ${c.outrosEmails.map(esc).join(', ')}`);
      det=`Na equipe como <b>${esc(c.nomeEq)}</b> · ${c.tarefas} tarefa(s) aberta(s)${falta.length?` · <span style="color:var(--warn)">${falta.join(' · ')}</span>`:''}`;
      if(c.status==='parcial')acao=`<div style="margin-top:6px"><button class="btn sm pri" data-act="eqTravar" data-id="${esc(pf.legacy_id)}">Travar: confirmar nome e usar ${esc(pf.email)} nos cadastros</button></div>`;
    }
    return `<tr><td><b>${esc(pf.nome||'(sem nome)')}</b>${pf.is_admin?' <span class="pill">admin</span>':''}<div class="small muted">${esc(pf.email||'')}</div></td><td>${ico}<div class="small" style="margin-top:2px">${det}</div>${acao}</td></tr>`};
  bkModal(`<div class="row"><h2 style="flex:1">Conferência da equipe</h2><button class="btn ghost" data-act="fechar" aria-label="Fechar">✕</button></div>
   <p class="small muted" style="margin-top:-4px">O sino e o resumo por e-mail só funcionam quando o login está ligado ao nome da pessoa na equipe dos jobs. "Travar" confirma o nome (só o administrador muda depois) e grava o e-mail do login em todos os cadastros dessa pessoa nos jobs.</p>
   <div class="nres" style="margin:8px 0 12px"><div class="nk crit ${n.solto?'':'zero'}"><b>${n.solto}</b><span>Não ligados</span></div><div class="nk warn ${n.parcial?'':'zero'}"><b>${n.parcial}</b><span>Falta travar</span></div><div class="nk acc ${n.ok?'':'zero'}" style="border-color:color-mix(in srgb,var(--ok) 45%,var(--line));background:color-mix(in srgb,var(--ok) 8%,var(--surface))"><b style="color:var(--ok)">${n.ok}</b><span>Ligados e travados</span></div></div>
   ${n.parcial?`<div class="row" style="margin:0 0 8px"><span class="spacer"></span><button class="btn sm" data-act="eqTravarTodos">Travar todos os ${n.parcial} que já estão ligados</button></div>`:''}
   <div style="max-height:44vh;overflow:auto;border:1px solid var(--line);border-radius:var(--r)"><table class="tbl"><thead><tr><th style="width:32%">Login</th><th>Situação</th></tr></thead><tbody>${contas.map(linha).join('')||'<tr><td colspan="2" class="muted">Nenhum login cadastrado.</td></tr>'}</tbody></table></div>
   <h3 style="margin:16px 0 4px">Nomes com tarefas abertas e sem login</h3>
   ${nomesSemLogin.length?`<p class="small muted" style="margin:0 0 6px">Essas pessoas têm tarefas, mas não recebem aviso nem resumo. Se forem da equipe, convide pela página de convites; se forem fornecedores ou freelancers sem acesso ao HUB, pode ignorar.</p>
   <div style="max-height:22vh;overflow:auto;border:1px solid var(--line);border-radius:var(--r)"><table class="tbl"><thead><tr><th>Nome na equipe</th><th>Tipo</th><th class="n">Tarefas abertas</th></tr></thead><tbody>${nomesSemLogin.map(x=>`<tr><td>${esc(x.nome)}</td><td class="small muted">${esc(x.tipo||'—')}</td><td class="n">${x.tarefas}</td></tr>`).join('')}</tbody></table></div>
   <div class="row" style="margin-top:8px"><span class="spacer"></span><a class="btn sm" href="/convites.html" target="_blank" rel="noopener">Abrir página de convites</a></div>`:'<p class="small" style="color:var(--ok);margin:0">✔ Todo nome com tarefa aberta tem login ligado.</p>'}
   <p class="small" id="eqMsg" style="margin:8px 0 0;color:var(--crit)"></p>`);
}
/* liga um login a um nome da equipe: vínculo (travado) + e-mail do login em todos os cadastros com esse nome */
async function ligarEquipe(legacy,nome){
  const pf=(EQ_PERFIS||[]).find(p=>p.legacy_id===legacy); if(!pf||!nome)return false;
  const ocupado=[...S.vinculos.values()].find(v=>v.id!==legacy&&norm(v.nome)===norm(nome));
  if(ocupado){const m=$('#eqMsg');if(m)m.textContent=`O nome "${nome}" já está ligado a outro login.`;return false}
  if(norm(S.vinculos.get(legacy)?.nome)!==norm(nome)){if(!await save('vinculos',{...(S.vinculos.get(legacy)||{}),id:legacy,nome,ligadoPorAdmin:true}))return false}
  let n=0; if(pf.email)for(const p of list('pessoas').filter(p=>norm(p.nome)===norm(nome)&&(norm(p.email)!==norm(pf.email)||!p.emailTravado))){if(await save('pessoas',{...p,email:pf.email,emailTravado:true},null,{patch:{email:pf.email,emailTravado:true}}))n++}
  return n+1;
}
/* ============ MÓDULO COMERCIAL (FUNIL) ============
   Fronteira com o módulo de eventos: oportunidade.jobId <-> evento.oportunidadeId.
   O funil comanda o status do job: Briefing/RFP abre o job "Em proposta"; Ganha → "Ativo"; Perdida → "Perdido". */
const ETAPAS=[{id:'lead',nome:'Lead',p:10},{id:'qualificado',nome:'Qualificado',p:20},{id:'briefing',nome:'Briefing/RFP recebido',p:40},{id:'proposta',nome:'Proposta enviada',p:60},{id:'negociacao',nome:'Negociação',p:80},{id:'ganha',nome:'Ganha',p:100},{id:'perdida',nome:'Perdida',p:0}];
const ETAPA=Object.fromEntries(ETAPAS.map(e=>[e.id,e]));
const ABERTAS=['lead','qualificado','briefing','proposta','negociacao'];
const ETAPAS_COM_JOB=['briefing','proposta','negociacao'];
const ORIGENS=['Indicação','Prospecção ativa','YOULEAD','Site / inbound','Cliente recorrente','Evento / feira','Parceiro','Outro'];
const MOTIVOS=['Preço','Prazo','Concorrente','Escopo não atendido','Cliente desistiu ou cancelou o evento','Sem retorno do cliente','Verba do cliente reduzida','Outro'];
const F_OPP=()=>[
 {k:'empresa',l:'Empresa / cliente',req:true,ac:'cliente',ph:'Digite para buscar na base',larga:true,w2:true},{k:'cnpj',l:'CNPJ (opcional: busca os dados na Receita)',ph:'00.000.000/0000-00',hint:'',w2:true},{k:'razaoSocial',l:'Razão social',ph:'Preenchida pela busca do CNPJ',w2:true},{k:'titulo',l:'Oportunidade',req:true,ph:'Ex.: Convenção de vendas 2027',w2:true},
 {k:'etapa',l:'Etapa',t:'select',o:ABERTAS.map(e=>[e,ETAPA[e].nome]),def:'lead'},{k:'tipoEvento',l:'Tipo de evento',t:'select',o:[['','— escolha —'],...tiposEvento()]},
 {k:'valor',l:'Valor estimado (R$)',t:'number'},{k:'prob',l:'Probabilidade (%)',t:'number',ph:'Vazio = automática pela etapa'},
 {k:'dataEvento',l:'Data prevista do evento',t:'date'},{k:'fechamento',l:'Previsão de fechamento',t:'date'},
 {k:'origem',l:'Origem do lead',t:'select',o:['',...ORIGENS]},{k:'segmento',l:'Segmento',ph:'Ex.: farmacêutico, automotivo'},{k:'porte',l:'Porte da empresa',t:'select',o:[['','— escolha —'],['Grande','Grande (500+ funcionários)'],['Média','Média (100 a 499)'],['Pequena','Pequena (até 99)']]},{k:'cidade',l:'Cidade',ph:'Ex.: São Paulo'},{k:'uf',l:'UF',ph:'SP'},
 {k:'responsavel',l:'Responsável comercial',dl:'equipe'},{k:'proposta',l:'Nº da proposta',ph:'Quando houver'},
 {k:'_c',t:'sep',l:'Contato'},{k:'contatoNome',l:'Nome'},{k:'contatoCargo',l:'Cargo'},{k:'contatoEmail',l:'E-mail',t:'email'},{k:'contatoTel',l:'Telefone / WhatsApp'},
 {k:'_p',t:'sep',l:'Próximo passo (obrigatório)'},{k:'proximoTipo',l:'Tipo',t:'select',o:TIPOS_ATV},{k:'proximoData',l:'Data do próximo passo',t:'date',req:true},{k:'proximoPasso',l:'Próximo passo',w2:true,req:true,ph:'Ex.: ligar para confirmar o recebimento da proposta'},
 {k:'concorrentes',l:'Concorrentes conhecidos',full:true},{k:'notas',l:'Notas',t:'textarea'}];
const probDe=o=>o.prob!==''&&o.prob!=null&&!isNaN(+o.prob)?Math.max(0,Math.min(100,+o.prob)):(ETAPA[o.etapa]||{}).p||0;
const valorDe=o=>+o.valor||0;
const oppAtrasada=o=>ABERTAS.includes(o.etapa)&&(!o.proximoData||diasAte(o.proximoData)<0);
/* papéis de acesso: completo (padrão), comercial, operacao, parceiro */
function papel(){if(SIM)return SIM.papel;if(MODE!=='db'||souRafael())return 'completo';if(ME&&(PAPEIS.restritosIds||[]).includes(ME))return 'parceiro';return (ME&&(PAPEIS.papeis||{})[ME])||'completo'}
const verComercial=()=>MODE!=='db'||souRafael()||papel()==='comercial'; // só Comercial (definido em Acessos) e o administrador
const soComercial=()=>papel()==='comercial';
const verFinanceiro=()=>MODE!=='db'||souRafael()||(!restrito()&&!soComercial());
function oppsFiltradas(){const f=UI.comF||{};let os=list('oportunidades');
  if(f.resp)os=os.filter(o=>norm(o.responsavel||'')===norm(f.resp));
  if(f.origem)os=os.filter(o=>o.origem===f.origem);
  if(f.tipo)os=os.filter(o=>o.tipoEvento===f.tipo);
  if(f.icp)os=os.filter(o=>{const c=icpDe(o).classe;return f.icp==='Conflito'?c==='X':c===f.icp});
  if(f.minhas){const n=norm(meuNome()||'');os=os.filter(o=>n&&norm(o.responsavel||'')===n)}
  return os}
function cardOpp(o){const atr=oppAtrasada(o),j=o.jobId&&S.eventos.get(o.jobId);
  const esf=oppEsfriando(o);
  return `<div class="ocard ${atr?'late':''}" draggable="${READONLY?'false':'true'}" data-opp="${o.id}" data-act="verOpp" data-id="${o.id}" tabindex="0">
   <div class="small muted">${esc(o.empresa||'')}</div><div class="t">${esc(o.titulo||'')}</div>
   <div class="row small" style="gap:6px;margin-top:4px"><b>${valorDe(o)?brl(valorDe(o)):'sem valor'}</b><span class="muted">· ${probDe(o)}%</span>${ABERTAS.includes(o.etapa)?pillIcp(o):''}${o.tipoEvento?`<span class="pill">${esc(o.tipoEvento)}</span>`:''}${j?'<span class="pill ok" title="Job aberto no módulo de eventos">job</span>':''}${esf?`<span class="pill warn" title="Dias sem atividade">esfriando ${diasParado(o)}d</span>`:''}</div>
   <div class="small" style="margin-top:4px;${atr?'color:var(--crit)':''}">${o.proximoPasso?`${o.proximoData?fd(o.proximoData)+' · ':''}${o.proximoTipo?esc(o.proximoTipo)+': ':''}${esc(o.proximoPasso)}`:'<i>sem próximo passo</i>'}</div>
   ${o.responsavel?`<div class="small muted">${esc(o.responsavel)}</div>`:''}</div>`}
function conv(os){const g=os.filter(o=>o.etapa==='ganha'),p=os.filter(o=>o.etapa==='perdida');return {g:g.length,p:p.length,tx:g.length+p.length?Math.round(g.length/(g.length+p.length)*100):null,vg:g.reduce((s,o)=>s+valorDe(o),0)}}
function tabelaConv(titulo,chave,os){const m=new Map();os.forEach(o=>{const k=chave(o)||'(não informado)';if(!m.has(k))m.set(k,[]);m.get(k).push(o)});
  const rows=[...m.entries()].map(([k,x])=>({k,...conv(x),ab:x.filter(o=>ABERTAS.includes(o.etapa)).length})).sort((a,b)=>(b.g+b.p+b.ab)-(a.g+a.p+a.ab)).slice(0,12);
  return `<div class="card" style="min-width:0"><h3>${titulo}</h3>${rows.length?`<div style="overflow-x:auto"><table style="font-size:13px"><thead><tr><th></th><th class="r">Abertas</th><th class="r">Ganhas</th><th class="r">Perdidas</th><th class="r">Conversão</th><th class="r">Valor ganho</th></tr></thead><tbody>${rows.map(r=>`<tr><td>${esc(r.k)}</td><td class="r num">${r.ab}</td><td class="r num">${r.g}</td><td class="r num">${r.p}</td><td class="r num">${r.tx===null?'—':r.tx+'%'}</td><td class="r num">${r.vg?brl(r.vg):'—'}</td></tr>`).join('')}</tbody></table></div>`:'<p class="muted small">Sem dados ainda.</p>'}</div>`}
/* previsão de vendas: por mês, ganho + previsão ponderada contra a meta (2 meses atrás até 5 à frente) */
function blocoPrevisao(os){
  const M=(COMCFG&&COMCFG.metas)||{},f=UI.comF||{},d=new Date();
  const ms=[...Array(8)].map((_,i)=>{const x=new Date(d.getFullYear(),d.getMonth()-2+i,1);return `${x.getFullYear()}-${String(x.getMonth()+1).padStart(2,'0')}`});
  const atual=ms[2],priv=comPrivado()&&!souRafael();
  const resp=f.resp||(f.minhas||priv?meuNome():'');
  const metaDe=ym=>{const m=M[ym]||{};if(resp){const r=m.resp||{};const k=Object.keys(r).find(n=>norm(n)===norm(resp));return k?+r[k]||0:0}return +m.equipe||0};
  const ab=os.filter(o=>ABERTAS.includes(o.etapa));
  const L=ms.map(ym=>{const g=os.filter(o=>o.etapa==='ganha'&&o.ganhaEm&&ymDe(o.ganhaEm)===ym).reduce((s,o)=>s+valorDe(o),0);
    const pd=ym<atual?0:ab.filter(o=>o.fechamento&&(o.fechamento.slice(0,7)===ym||(ym===atual&&o.fechamento.slice(0,7)<atual))).reduce((s,o)=>s+valorDe(o)*probDe(o)/100,0);
    const n=ab.filter(o=>o.fechamento&&(o.fechamento.slice(0,7)===ym||(ym===atual&&o.fechamento.slice(0,7)<atual))).length;
    return {ym,g,pd,n,meta:metaDe(ym)}});
  const semData=ab.filter(o=>!o.fechamento),vSem=semData.reduce((s,o)=>s+valorDe(o)*probDe(o)/100,0),venc=ab.filter(o=>o.fechamento&&o.fechamento.slice(0,7)<atual).length;
  const mx=Math.max(1,...L.map(x=>Math.max(x.g+x.pd,x.meta)));
  const curto=ym=>{const [y,m]=ym.split('-');return NOMES_MES[+m-1].slice(0,3)+'/'+y.slice(2)};
  const pct=x=>x.meta?Math.round((x.g+x.pd)/x.meta*100):null;
  const cols=L.map(x=>{const p=pct(x),tip=`${nomeYm(x.ym)}${x.ym===atual?' (mês atual)':''} · Meta: ${x.meta?brl(x.meta):'sem meta'} · Ganho: ${brl(x.g)}${x.ym>=atual?` · Previsão ponderada: ${brl(x.pd)} (${x.n} oportunidade(s))`:''}${p!==null?` · Projeção: ${p}% da meta`:''}`;
    return `<div class="c ${x.ym===atual?'atual':''}" ${tipAttr(tip)}>${x.g+x.pd?`<b>${brlS(x.g+x.pd)}</b>`:''}<div class="pilha" style="height:${(x.g+x.pd)/mx*82}%">${x.pd?`<i class="pd" style="flex:${x.pd}"></i>`:''}${x.g?`<i class="gn" style="flex:${x.g}"></i>`:''}</div>${x.meta?`<span class="mt" style="bottom:${x.meta/mx*82}%"></span>`:''}</div>`}).join('');
  const linhas=L.map(x=>{const p=pct(x);return `<tr ${x.ym===atual?'style="font-weight:600"':''}><td class="nowrap">${nomeYm(x.ym)}${x.ym===atual?' <span class="pill acc">atual</span>':''}</td><td class="r num">${x.meta?brl(x.meta):'—'}</td><td class="r num">${brl(x.g)}</td><td class="r num">${x.ym<atual?'—':brl(x.pd)}</td><td class="r num">${x.ym<atual?'—':x.n}</td><td class="r num" style="${p===null?'':p>=100?'color:var(--ok)':p<70?'color:var(--crit)':'color:var(--warn)'}">${p===null?'—':p+'%'}</td></tr>`}).join('');
  return `<div class="card prev" style="min-width:0"><div class="row" style="flex-wrap:wrap"><h3 style="margin:0">Previsão de vendas × meta${resp?` · ${esc(resp)}`:' · equipe'}</h3><span class="spacer"></span>
    <span class="leg"><i class="gn"></i>Ganho</span><span class="leg"><i class="pd"></i>Previsão ponderada</span><span class="leg"><i class="mt"></i>Meta</span></div>
   <div class="vb prevb">${cols}</div><div class="vbx">${L.map(x=>`<span>${curto(x.ym)}</span>`).join('')}</div>
   <div style="overflow-x:auto;margin-top:12px"><table style="font-size:13px"><thead><tr><th>Mês</th><th class="r">Meta</th><th class="r">Ganho</th><th class="r">Previsão ponderada</th><th class="r">Oportunidades</th><th class="r">Projeção</th></tr></thead><tbody>${linhas}</tbody></table></div>
   <p class="small muted" style="margin:6px 0 0">Previsão ponderada = valor × probabilidade das oportunidades abertas, pelo mês de fechamento previsto. Projeção = (ganho + previsão) ÷ meta.${venc?` ${venc} oportunidade(s) com fechamento já vencido entram no mês atual: vale atualizar a data.`:''}${semData.length?` <b>${semData.length} oportunidade(s) sem data de fechamento</b> (${brl(vSem)} ponderado) ficam fora do gráfico.`:''}${resp?'':' Para ver por vendedor, use o filtro de responsável.'}</p></div>`}
function renderComercial(){
  const os=oppsFiltradas(),ab=os.filter(o=>ABERTAS.includes(o.etapa)),view=UI.comView||'funil',f=UI.comF||{};
  const pipe=ab.reduce((s,o)=>s+valorDe(o),0),pond=ab.reduce((s,o)=>s+valorDe(o)*probDe(o)/100,0),c=conv(os);
  const ganhas=os.filter(o=>o.etapa==='ganha'&&o.ganhaEm),ciclo=ganhas.length?Math.round(ganhas.reduce((s,o)=>s+(o.ganhaEm-(o.criadoEm||o.ganhaEm))/864e5,0)/ganhas.length):null;
  const atr=ab.filter(oppAtrasada).length,esf=ab.filter(oppEsfriando).length;
  const resps=[...new Set([...list('oportunidades').map(o=>o.responsavel).filter(Boolean),...(souRafael()&&comPrivado()?vendedores().map(v=>v.nome):[])])].sort((a,b)=>a.localeCompare(b,'pt-BR'));
  const sel=(k,lab,opts)=>`<select class="btn" data-comf="${k}" aria-label="${lab}"><option value="">${lab}: todos</option>${opts.map(o=>`<option ${f[k]===o?'selected':''}>${esc(o)}</option>`).join('')}</select>`;
  const semOpp=souRafael()?list('eventos').filter(e=>stEv(e)==='Em proposta'&&!e.oportunidadeId):[];
  let corpo='';
  if(view==='funil'){
    const col=et=>{const xs=os.filter(o=>o.etapa===et).sort((a,b)=>(a.proximoData||'9').localeCompare(b.proximoData||'9'));return `<div class="kcol" data-etapa="${et}"><div class="khead"><b>${ETAPA[et].nome}</b><span class="small muted">${xs.length} · ${brl(xs.reduce((s,o)=>s+valorDe(o),0))}</span></div>${xs.map(cardOpp).join('')||'<p class="small muted" style="margin:6px">Arraste uma oportunidade para cá.</p>'}</div>`};
    const rec=et=>{const xs=os.filter(o=>o.etapa===et&&((o.ganhaEm||o.perdidaEm||o.atualizadoEm||0)>Date.now()-60*864e5));return `<div class="kcol fim ${et}" data-etapa="${et}"><div class="khead"><b>${ETAPA[et].nome}</b><span class="small muted">${xs.length} nos últimos 60 dias</span></div>${xs.slice(0,8).map(cardOpp).join('')}</div>`};
    corpo=`<div class="funil">${ABERTAS.map(col).join('')}${rec('ganha')}${rec('perdida')}</div><p class="small muted">Arraste os cartões entre as etapas. Ao chegar em Briefing/RFP, o HUB oferece abrir o job no módulo de eventos.</p>`}
  else if(view==='agenda')corpo=renderAgenda(os);
  else if(view==='equipe'&&souRafael())corpo=renderEquipeCom();
  else if(view==='lista'){
    const xs=[...os].sort((a,b)=>ABERTAS.indexOf(a.etapa)-ABERTAS.indexOf(b.etapa)||(a.proximoData||'9').localeCompare(b.proximoData||'9'));
    corpo=`<div class="card" style="padding:0;overflow:auto"><table><thead><tr><th>Empresa</th><th>Oportunidade</th><th>Etapa</th><th class="r">Valor</th><th class="r">Prob.</th><th>ICP</th><th>Próximo passo</th><th class="r">Sem contato</th><th>Responsável</th><th>Origem</th></tr></thead><tbody>${xs.map(o=>`<tr class="click" data-act="verOpp" data-id="${o.id}"><td>${esc(o.empresa||'')}</td><td>${esc(o.titulo||'')}</td><td><span class="pill ${o.etapa==='ganha'?'ok':o.etapa==='perdida'?'crit':''}">${ETAPA[o.etapa]?.nome||''}</span></td><td class="r num">${valorDe(o)?brl(valorDe(o)):'—'}</td><td class="r num">${probDe(o)}%</td><td>${pillIcp(o)}</td><td class="small" style="${oppAtrasada(o)?'color:var(--crit)':''}">${o.proximoData?fd(o.proximoData)+' · ':''}${esc(o.proximoPasso||'')}</td><td class="r small num" style="${oppEsfriando(o)?'color:var(--warn);font-weight:600':''}">${ABERTAS.includes(o.etapa)?diasParado(o)+' d':''}</td><td class="small">${esc(o.responsavel||'')}</td><td class="small">${esc(o.origem||'')}</td></tr>`).join('')||'<tr><td colspan="10" class="muted">Nenhuma oportunidade.</td></tr>'}</tbody></table></div>`}
  else{
    const mot={};os.filter(o=>o.etapa==='perdida').forEach(o=>{const k=o.motivoPerda||'(sem motivo)';mot[k]=(mot[k]||0)+1});
    const mes={};ab.forEach(o=>{const k=(o.fechamento||'').slice(0,7)||'sem data';mes[k]=(mes[k]||0)+valorDe(o)*probDe(o)/100});
    corpo=`${blocoPrevisao(os)}<div class="grid g2" style="margin-top:14px">${tabelaConv('Conversão por faixa de ICP',o=>NOME_ICP[icpDe(o).classe],os)}${tabelaConv('Conversão por tipo de evento',o=>o.tipoEvento,os)}${tabelaConv('Conversão por origem',o=>o.origem,os)}${tabelaConv('Conversão por cliente',o=>o.empresa,os)}
     <div class="card"><h3>Motivos de perda</h3>${Object.keys(mot).length?`<table><tbody>${Object.entries(mot).sort((a,b)=>b[1]-a[1]).map(([k,n])=>`<tr><td>${esc(k)}</td><td class="r num">${n}</td></tr>`).join('')}</tbody></table>`:'<p class="muted small">Nenhuma perda registrada.</p>'}
     </div></div>`}
  return `<div class="row"><button class="btn ghost menu" data-act="menu">☰ Eventos${menuBadge()}</button><h1>Comercial${comPrivado()&&!souRafael()?' <span class="muted" style="font-weight:400;font-size:.6em">· minha carteira</span>':''}</h1><span class="spacer"></span><div class="tbar" role="toolbar" aria-label="Ações do Comercial"><button class="btn pri" data-act="novaOpp" data-ro>+ Oportunidade</button>${SAMPLE&&!READONLY?'<button class="btn ai" data-act="colarLead">📋 Colar lead</button>':''}${READONLY?'':'<button class="btn" data-act="importarLeads">⇪ Importar planilha</button>'}${souRafael()?'<button class="btn" data-act="comCfg">⚙ Configurar</button>':''}<button class="btn" data-act="goPort">Portfólio de eventos →</button></div></div>${blocoCarteiras()}
  ${semOpp.length?`<div class="banner">Há ${semOpp.length} job(s) com status "Em proposta" sem oportunidade no funil. <button class="btn sm" data-act="migrarOpps">Trazer para o funil</button></div>`:''}
  <div class="grid g6">
   <div class="card kpi"><span class="v">${brl(pipe)}</span><span class="l">Pipeline aberto · ${ab.length} oportunidade(s)</span></div>
   <div class="card kpi"><span class="v">${brl(pond)}</span><span class="l">Previsão ponderada pela probabilidade</span></div>
   <div class="card kpi ${c.tx===null?'':c.tx>=30?'ok':'warn'}"><span class="v">${c.tx===null?'—':c.tx+'%'}</span><span class="l">Conversão (${c.g} ganhas · ${c.p} perdidas)</span></div>
   <div class="card kpi"><span class="v">${c.g?brl(c.vg/c.g):'—'}</span><span class="l">Ticket médio ganho</span></div>
   <div class="card kpi"><span class="v">${ciclo===null?'—':ciclo+' d'}</span><span class="l">Ciclo médio até ganhar</span></div>
   <button class="card kpi ${atr||esf?'warn':'ok'}" style="text-align:left;cursor:pointer" data-act="comView" data-v="agenda" title="Ver na agenda"><span class="v">${atr} · ${esf}</span><span class="l">Passo vencido ou ausente · esfriando</span></button>
  </div>
  ${blocoMetas()}
  <div class="row" style="flex-wrap:wrap"><div class="seg2">${[['funil','Funil'],['agenda','Agenda'],['lista','Lista'],['analise','Análise'],...(souRafael()&&comPrivado()?[['equipe','Equipe']]:[])].map(([k,l])=>`<button class="${view===k?'on':''}" data-act="comView" data-v="${k}">${l}</button>`).join('')}</div>
   ${sel('resp','Responsável',resps)}${sel('origem','Origem',ORIGENS)}${sel('tipo','Tipo',tiposEvento())}${sel('icp','ICP',['A','B','C','Conflito'])}<label class="small"><input type="checkbox" data-comf="minhas" ${f.minhas?'checked':''}> Só as minhas</label></div>
  ${corpo}`}
/* passagem para o módulo de eventos */
function abrirJobDaOpp(o,ganho){
  const prefill={proposta:o.proposta||'',nome:o.titulo||'',cliente:o.empresa||'',tipoEvento:o.tipoEvento||'',data:o.dataEvento||'',status:ganho?'Ativo':'Em proposta',fase:ganho?'contrato':'briefing',margemMeta:30};
  modal(ganho?'Oportunidade ganha: abrir o job':'Abrir o job desta oportunidade',F_EVENTO(null),prefill,async v=>{
    const ev=await save('eventos',{...v,briefing:{},oportunidadeId:o.id,vendedorId:o._dono||ME||'',vendedorNome:o.responsavel||meuNome()||'',clienteDados:{contatoNome:o.contatoNome||'',contatoCargo:o.contatoCargo||'',contatoEmail:o.contatoEmail||'',contatoTel:o.contatoTel||'',...(o.cnpj?{cnpj:o.cnpj}:{}),...(o.razaoSocial?{razaoSocial:o.razaoSocial}:{})}},null);
    if(!ev)return;log(ev.id,`Job aberto a partir da oportunidade "${o.titulo}" (Comercial)`);
    const cur=S.oportunidades.get(o.id)||o;await save('oportunidades',{...cur,jobId:ev.id,proposta:cur.proposta||ev.proposta});
    await depoisDeSalvarEvento(ev,null);toast(ganho?'Job aberto como Ativo, com as tarefas do modelo.':'Job aberto como "Em proposta", com as tarefas de briefing e proposta.')},
    `<span class="small muted">${ganho?'O job entra como Ativo.':'O job entra como "Em proposta" e muda sozinho quando a oportunidade for ganha ou perdida.'}</span>`)}
async function statusDoJob(o,status,msg){const j=o.jobId&&S.eventos.get(o.jobId);if(!j||stEv(j)===status)return;const antes=j;const nv=await save('eventos',{...j,status},msg);if(nv)await depoisDeSalvarEvento(nv,antes)}
async function moverOpp(id,para){const o=S.oportunidades.get(id);if(!o||o.etapa===para||READONLY)return;
  if(para==='perdida'){modalPerda(o);return}
  const hist=[...(o.historico||[]),{de:o.etapa,para,em:Date.now(),por:ME||''}];
  const nv=await save('oportunidades',{...o,etapa:para,historico:hist,...(ABERTAS.includes(para)?patchCadencia(o,para):{}),...(para==='ganha'?{ganhaEm:Date.now()}:{}),...(o.etapa==='perdida'?{perdidaEm:null}:{})});if(!nv)return;
  if(ABERTAS.includes(para)&&temProximo(nv)&&nv.proximoOrigem==='cadencia')toast(`Próximo passo pela cadência: ${nv.proximoPasso} (${fd(nv.proximoData)}).`);
  if(para==='ganha'){if(nv.jobId)await statusDoJob(nv,'Ativo','Oportunidade ganha no Comercial: job ativo');else abrirJobDaOpp(nv,true);return}
  if(ABERTAS.includes(para)&&!temProximo(nv)&&(!ETAPAS_COM_JOB.includes(para)||nv.jobId))modalProximo(nv);
  if(ETAPAS_COM_JOB.includes(para)){if(!nv.jobId)abrirJobDaOpp(nv,false);else{const j=S.eventos.get(nv.jobId);if(j&&['Perdido'].includes(stEv(j)))await statusDoJob(nv,'Em proposta','Oportunidade reaberta no Comercial')}}}
function modalPerda(o){modal('Oportunidade perdida',[{k:'motivoPerda',l:'Motivo da perda',t:'select',o:['',...MOTIVOS],req:true},{k:'concorrenteVencedor',l:'Quem ganhou (se souber)'},{k:'motivoDetalhe',l:'O que aprendemos',t:'textarea'}],o,async v=>{
  if(!v.motivoPerda){toast('Escolha o motivo da perda.');return false}
  const hist=[...(o.historico||[]),{de:o.etapa,para:'perdida',em:Date.now(),por:ME||''}];
  const nv=await save('oportunidades',{...o,...v,etapa:'perdida',perdidaEm:Date.now(),historico:hist});
  if(nv)await statusDoJob(nv,'Perdido',`Oportunidade perdida no Comercial: ${v.motivoPerda}`)})}
async function migrarOpps(){const js=list('eventos').filter(e=>stEv(e)==='Em proposta'&&!e.oportunidadeId);let n=0;
  for(const e of js){const cd=e.clienteDados||{};const o=await save('oportunidades',{empresa:e.cliente||'',titulo:e.nome||'',etapa:'proposta',tipoEvento:e.tipoEvento||'',valor:vendaJob(e).v||'',dataEvento:e.data||'',proposta:e.proposta||'',contatoNome:cd.contatoNome||'',contatoCargo:cd.contatoCargo||'',contatoEmail:cd.contatoEmail||'',contatoTel:cd.contatoTel||'',jobId:e.id,historico:[{de:null,para:'proposta',em:Date.now(),por:ME||''}],origem:''});
    if(o){await save('eventos',{...S.eventos.get(e.id),oportunidadeId:o.id});n++}}
  toast(`${n} job(s) trazido(s) para o funil como "Proposta enviada".`)}
/* arrastar cartões entre etapas */
let OPPDRAG=null;
document.addEventListener('dragstart',e=>{const c=e.target.closest&&e.target.closest('.ocard[draggable=true]');if(!c)return;OPPDRAG=c.dataset.opp;try{e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain',OPPDRAG)}catch(_){}c.classList.add('dragging')});
document.addEventListener('dragover',e=>{if(!OPPDRAG)return;const k=e.target.closest&&e.target.closest('.kcol');document.querySelectorAll('.kcol.drop').forEach(x=>x!==k&&x.classList.remove('drop'));if(!k)return;e.preventDefault();k.classList.add('drop')});
document.addEventListener('drop',async e=>{if(!OPPDRAG)return;const k=e.target.closest&&e.target.closest('.kcol');const id=OPPDRAG;OPPDRAG=null;document.querySelectorAll('.kcol.drop,.ocard.dragging').forEach(x=>x.classList.remove('drop','dragging'));if(!k)return;e.preventDefault();await moverOpp(id,k.dataset.etapa)});
document.addEventListener('dragend',()=>{OPPDRAG=null;document.querySelectorAll('.kcol.drop,.ocard.dragging').forEach(x=>x.classList.remove('drop','dragging'))});
document.addEventListener('change',e=>{const k=e.target.dataset&&e.target.dataset.comf;if(!k)return;UI.comF={...(UI.comF||{}),[k]:e.target.type==='checkbox'?e.target.checked:e.target.value};render()});
function linhaOppNoJob(ev){if(!ev.oportunidadeId||!verComercial())return '';const o=S.oportunidades.get(ev.oportunidadeId);if(!o)return '';
  return `<div class="banner" style="display:flex;gap:10px;align-items:center">Oportunidade no Comercial: <b>${esc(ETAPA[o.etapa]?.nome||o.etapa)}</b>${o.etapa==='perdida'&&o.motivoPerda?` · ${esc(o.motivoPerda)}`:''}<span class="spacer"></span><button class="btn sm" data-act="editOpp" data-id="${o.id}">Abrir oportunidade</button></div>`}

/* ---- Comercial · Fase 1: atividades, próximo passo obrigatório, cadências, esfriamento e metas ---- */
const TIPOS_ATV=['Ligação','Reunião','Visita','E-mail','WhatsApp','Proposta','Outro'];
const CAD_PADRAO={
 lead:[[1,'Ligação','Primeiro contato: apresentar a RSTCOM e entender o momento do cliente'],[4,'E-mail','Enviar apresentação e cases do segmento'],[10,'Ligação','Qualificar: verba, data do evento e decisor']],
 qualificado:[[2,'Reunião','Reunião de descoberta: objetivo, público, verba e data'],[7,'E-mail','Pedir o briefing ou RFP formal']],
 briefing:[[1,'E-mail','Confirmar o recebimento do briefing e o prazo da proposta'],[3,'Reunião','Tirar as dúvidas do briefing com o cliente']],
 proposta:[[2,'Ligação','Confirmar o recebimento da proposta e tirar dúvidas'],[5,'E-mail','Follow-up: ajustes e próximos passos'],[10,'Ligação','Checar a decisão e os concorrentes']],
 negociacao:[[2,'Ligação','Alinhar ajustes de escopo e valor'],[5,'Reunião','Fechamento: condições e cronograma'],[8,'E-mail','Enviar a versão final para aprovação']]};
const ESFRIAR_PADRAO={lead:14,qualificado:10,briefing:7,proposta:7,negociacao:5};
let COMCFG=null;
async function lerComCfg(){if(!DB)return;try{const d=await DB.collection('config').doc('comercial').get();COMCFG=d.exists?d.data():null}catch(e){}}
const cadDe=et=>((COMCFG&&COMCFG.cadencias)||CAD_PADRAO)[et]||[];
const esfriarDe=et=>{const v=((COMCFG&&COMCFG.esfriar)||{})[et];return +(v===undefined||v===''||v===null?ESFRIAR_PADRAO[et]??10:v)};
const ymdLocal=t=>new Date(t-new Date(t).getTimezoneOffset()*6e4).toISOString().slice(0,10);
const atvsDe=id=>list('oppativ').filter(a=>a.oportunidadeId===id).sort((a,b)=>(b.data||'').localeCompare(a.data||'')||(b.criadoEm||0)-(a.criadoEm||0));
function ultimoToque(o){let t=o.criadoEm||0;(o.historico||[]).forEach(h=>{if((h.em||0)>t)t=h.em});const u=o.ultimaAtividade?new Date(o.ultimaAtividade+'T12:00:00').getTime():0;return Math.max(t,u)}
const diasParado=o=>Math.max(0,Math.floor((Date.now()-ultimoToque(o))/864e5));
const oppEsfriando=o=>ABERTAS.includes(o.etapa)&&diasParado(o)>=esfriarDe(o.etapa);
function passoCad(et,i,base){const c=cadDe(et)[i];if(!c)return null;let d=somaDias(base||isoHoje(),+c[0]||0);if(d<isoHoje())d=isoHoje();return {proximoTipo:c[1]||'Outro',proximoData:d,proximoPasso:c[2]||''}}
function sugestaoProx(o){if(!o.cad||o.cad.etapa!==o.etapa)return null;return passoCad(o.etapa,o.cad.idx||0,o.cad.base)}
/* ao mudar de etapa: aplica o 1º passo da cadência, a menos que haja um próximo passo manual ainda válido */
function patchCadencia(o,para){const base=isoHoje(),p=passoCad(para,0,base);
  const manualValido=o.proximoPasso&&o.proximoData&&diasAte(o.proximoData)>=0&&o.proximoOrigem==='manual';
  if(p&&!manualValido)return {...p,proximoOrigem:'cadencia',cad:{etapa:para,idx:1,base}};
  return manualValido?{cad:{etapa:para,idx:0,base}}:{proximoPasso:'',proximoData:'',proximoTipo:'',cad:{etapa:para,idx:0,base}}}
const temProximo=o=>!!(o.proximoPasso&&o.proximoData);
const F_PROX=[{k:'proximoTipo',l:'Tipo',t:'select',o:TIPOS_ATV},{k:'proximoData',l:'Data',t:'date',req:true},{k:'proximoPasso',l:'Próximo passo',full:true,req:true,ph:'Ex.: ligar para confirmar o recebimento da proposta'}];
function modalProximo(o){modal(`Próximo passo · ${o.titulo||''}`,F_PROX,{proximoTipo:'Ligação',proximoData:somaDias(isoHoje(),2)},async v=>{const cur=S.oportunidades.get(o.id)||o;await save('oportunidades',{...cur,...v,proximoOrigem:'manual'});toast('Próximo passo definido.')},
  `<span class="small muted">Toda oportunidade aberta precisa de um próximo passo com data. Esta etapa não tem cadência configurada.</span>`)}
function modalAtividade(o,concluir){const ab=ABERTAS.includes(o.etapa),sug=sugestaoProx(o);
  const F=[{k:'tipo',l:'O que foi feito',t:'select',o:TIPOS_ATV},{k:'data',l:'Quando',t:'date',req:true},{k:'resumo',l:'Resumo',t:'textarea',req:true,ph:'O que aconteceu, o que o cliente disse, o que foi combinado'},
    ...(ab?[{k:'_s',t:'sep',l:'Próximo passo (obrigatório)'},...F_PROX]:[])];
  const vals={tipo:concluir&&o.proximoTipo?o.proximoTipo:'Ligação',data:isoHoje(),resumo:concluir&&o.proximoPasso?`${o.proximoPasso}. `:'',
    ...(sug||{proximoTipo:'Ligação',proximoData:somaDias(isoHoje(),3),proximoPasso:''})};
  modal(concluir?'Concluir o próximo passo':'Registrar atividade',F,vals,async v=>{
    const a=await save('oppativ',{oportunidadeId:o.id,tipo:v.tipo,data:v.data,resumo:v.resumo,responsavel:meuNome()||o.responsavel||'',passo:concluir?o.proximoPasso||'':''},null);if(!a)return;
    const cur=S.oportunidades.get(o.id)||o,usouSug=!!(sug&&v.proximoPasso===sug.proximoPasso);
    const patch={ultimaAtividade:[cur.ultimaAtividade||'',v.data||''].sort().pop()};
    if(ABERTAS.includes(cur.etapa)){Object.assign(patch,{proximoTipo:v.proximoTipo,proximoData:v.proximoData,proximoPasso:v.proximoPasso,proximoOrigem:usouSug?'cadencia':'manual'});if(usouSug&&cur.cad)patch.cad={...cur.cad,idx:(cur.cad.idx||0)+1}}
    await save('oportunidades',{...cur,...patch});toast('Atividade registrada.')},
    sug?`<span class="small muted">Próximo passo sugerido pela cadência da etapa ${esc(ETAPA[o.etapa]?.nome||'')}. Pode alterar.</span>`:'')}
function renderOpp(o){const atvs=atvsDe(o.id),ab=ABERTAS.includes(o.etapa),j=o.jobId&&S.eventos.get(o.jobId),dp=diasParado(o),esf=oppEsfriando(o),atr=oppAtrasada(o);
  const tl=[...atvs.map(a=>({t:a.criadoEm&&ymdLocal(a.criadoEm)===a.data?a.criadoEm:new Date((a.data||'1970-01-01')+'T12:00:00').getTime(),c:a.criadoEm||0,id:a.id,h:`<div><b>${esc(a.tipo||'')}</b> · ${a.data?fd(a.data):''}${a.responsavel?' · '+esc(a.responsavel):''}</div><div style="white-space:pre-wrap">${esc(a.resumo||'')}</div>`})),
    ...(o.historico||[]).map(h=>({t:h.em||0,c:h.em||0,h:`<div class="muted">Etapa: ${h.de?esc(ETAPA[h.de]?.nome||h.de)+' → ':''}<b>${esc(ETAPA[h.para]?.nome||h.para)}</b> · ${new Date(h.em).toLocaleDateString('pt-BR')}</div>`}))].sort((a,b)=>b.t-a.t||b.c-a.c);
  const cad=cadDe(o.etapa),cadOk=o.cad&&o.cad.etapa===o.etapa,idx=cadOk?o.cad.idx||0:0,atual=cadOk&&o.proximoOrigem==='cadencia'?idx-1:-1;
  const ct=[o.contatoNome,o.contatoCargo,o.contatoEmail,o.contatoTel].filter(Boolean).map(esc).join(' · ');
  return `<div class="row"><button class="btn ghost" data-act="goCom">← Comercial</button><h1 style="margin:0">${esc(o.titulo||'')}</h1><span class="pill ${o.etapa==='ganha'?'ok':o.etapa==='perdida'?'crit':''}">${esc(ETAPA[o.etapa]?.nome||'')}</span><span class="spacer"></span>${j&&(!soComercial()||jobDoVendedor(j))?`<button class="btn" data-act="abrir" data-id="${j.id}">Abrir job</button>`:''}<button class="btn" data-act="editOpp" data-id="${o.id}">Editar dados</button></div>
  <div class="small muted">${esc(o.empresa||'')} · ${valorDe(o)?brl(valorDe(o)):'sem valor'} · ${probDe(o)}% · ${esc(o.responsavel||'sem responsável')}${o.origem?' · origem: '+esc(o.origem):''}${ct?'<br>Contato: '+ct:''}</div>${seletorCarteira(o)}
  <div class="grid g2">
   <div class="card"><h3>Próximo passo</h3>${ab?`${temProximo(o)?`<div style="${atr?'color:var(--crit)':''}"><b>${esc(o.proximoTipo||'')}</b> ${fd(o.proximoData)}${atr?' · vencido':''}<div>${esc(o.proximoPasso)}</div></div>`:'<p class="banner" style="margin:0">Sem próximo passo definido.</p>'}
    <div class="row" style="margin-top:10px;flex-wrap:wrap"><button class="btn pri" data-act="oppConcluir" data-id="${o.id}" data-ro>✓ Concluir e definir o próximo</button><button class="btn" data-act="oppAtv" data-id="${o.id}" data-ro>+ Registrar atividade</button></div>
    <p class="small" style="margin:8px 0 0;${esf?'color:var(--warn)':''}" >${esf?`Esfriando: ${dp} dias sem atividade (limite desta etapa: ${esfriarDe(o.etapa)} dias).`:`${dp} dia(s) desde o último contato.`}</p>`
    :`<p class="muted" style="margin:0 0 8px">Oportunidade ${o.etapa==='ganha'?'ganha':'perdida'}${o.motivoPerda?': '+esc(o.motivoPerda):''}.</p><button class="btn" data-act="oppAtv" data-id="${o.id}" data-ro>+ Registrar atividade</button>`}</div>
   <div class="card"><h3>Perfil de cliente ideal (ICP)</h3>${detalheIcp(o)}</div>
   <div class="card"><h3>Cadência da etapa</h3>${cad.length&&ab?`<ol class="small" style="margin:0;padding-left:18px;display:flex;flex-direction:column;gap:4px">${cad.map((c,i)=>`<li style="${i<atual?'color:var(--muted);text-decoration:line-through':i===atual?'font-weight:600':''}">D+${c[0]} · ${esc(c[1])} · ${esc(c[2])}${i===atual?' ← atual':''}</li>`).join('')}</ol><p class="small muted" style="margin:8px 0 0">Ao concluir um passo, o HUB sugere o seguinte.</p>`:`<p class="small muted">${ab?'Nenhuma cadência para esta etapa.':'Oportunidade encerrada.'}</p>`}</div></div>
  <div class="card"><h3>Linha do tempo</h3>${tl.length?tl.map(x=>`<div class="tli"><div style="flex:1;min-width:0">${x.h}</div>${x.id&&!READONLY?`<button class="btn ghost sm" data-act="del" data-c="oppativ" data-id="${x.id}" title="Excluir atividade" aria-label="Excluir atividade">✕</button>`:''}</div>`).join(''):'<p class="muted small">Nenhuma atividade registrada ainda.</p>'}</div>
  ${o.notas?`<div class="card"><h3>Notas</h3><div class="small" style="white-space:pre-wrap">${esc(o.notas)}</div></div>`:''}`}
function renderAgenda(os){const xs=os.filter(o=>ABERTAS.includes(o.etapa));
  const g=[['Sem próximo passo',xs.filter(o=>!temProximo(o)),'crit'],['Vencidos',xs.filter(o=>temProximo(o)&&diasAte(o.proximoData)<0),'crit'],['Hoje',xs.filter(o=>temProximo(o)&&diasAte(o.proximoData)===0),'warn'],
    ['Próximos 7 dias',xs.filter(o=>temProximo(o)&&diasAte(o.proximoData)>0&&diasAte(o.proximoData)<=7),''],['Depois',xs.filter(o=>temProximo(o)&&diasAte(o.proximoData)>7),'']];
  const linha=o=>`<tr class="click" data-act="verOpp" data-id="${o.id}"><td class="small nowrap">${o.proximoData?fd(o.proximoData):'—'}</td><td class="small">${esc(o.proximoTipo||'')}</td><td>${esc(o.proximoPasso||'')}<div class="small muted">${esc(o.empresa||'')} · ${esc(o.titulo||'')} · ${esc(ETAPA[o.etapa]?.nome||'')}</div></td><td class="small">${esc(o.responsavel||'')}</td><td>${oppEsfriando(o)?`<span class="pill warn">esfriando ${diasParado(o)}d</span>`:''}</td><td>${READONLY?'':temProximo(o)?`<button class="btn sm" data-act="oppConcluir" data-id="${o.id}">✓ Concluir</button>`:`<button class="btn sm" data-act="oppProx" data-id="${o.id}">Definir</button>`}</td></tr>`;
  const blocos=g.filter(([,a])=>a.length).map(([t,a,c])=>`<div class="card" style="padding:0;overflow:auto"><h3 style="padding:12px 14px 0">${t} <span class="pill ${c}">${a.length}</span></h3><table><tbody>${a.sort((x,y)=>(x.proximoData||'').localeCompare(y.proximoData||'')).map(linha).join('')}</tbody></table></div>`).join('');
  return blocos||'<div class="empty">Nenhuma oportunidade aberta.</div>'}
/* metas */
const ymDe=t=>{const d=new Date(t);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`};
function mesesPeriodo(per){const d=new Date(),y=d.getFullYear(),m=d.getMonth();if(per==='tri'){const q=Math.floor(m/3)*3;return [0,1,2].map(i=>`${y}-${String(q+i+1).padStart(2,'0')}`)}return [`${y}-${String(m+1).padStart(2,'0')}`]}
const NOMES_MES=['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
const nomeYm=ym=>{const [y,m]=ym.split('-');return `${NOMES_MES[+m-1]}/${y}`};
function blocoMetas(){const M=(COMCFG&&COMCFG.metas)||{},per=UI.comPer||'mes',ms=mesesPeriodo(per);
  const meta=k=>ms.reduce((s,ym)=>s+(+((M[ym]||{})[k])||0),0);
  const nomes=[...new Set(ms.flatMap(ym=>Object.keys((M[ym]||{}).resp||{})))].filter(n=>ms.some(ym=>+(((M[ym]||{}).resp||{})[n])>0)).sort();
  const metaR=n=>ms.reduce((s,ym)=>s+(+(((M[ym]||{}).resp||{})[n])||0),0);
  const todas=list('oportunidades'),daResp=(o,n)=>n===null||norm(o.responsavel||'')===norm(n);
  const ganho=n=>todas.filter(o=>o.etapa==='ganha'&&o.ganhaEm&&ms.includes(ymDe(o.ganhaEm))&&daResp(o,n)).reduce((s,o)=>s+valorDe(o),0);
  const pond=n=>todas.filter(o=>ABERTAS.includes(o.etapa)&&o.fechamento&&ms.includes(o.fechamento.slice(0,7))&&daResp(o,n)).reduce((s,o)=>s+valorDe(o)*probDe(o)/100,0);
  const priv=comPrivado()&&!souRafael();if(priv){const eu=meuNome();nomes.splice(0,nomes.length,...nomes.filter(n=>norm(n)===norm(eu)))}
  const mEq=priv?0:meta('equipe');if(!mEq&&!nomes.length&&!souRafael())return '';
  const barra=(v,mt)=>{const p=mt?Math.min(100,Math.round(v/mt*100)):0;return `<div style="height:6px;border-radius:3px;background:var(--line);overflow:hidden;min-width:80px"><div style="height:100%;width:${p}%;background:${p>=100?'var(--ok)':'var(--accent)'}"></div></div>`};
  const lin=(rot,mt,g,pd)=>`<tr><td>${rot}</td><td class="r num">${mt?brl(mt):'—'}</td><td class="r num">${brl(g)}</td><td>${mt?`<div class="row" style="gap:6px;flex-wrap:nowrap">${barra(g,mt)}<span class="small num">${Math.round(g/mt*100)}%</span></div>`:''}</td><td class="r num">${brl(pd)}</td><td class="r num">${mt?Math.round((g+pd)/mt*100)+'%':'—'}</td></tr>`;
  return `<div class="card" style="min-width:0"><div class="row" style="flex-wrap:wrap"><h3 style="margin:0">Metas · ${per==='tri'?`trimestre (${nomeYm(ms[0])} a ${nomeYm(ms[2])})`:nomeYm(ms[0])}</h3><span class="spacer"></span><div class="seg2">${[['mes','Mês'],['tri','Trimestre']].map(([k,l])=>`<button class="${per===k?'on':''}" data-act="comPer" data-v="${k}">${l}</button>`).join('')}</div></div>
   ${mEq||nomes.length?`<div style="overflow-x:auto"><table style="font-size:13px"><thead><tr><th></th><th class="r">Meta</th><th class="r">Ganho</th><th>Atingido</th><th class="r">Previsão ponderada</th><th class="r">Projeção</th></tr></thead><tbody>
   ${priv?'':lin('<b>Equipe</b>',mEq,ganho(null),pond(null))}${nomes.map(n=>lin(esc(n),metaR(n),ganho(n),pond(n))).join('')}</tbody></table></div><p class="small muted" style="margin:6px 0 0">Ganho: oportunidades marcadas como ganhas no período. Previsão: abertas com fechamento previsto no período × probabilidade. Projeção = (ganho + previsão) ÷ meta.</p>`
   :`<p class="small muted" style="margin:6px 0 0">Nenhuma meta definida para este período. Defina em ⚙ Configurar.</p>`}</div>`}
/* configuração (só o dono) */
function modalComCfg(){if(!souRafael())return;const M=(COMCFG&&COMCFG.metas)||{},d=new Date();
  const ms=[...Array(12)].map((_,i)=>{const x=new Date(d.getFullYear(),d.getMonth()+i,1);return `${x.getFullYear()}-${String(x.getMonth()+1).padStart(2,'0')}`});
  const nomes=[...new Set([...vendedores().map(v=>v.nome),...Object.values(M).flatMap(x=>Object.keys(x.resp||{}))])].sort();
  const inp=(ym,n)=>{const v=n===null?(M[ym]||{}).equipe:((M[ym]||{}).resp||{})[n];return `<input type="text" inputmode="decimal" data-numfmt="money" style="text-align:right;width:110px" data-meta="${ym}" data-mn="${n===null?'':esc(n)}" value="${v?esc(fmtInNum(v,true)):''}" placeholder="0,00">`};
  const cads=ABERTAS.map(et=>`<div class="fld full"><label>${ETAPA[et].nome} · esfria após <input type="number" min="1" style="width:60px" data-esfr="${et}" value="${esfriarDe(et)}"> dias sem atividade</label><textarea data-cad="${et}" rows="3" placeholder="2 | Ligação | Confirmar o recebimento">${esc(cadDe(et).map(c=>c.join(' | ')).join('\n'))}</textarea></div>`).join('');
  const ic=icpCfg(),P=ic.pesos,lst=a=>esc((a||[]).join(', '));
  const icpHtml=`<h3 style="margin-top:14px">Perfil de cliente ideal (ICP)</h3><p class="small muted" style="margin-top:-4px">A nota vai de 0 a 100. Pesos relativos (não precisam somar 100). Listas separadas por vírgula.</p>
  <div class="form"><div class="fld full"><label>Pesos</label><div class="row" style="flex-wrap:wrap;gap:12px">${[['ticket','Ticket'],['segmento','Segmento'],['regiao','Região'],['porte','Porte']].map(([k,l])=>`<label class="small">${l} <input type="number" min="0" style="width:64px" data-icpp="${k}" value="${+P[k]||0}"></label>`).join('')}</div></div>
   <div class="fld"><label>Ticket mínimo desejável (R$)</label><input id="icpTicket" type="text" inputmode="decimal" data-numfmt="money" style="text-align:right" value="${esc(fmtInNum(+ic.ticketMin||0,true))}"></div><div class="fld"></div>
   <div class="fld full"><label>Segmentos prioritários (palavras-chave)</label><input id="icpSeg" value="${lst(ic.segmentos)}"></div>
   <div class="fld full"><label>Cidades prioritárias (outras cidades de SP valem metade)</label><textarea id="icpReg" rows="2">${lst(ic.regioes)}</textarea></div>
   <div class="fld full"><label>Não prospectar: concorrentes de clientes atuais (nomes ou palavras do segmento)</label><textarea id="icpExc" rows="2">${lst(ic.exclusoes)}</textarea></div>
   <div class="fld full"><label>Clientes protegidos (nunca marcados como conflito)</label><input id="icpProt" value="${lst(ic.protegidos)}"></div></div>`;
  bkModal(`<h2>Configurar o Comercial</h2>
  <h3>Metas de vendas (R$ ganhos por mês)</h3><p class="small muted" style="margin-top:-4px">Coluna "Equipe" é a meta total. As demais são por responsável (nomes usados nas oportunidades). Deixe vazio o que não tiver meta.</p>
  <div style="max-height:34vh;overflow:auto;border:1px solid var(--line);border-radius:var(--r)"><table style="font-size:13px"><thead><tr><th>Mês</th><th class="r">Equipe</th>${nomes.map(n=>`<th class="r">${esc(n)}</th>`).join('')}</tr></thead><tbody>${ms.map(ym=>`<tr><td class="nowrap">${nomeYm(ym)}</td><td class="r">${inp(ym,null)}</td>${nomes.map(n=>`<td class="r">${inp(ym,n)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
  <h3 style="margin-top:14px">Cadências por etapa</h3><p class="small muted" style="margin-top:-4px">Uma linha por passo: <b>dias após entrar na etapa | tipo | descrição</b>. Tipos: ${TIPOS_ATV.join(', ')}.</p>
  <div class="form">${cads}</div>${icpHtml}
  <div class="row" style="margin-top:10px"><button class="btn" data-act="comCfgPadrao">Restaurar cadências padrão</button><span class="spacer"></span><button class="btn" data-act="fechar">Cancelar</button><button class="btn pri" data-act="comCfgSalvar">Salvar</button></div><p class="small" id="comCfgMsg" style="margin:0;color:var(--crit)"></p>`)}
async function salvarComCfg(){const metas={},cadencias={},esfriar={};let erro='';
  document.querySelectorAll('[data-meta]').forEach(i=>{const v=lerInNum(i.value);if(Number.isNaN(v)){erro='Valor de meta não reconhecido: '+i.value;return}if(!v)return;const ym=i.dataset.meta,n=i.dataset.mn;metas[ym]=metas[ym]||{};if(!n)metas[ym].equipe=v;else{metas[ym].resp=metas[ym].resp||{};metas[ym].resp[n]=v}});
  const antigas=(COMCFG&&COMCFG.metas)||{},mAtual=`${new Date().getFullYear()}-${String(new Date().getMonth()+1).padStart(2,'0')}`;Object.entries(antigas).forEach(([ym,v])=>{if(ym<mAtual)metas[ym]=v}); // guarda o histórico
  document.querySelectorAll('[data-cad]').forEach(t=>{const et=t.dataset.cad;cadencias[et]=t.value.split('\n').map(l=>l.trim()).filter(Boolean).map(l=>{const p=l.split('|').map(x=>x.trim());const d=parseInt(String(p[0]).replace(/[^\d-]/g,''),10);
    if(p.length<3||Number.isNaN(d)){erro=`Linha inválida em ${ETAPA[et].nome}: "${l}". Use: dias | tipo | descrição`;return null}return [d,TIPOS_ATV.includes(p[1])?p[1]:'Outro',p.slice(2).join(' | ')]}).filter(Boolean)});
  document.querySelectorAll('[data-esfr]').forEach(i=>{const v=parseInt(i.value,10);esfriar[i.dataset.esfr]=v>0?v:ESFRIAR_PADRAO[i.dataset.esfr]});
  const pesos={};document.querySelectorAll('[data-icpp]').forEach(i=>{pesos[i.dataset.icpp]=Math.max(0,+i.value||0)});const sp=id=>($(id)?.value||'').split(/[,;\n]/).map(x=>x.trim()).filter(Boolean);
  const tm=lerInNum($('#icpTicket')?.value||'0');if(Number.isNaN(tm))erro='Ticket mínimo não reconhecido.';
  const icp={pesos,ticketMin:tm||0,segmentos:sp('#icpSeg'),regioes:sp('#icpReg'),exclusoes:sp('#icpExc'),protegidos:sp('#icpProt')};
  if(erro){$('#comCfgMsg').textContent=erro;return}
  const novo={metas,cadencias,esfriar,icp,alteradoEm:Date.now(),alteradoPor:ME||''};
  if(DB){try{await DB.collection('config').doc('comercial').set(novo)}catch(e){$('#comCfgMsg').textContent='Não foi possível salvar. Só o dono do HUB pode alterar.';return}}
  COMCFG=novo;fechar();toast('Configuração do Comercial salva.');render()}
function pendComercial(){const n=norm(meuNome()||'');if(!n||!verComercial())return [];
  return list('oportunidades').filter(o=>ABERTAS.includes(o.etapa)&&norm(o.responsavel||'')===n&&(!temProximo(o)||diasAte(o.proximoData)<=0||oppEsfriando(o))).sort((a,b)=>(a.proximoData||'').localeCompare(b.proximoData||''))}

/* ---- Comercial · Fase 2: perfil de cliente ideal (ICP), colar lead com IA e importação de leads ---- */
const PORTES=['Grande','Média','Pequena'];
const ICP_PADRAO={pesos:{ticket:40,segmento:25,regiao:20,porte:15},ticketMin:600000,
  segmentos:['financeiro','banco','seguradora','farmacêutico','farma','automotivo','montadora','indústria','industrial'],
  regioes:['São Paulo','Barueri','Alphaville','Osasco','Guarulhos','Santo André','São Bernardo do Campo','São Caetano do Sul','Diadema','Mauá','Cotia','Santana de Parnaíba','Taboão da Serra','Carapicuíba','Embu das Artes','Itapevi','Jandira','Mogi das Cruzes','Suzano'],
  exclusoes:['tintas','vernizes','AkzoNobel','Coral','PPG','Renner Sayerlack','Sayerlack','Eucatex Tintas','Iquine','Lukscolor','Hidracor','Anjo Tintas'],
  protegidos:['Sherwin-Williams','Sherwin','Suvinil']};
function icpCfg(){const c=(COMCFG&&COMCFG.icp)||{};return {...ICP_PADRAO,...c,pesos:{...ICP_PADRAO.pesos,...(c.pesos||{})}}}
const contem=(txt,lista)=>{const t=norm(txt);return !!t&&(lista||[]).some(k=>{const n=norm(k);return n&&t.includes(n)})};
function conflitoIcp(o){const c=icpCfg();if(contem(o.empresa,c.protegidos))return '';const k=(c.exclusoes||[]).find(x=>contem(`${o.empresa||''} ${o.segmento||''}`,[x]));return k?`possível concorrente de cliente atual (${k})`:''}
function icpDe(o){const c=icpCfg(),P=c.pesos,f={},faltam=[];
  const v=valorDe(o);if(v)f.ticket=Math.min(1,v/(+c.ticketMin||1));else{f.ticket=0;faltam.push('valor')}
  if(o.segmento)f.segmento=contem(o.segmento,c.segmentos)?1:0;else{f.segmento=0;faltam.push('segmento')}
  if(o.cidade||o.uf)f.regiao=contem(o.cidade,c.regioes)?1:norm(o.uf)==='sp'?.5:0;else{f.regiao=0;faltam.push('cidade')}
  if(o.porte)f.porte={Grande:1,'Média':.5,Pequena:0}[o.porte]??0;else{f.porte=0;faltam.push('porte')}
  const tot=Object.values(P).reduce((s,x)=>s+(+x||0),0)||1,score=Math.round(Object.keys(P).reduce((s,k)=>s+(+P[k]||0)*(f[k]||0),0)/tot*100);
  const conflito=conflitoIcp(o);return {score,faltam,conflito,f,classe:conflito?'X':score>=70?'A':score>=40?'B':'C'}}
const NOME_ICP={A:'A (70 ou mais)',B:'B (40 a 69)',C:'C (até 39)',X:'Conflito'};
function pillIcp(o){const i=icpDe(o);if(i.conflito)return `<span class="pill crit" title="${esc(i.conflito)}">⚠ conflito</span>`;
  return `<span class="pill ${i.classe==='A'?'ok':i.classe==='B'?'warn':''}" title="Aderência ao perfil de cliente ideal (0 a 100)${i.faltam.length?'. Faltam dados: '+i.faltam.join(', '):''}">ICP ${i.score}${i.faltam.length?'*':''}</span>`}
function detalheIcp(o){const i=icpDe(o),c=icpCfg(),P=c.pesos;const it=[['ticket',`Ticket (mín. ${brl(+c.ticketMin||0)})`],['segmento','Segmento prioritário'],['regiao','Região prioritária'],['porte','Porte']];
  return `${i.conflito?`<p class="banner" style="margin:0 0 8px">⚠ ${esc(i.conflito)}. Confira antes de seguir.</p>`:''}<div class="row" style="gap:10px;align-items:baseline"><span style="font-size:28px;font-weight:700" class="num">${i.score}</span><span class="pill ${i.classe==='A'?'ok':i.classe==='B'?'warn':i.classe==='X'?'crit':''}">${NOME_ICP[i.classe]}</span></div>
   <table style="font-size:13px;margin-top:6px"><tbody>${it.map(([k,l])=>`<tr><td>${l}</td><td class="r small muted">peso ${+P[k]||0}</td><td class="r num">${i.faltam.includes(k==='regiao'?'cidade':k==='ticket'?'valor':k)?'<span class="muted">sem dado</span>':Math.round((i.f[k]||0)*100)+'%'}</td></tr>`).join('')}</tbody></table>
   ${i.faltam.length?`<p class="small muted" style="margin:6px 0 0">Complete ${i.faltam.join(', ')} em "Editar dados" para refinar a nota.</p>`:''}`}
/* duplicidade */
function dupOpp(v,ignorarId){const e=norm(v.empresa),m=norm(v.contatoEmail);if(!e&&!m)return null;
  return list('oportunidades').find(o=>o.id!==ignorarId&&o.etapa!=='perdida'&&((m&&norm(o.contatoEmail)===m)||(e&&norm(o.empresa)===e)))||null}
let CONFRES=null;
function confirmar(titulo,msg,sim){return new Promise(res=>{CONFRES=res;bkModal(`<h2>${titulo}</h2><div>${msg}</div><div class="row" style="margin-top:12px"><span class="spacer"></span><button class="btn" data-act="confNao">Voltar</button><button class="btn pri" data-act="confSim">${sim||'Continuar'}</button></div>`)})}
function novaOppCom(pre,daIA){const sug=passoCad('lead',0,isoHoje())||{};
  modal(daIA?'Nova oportunidade · dados extraídos pela IA (confira)':'Nova oportunidade',F_OPP(),{etapa:'lead',responsavel:meuNome()||'',...sug,...(pre||{})},async v=>{
    const cf=conflitoIcp(v),dp=dupOpp(v);
    if(cf||dp){const ok=await confirmar('Antes de cadastrar',`${cf?`<p>⚠ <b>${esc(v.empresa)}</b>: ${esc(cf)}. A RSTCOM não prospecta concorrentes diretos de clientes atuais.</p>`:''}${dp?`<p>Já existe uma oportunidade parecida: <b>${esc(dp.empresa||'')} · ${esc(dp.titulo||'')}</b> (${esc(ETAPA[dp.etapa]?.nome||'')}${dp.responsavel?', com '+esc(dp.responsavel):''}).</p>`:''}<p class="small muted">Deseja cadastrar mesmo assim?</p>`,'Cadastrar mesmo assim');
      if(!ok){novaOppCom(v,daIA);return}}
    const doLead=v.etapa==='lead'&&sug.proximoPasso&&v.proximoPasso===sug.proximoPasso;
    let dono=null;if(comPrivado()){if(souRafael())dono=donoPorNome(v.responsavel)||ME;else{dono=ME;if(meuNome())v.responsavel=meuNome()}}
    const o=await save('oportunidades',{...v,...(dono?{_dono:dono}:{}),proximoOrigem:doLead?'cadencia':'manual',cad:{etapa:v.etapa,idx:doLead?1:0,base:isoHoje()},historico:[{de:null,para:v.etapa,em:Date.now(),por:ME||''}]});
    if(o&&ETAPAS_COM_JOB.includes(o.etapa))abrirJobDaOpp(o,false)})}
/* colar lead (IA) */
function modalColarLead(){bkModal(`<h2>Colar lead</h2><p class="small muted" style="margin-top:-4px">Cole um e-mail, uma mensagem de WhatsApp, um perfil do LinkedIn ou suas anotações. A IA extrai empresa, contato, necessidade e dados do evento e abre a ficha para você conferir antes de salvar.</p>
  <textarea id="colarTxt" rows="11" style="width:100%" placeholder="Cole aqui o texto"></textarea>
  <div class="row" style="margin-top:10px"><span class="spacer"></span><button class="btn" data-act="fechar">Cancelar</button><button class="btn pri" data-act="colarLeadIA">Extrair com IA</button></div>`);setTimeout(()=>{const t=$('#colarTxt');if(t)t.focus()},50)}
async function colarLeadIA(btn){const txt=($('#colarTxt')?.value||'').trim();if(!txt){toast('Cole o texto primeiro.');return}
  if(!SAMPLE){toast('O assistente de IA está indisponível no momento.');return}
  btn.disabled=true;btn.textContent='Lendo…';
  try{const r=await SAMPLE.json(`Você extrai dados de um lead comercial para uma agência de eventos, a partir do texto abaixo (e-mail, mensagem, perfil ou anotações). Devolva SOMENTE um JSON com as chaves que o texto permitir, entre: empresa, titulo (nome curto da oportunidade, ex.: "Convenção de vendas 2027"), tipoEvento (exatamente um de: ${tiposEvento().join(', ')}), valor (número em reais, só se houver verba ou orçamento explícito), dataEvento (AAAA-MM-DD), segmento (setor da empresa), cidade, uf (sigla), porte (Grande, Média ou Pequena, só se o texto indicar), contatoNome, contatoCargo, contatoEmail, contatoTel, origem (exatamente um de: ${ORIGENS.join(', ')}), resumo (1 a 3 frases com a necessidade do cliente). Use só o que está no texto; não invente dados.\n\nTEXTO:\n${txt.slice(0,8000)}`);
    const v={};Object.entries(r||{}).forEach(([k,x])=>{if(x!==null&&x!==undefined&&x!=='')v[k]=typeof x==='string'?x.trim():x});
    if(v.tipoEvento&&!tiposEvento().includes(v.tipoEvento))delete v.tipoEvento;if(v.origem&&!ORIGENS.includes(v.origem))delete v.origem;
    if(v.dataEvento&&!/^\d{4}-\d{2}-\d{2}$/.test(v.dataEvento))delete v.dataEvento;if(v.porte&&!PORTES.includes(v.porte))delete v.porte;
    if(v.valor!==undefined){const n=typeof v.valor==='number'?v.valor:lerInNum(String(v.valor));if(Number.isNaN(n)||!n)delete v.valor;else v.valor=n}
    if(v.uf)v.uf=String(v.uf).toUpperCase().slice(0,2);
    const resumo=v.resumo;delete v.resumo;fechar();
    novaOppCom({...v,notas:[resumo,'— Texto original —\n'+txt.slice(0,3000)].filter(Boolean).join('\n\n')},true);
    toast(Object.keys(v).length?'Dados extraídos. Confira antes de salvar.':'Não encontrei dados de lead no texto; preencha a ficha.')}
  catch(e){btn.disabled=false;btn.textContent='Extrair com IA';toast(e?.code==='rate_limited'?'Limite de uso atingido. Tente em instantes.':'Não foi possível ler o texto agora.')}}
/* importação de planilha de leads */
const CAMPOS_IMP=[['empresa','Empresa *',['empresa','cliente','company','conta','nome fantasia','razao social','organizacao']],['titulo','Oportunidade',['oportunidade','titulo','projeto','negocio']],
  ['contatoNome','Contato',['contato','nome do contato','nome','name','lead']],['contatoCargo','Cargo',['cargo','title','funcao','posicao']],['contatoEmail','E-mail',['e-mail','email']],
  ['contatoTel','Telefone',['telefone','celular','whatsapp','fone','phone']],['segmento','Segmento',['segmento','setor','industria','industry','ramo']],['cidade','Cidade',['cidade','city','municipio']],
  ['uf','UF',['uf','estado','state']],['porte','Porte',['porte','tamanho','size','funcionarios']],['valor','Valor estimado',['valor','verba','orcamento','ticket','budget']],
  ['tipoEvento','Tipo de evento',['tipo de evento','tipo evento','tipo']],['dataEvento','Data do evento',['data do evento','data evento','data']],['origem','Origem',['origem','fonte','source','canal']],
  ['responsavel','Responsável',['responsavel','vendedor','owner','dono','executivo']],['notas','Notas',['notas','observacoes','observacao','obs','comentarios','descricao']]];
let IMPLEADS=null;
function modalImportLeads(){IMPLEADS=null;bkModal(`<h2>Importar planilha de leads</h2><p class="small muted" style="margin-top:-4px">Arquivo .xlsx ou .csv com uma linha por lead e cabeçalho na primeira linha. Você confere as colunas e os duplicados antes de importar. Cada lead entra na etapa Lead, com a cadência aplicada e a nota de ICP calculada.</p>
  <label class="btn" for="leadIn">Escolher arquivo</label><input id="leadIn" type="file" accept=".csv,.xlsx,.xls" style="display:none"><div id="leadOut"></div>`)}
function mapearColunas(heads){const usados=new Set(),map={};const hn=heads.map(h=>norm(h));
  CAMPOS_IMP.forEach(([k,,al])=>{let i=hn.findIndex((h,j)=>!usados.has(j)&&al.some(a=>h===norm(a)));if(i<0)i=hn.findIndex((h,j)=>!usados.has(j)&&h&&al.some(a=>h.includes(norm(a))));if(i>=0){usados.add(i);map[k]=i}});return map}
const normPorte=x=>{const n=norm(x);if(!n)return '';if(/grand|large|enterprise/.test(n))return 'Grande';if(/med|mid/.test(n))return 'Média';if(/peq|small|micro/.test(n))return 'Pequena';const k=parseInt(n.replace(/\D/g,''),10);return k>=500?'Grande':k>=100?'Média':k>0?'Pequena':''};
const normData=x=>{const s=String(x||'').trim();let m=s.match(/^(\d{4})-(\d{2})-(\d{2})/);if(m)return `${m[1]}-${m[2]}-${m[3]}`;m=s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})$/);if(m){const y=m[3].length===2?'20'+m[3]:m[3];return `${y}-${m[2].padStart(2,'0')}-${m[1].padStart(2,'0')}`}return ''};
function leadsDaPlanilha(){if(!IMPLEADS)return null;const sels=document.querySelectorAll('[data-impmap]');let map={};if(sels.length)sels.forEach(s=>{if(s.value!=='')map[s.dataset.impmap]=+s.value});else map={...IMPLEADS.map0};
  const origemPad=$('#impOrigem')?.value||'',respPad=($('#impResp')?.value||'').trim();
  const tipos=tiposEvento(),out=[],vistos=new Set();let semEmp=0,dupArq=0;
  IMPLEADS.rows.forEach(r=>{const g=k=>map[k]===undefined?'':String(r[map[k]]??'').trim();const v={};CAMPOS_IMP.forEach(([k])=>{const x=g(k);if(x)v[k]=x});
    if(!v.empresa){if(Object.keys(v).length)semEmp++;return}
    if(v.valor){const n=lerInNum(v.valor.replace(/^R\$\s*/,''));if(Number.isNaN(n))delete v.valor;else v.valor=n}
    if(v.porte)v.porte=normPorte(v.porte);if(v.uf)v.uf=v.uf.toUpperCase().slice(0,2);if(v.dataEvento)v.dataEvento=normData(v.dataEvento);
    if(v.tipoEvento){const t=tipos.find(t=>norm(t)===norm(v.tipoEvento));if(t)v.tipoEvento=t;else{v.notas=[v.notas,'Tipo de evento informado: '+v.tipoEvento].filter(Boolean).join('\n');delete v.tipoEvento}}
    if(v.origem){const o=ORIGENS.find(o=>norm(o)===norm(v.origem));v.origem=o||origemPad}else v.origem=origemPad;
    if(!v.responsavel)v.responsavel=respPad;if(!v.titulo)v.titulo=`Prospecção ${v.empresa}`;
    const key=norm(v.contatoEmail)||norm(v.empresa);if(vistos.has(key)){dupArq++;return}vistos.add(key);
    out.push({v,dup:dupOpp(v),cf:conflitoIcp(v)})});
  return {out,semEmp,dupArq,map}}
function desenharImportLeads(){const o=$('#leadOut');if(!o||!IMPLEADS)return;const r=leadsDaPlanilha(),novos=r.out.filter(x=>!x.dup),conf=novos.filter(x=>x.cf);
  const opts=i=>`<option value="">— não importar —</option>${IMPLEADS.heads.map((h,j)=>`<option value="${j}" ${i===j?'selected':''}>${esc(h||'(coluna '+(j+1)+')')}</option>`).join('')}`;
  const mapa=IMPLEADS.map0;
  o.innerHTML=`<div class="card" style="margin:10px 0"><b>${esc(IMPLEADS.arquivo)}</b> · ${IMPLEADS.rows.length} linha(s)
   <h3 style="margin-top:10px">Colunas</h3><div class="form" style="grid-template-columns:repeat(auto-fit,minmax(200px,1fr))">${CAMPOS_IMP.map(([k,l])=>`<div class="fld"><label>${l}</label><select data-impmap="${k}">${opts(document.querySelector(`[data-impmap="${k}"]`)?(()=>{const s=document.querySelector(`[data-impmap="${k}"]`).value;return s===''?-1:+s})():mapa[k]??-1)}</select></div>`).join('')}
    <div class="fld"><label>Origem (quando a planilha não tiver)</label><select id="impOrigem">${['',...ORIGENS].map(x=>`<option ${($('#impOrigem')?.value||IMPLEADS.origem||'')===x?'selected':''}>${esc(x)}</option>`).join('')}</select></div>
    <div class="fld"><label>Responsável (quando a planilha não tiver)</label><input id="impResp" list="dl_equipe" value="${esc($('#impResp')?.value??(meuNome()||''))}"></div></div>${datalists(['equipe'])}</div>
   <div class="card" style="margin:10px 0"><b>${novos.length} lead(s) novo(s) para importar</b>
    <div class="small muted">${r.out.length-novos.length?`${r.out.length-novos.length} já existe(m) no funil e será(ão) ignorado(s)`:'Nenhum duplicado no funil'}${r.dupArq?` · ${r.dupArq} repetido(s) dentro do arquivo`:''}${r.semEmp?` · ${r.semEmp} linha(s) sem empresa`:''}</div>
    ${r.out.filter(x=>x.dup).length?`<p class="small" style="margin:6px 0 0">Duplicados: ${r.out.filter(x=>x.dup).slice(0,8).map(x=>esc(x.v.empresa)).join(', ')}${r.out.filter(x=>x.dup).length>8?'…':''}</p>`:''}
    ${conf.length?`<p class="small" style="margin:6px 0 0;color:var(--crit)">⚠ ${conf.length} possível(is) concorrente(s) de clientes atuais: ${conf.slice(0,8).map(x=>esc(x.v.empresa)).join(', ')}. <label><input type="checkbox" id="impSemConf" checked> não importar esses</label></p>`:''}
    ${novos.length?`<div style="max-height:22vh;overflow:auto;margin-top:8px"><table style="font-size:12px"><thead><tr><th>Empresa</th><th>Contato</th><th>Segmento</th><th>Cidade</th><th class="r">ICP</th></tr></thead><tbody>${novos.slice(0,50).map(x=>`<tr><td>${esc(x.v.empresa)}</td><td>${esc(x.v.contatoNome||'')}</td><td>${esc(x.v.segmento||'')}</td><td>${esc(x.v.cidade||'')}</td><td class="r">${pillIcp(x.v)}</td></tr>`).join('')}</tbody></table></div>`:''}
   </div><div class="row"><span class="spacer"></span><button class="btn" data-act="fechar">Cancelar</button><button class="btn pri" data-act="importarLeadsOk" ${novos.length?'':'disabled'}>Importar</button></div>`}
async function importarLeads(btn){const r=leadsDaPlanilha();if(!r)return;let alvo=r.out.filter(x=>!x.dup);if($('#impSemConf')?.checked)alvo=alvo.filter(x=>!x.cf);if(!alvo.length){toast('Nada para importar.');return}
  btn.disabled=true;const lote=uid(),base=isoHoje(),sug=passoCad('lead',0,base)||{};let n=0;
  for(const {v} of alvo){btn.textContent=`Importando ${n+1} de ${alvo.length}…`;
    let dono=null;if(comPrivado()){if(souRafael())dono=donoPorNome(v.responsavel)||ME;else{dono=ME;if(meuNome())v.responsavel=meuNome()}}
    const o=await save('oportunidades',{...v,...(dono?{_dono:dono}:{}),etapa:'lead',...sug,proximoOrigem:sug.proximoPasso?'cadencia':'manual',cad:{etapa:'lead',idx:sug.proximoPasso?1:0,base},importLote:lote,importArquivo:IMPLEADS.arquivo,historico:[{de:null,para:'lead',em:Date.now(),por:ME||''}]});
    if(!o)break;n++}
  fechar();IMPLEADS=null;toast(`${n} lead(s) importado(s) para a etapa Lead.`);UI.comView='lista';render()}
document.addEventListener('change',async e=>{if(e.target.id==='leadIn'){const f=e.target.files[0];if(!f)return;const o=$('#leadOut');
    try{const wb=await lerArquivoPlanilha(f);const rows=XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]],{header:1,raw:false,defval:'',blankrows:false});
      if(!rows.length){o.innerHTML='<p class="banner">A planilha está vazia.</p>';return}
      const heads=rows[0].map(h=>String(h||'').trim());IMPLEADS={arquivo:f.name,heads,rows:rows.slice(1).filter(r=>r.some(c=>String(c).trim())),map0:mapearColunas(heads)};desenharImportLeads()}
    catch(err){o.innerHTML='<p class="banner">Não consegui ler este arquivo. Use .xlsx ou .csv.</p>'}return}
  if(e.target.dataset&&e.target.dataset.impmap!==undefined||e.target.id==='impOrigem'||e.target.id==='impResp'||e.target.id==='impSemConf'){if(e.target.id!=='impSemConf')desenharImportLeads()}});

/* ---- Carteiras privadas do Comercial ---- */
function jobDoVendedor(e){if(!e)return false;const eu=SIM?SIM.uid:ME;if(e.vendedorId&&e.vendedorId===eu)return true;return list('oportunidades').some(o=>o.jobId===e.id)}
function aplicarPriv(c){const m=new Map();PRIV_SRC.forEach((v,k)=>{if(SIM&&k!==`${c}|${SIM.uid||'—'}`)return;if(k.startsWith(c+'|'))v.forEach((d,id)=>m.set(id,d))});m.forEach(d=>guardaVers(c,d));S[c]=new LMap(m);DATAVER++;route();schedule()}
function assinarPriv(dono,legado){if(!DB)return;for(const c of PRIV){const k=`${c}|${legado?'_legado':dono}`;if(PRIV_SRC.has(k))continue;PRIV_SRC.set(k,new Map());
  const q=legado?DB.collection(c):DB.collection(`carteiras/${dono}/${c}`);
  q.onSnapshot(sn=>{const m=new Map();sn.docs.forEach(d=>{if(d.exists)m.set(d.id,{...d.data(),id:d.id,...(legado?{_legado:true}:{_dono:dono})})});PRIV_SRC.set(k,m);aplicarPriv(c)},()=>{})}}
function iniciarCarteiras(){if(!DB||!ME)return;assinarPriv(ME);
  if(ISOWNER){assinarPriv(null,true);DB.collection('carteiras').onSnapshot(sn=>{CARTEIRAS=new Map(sn.docs.filter(d=>d.exists).map(d=>[d.id,d.data()]));CARTEIRAS.forEach((_,id)=>assinarPriv(id));DATAVER++;schedule()},()=>{})}}
async function registrarCarteira(){if(!DB||!ME||READONLY||registrarCarteira._f||!verComercial())return;registrarCarteira._f=1;const nome=meuNome()||'';
  try{const ref=DB.doc(`carteiras/${ME}`);const d=await ref.get();const x=d.exists?d.data():null;if(!x||x.nome!==nome)await ref.set({uid:ME,nome,atualizadoEm:Date.now()})}catch(e){}}
const nomeCarteira=id=>(id!==ME&&(vendedores().find(v=>v.id===id)||{}).nome)||(id===ME?(meuNome()||'Você'):(CARTEIRAS.get(id)||{}).nome||(S.vinculos.get(id)||{}).nome||'Pessoa sem nome');
function donoPorNome(n){const k=norm(n);if(!k)return null;for(const [id,x] of CARTEIRAS)if(norm(x.nome)===k)return id;if(norm(meuNome())===k)return ME;
  for(const [id,v] of S.vinculos)if(norm(v.nome)===k&&CARTEIRAS.has(id))return id;return null}
const comPrivado=()=>MODE==='db';
/* move uma oportunidade (e as atividades dela) para outra carteira — só o dono do HUB */
async function moverParaCarteira(o,dono){if(!souRafael()||!DB)return false;const nome=nomeCarteira(dono);
  const novo={...o,_dono:dono,responsavel:nome};delete novo._legado;const atvs=list('oppativ').filter(a=>a.oportunidadeId===o.id);
  try{await DB.collection(`carteiras/${dono}/oportunidades`).doc(o.id).set({...novo,atualizadoEm:Date.now(),atualizadoPor:ME||''});
    for(const a of atvs){const na={...a,_dono:dono};delete na._legado;await DB.collection(`carteiras/${dono}/oppativ`).doc(a.id).set(na)}
    if(!(o._dono===dono&&!o._legado)){for(const a of atvs)await colRef('oppativ',a).doc(a.id).delete();await colRef('oportunidades',o).doc(o.id).delete()}}
  catch(e){toast('Não foi possível mover a oportunidade.');return false}
  const j=o.jobId&&S.eventos.get(o.jobId);if(j&&j.vendedorId!==dono)await save('eventos',{...j,vendedorId:dono,vendedorNome:nome},null);
  return true}
async function migrarCarteiras(){if(!souRafael())return;const leg=list('oportunidades').filter(o=>o._legado);if(!leg.length)return;
  toast(`Distribuindo ${leg.length} oportunidade(s) nas carteiras…`);const sem=[];let n=0;
  for(const o of leg){const d=donoPorNome(o.responsavel)||ME;if(d===ME&&norm(o.responsavel)&&norm(o.responsavel)!==norm(meuNome()))sem.push(o.responsavel);if(await moverParaCarteira(o,d))n++}
  toast(`${n} oportunidade(s) distribuída(s).${sem.length?` Ficaram na sua carteira as de ${[...new Set(sem)].join(', ')}: essas pessoas ainda não abriram o HUB.`:''}`)}
function blocoCarteiras(){if(!souRafael()||!comPrivado())return '';const leg=list('oportunidades').filter(o=>o._legado).length;
  return leg?`<div class="banner info" style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><span>${leg} oportunidade(s) ainda no formato antigo, visíveis só para você. Distribua nas carteiras de cada responsável para que cada vendedor passe a vê-las.</span><span class="spacer"></span><button class="btn pri sm" data-act="migrarCarteiras">Distribuir nas carteiras</button></div>`:''}
function seletorCarteira(o){if(!souRafael()||!comPrivado())return '';const ids=vendedores().map(v=>v.id);
  return `<div class="row small" style="gap:6px;flex-wrap:wrap;margin-top:8px"><span class="muted">Carteira:</span><select id="selCarteira" aria-label="Carteira da oportunidade">${ids.map(id=>`<option value="${esc(id)}" ${(o._legado?'':o._dono)===id?'selected':''}>${esc(nomeCarteira(id))}</option>`).join('')}</select><button class="btn sm" data-act="moverCarteira" data-id="${o.id}">Transferir</button><span class="muted">Só você vê todas as carteiras.</span></div>`}

/* ---- Comercial: equipe de vendas (visão do administrador) ---- */
function vendedores(){const m=new Map();const add=(id,nome)=>{if(id&&nome&&!m.has(id))m.set(id,nome)};
  add(ME,meuNome()||'Você');
  Object.entries(PAPEIS.papeis||{}).forEach(([id,p])=>{if(p==='comercial')add(id,(S.vinculos.get(id)||{}).nome||(CARTEIRAS.get(id)||{}).nome||'Sem nome vinculado')});
  return [...m].map(([id,nome])=>({id,nome})).sort((a,b)=>a.nome.localeCompare(b.nome,'pt-BR'))}
function renderEquipeCom(){const vs=vendedores(),M=(COMCFG&&COMCFG.metas)||{},ym=mesesPeriodo('mes')[0],todas=list('oportunidades');
  const linhas=vs.map(v=>{const os=todas.filter(o=>(o._dono===v.id&&!o._legado)||(!o._dono&&norm(o.responsavel)===norm(v.nome))),ab=os.filter(o=>ABERTAS.includes(o.etapa));
    const pipe=ab.reduce((s,o)=>s+valorDe(o),0),pond=ab.reduce((s,o)=>s+valorDe(o)*probDe(o)/100,0),meta=+(((M[ym]||{}).resp||{})[v.nome])||0;
    const ganho=os.filter(o=>o.etapa==='ganha'&&o.ganhaEm&&ymDe(o.ganhaEm)===ym).reduce((s,o)=>s+valorDe(o),0);
    const atr=ab.filter(oppAtrasada).length,esf=ab.filter(oppEsfriando).length,papelV=v.id===ME?'Administrador':(PAPEIS.papeis||{})[v.id]==='comercial'?'Comercial':'Completo';
    return `<tr><td><b>${esc(v.nome)}</b><div class="small muted">${papelV}${CARTEIRAS.has(v.id)||v.id===ME?'':' · ainda não abriu o HUB'}</div></td><td class="r num">${ab.length}</td><td class="r num">${brl(pipe)}</td><td class="r num">${brl(pond)}</td>
     <td class="r num">${meta?brl(meta):'—'}</td><td class="r num">${brl(ganho)}${meta?` <span class="small muted">(${Math.round(ganho/meta*100)}%)</span>`:''}</td><td class="r">${atr||esf?`<span class="pill ${atr?'crit':'warn'}">${atr} · ${esf}</span>`:'<span class="small muted">em dia</span>'}</td>
     <td class="nowrap"><button class="btn sm" data-act="novaOppPara" data-n="${esc(v.nome)}">+ Oportunidade</button> <button class="btn sm" data-act="verCarteira" data-n="${esc(v.nome)}">Ver carteira</button></td></tr>`}).join('');
  return `<div class="card" style="padding:0;overflow:auto"><table style="font-size:13px"><thead><tr><th>Vendedor</th><th class="r">Abertas</th><th class="r">Pipeline</th><th class="r">Ponderado</th><th class="r">Meta do mês</th><th class="r">Ganho no mês</th><th class="r">Vencidas · esfriando</th><th></th></tr></thead><tbody>${linhas||'<tr><td colspan="8" class="muted">Nenhum vendedor ainda.</td></tr>'}</tbody></table></div>
  <p class="small muted">Aparecem aqui só você e quem está como <b>Comercial</b> em 👥 Acessos. Para delegar: "+ Oportunidade" cria direto na carteira da pessoa; para passar uma oportunidade existente, abra-a e use <b>Carteira → Transferir</b>. Metas em <b>⚙ Configurar</b>.</p>`}

/* ---- Ver como (simulação do administrador, somente leitura) ---- */
function modalVerComo(){if(!adminReal()||MODE!=='db')return;
  const pess=[...S.vinculos.values()].filter(v=>v.id&&v.id!==ME&&v.nome).map(v=>({id:v.id,nome:v.nome,p:(PAPEIS.restritosIds||[]).includes(v.id)?'parceiro':(PAPEIS.papeis||{})[v.id]||'completo'})).sort((a,b)=>a.nome.localeCompare(b.nome,'pt-BR'));
  const NP={comercial:'Comercial',operacao:'Operação',parceiro:'Parceiro',completo:'Completo'};
  bkModal(`<div class="row"><h2 style="margin:0">👁 Ver como</h2><span class="spacer"></span><button class="btn ghost" data-act="fechar">✕</button></div>
  <p class="small muted">Mostra o HUB exatamente como a pessoa ou o papel vê: menus, módulos, jobs e carteira. É uma simulação somente leitura: nada é gravado enquanto ela estiver ativa.</p>
  <h3>Uma pessoa</h3>${pess.length?`<div style="max-height:34vh;overflow:auto;border:1px solid var(--line);border-radius:var(--r)"><table style="font-size:13px"><tbody>${pess.map(x=>`<tr><td><b>${esc(x.nome)}</b></td><td class="small muted">${NP[x.p]}</td><td class="r"><button class="btn sm" data-act="simIniciar" data-uid="${esc(x.id)}" data-papel="${x.p}" data-n="${esc(x.nome)}">Ver como</button></td></tr>`).join('')}</tbody></table></div>`:'<p class="small muted">Ninguém com nome vinculado ainda.</p>'}
  <h3 style="margin-top:14px">Só o papel (pessoa genérica)</h3><div class="row" style="gap:6px;flex-wrap:wrap">${['completo','operacao','comercial','parceiro'].map(k=>`<button class="btn" data-act="simIniciar" data-papel="${k}">${NP[k]}</button>`).join('')}</div>
  <p class="small muted" style="margin-top:8px">No papel genérico Comercial a carteira aparece vazia, porque não é de ninguém. Para ver a carteira de um vendedor, escolha a pessoa.</p>`)}
function simIniciar(papelS,uid,nome){if(!adminReal())return;if(!SIM)SIM_RO=READONLY;SIM={papel:papelS,uid:uid||null,nome:nome||''};READONLY=true;
  PRIV.forEach(c=>aplicarPriv(c));fechar();UI.ev=null;UI.comOpp=null;UI.view=papelS==='comercial'?'comercial':null;location.hash=papelS==='comercial'?'comercial':'';barraSim();render();$('main').scrollTop=0}
function simSair(){if(!SIM)return;SIM=null;READONLY=SIM_RO;PRIV.forEach(c=>aplicarPriv(c));UI.ev=null;UI.comOpp=null;UI.view=null;location.hash='';barraSim();render();toast('Simulação encerrada. Você voltou à sua visão de administrador.')}
function barraSim(){let b=document.getElementById('simBar');if(!SIM){if(b)b.remove();document.body.classList.remove('sim');return}
  if(!b){b=document.createElement('div');b.id='simBar';document.body.appendChild(b)}document.body.classList.add('sim');
  const NP={comercial:'Comercial',operacao:'Operação',parceiro:'Parceiro',completo:'Completo'};
  b.innerHTML=`<span>👁 <b>Modo simulação:</b> vendo como ${SIM.nome?`<b>${esc(SIM.nome)}</b> (${NP[SIM.papel]})`:`papel <b>${NP[SIM.papel]}</b>`} · somente leitura, nada é salvo</span><button class="btn sm" data-act="verComo">Trocar</button><button class="btn sm pri" data-act="simSair">Sair da simulação</button>`}

/* Lê .csv (texto UTF-8, sem converter códigos em datas) ou .xlsx */
async function lerArquivoPlanilha(f){await loadXLSX();if(/\.csv$/i.test(f.name)||/csv|text/.test(f.type)){let t=await f.text();if(t.charCodeAt(0)===0xFEFF)t=t.slice(1);return XLSX.read(t,{type:'string',raw:true})}return XLSX.read(await f.arrayBuffer(),{type:'array'})}
/* ============ PESQUISA DE SATISFAÇÃO (NPS) ============ */
let NPSCFG=null; // config/nps: {link, msg}
async function lerNpsCfg(){if(!DB)return;try{const d=await DB.collection('config').doc('nps').get();NPSCFG=d.exists?d.data():null}catch(e){}}
const NPS_MSG='Olá, {contato}! Tudo bem?\n\nFoi um prazer realizar o evento {evento} com vocês. Para continuarmos melhorando, você pode responder a uma pesquisa rápida (menos de 1 minuto)?\n\n{link}\n\nMuito obrigado!';
const npsCat=n=>n>=9?'Promotor':n>=7?'Neutro':'Detrator';
const npsCls=n=>n>=9?'ok':n>=7?'warn':'crit';
function npsScore(rs){const v=rs.filter(r=>r.nota!==''&&r.nota!=null).map(r=>+r.nota);if(!v.length)return null;const p=v.filter(n=>n>=9).length,d=v.filter(n=>n<=6).length;return Math.round((p-d)/v.length*100)}
function npsLink(ev){const b=(NPSCFG&&NPSCFG.link)||'';if(!b)return '';return b.replace(/\{proposta\}/g,encodeURIComponent(ev.proposta||'')).replace(/\{evento\}/g,encodeURIComponent(ev.nome||'')).replace(/\{cliente\}/g,encodeURIComponent(ev.cliente||''))}
function npsMensagem(ev){const cd=ev.clienteDados||{};const nome=String(cd.contatoNome||'').trim().split(/\s+/)[0]||'tudo bem';
  return ((NPSCFG&&NPSCFG.msg)||NPS_MSG).replace(/\{contato\}/g,nome).replace(/\{evento\}/g,ev.nome||'evento').replace(/\{cliente\}/g,ev.cliente||'').replace(/\{proposta\}/g,ev.proposta||'').replace(/\{link\}/g,npsLink(ev)||'[link da pesquisa]')}
const npsAberto=ev=>{const d=ev.data?diasAte(ev.data):null;return ev.fase==='pos'||stEv(ev)==='Concluído'||(d!==null&&d<0)||list('nps',ev.id).length>0||!!ev.npsEnvio};
function cardNps(ev){if(!npsAberto(ev))return '';const rs=list('nps',ev.id).sort((a,b)=>(b.data||'').localeCompare(a.data||'')),env=ev.npsEnvio,sc=npsScore(rs);
  const dEnv=env?Math.floor((Date.now()-env.em)/864e5):null;
  const st=rs.length?`<span class="pill ${npsCls(+rs[0].nota)}">Respondida · nota ${esc(rs[0].nota)}</span>`:env?`<span class="pill ${dEnv>=7?'warn':''}">Enviada há ${dEnv} dia(s)${dEnv>=7?' · sem resposta':''}</span>`:'<span class="pill crit">Não enviada</span>';
  return `<div class="card"><div class="row" style="margin-bottom:8px"><h3 style="margin:0">Satisfação do cliente (NPS)</h3>${st}<span class="spacer"></span>
   <button class="btn sm" data-act="npsEnviar" data-ro>${env?'Reenviar pesquisa':'Enviar pesquisa'}</button><button class="btn sm pri" data-act="npsNova" data-ro>Registrar resposta</button></div>
   ${rs.length?`<table><tbody>${rs.map(r=>`<tr class="click" data-act="npsEditar" data-id="${r.id}"><td style="width:70px"><span class="pill ${npsCls(+r.nota)}">${esc(r.nota)} · ${npsCat(+r.nota)}</span></td><td><b>${esc(r.respondente||'Cliente')}</b>${r.cargo?` <span class="small muted">${esc(r.cargo)}</span>`:''}<div class="small">${esc(r.comentario||'')}</div>${r.depoimento?`<div class="small muted">Depoimento${r.autoriza==='Sim'?' (uso autorizado)':' (sem autorização de uso)'}: “${esc(r.depoimento.slice(0,140))}${r.depoimento.length>140?'…':''}”</div>`:''}</td><td class="small mono" style="width:90px">${fd(r.data)}</td></tr>`).join('')}</tbody></table>${rs.length>1?`<p class="small muted" style="margin:6px 0 0">NPS deste job: <b>${sc}</b></p>`:''}`
     :`<p class="small muted" style="margin:0">${env?`Enviada em ${fd(isoDe(env.em))} por ${esc(env.canal||'mensagem')}. Quando o cliente responder, registre aqui ou importe pelo Portfólio.`:'Envie a pesquisa ao contato principal do cliente. A mensagem sai pronta, com o link identificando este job.'}</p>`}</div>`}
const isoDe=ms=>new Date(ms-new Date().getTimezoneOffset()*6e4).toISOString().slice(0,10);
const F_NPS=[{k:'respondente',l:'Quem respondeu',ph:'Nome'},{k:'cargo',l:'Cargo'},{k:'nota',l:'De 0 a 10, quanto recomendaria a agência?',t:'select',o:['','10','9','8','7','6','5','4','3','2','1','0'],req:true},{k:'data',l:'Data da resposta',t:'date'},
  {k:'comentario',l:'Comentário / motivo da nota',t:'textarea',full:true},{k:'melhoria',l:'O que podemos melhorar',t:'textarea',full:true},{k:'depoimento',l:'Depoimento',t:'textarea',full:true},{k:'autoriza',l:'Autoriza usar o depoimento na divulgação?',t:'select',o:['Não','Sim']}];
async function salvarNps(ev,v,orig){const o=await save('nps',{...(orig||{}),...v,eventoId:ev.id,nota:v.nota===''?'':String(+v.nota),origem:(orig&&orig.origem)||v.origem||'manual'},`Resposta de satisfação registrada: nota ${v.nota}`);
  if(o&&+o.nota<=6&&!(orig&&+orig.nota<=6)){const t=list('tarefas',ev.id).find(t=>t.npsId===o.id);if(!t)await save('tarefas',{eventoId:ev.id,titulo:`Retorno ao cliente: nota ${o.nota} na pesquisa de satisfação`,fase:'pos',area:'Atendimento',status:'A fazer',prioridade:'Alta',prazo:somaDias(isoHoje(),2),npsId:o.id,notas:`Detrator no NPS. Ligar para ${o.respondente||'o cliente'}, entender o motivo e registrar o que será feito.${o.comentario?`\nComentário: ${o.comentario}`:''}`});toast('Nota de detrator: criei a tarefa de retorno ao cliente para o Atendimento.')}
  return o}
function modalNpsEnviar(ev){const msg=npsMensagem(ev),cd=ev.clienteDados||{};
  bkModal(`<h2>Enviar pesquisa de satisfação</h2>
  <p class="small muted">Para: <b>${esc(cd.contatoNome||'contato principal não cadastrado')}</b>${cd.contatoEmail?` · ${esc(cd.contatoEmail)}`:''}${cd.contatoTel?` · ${esc(cd.contatoTel)}`:''}</p>
  ${npsLink(ev)?'':`<p class="banner">O link da pesquisa ainda não foi configurado${souRafael()?': clique em "Configurar" no quadro de Satisfação do Portfólio.':'. Peça ao Rafael para configurar.'}</p>`}
  <textarea id="npsMsg" rows="9" style="width:100%">${esc(msg)}</textarea>
  <div class="row" style="margin-top:10px"><button class="btn" id="npsCopiar">Copiar mensagem</button><label class="small muted" for="npsCanal">Enviada por</label><select id="npsCanal" class="btn"><option>WhatsApp</option><option>E-mail</option><option>Outro</option></select><span class="spacer"></span><button class="btn" data-act="fechar">Cancelar</button><button class="btn pri" data-act="npsMarcar">Marcar como enviada</button></div>`);
  $('#npsCopiar').onclick=()=>copiar($('#npsMsg').value)}
function npsTodos(){return list('nps').filter(r=>S.eventos.has(r.eventoId)&&(!soComercial()||jobDoVendedor(S.eventos.get(r.eventoId))))}
function cardNpsPortfolio(){const rs=npsTodos(),sc=npsScore(rs),dep=rs.filter(r=>r.depoimento&&r.autoriza==='Sim').length;
  return `<div class="card kpi ${sc===null?'':sc>=50?'ok':sc>=0?'warn':'crit'}" style="cursor:pointer" data-act="npsPainel" title="Ver respostas e depoimentos"><span class="v">${sc===null?'—':sc}</span><span class="l">NPS (${rs.length} resposta${rs.length===1?'':'s'}) · ${dep} depoimento${dep===1?'':'s'} autorizado${dep===1?'':'s'}</span></div>`}
function modalNpsPainel(){const rs=npsTodos().sort((a,b)=>(b.data||'').localeCompare(a.data||'')),sc=npsScore(rs);
  const cont={Promotor:0,Neutro:0,Detrator:0};rs.forEach(r=>cont[npsCat(+r.nota)]++);
  const porCli={};rs.forEach(r=>{const c=S.eventos.get(r.eventoId)?.cliente||'—';(porCli[c]=porCli[c]||[]).push(r)});
  const dep=rs.filter(r=>r.depoimento&&r.autoriza==='Sim');
  bkModal(`<div class="row"><h2 style="flex:1">Satisfação dos clientes</h2>${souRafael()?'<button class="btn sm" data-act="npsConfig">Configurar</button>':''}<button class="btn sm" data-act="npsImportar">Importar respostas (.csv/.xlsx)</button></div>
  <p style="margin:4px 0 10px"><b style="font-size:22px">NPS ${sc===null?'—':sc}</b> <span class="small muted">· ${rs.length} respostas · ${cont.Promotor} promotores, ${cont.Neutro} neutros, ${cont.Detrator} detratores</span></p>
  <div id="npsImpOut"></div>
  ${rs.length?`<h3>Por cliente</h3><table><thead><tr><th>Cliente</th><th class="r">Respostas</th><th class="r">NPS</th></tr></thead><tbody>${Object.entries(porCli).sort((a,b)=>b[1].length-a[1].length).map(([c,x])=>`<tr><td>${esc(c)}</td><td class="r num">${x.length}</td><td class="r num">${npsScore(x)}</td></tr>`).join('')}</tbody></table>`:'<p class="muted">Nenhuma resposta registrada ainda.</p>'}
  <h3 style="margin-top:14px">Depoimentos autorizados para o comercial (${dep.length})</h3>
  ${dep.length?dep.map(r=>{const e=S.eventos.get(r.eventoId);const txt=`“${r.depoimento}” — ${r.respondente||'Cliente'}${r.cargo?', '+r.cargo:''}${e?.cliente?', '+e.cliente:''}`;return `<div class="card" style="margin:6px 0;padding:10px"><div>${esc(txt)}</div><div class="row small muted" style="margin-top:4px">${esc(e?.nome||'')} · nota ${esc(r.nota)}<span class="spacer"></span><button class="btn sm" data-copy="${esc(txt)}">Copiar</button></div></div>`}).join(''):'<p class="muted small">Quando um cliente autorizar o uso do depoimento, ele aparece aqui.</p>'}
  <div class="row" style="margin-top:10px"><span class="spacer"></span><button class="btn" data-act="fechar">Fechar</button></div>`)}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-copy]');if(b)copiar(b.dataset.copy)});
function modalNpsConfig(){const c=NPSCFG||{};
  bkModal(`<h2>Configurar a pesquisa de satisfação</h2>
  <label class="small muted" for="npsLinkIn">Link da pesquisa (Google Forms ou outro)</label><input id="npsLinkIn" class="btn" style="width:100%;text-align:left" value="${esc(c.link||'')}" placeholder="https://docs.google.com/forms/d/e/…/viewform?usp=pp_url&entry.123={proposta}">
  <p class="small muted">Use <b>{proposta}</b> no link para o formulário já vir com o nº da proposta preenchido. No Google Forms: menu ⋮ → "Gerar link pré-preenchido", escreva PROPOSTA no campo do nº da proposta, copie o link e troque PROPOSTA por {proposta}. Assim a importação reconhece de qual job é cada resposta.</p>
  <label class="small muted" for="npsMsgIn">Mensagem padrão</label><textarea id="npsMsgIn" rows="8" style="width:100%">${esc(c.msg||NPS_MSG)}</textarea>
  <p class="small muted">Campos que o HUB preenche: {contato}, {evento}, {cliente}, {proposta}, {link}.</p>
  <div class="row"><span class="spacer"></span><button class="btn" data-act="npsPainel">Voltar</button><button class="btn pri" data-act="npsConfigSalvar">Salvar</button></div>`)}
/* Importar respostas exportadas do Google Forms/Sheets */
let NPSIMP=null;
function lerRespostasNps(rows){const h=rows.findIndex(r=>r&&r.some(c=>/proposta|job/i.test(String(c||'')))&&r.some(c=>/recomend|nota|0 a 10|nps/i.test(String(c||''))));
  if(h<0)return {erro:'Não encontrei as colunas do nº da proposta e da nota (0 a 10).'};
  const H=rows[h].map(c=>norm(String(c||'')));const ach=re=>H.findIndex(x=>re.test(x));
  const c={prop:ach(/proposta|job/),nota:ach(/recomend|0 a 10|nota|nps/),nome:ach(/^nome|seu nome|respondente/),cargo:ach(/cargo/),coment:ach(/motivo|coment|por que|porque/),melh:ach(/melhor/),dep:ach(/depoimento/),aut:ach(/autoriz/),data:ach(/carimbo|timestamp|data/)};
  const out=[],semJob=[];const props=new Map(list('eventos').filter(e=>e.proposta).map(e=>[norm(String(e.proposta)),e]));
  rows.slice(h+1).forEach(r=>{if(!r)return;const nota=parseInt(String(r[c.nota]??'').match(/\d+/)?.[0]??'',10);if(isNaN(nota)||nota<0||nota>10)return;
    const pr=String(r[c.prop]??'').trim();const ev=props.get(norm(pr));let dt=c.data>=0?r[c.data]:'';
    if(typeof dt==='number')dt=isoDe(Math.round((dt-25569)*864e5)+new Date().getTimezoneOffset()*6e4);else{const m=String(dt||'').match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/);dt=m?`${m[3]}-${m[2].padStart(2,'0')}-${m[1].padStart(2,'0')}`:isoHoje()}
    const x={nota:String(nota),respondente:c.nome>=0?String(r[c.nome]??'').trim():'',cargo:c.cargo>=0?String(r[c.cargo]??'').trim():'',comentario:c.coment>=0?String(r[c.coment]??'').trim():'',melhoria:c.melh>=0?String(r[c.melh]??'').trim():'',depoimento:c.dep>=0?String(r[c.dep]??'').trim():'',autoriza:c.aut>=0&&/^(sim|s|yes|autorizo|true)/i.test(String(r[c.aut]??'').trim())?'Sim':'Não',data:dt,origem:'importacao'};
    x.chave=norm(pr+'|'+x.data+'|'+x.nota+'|'+x.respondente);
    if(ev)out.push({ev,x});else semJob.push(pr||'(sem nº)')});
  return {out,semJob}}
document.addEventListener('change',async e=>{if(e.target.id!=='npsIn')return;const f=e.target.files[0];if(!f)return;const o=$('#npsImpOut');
  try{const wb=await lerArquivoPlanilha(f);const r=lerRespostasNps(XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]],{header:1,raw:true,blankrows:false}));
    if(r.erro){o.innerHTML=`<p class="banner">${esc(r.erro)}</p>`;return}
    const ja=new Set(list('nps').map(x=>x.chave).filter(Boolean));const novas=r.out.filter(({x})=>!ja.has(x.chave));NPSIMP=novas;
    o.innerHTML=`<div class="card" style="margin:8px 0"><b>${novas.length} resposta(s) nova(s) para importar</b>${r.out.length-novas.length?` <span class="small muted">· ${r.out.length-novas.length} já estavam no HUB</span>`:''}${r.semJob.length?`<p class="small" style="color:var(--warn)">${r.semJob.length} sem job correspondente (nº ${esc([...new Set(r.semJob)].slice(0,6).join(', '))})</p>`:''}${novas.length?`<div class="row"><span class="spacer"></span><button class="btn pri" data-act="npsImportarOk">Importar</button></div>`:''}</div>`}
  catch(err){o.innerHTML='<p class="banner">Não consegui ler o arquivo. Baixe as respostas como .csv ou .xlsx e tente de novo.</p>'}});

/* ============ MODELOS DE TAREFAS POR TIPO DE EVENTO ============ */
// Linhas: [tipo, prazo em dias (D), fase, tarefa, área, obrigatória 1/0, quando se aplica, de onde veio]. Base: planilha "Modelos de job por tipo de evento".
const MODELO_PADRAO=[["Todos",-90,"briefing","Registrar briefing/RFP e dados obrigatórios do cliente no HUB","Atendimento",1,"Sempre","Fluxo do HUB"],["Todos",-89,"briefing","Kick-off interno: escopo, prazos, líder, backup e responsáveis por área","Atendimento",1,"Sempre","Fluxo do HUB"],["Todos",-88,"briefing","Enviar ao cliente as perguntas em aberto (público, data, local, verba, aprovadores, forma de pagamento)","Atendimento",1,"Sempre","Fluxo do HUB"],["Todos",-86,"briefing","Visita técnica ao local: medidas, acessos de carga, energia disponível, regras da casa","Produção",1,"Quando o local já está definido","Categoria Espaço e locação"],["Todos",-84,"proposta","Planejamento e conceito criativo","Criação",0,"Projetos médios e grandes ou quando o cliente pede conceito","Equipe para execução: Planner e conceito criativo"],["Todos",-82,"proposta","Cotar fornecedores por categoria (3 cotações nos itens acima de R$ 10 mil)","Produção",1,"Sempre","Todas as categorias da planilha"],["Todos",-80,"proposta","Montar a planilha de orçamento no HUB (NF/ND, C. FIN., incluso/opcional)","Produção",1,"Sempre","Planilha BFrees"],["Todos",-78,"proposta","Revisar margem e meta do job antes de enviar","Comercial",1,"Sempre","Custos com fornecedores × venda"],["Todos",-77,"proposta","Enviar a proposta v1 ao cliente e registrar a versão no HUB","Comercial",1,"Sempre","Versões da proposta"],["Todos",-72,"proposta","Registrar ajustes pedidos pelo cliente e gerar nova versão","Atendimento",0,"Quando o cliente pede mudanças","Versões da proposta"],["Todos",-65,"contrato","Aprovação formal da proposta (e-mail ou PO) com a versão aprovada anexada","Comercial",1,"Sempre","Fluxo do HUB"],["Todos",-62,"contrato","Contrato ou PO assinado, com condições e datas de pagamento","Jurídico",1,"Sempre","Fluxo do HUB"],["Todos",-60,"contrato","Emitir a NF ou ND de entrada conforme o contrato","Financeiro",1,"Quando há pagamento antecipado","Totais NF/ND da planilha"],["Todos",-60,"contrato","Confirmar líder, backup e um responsável por área no HUB","Atendimento",1,"Sempre","Regra de áreas do HUB"],["Todos",-56,"preprod","Cronograma geral: montagem, ensaio, evento e desmontagem","Produção",1,"Sempre","Equipe para execução: Produtor executivo"],["Todos",-50,"preprod","Contratar os fornecedores aprovados e anexar contratos e propostas no HUB","Produção",1,"Sempre","Custos com fornecedores"],["Todos",-50,"preprod","Lançar os custos fechados com datas de pagamento e BV","Financeiro",1,"Sempre","Custos com fornecedores"],["Todos",-45,"preprod","Projeto 3D e detalhamento para montagem","Criação",0,"Quando há cenografia","Planejamento e criação: Projeto 3D"],["Todos",-40,"preprod","Criação das peças: comunicação visual, aplicação de marca e uniformes","Criação",1,"Sempre","Planejamento e criação: Criação"],["Todos",-30,"preprod","Contratar o seguro do evento (RC, acidentes pessoais e riscos diversos)","Produção",1,"Sempre","Serviços obrigatórios: Seguro do evento"],["Todos",-25,"preprod","Aprovação final das artes pelo cliente","Atendimento",1,"Sempre","Planejamento e criação: Criação"],["Todos",-25,"preprod","ART de montagem e documentação técnica da cenografia","Produção",1,"Quando há cenografia ou estruturas","Serviços obrigatórios: ART de montagem"],["Todos",-20,"preprod","Viagem e hospedagem da equipe de produção","Logística",0,"Evento fora de São Paulo","Equipe para execução: Viagem e hospedagem"],["Todos",-15,"producao","Produção gráfica e impressão das peças aprovadas","Produção",1,"Sempre","Brindes e produção gráfica"],["Todos",-15,"producao","Escala da equipe: produtores, recepcionistas, carregadores, limpeza e segurança","Produção",1,"Sempre","Operação e serviços"],["Todos",-12,"producao","Uniformes da equipe","Produção",0,"Quando há recepcionistas ou promotores","Operação e serviços: Uniformes"],["Todos",-10,"producao","Roteiro do dia (run of show) com horários, responsáveis e contatos","Atendimento",1,"Sempre","Fluxo do HUB"],["Todos",-10,"producao","Plano de contingência: chuva, falta de energia, atraso de fornecedor, ausência de equipe","Produção",1,"Sempre","Riscos & Decisões"],["Todos",-7,"producao","Rádios comunicadores e lista de contatos de emergência","Produção",1,"Sempre","Operação e serviços: Rádios comunicadores"],["Todos",-5,"producao","Reunião de alinhamento final com o cliente (go/no-go)","Atendimento",1,"Sempre","Fluxo do HUB"],["Todos",-5,"producao","Alinhamento com fornecedores: horários de carga, acessos e credenciais","Produção",1,"Sempre","Fluxo do HUB"],["Todos",-2,"producao","Acompanhar a montagem com checklist por fornecedor","Produção",1,"Sempre","Equipe para execução: Produtor de montagem"],["Todos",-1,"producao","Vistoria final do espaço com o cliente","Atendimento",1,"Sempre","Fluxo do HUB"],["Todos",0,"execucao","Operar o evento pelo roteiro e registrar ocorrências no HUB","Produção",1,"Sempre","Fluxo do HUB"],["Todos",0,"execucao","Fotografia e captação para o pós-evento","Conteúdo",0,"Quando contratado","Conteúdo audiovisual: Fotografia"],["Todos",1,"execucao","Desmontagem e devolução de equipamentos e mobiliário locados","Produção",1,"Sempre","Operação e serviços"],["Todos",5,"pos","Entregar fotos e vídeo highlight ao cliente","Conteúdo",0,"Quando contratado","Conteúdo audiovisual: Edição do vídeo highlight"],["Todos",5,"pos","Faturamento final ao cliente (NF e ND)","Financeiro",1,"Sempre","Totais NF/ND da planilha"],["Todos",7,"pos","Pesquisa de satisfação do cliente (NPS) e pedido de depoimento","Atendimento",1,"Sempre","Fluxo do HUB"],["Todos",10,"pos","Conferir notas e pagar fornecedores nos vencimentos","Financeiro",1,"Sempre","Custos com fornecedores: Contas a pagar"],["Todos",10,"pos","Reunião de lições aprendidas com a equipe","Atendimento",1,"Sempre","Fluxo do HUB"],["Todos",10,"pos","Avaliar os fornecedores na Base de dados","Produção",1,"Sempre","Base de dados"],["Todos",20,"pos","Orçado × realizado e margem final do job","Financeiro",1,"Sempre","Planilha × custos com fornecedores"],["Todos",30,"pos","Arquivar documentos e encerrar o job","Atendimento",1,"Sempre","Fluxo do HUB"],["Convenção",-85,"briefing","Definir pauta, palestrantes internos e formato da plenária com o cliente","Atendimento",1,"Sempre","Tipo Convenção (calculadora)"],["Convenção",-60,"preprod","Plataforma de inscrição: hotsite, formulário e trilha de e-mail/WhatsApp","Produção",0,"Quando há inscrição de participantes","Credenciamento: Plataforma de inscrição"],["Convenção",-45,"preprod","Projeto de palco, fechamento e house mix","Produção",1,"Quando há palco","Cenografia: Palco e Fechamento de palco"],["Convenção",-40,"preprod","Contratar mestre de cerimônias, atração ou palestrante convidado (rider técnico)","Produção",0,"Quando há atrações","Atrações"],["Convenção",-35,"preprod","Roteiro de palco e entradas (diretor artístico)","Conteúdo",1,"Quando há palco","Equipe para execução: Diretor artístico e Roteirista"],["Convenção",-35,"preprod","Vídeo de abertura: roteiro e storyboard para aprovação","Conteúdo",0,"Quando contratado","Conteúdo audiovisual: Vídeo de abertura"],["Convenção",-30,"preprod","Mapa técnico: LED, som, luz, teleprompter e ponto eletrônico","Técnica (AV/LED)",1,"Sempre","Técnica e equipamentos"],["Convenção",-30,"preprod","Alvarás, AVCB e taxas","Jurídico",0,"Pavilhão ou área externa","Serviços obrigatórios: Alvarás, AVCB e taxas"],["Convenção",-25,"preprod","Tradução simultânea ou transmissão ao vivo","Técnica (AV/LED)",0,"Quando contratado","Conteúdo audiovisual"],["Convenção",-15,"producao","ECAD","Produção",0,"Quando há música, DJ ou show","Serviços obrigatórios: ECAD"],["Convenção",-15,"producao","Vinhetas para LED aprovadas","Conteúdo",0,"Quando contratado","Conteúdo audiovisual: Vinhetas para LED"],["Convenção",-15,"producao","Transfer de convidados: rotas, horários e lista","Logística",0,"Quando há transfer","Logística de convidados"],["Convenção",-10,"producao","Brigadistas e ambulância UTI","Produção",1,"A partir de 150 a 200 pessoas ou área externa","Operação e serviços: Brigadistas, Ambulância"],["Convenção",-10,"producao","Número final de participantes e cardápio confirmados com o buffet","Produção",1,"Quando há A&B","Alimentos e bebidas"],["Convenção",-7,"producao","Receber as apresentações dos palestrantes","Conteúdo",1,"Quando há palestrantes","Conteúdo audiovisual: Design de apresentações"],["Convenção",-7,"producao","Lista final de participantes e impressão de credenciais e cordões","Produção",1,"Sempre","Credenciamento: Credenciais impressas"],["Convenção",-3,"producao","Apresentações finalizadas no formato do LED","Conteúdo",1,"Quando há palestrantes","Conteúdo audiovisual: Design de apresentações"],["Convenção",-1,"producao","Ensaio geral técnico com palestrantes e mestre de cerimônias","Técnica (AV/LED)",1,"Quando há palco","Equipe para execução: Diretor técnico"],["Lançamento",-85,"briefing","Termo de confidencialidade sobre o produto (NDA) com equipe e fornecedores","Jurídico",1,"Quando o produto é sigiloso","Tipo Lançamento (calculadora)"],["Lançamento",-55,"preprod","Lista de convidados, imprensa e influenciadores, e envio dos convites","Atendimento",1,"Sempre","Credenciamento e ativações"],["Lançamento",-45,"preprod","Conceito e projeto das ambientações cenográficas e do momento da revelação","Criação",1,"Sempre","Cenografia: Ambientações cenográficas"],["Lançamento",-40,"preprod","Definir ativações interativas (totem, game, foto com IA, app)","Produção",0,"Quando há ativações","Credenciamento e ativações: Ativações interativas"],["Lançamento",-35,"preprod","Brindes e kits: escolha, aprovação e compra","Produção",0,"Quando há brindes","Brindes e produção gráfica"],["Lançamento",-35,"preprod","Vídeo da revelação: roteiro e aprovação","Conteúdo",0,"Quando contratado","Conteúdo audiovisual: Vídeo de abertura"],["Lançamento",-14,"producao","Confirmação de presença (RSVP) e lista final","Atendimento",1,"Sempre","Credenciamento e ativações"],["Lançamento",-10,"producao","Embalagem e montagem dos kits (manuseio de brindes)","Produção",0,"Quando há brindes","Brindes: Embalagem e Manuseio de brindes"],["Lançamento",-1,"producao","Ensaio da revelação com luz, som, vídeo e efeitos","Técnica (AV/LED)",1,"Sempre","Técnica e equipamentos"],["Lançamento",3,"pos","Relatório de imprensa e redes sociais (alcance, publicações)","Conteúdo",0,"Quando há imprensa ou influenciadores","Tipo Lançamento (calculadora)"],["Relacionamento",-50,"preprod","Convite e lista de convidados com o cliente","Atendimento",1,"Sempre","Tipo Jantar e evento de relacionamento (calculadora)"],["Relacionamento",-40,"preprod","Degustação e definição do cardápio e das bebidas","Produção",1,"Sempre","Alimentos e bebidas"],["Relacionamento",-35,"preprod","Decoração, mobiliário, lounges e paisagismo","Produção",1,"Sempre","Cenografia: Lounges, mobiliário e decoração"],["Relacionamento",-30,"preprod","Atração musical, DJ ou mestre de cerimônias","Produção",0,"Quando contratado","Atrações"],["Relacionamento",-30,"preprod","Premiação: categorias, troféus e roteiro dos premiados","Atendimento",0,"Quando há premiação","Tipo Jantar e evento de relacionamento (calculadora)"],["Relacionamento",-14,"producao","Confirmação de presença (RSVP)","Atendimento",1,"Sempre","Credenciamento e ativações"],["Relacionamento",-7,"producao","Mapa de mesas e lugares marcados","Atendimento",0,"Jantar com lugares marcados","Tipo Jantar e evento de relacionamento (calculadora)"],["Relacionamento",-7,"producao","Valet, estacionamento ou transfer de convidados","Logística",0,"Quando necessário","Logística de convidados"],["Feira e estande",-120,"briefing","Compra ou reserva da área do estande com a promotora","Comercial",1,"Quando a agência compra a área","Espaço: Área do estande no pavilhão"],["Feira e estande",-100,"briefing","Baixar o manual do expositor e registrar os prazos da organizadora no HUB","Produção",1,"Sempre","Serviços obrigatórios (planilha Haus Decor)"],["Feira e estande",-50,"preprod","Aprovação do projeto do estande pela organizadora","Produção",1,"Sempre","Serviços obrigatórios (planilha Haus Decor)"],["Feira e estande",-40,"preprod","Contratar KVA, pontos aéreos, ponto hidráulico e internet com a organizadora","Produção",1,"Sempre","Serviços obrigatórios: KVA, Pontos aéreos, Hidráulica, Internet"],["Feira e estande",-35,"preprod","Brindes: verba, escolha, aprovação e compra","Produção",0,"Quando há brindes","Produção: Brinde (planilha Haus Decor)"],["Feira e estande",-30,"preprod","Ativações do estande e seus fornecedores","Produção",0,"Quando há ativações","Ativações (planilha Haus Decor)"],["Feira e estande",-25,"preprod","Documentação legal: ART de montagem, estabilidade, inflamabilidade e elementos aéreos","Produção",1,"Sempre","Cenografia: Documentação legal (planilha Haus Decor)"],["Feira e estande",-20,"producao","Plataformas elevatórias para montagem e desmontagem","Produção",0,"Estandes com testeira ou grid","Operação: Locação de plataforma elevatória"],["Feira e estande",-15,"producao","Credenciais de staff e montagem com a organizadora","Produção",1,"Sempre","Serviços obrigatórios: Credenciais Staffs"],["Feira e estande",-15,"producao","Coletores de dados e formulário de captação de leads (com aviso de LGPD)","Produção",0,"Quando o cliente capta leads","Serviços obrigatórios: Coletores de dados"],["Feira e estande",-12,"producao","Extintores conforme a norma da organizadora","Produção",1,"Sempre","Serviços obrigatórios: Extintores"],["Feira e estande",-10,"producao","Logística e armazenagem de brindes e materiais no pavilhão","Logística",1,"Sempre","Operação: Logística"],["Feira e estande",-10,"producao","Segurança patrimonial noturna na montagem, feira e desmontagem","Produção",1,"Sempre","Operação: Segurança"],["Feira e estande",-7,"producao","Buffet do estande e alimentação do staff do cliente","Produção",0,"Quando há A&B","A&B (planilha Haus Decor)"],["Feira e estande",-5,"producao","Avaliar dia extra de montagem, depósito, taxa de limpeza e TFE","Produção",0,"Quando a organizadora cobra à parte","Serviços obrigatórios (planilha Haus Decor)"],["Feira e estande",0,"execucao","Repor brindes e enviar a lista de leads do dia ao cliente","Produção",0,"Quando há brindes ou captação de leads","Operação: Manuseio de brindes"],["Feira e estande",3,"pos","Relatório de leads, visitação e brindes entregues","Atendimento",0,"Quando há captação de leads","Serviços obrigatórios: Coletores de dados"],["Ativação de marca",-60,"briefing","Autorização do local (shopping, autódromo, sede ou via pública)","Produção",1,"Sempre","Tipo Ativação de marca (calculadora)"],["Ativação de marca",-45,"preprod","Alvará da prefeitura e, para alimentos, vigilância sanitária","Jurídico",0,"Via pública ou distribuição de alimentos","Serviços obrigatórios: Alvarás, AVCB e taxas"],["Ativação de marca",-35,"preprod","Estrutura cenográfica da ação e mobiliário","Produção",1,"Sempre","Cenografia: Estrutura cenográfica"],["Ativação de marca",-25,"preprod","Energia: gerador ou ponto de energia contratado","Técnica (AV/LED)",0,"Área externa ou sem energia disponível","Técnica: Gerador de energia"],["Ativação de marca",-10,"producao","Captação de dados dos participantes com aviso de LGPD","Produção",0,"Quando a ação capta contatos","Credenciamento e ativações"],["Ativação de marca",-3,"producao","Treinamento de promotores: abordagem, mensagem da marca e metas","Produção",1,"Sempre","Operação: Recepcionistas e promotores"],["Ativação de marca",5,"pos","Relatório de resultados: abordagens, contatos, brindes e fotos","Atendimento",1,"Sempre","Tipo Ativação de marca (calculadora)"],["Exposição",-60,"preprod","Seguro das peças e equipamentos expostos durante todo o período","Produção",1,"Sempre","Serviços obrigatórios: Seguro do evento"],["Exposição",-40,"preprod","Plano de manutenção da cenografia e dos equipamentos (LED, TVs)","Produção",1,"Sempre","Cenografia: Manutenção da cenografia"],["Exposição",-10,"producao","Escala de monitores e limpeza para todo o período aberto","Produção",1,"Sempre","Operação e serviços"],["Exposição",7,"execucao","Relatório semanal de visitação, ocorrências e manutenção","Atendimento",1,"Sempre","Tipo Exposição e instalação (calculadora)"]];
let MODELOS=null; // {rows, importadoEm, por, arquivo} em config/modelos
async function lerModelos(){if(!DB)return;try{const d=await DB.collection('config').doc('modelos').get();MODELOS=d.exists?d.data():null}catch(e){}}
const modelosAtuais=()=>(MODELOS&&MODELOS.rows&&MODELOS.rows.length)?MODELOS.rows:MODELO_PADRAO;
const tiposEvento=()=>[...new Set(modelosAtuais().map(r=>r[0]).filter(t=>t&&t!=='Todos'))];
const prazoModelo=(data,d)=>{const x=somaDias(data,d);return x&&x<isoHoje()?isoHoje():x}; // prazo que já passou vira hoje
function somaDias(iso,d){if(!iso)return '';const [y,m,dd]=iso.split('-').map(Number);const x=new Date(Date.UTC(y,m-1,dd+Number(d||0)));return x.toISOString().slice(0,10)}
const chaveModelo=r=>norm(r[0]+'|'+r[3]);
const FASES_PROPOSTA=['briefing','proposta'];
function faltamDoModelo(ev,fases){if(!ev||!ev.tipoEvento)return [];const tem=new Set(list('tarefas',ev.id).map(t=>t.modeloKey).filter(Boolean));
  return modelosAtuais().filter(r=>(r[0]==='Todos'||r[0]===ev.tipoEvento)&&(!fases||fases.includes(r[2]))&&!tem.has(chaveModelo(r)))}
async function aplicarModelo(ev,fases){const rows=faltamDoModelo(ev,fases);if(!rows.length)return 0;
  const nova=r=>{const cond=r[6]&&norm(r[6])!=='sempre';
    return {eventoId:ev.id,titulo:r[3],fase:r[2],area:AREAS.includes(r[4])?r[4]:'',status:'A fazer',prioridade:r[5]?'Média':'Baixa',prazo:prazoModelo(ev.data,r[1]),prazoAuto:prazoModelo(ev.data,r[1]),prazoD:Number(r[1])||0,
      obrigatoria:!!r[5],modeloKey:chaveModelo(r),modeloTipo:r[0],notas:`${cond?`Aplica-se: ${r[6]}. Se não se aplicar a este job, exclua a tarefa.\n`:''}Modelo ${r[0]==='Todos'?'geral':r[0]} · D${Number(r[1])>=0?'+':''}${r[1]}${r[7]?` · origem: ${r[7]}`:''}`}};
  for(let i=0;i<rows.length;i+=8)await Promise.all(rows.slice(i,i+8).map(r=>save('tarefas',nova(r))));
  log(ev.id,`Modelo de tarefas "${ev.tipoEvento}" aplicado${fases?' (fases de briefing e proposta)':''}: ${rows.length} tarefa(s)`);return rows.length}
async function realinharPrazos(ev,dataAntiga){if(!ev.data||ev.data===dataAntiga)return 0;let n=0;
  const alvo=list('tarefas',ev.id).filter(t=>t.modeloKey&&t.prazoD!=null&&t.status!=='Concluída'&&(!t.prazo||t.prazo===t.prazoAuto||t.prazo===somaDias(dataAntiga,t.prazoD)));
  for(let i=0;i<alvo.length;i+=8)await Promise.all(alvo.slice(i,i+8).map(t=>{n++;const pz=prazoModelo(ev.data,t.prazoD);return save('tarefas',{...t,prazo:pz,prazoAuto:pz})}));
  if(n)log(ev.id,`Prazos de ${n} tarefa(s) do modelo recalculados para a nova data do evento`);return n}
async function depoisDeSalvarEvento(o,antes){if(!o)return;
  const emProp=stEv(o)==='Em proposta'||stEv(o)==='Perdido',virou=antes&&['Em proposta','Perdido'].includes(stEv(antes))&&!emProp;
  if(o.tipoEvento&&(!antes||antes.tipoEvento!==o.tipoEvento||virou)){const n=await aplicarModelo(o,emProp?FASES_PROPOSTA:null);if(n)toast(`${n} tarefas do modelo "${o.tipoEvento}" criadas${emProp?' (briefing e proposta; o restante entra quando o job for ganho)':''}${o.data?' com prazos calculados':'. Informe a data do evento para calcular os prazos'}.`)}
  if(antes&&o.data!==antes.data){const n=await realinharPrazos(o,antes.data);if(n)toast(`Prazos de ${n} tarefa(s) do modelo acompanharam a nova data.`)}}
/* Importar a planilha de modelos (exportada do Sheets em .xlsx ou .csv) */
function lerPlanilhaModelos(rows){
  const h=rows.findIndex(r=>r&&r.some(c=>norm(String(c||''))==='tarefa')&&r.some(c=>norm(String(c||'')).startsWith('tipo')));
  if(h<0)return {erro:'Não encontrei o cabeçalho com as colunas "Tipo de evento" e "Tarefa".'};
  const H=rows[h].map(c=>norm(String(c||'')));const col=n=>H.findIndex(x=>x.startsWith(n));
  const c={tipo:col('tipo'),prazo:col('prazo'),fase:col('fase'),tarefa:col('tarefa'),area:col('area'),obr:col('obrigat'),quando:col('quando'),orig:col('de onde')};
  if(c.tarefa<0||c.tipo<0||c.prazo<0)return {erro:'Faltam colunas: a planilha precisa de "Tipo de evento", "Prazo" e "Tarefa".'};
  const faseId=v=>{const n=norm(String(v||''));const f=FASES.find(f=>norm(f.nome)===n||f.id===n);return f?f.id:'preprod'};
  const prazo=v=>{if(typeof v==='number')return Math.round(v);const m=String(v||'').replace(/\s/g,'').match(/^D?([+-]?\d+)$/i);return m?Number(m[1]):(String(v||'').trim().toUpperCase()==='D0'?0:null)};
  const sim=v=>v===true||/^(true|verdadeiro|sim|s|x|1)$/i.test(String(v||'').trim());
  const out=[],avisos=[];
  rows.slice(h+1).forEach((r,i)=>{if(!r)return;const t=String(r[c.tarefa]??'').trim();if(!t)return;const tipo=String(r[c.tipo]??'').trim()||'Todos';const pz=prazo(r[c.prazo]);
    if(pz===null)avisos.push(`Linha ${h+i+2}: prazo "${r[c.prazo]}" não reconhecido; usei D-30.`);
    out.push([tipo,pz===null?-30:pz,faseId(c.fase>=0?r[c.fase]:''),t,c.area>=0?String(r[c.area]??'').trim():'',c.obr>=0&&sim(r[c.obr])?1:0,c.quando>=0?String(r[c.quando]??'').trim():'',c.orig>=0?String(r[c.orig]??'').trim():''])});
  if(!out.length)return {erro:'Nenhuma tarefa encontrada abaixo do cabeçalho.'};
  return {rows:out,avisos}}
let MODIMP=null;
function resumoModelos(rows){const cont={};rows.forEach(r=>{cont[r[0]]=(cont[r[0]]||0)+1});const g=cont['Todos']||0;
  return Object.keys(cont).filter(k=>k!=='Todos').map(k=>`<tr><td>${esc(k)}</td><td class="r num">${cont[k]+g}</td></tr>`).join('')+`<tr><td class="muted">Tarefas gerais (entram em todos)</td><td class="r num">${g}</td></tr>`}
function modalModelos(){const m=MODELOS&&MODELOS.rows&&MODELOS.rows.length?MODELOS:null;
  bkModal(`<h2>Modelos de tarefas por tipo de evento</h2>
  <p class="small muted">Ao escolher o tipo de evento no job, o HUB cria as tarefas do tipo e as gerais, com prazos contados a partir da data do evento.</p>
  <p class="small"><b>Em uso:</b> ${m?`planilha importada em ${new Date(m.importadoEm).toLocaleString('pt-BR',{dateStyle:'short',timeStyle:'short'})}${m.arquivo?` (${esc(m.arquivo)})`:''}`:'modelo padrão (primeira versão da planilha)'} · ${modelosAtuais().length} linhas</p>
  <table><thead><tr><th>Tipo de evento</th><th class="r">Tarefas no job</th></tr></thead><tbody>${resumoModelos(modelosAtuais())}</tbody></table>
  <div id="modImpOut"></div>
  <div class="row" style="margin-top:10px"><label class="btn" for="modIn">⬆ Importar planilha revisada (.xlsx ou .csv)</label><input id="modIn" type="file" accept=".xlsx,.xls,.csv" style="display:none">
  ${m?'<button class="btn ghost" data-act="modelosPadrao">Voltar ao modelo padrão</button>':''}<span class="spacer"></span><button class="btn" data-act="fechar">Fechar</button></div>
  <p class="small muted" style="margin:6px 0 0">Para atualizar: na planilha "Modelos de job por tipo de evento", baixe como .xlsx e importe aqui. Jobs já criados mantêm as tarefas que têm; use "Aplicar modelo" na aba Tarefas para trazer só as que faltam.</p>`)}
document.addEventListener('change',async e=>{if(e.target.id!=='modIn'||!souRafael())return;const f=e.target.files[0];if(!f)return;const out=$('#modImpOut');
  try{const wb=await lerArquivoPlanilha(f);let r=null;
    for(const n of wb.SheetNames){const x=lerPlanilhaModelos(XLSX.utils.sheet_to_json(wb.Sheets[n],{header:1,raw:true,blankrows:false}));if(x.rows){r=x;break}r=r||x}
    if(!r||r.erro){out.innerHTML=`<p class="banner">${esc(r?.erro||'Não consegui ler a planilha.')}</p>`;return}
    MODIMP={rows:r.rows,arquivo:f.name};
    out.innerHTML=`<div class="card" style="margin-top:10px"><b>Prévia da importação: ${r.rows.length} linhas</b><table><tbody>${resumoModelos(r.rows)}</tbody></table>${r.avisos.length?`<p class="small" style="color:var(--warn)">${r.avisos.slice(0,5).map(esc).join('<br>')}</p>`:''}<div class="row"><span class="spacer"></span><button class="btn pri" data-act="modelosSalvar">Usar esta planilha</button></div></div>`}
  catch(err){out.innerHTML='<p class="banner">Não consegui abrir o arquivo. Use o .xlsx baixado da planilha.</p>'}});
async function salvarModelos(rows,arquivo){const novo=rows?{rows,importadoEm:Date.now(),por:ME||'',arquivo:arquivo||''}:{rows:[],importadoEm:Date.now(),por:ME||'',arquivo:''};
  if(DB){try{await DB.collection('config').doc('modelos').set(novo)}catch(e){toast('Não foi possível salvar. Só o dono do HUB pode alterar os modelos.');return}}
  MODELOS=novo;toast(rows?`Modelos atualizados: ${rows.length} linhas.`:'Voltou ao modelo padrão.');modalModelos();render()}

/* ============ ACESSO DE PARCEIROS (externos) ============ */
const TABS_EXT=['briefing','tarefas','registros'];
const ACOES_BLOQ_EXT=['abrirBase','abrirLixeira','fazerBackup','baixarBackup','editEvento','editProposta','copiarStatus','novoEvento','novoOrc','editOrc','restaurarLote','restaurarItem','purgarLote','purgarOk','planNova','planAbrir','acessos','salvarAcessos','modelos','modelosSalvar','modelosPadrao','aplicarModelo','npsEnviar','npsMarcar','npsNova','npsEditar','npsPainel','npsConfig','npsConfigSalvar','npsImportar','npsImportarOk','goCom','novaOpp','editOpp','oppGanha','oppPerdida','oppAbrirJob','migrarOpps','comView','verOpp','oppConcluir','oppAtv','oppProx','comPer','comCfg','comCfgSalvar','comCfgPadrao','colarLead','colarLeadIA','importarLeads','importarLeadsOk','migrarCarteiras','moverCarteira','novaOppPara','verCarteira'];
let PAPEIS={restritosIds:[],papeis:{}};
async function lerPapeis(){if(!DB)return;try{const d=await DB.collection('config').doc('papeis').get();const n=d.exists?{restritosIds:[],...d.data()}:{restritosIds:[]};const mud=JSON.stringify(n)!==JSON.stringify(PAPEIS);PAPEIS=n;return mud}catch(e){return false}}
/* A restrição vale pela identidade (id) de cada pessoa que já abriu o HUB. */
function restrito(){if(SIM)return SIM.papel==='parceiro';return MODE==='db'&&!souRafael()&&!!ME&&(PAPEIS.restritosIds||[]).includes(ME)}
/* quem está com o HUB aberto agora (inclui convidados externos) */
let PRES=new Map();const ONLINE_MS=3*60e3;
function quemOnline(){const t=Date.now();return [...PRES.values()].filter(p=>p.id&&t-(p.visto||0)<ONLINE_MS).map(p=>({id:p.id,visto:p.visto,nome:p.id===ME?((SIM?(S.vinculos.get(ME)||{}).nome:meuNome())||'Você'):((S.vinculos.get(p.id)||{}).nome||'Sem nome')})).sort((a,b)=>(b.id===ME)-(a.id===ME)||a.nome.localeCompare(b.nome,'pt-BR'))}
function desenharOnline(){const el=document.getElementById('online');if(!el)return;if(MODE!=='db'||restrito()){el.hidden=true;return}const on=quemOnline();if(!on.length){el.hidden=true;return}el.hidden=false;
  const mx=7,vis=on.slice(0,mx);el.setAttribute('role','button');el.setAttribute('tabindex','0');el.dataset.act='verOnline';el.title='Online agora: '+on.map(o=>o.nome).join(', ');
  el.innerHTML=`<span class="lbl">Online agora · ${on.length}</span>${vis.map(o=>`<span class="av ${o.id===ME?'eu':''} ${o.nome==='Sem nome'?'sn':''}" title="${esc(o.nome)}${o.id===ME?' (você)':''}">${esc(o.nome==='Sem nome'?'?':iniciais(o.nome))}</span>`).join('')}${on.length>mx?`<span class="small muted">+${on.length-mx}</span>`:''}`}
function modalOnline(){const on=quemOnline();bkModal(`<div class="row"><h2 style="margin:0">Online agora</h2><span class="spacer"></span><button class="btn ghost" data-act="fechar">✕</button></div><p class="small muted">Quem está com o HUB aberto (atividade nos últimos 3 minutos), inclusive convidados externos.</p>
  <table><tbody>${on.map(o=>{const m=Math.max(0,Math.round((Date.now()-(o.visto||0))/60e3));return `<tr><td style="width:40px"><span class="av" style="width:28px;height:28px;border-radius:50%;background:${o.nome==='Sem nome'?'var(--muted)':'var(--accent)'};color:#fff;font-size:11px;font-weight:700;display:inline-flex;align-items:center;justify-content:center">${esc(o.nome==='Sem nome'?'?':iniciais(o.nome))}</span></td><td><b>${esc(o.nome)}</b>${o.id===ME?' <span class="small muted">(você)</span>':''}${o.nome==='Sem nome'?'<div class="small muted">Ainda não se identificou. Ao recarregar o HUB, a pessoa informa o nome.</div>':''}</td><td class="small muted">${m?'ativo há '+m+' min':'agora'}</td></tr>`}).join('')}</tbody></table>`)}
function iniciarPresenca(){if(!DB)return;DB.collection('presenca').onSnapshot(sn=>{PRES=new Map(sn.docs.filter(d=>d.exists).map(d=>[d.id,{...d.data(),id:d.id}]));desenharOnline()},()=>{});
  setInterval(()=>{if(!document.hidden)marcarPresenca()},60000);setInterval(desenharOnline,30000);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)marcarPresenca()})}
async function marcarPresenca(){if(!DB||!ME||(READONLY&&!SIM))return;try{await DB.collection('presenca').doc(ME).set({id:ME,visto:Date.now(),email:MYEMAIL||null,dono:!!ISOWNER})}catch(e){}}
setInterval(async()=>{if(MODE==='db'&&await lerPapeis())render()},60000);
document.addEventListener('visibilitychange',async()=>{if(!document.hidden&&MODE==='db'&&await lerPapeis())render()});
const acsBtn=()=>`<button class="btn" data-act="acessos" title="Quem tem acesso de parceiro">👥 Acessos</button>`;
async function modalAcessos(){
  bkModal(`<h2>Acessos e papéis</h2><p class="muted">Carregando quem já acessou o HUB…</p>`);
  let pres=[];try{const sn=await DB.collection('presenca').get();pres=(sn.docs||[]).map(d=>({...d.data(),id:d.id}))}catch(e){}
  const ids=[...new Set([...pres.map(x=>x.id),...[...S.vinculos.values()].map(v=>v.id),...(PAPEIS.restritosIds||[])])].filter(Boolean);
  let perfisLogin=[];try{perfisLogin=await lerPerfisEquipe()}catch(e){}
  const PF=new Map(perfisLogin.map(p=>[p.legacy_id,p]));perfisLogin.forEach(p=>{if(!ids.includes(p.legacy_id))ids.push(p.legacy_id)});
  let prof={};try{if(USER&&USER.profiles)prof=await USER.profiles(ids)}catch(e){}
  const linhas=ids.map(id=>{const p=prof[id]||{},v=S.vinculos.get(id),pr=pres.find(x=>x.id===id)||{};const dono=pr.dono||id===ME&&ISOWNER;
    const pp=(PAPEIS.restritosIds||[]).includes(id)?'parceiro':(PAPEIS.papeis||{})[id]||'completo';const conta=p.name||pr.email||'';const ua=[...S.atividade.values()].filter(a=>a.autor===id).sort((a,b)=>(b.ts||0)-(a.ts||0))[0];const uev=ua&&S.eventos.get(ua.eventoId);
    const pista=ua?`${ua.texto||''}${uev?' · '+(uev.nome||''):''}`:'';const pf=PF.get(id);return {id,pista,nome:v?.nome||conta||pf?.nome||'Pessoa sem nome visível',conta:conta||pf?.nome||'',vinc:v?.nome||'',guest:!!p.guest,email:p.email||pr.email||pf?.email||'',visto:pr.visto||0,dono,pp,on:pp!=='completo',login:!!pf,congelado:pf?.ativo===false}}).sort((a,b)=>(!!a.vinc-!!b.vinc)||(a.vinc?a.nome.localeCompare(b.nome,'pt-BR',{sensitivity:'base'}):(b.visto||0)-(a.visto||0)));
  const semNome=linhas.filter(l=>!l.vinc&&!l.dono).length;
  bkModal(`<div class="row"><h2 style="flex:1">Acessos e papéis</h2><button class="btn sm" data-act="equipeConf">Conferência da equipe (login ↔ nome)</button></div>
  <p class="small muted">Escolha o papel de cada pessoa. <b>Completo</b>: tudo. <b>Comercial</b>: só a própria carteira do funil e os jobs que vieram dela. <b>Operação</b>: só eventos (não vê o funil). <b>Parceiro</b> (externo de planejamento e briefing): só <b>Briefing / RFP</b>, <b>Tarefas</b> e <b>Comunicação & Docs</b>, sem valores, CPF ou fornecedores.</p>
  ${semNome?`<p class="banner" style="margin:0 0 8px">${semNome} pessoa(s) abriram o HUB mas ainda não têm nome vinculado. Elas estão no topo da lista, destacadas, da mais recente para a mais antiga. Para descobrir quem é, veja o "Último registro" de cada conta ou peça para a pessoa recarregar o HUB: agora ela mesma informa o nome no primeiro acesso.</p>`:''}
  ${linhas.length?`<div style="max-height:58vh;overflow:auto;border:1px solid var(--line);border-radius:var(--r)"><table><thead><tr><th style="width:140px">Papel</th><th>Nome no HUB</th><th>Conta</th><th>Último acesso</th><th>Acesso</th></tr></thead><tbody>
  ${datalists(['equipe'])}${linhas.map(l=>`<tr ${!l.vinc&&!l.dono?'style="background:color-mix(in srgb,var(--warn) 12%,transparent)"':''}><td>${l.dono?'<span class="small muted">Administrador</span>':`<select data-acsid="${esc(l.id)}" aria-label="Papel de ${esc(l.nome)}">${[['completo','Completo'],['comercial','Comercial'],['operacao','Operação'],['parceiro','Parceiro']].map(([k,n])=>`<option value="${k}" ${l.pp===k?'selected':''}>${n}</option>`).join('')}</select>`}</td><td><input data-acsnome="${esc(l.id)}" data-orig="${esc(l.vinc)}" value="${esc(l.vinc)}" list="dl_equipe" placeholder="${l.vinc?'':'Sem nome: digite aqui'}" style="min-width:170px" aria-label="Nome no HUB de ${esc(l.nome)}">${!l.vinc&&!l.dono?' <span class="pill warn">sem nome</span>':''}${l.id===ME?' <span class="small muted">(você)</span>':''}</td><td class="small">${esc(l.conta||'—')}${l.guest?' <span class="pill">convidado externo</span>':''}${l.email?`<div class="muted">${esc(l.email)}</div>`:''}${l.pista?`<div class="muted" title="Última ação registrada desta conta">Último registro: ${esc(l.pista.slice(0,90))}</div>`:!l.vinc&&!l.dono?'<div class="muted">Nenhuma ação registrada ainda</div>':''}</td><td class="small">${l.visto?new Date(l.visto).toLocaleString('pt-BR',{dateStyle:'short',timeStyle:'short'}):'—'}</td><td class="small nowrap">${celAcesso(l)}</td></tr>`).join('')}
  </tbody></table></div>`:'<div class="empty">Ninguém registrado ainda.</div>'}
  <div class="card" style="margin:10px 0"><h3 style="margin:0 0 4px">Cadastrar pessoa da equipe</h3><p class="small muted" style="margin:0 0 8px">Para quem ainda não está na equipe de nenhum job, como um vendedor novo. No primeiro acesso, a pessoa escolhe este nome para vincular a conta.</p>
   <div class="row" style="flex-wrap:wrap;gap:8px"><input id="novaPessoaNome" placeholder="Nome (como vai aparecer no HUB)" style="flex:1;min-width:200px"><input id="novaPessoaEmail" type="email" placeholder="E-mail (opcional)" style="flex:1;min-width:180px"><button class="btn" data-act="addPessoaEquipe">Adicionar</button></div>
   ${nomesEquipe().length?`<p class="small muted" style="margin:8px 0 0">Na equipe: ${nomesEquipe().map(esc).join(', ')}</p>`:''}</div>
  <p class="small muted" style="margin:8px 0 0"><b>Nome no HUB</b> é o nome da pessoa na equipe: é ele que aparece em tarefas, sino, carteira e metas. Para corrigir, digite o nome certo (ou escolha da lista) e salve. "Conta" é o nome cadastrado no login da pessoa.</p>
  <p class="small muted" style="margin:8px 0 0">A lista mostra <b>todas as pessoas que já abriram o HUB</b>. Quem ainda não abriu aparece aqui depois do primeiro acesso. A mudança vale em até 1 minuto, ou na hora em que a pessoa recarregar a página.</p>
  <p class="small muted" style="margin:4px 0 0">Isso esconde as áreas na tela. Para proteção total de CPF, BV e valores, o ideal é que só a equipe interna tenha acesso ao HUB.</p>
  <div class="row" style="margin-top:10px"><span class="spacer"></span><button class="btn" data-act="fechar">Cancelar</button><button class="btn pri" data-act="salvarAcessos">Salvar</button></div><p class="small" id="acsMsg" style="margin:0;color:var(--crit)"></p>`,true)}
/* coluna "Acesso": congelar, reativar e excluir login (só administrador; nunca o próprio login) */
function celAcesso(l){
  if(l.id===ME)return '<span class="muted">Você</span>';
  if(!ISOWNER)return l.congelado?'<span class="pill crit">Congelado</span>':'';
  if(!l.login)return '<span class="muted" title="Esta conta não tem login no HUB novo">Sem login</span>';
  if(l.congelado)return `<span class="pill crit">Congelado</span><div class="row" style="gap:4px;margin-top:4px"><button class="btn sm" data-act="usrReativar" data-id="${esc(l.id)}" data-n="${esc(l.nome)}">Reativar</button><button class="btn sm ghost" style="color:var(--crit)" data-act="usrExcluir" data-id="${esc(l.id)}" data-n="${esc(l.nome)}">Excluir login</button></div>`;
  return `<button class="btn sm" data-act="usrCongelar" data-id="${esc(l.id)}" data-n="${esc(l.nome)}" title="Corta o acesso na hora. O histórico continua.">Congelar acesso</button>`;
}
function oppsDe(id){return list('oportunidades').filter(o=>o._dono===id&&!o._legado)}
/* confirmação de congelar/excluir, com transferência da carteira do Comercial quando houver */
function modalUsuario(acao,id,nome){
  const ops=oppsDe(id), destinos=vendedores().filter(v=>v.id!==id);
  const transf=ops.length?`<div class="card" style="margin:10px 0;background:var(--accent-soft)"><b>${nome} tem ${ops.length} oportunidade(s) no Comercial.</b>
    <p class="small muted" style="margin:4px 0 8px">Para não ficarem sem dono, escolha para quem transferir (as atividades de cada oportunidade vão junto).</p>
    <label class="small" for="usrDest">Transferir as oportunidades para</label><select id="usrDest">${destinos.map(v=>`<option value="${esc(v.id)}" ${v.id===ME?'selected':''}>${esc(v.nome)}${v.id===ME?' (você)':''}</option>`).join('')}${acao==='congelar'?'<option value="">Não transferir agora (ficam guardadas)</option>':''}</select></div>`:'';
  const txt=acao==='congelar'
    ?`<p><b>${esc(nome)}</b> perde o acesso na hora, em todos os aparelhos, inclusive se estiver com o HUB aberto.</p><p class="small muted">Tarefas, custos, registros, atividades e o nome nos jobs continuam como estão. Dá para reativar a qualquer momento.</p>`
    :`<p>O login de <b>${esc(nome)}</b> será <b>excluído de vez</b>. Para voltar, só com um convite novo.</p><p class="small muted">O histórico continua no HUB: tarefas, custos, registros, atividades e o nome nos jobs.</p>
      <label class="small" for="usrConf">Para confirmar, digite o nome: <b>${esc(nome)}</b></label><input id="usrConf" autocomplete="off" style="width:100%">`;
  bkModal(`<h2>${acao==='congelar'?'Congelar acesso':'Excluir login'}</h2>${txt}${transf}
    <div class="row" style="margin-top:12px"><span class="spacer"></span><button class="btn" data-act="acessos">Voltar</button><button class="btn ${acao==='congelar'?'pri':''}" style="${acao==='excluir'?'background:var(--crit);color:#fff;border-color:var(--crit)':''}" data-act="usrConfirmar" data-a="${acao}" data-id="${esc(id)}" data-n="${esc(nome)}">${acao==='congelar'?'Congelar acesso':'Excluir login'}</button></div><p class="small" id="usrMsg" style="margin:6px 0 0;color:var(--crit)"></p>`);
}
async function executarUsuario(acao,id,nome,el){
  const msg=t=>{const m=$('#usrMsg');if(m)m.textContent=t};
  if(acao==='excluir'&&norm($('#usrConf')?.value)!==norm(nome)){msg('Digite o nome exatamente como aparece para confirmar.');return}
  el.disabled=true;el.textContent='Aguarde…';
  try{
    const dest=$('#usrDest')?.value, ops=oppsDe(id);
    if(ops.length&&acao==='excluir'&&!dest)throw new Error('escolha para quem transferir as oportunidades antes de excluir o login');
    await chamarFuncao('usuario',{acao,legacy_id:id});
    if(ops.length&&dest){let k=0;for(const o of ops){if(await moverParaCarteira(o,dest))k++}if(k<ops.length)toast(`${acao==='congelar'?'Acesso congelado':'Login excluído'}, mas só ${k} de ${ops.length} oportunidade(s) foram transferidas. As outras continuam na carteira de ${nome}.`,9000)}
    toast(acao==='congelar'?`${nome}: acesso congelado.`:`${nome}: login excluído. O histórico continua no HUB.`,6000);
    await modalAcessos();
  }catch(e){msg('Não foi possível concluir: '+e.message);el.disabled=false;el.textContent=acao==='congelar'?'Congelar acesso':'Excluir login'}
}
async function salvarAcessos(){
  const sel=[...document.querySelectorAll('[data-acsid]')].filter(c=>c.dataset.acsid!==ME),ids=sel.filter(c=>c.value==='parceiro').map(c=>c.dataset.acsid),papeis={};
  sel.forEach(c=>{if(['comercial','operacao'].includes(c.value))papeis[c.dataset.acsid]=c.value});
  const mud=[...document.querySelectorAll('[data-acsnome]')].map(i=>({id:i.dataset.acsnome,de:i.dataset.orig,para:i.value.trim().replace(/\s+/g,' ')})).filter(x=>x.para!==x.de);
  const finais=new Map([...document.querySelectorAll('[data-acsnome]')].map(i=>[i.dataset.acsnome,norm(i.value.trim())]));
  S.vinculos.forEach((v,id)=>{if(!finais.has(id))finais.set(id,norm(v.nome))});
  for(const m of mud){if(!m.para)continue;const dup=[...finais].find(([id,n])=>id!==m.id&&n===norm(m.para));if(dup){$('#acsMsg').textContent=`O nome "${m.para}" já está vinculado a outra conta.`;return}}
  const novo={restritosIds:ids,papeis,alteradoEm:Date.now(),alteradoPor:ME||''};
  if(DB){try{await DB.collection('config').doc('papeis').set(novo)}catch(e){$('#acsMsg').textContent='Não foi possível salvar. Só o administrador do HUB pode alterar esta lista.';return}}
  for(const m of mud){if(!m.para){if(S.vinculos.get(m.id))await remove('vinculos',m.id);continue}
    if(!nomesEquipe().some(n=>norm(n)===norm(m.para)))await save('base',{tipo:'equipe',nome:m.para,area:'',email:''});
    await save('vinculos',{...(S.vinculos.get(m.id)||{}),id:m.id,nome:m.para});
    if(DB&&CARTEIRAS.has(m.id)){try{await DB.doc(`carteiras/${m.id}`).set({...CARTEIRAS.get(m.id),uid:m.id,nome:m.para,atualizadoEm:Date.now()})}catch(e){}}}
  PAPEIS=novo;fechar();if(mud.length)toast(`${mud.length} nome(s) atualizado(s).`,4000);else toast(`Papéis salvos: ${ids.length} parceiro(s), ${Object.values(papeis).filter(x=>x==='comercial').length} comercial, ${Object.values(papeis).filter(x=>x==='operacao').length} operação.`);render()}
function renderPortfolioExt(){
  const evs=list('eventos').filter(e=>!['Perdido','Concluído'].includes(stEv(e))).sort((a,b)=>(a.data||'9').localeCompare(b.data||'9'));
  return `<div class="row"><button class="btn ghost menu" data-act="menu">☰ Eventos${menuBadge()}</button><h1>Jobs</h1></div>
  <p class="muted" style="margin:0">Acesso de parceiro: você vê o Briefing / RFP, as Tarefas e a Comunicação & Docs de cada job.</p>
  ${evs.length?`<div class="grid g3">${evs.map(e=>{const T=list('tarefas',e.id),ab=T.filter(t=>t.status!=='Concluída').length,d=diasAte(e.data);
    return `<button class="card" style="text-align:left;cursor:pointer" data-act="abrir" data-id="${e.id}"><div class="small muted">Nº ${esc(e.proposta||'—')} · ${esc(e.cliente||'')}</div><h3 style="margin:4px 0">${esc(e.nome)}</h3>
    <div class="small">${e.data?`${fd(e.data)}${d!==null&&d>=0?` · D-${d}`:''}`:'Data a definir'} · ${esc((FASES[FI(e.fase)]||{}).nome||'')}</div><div class="small muted" style="margin-top:6px">${ab} tarefa(s) em aberto · ${esc(stEv(e))}</div></button>`}).join('')}</div>`:'<div class="empty">Nenhum job em andamento.</div>'}`}

/* ============ LIXEIRA E BACKUP ============ */
function souRafael(){return !SIM&&(MODE!=='db'||ISOWNER)}
function adminReal(){return MODE!=='db'||ISOWNER} // administrador do HUB (perfil marcado como admin no Supabase)
const lixVivos=()=>[...S.lixeira.values()].filter(x=>(x.expiraEm||0)>Date.now());
const lixBtn=()=>{const n=new Set(lixVivos().map(x=>x.lote||x.id)).size;return `<button class="btn" data-act="abrirLixeira" title="Itens excluídos nos últimos ${LIXO_DIAS} dias">🗑 Lixeira${n?` <span class="num" style="opacity:.7">(${n})</span>`:''}</button>`};
const bkBtn=()=>`<button class="btn" data-act="fazerBackup" title="Baixar um arquivo com todos os dados do HUB">⬇ Backup</button>`;
function entradasLote(k){return [...S.lixeira.values()].filter(x=>x.lote===k||x.id===k)}
function toastAcao(msg,rot,act,id){const t=$('#toast');t.innerHTML=`${esc(msg)} <button class="btn sm" style="margin-left:10px" data-act="${act}" data-id="${esc(id)}">${esc(rot)}</button>`;t.classList.add('on');clearTimeout(t._h);t._h=setTimeout(()=>t.classList.remove('on'),7000)}
const LIXTIPO={oppativ:'Atividade comercial',oportunidades:'Oportunidade (Comercial)',nps:'Resposta de NPS',eventos:'Job',tarefas:'Tarefa',registros:'Registro',pessoas:'Equipe/fornecedor do job',orcamento:'Custo de fornecedor',riscos:'Risco/decisão',atividade:'Histórico',versoes:'Versão da proposta',planilhas:'Planilha',base:'Base de dados',_plItem:'Item de planilha'};
async function restaurarEntradas(ents){
  if(READONLY||!ents.length)return;
  const evIds=new Set(ents.filter(x=>x.c==='eventos').map(x=>x.docId));
  const semJob=ents.find(x=>x.c!=='eventos'&&x.c!=='base'&&x.eventoId&&!S.eventos.has(x.eventoId)&&!evIds.has(x.eventoId));
  if(semJob){toast('O job deste item está na lixeira. Restaure o job primeiro.');return}
  let n=0;
  for(const x of [...ents].sort((a,b)=>(a.c==='eventos'?0:1)-(b.c==='eventos'?0:1))){
    if(x.c==='_plItem'){const pl=S.planilhas.get(x.plId);if(!pl){toast(`A planilha "${x.plNome}" não existe mais; restaure-a primeiro.`);continue}
      const it={...x.obj};delete it.eventoId;delete it.nome;if(!(pl.itens||[]).some(i=>i.id===it.id)){const its=[...(pl.itens||[])];its.splice(Math.min(x.pos??its.length,its.length),0,it);pl.itens=its;plMudou(pl,true)}}
    else{let o=x.obj;if(!o&&x.objFid){try{o=JSON.parse(await lerTexto(x.objFid))}catch(e){o=null}}if(!o){toast('Não foi possível ler a cópia guardada na lixeira.');return}S[x.c].set(o.id,o);if(DB){try{await DB.collection(x.c).doc(o.id).set(o)}catch(e){toast('Falha ao restaurar.');return}}}
    await remove('lixeira',x.id);n++}
  schedule();
  const ev=ents.find(x=>x.c==='eventos');if(ev)log(ev.docId,'Job restaurado da lixeira');else if(ents[0].eventoId&&n)log(ents[0].eventoId,`Restaurado da lixeira: ${ents[0].titulo}`);
  $('#toast').classList.remove('on');if(n)toast(n>1?`${n} itens restaurados.`:'Item restaurado.');render()}
async function restaurarLote(k){await restaurarEntradas(entradasLote(k))}
async function limparLixeira(){if(READONLY||!DB||!loaded.has('lixeira'))return;for(const x of [...S.lixeira.values()])if((x.expiraEm||0)<=Date.now()){try{S.lixeira.delete(x.id);await DB.collection('lixeira').doc(x.id).delete()}catch(e){}}}
function renderLixeira(){
  const gr=new Map();lixVivos().forEach(x=>{const k=x.lote||x.id;if(!gr.has(k))gr.set(k,[]);gr.get(k).push(x)});
  const rows=[...gr.entries()].map(([k,ents])=>{const pr=ents.find(x=>x.c==='eventos')||ents[0];return {k,ents,pr,em:Math.max(...ents.map(x=>x.excluidoEm||0)),exp:Math.min(...ents.map(x=>x.expiraEm||0))}}).sort((a,b)=>b.em-a.em);
  const q=norm(UI.lixQ||'');const vis=rows.filter(r=>!q||norm(r.pr.titulo+' '+(r.pr.loteTitulo||'')+' '+(S.eventos.get(r.pr.eventoId)?.nome||'')).includes(q));
  const job=r=>{if(r.pr.c==='eventos')return '';const e=S.eventos.get(r.pr.eventoId);return e?esc(e.nome):r.pr.eventoId?'<span class="muted">job na lixeira</span>':'—'};
  return `<div class="row"><button class="btn ghost" data-act="goPort">← Portfólio</button><h1 style="margin:0">Lixeira</h1><span class="spacer"></span>${souRafael()?bkBtn():''}</div>
  <p class="muted" style="margin:0">Tudo o que foi excluído fica aqui por ${LIXO_DIAS} dias e pode ser restaurado com tudo o que estava vinculado. Depois desse prazo é apagado de vez.${souRafael()?'':' Só o Rafael pode apagar de vez antes do prazo.'}</p>
  <div class="row"><input class="btn" style="min-width:260px;text-align:left" placeholder="Buscar na lixeira…" data-chg="lixQ" value="${esc(UI.lixQ||'')}" aria-label="Buscar na lixeira"><span class="small muted">${vis.length} item(ns)</span></div>
  ${vis.length?`<div class="card" style="padding:0;overflow:auto"><table class="tbl"><thead><tr><th>O que foi excluído</th><th>Tipo</th><th>Job</th><th>Excluído por</th><th>Quando</th><th>Some em</th><th></th></tr></thead><tbody>
  ${vis.map(r=>{const d=Math.max(0,Math.ceil((r.exp-Date.now())/864e5));return `<tr><td><b>${esc(r.pr.c==='eventos'?(r.pr.loteTitulo||r.pr.titulo):r.pr.titulo)}</b>${r.ents.length>1?`<div class="small muted">+ ${r.ents.length-1} item(ns) vinculados (tarefas, custos, planilhas…)</div>`:''}${r.pr.c==='_plItem'?`<div class="small muted">da planilha ${esc(r.pr.plNome||'')}</div>`:''}</td>
    <td>${esc(LIXTIPO[r.pr.c]||r.pr.c)}</td><td>${job(r)}</td><td>${esc(r.pr.excluidoPorNome||pnome(r.pr.excluidoPor)||'—')}</td><td class="small">${new Date(r.em).toLocaleString('pt-BR',{dateStyle:'short',timeStyle:'short'})}</td>
    <td><span class="pill ${d<=3?'warn':''}">${d} dia(s)</span></td>
    <td style="white-space:nowrap"><button class="btn sm pri" data-act="restaurarLote" data-id="${esc(r.k)}" data-ro>Restaurar</button>${souRafael()?` <button class="btn sm ghost" style="color:var(--crit)" data-act="purgarLote" data-id="${esc(r.k)}" data-ro>Apagar de vez</button>`:''}</td></tr>`}).join('')}
  </tbody></table></div>`:`<div class="empty">A lixeira está vazia.</div>`}`}
/* Backup completo */
let BKINFO=null;
async function lerBackupInfo(){if(!DB)return null;try{const d=await DB.collection('config').doc('backup').get();BKINFO=d.exists?d.data():{};}catch(e){BKINFO=BKINFO||{}}return BKINFO}
function avisoBackup(){if(!souRafael()||MODE!=='db'||!BKINFO)return '';const u=BKINFO.ultimo||0,dias=u?Math.floor((Date.now()-u)/864e5):null;
  if(dias!==null&&dias<7)return '';
  return `<div class="card" style="display:flex;align-items:center;gap:12px;border-color:var(--warn);background:color-mix(in srgb,var(--warn) 8%,var(--surface))"><span style="font-size:20px" aria-hidden="true">⚠</span><div style="flex:1"><b>${u?`Último backup há ${dias} dias`:'Nenhum backup feito ainda'}</b><div class="small muted">Recomendado: um backup por semana. O arquivo baixa no seu computador com todos os jobs, a base de dados e as planilhas.</div></div><button class="btn pri" data-act="fazerBackup">⬇ Fazer backup agora</button></div>`}
let BKPRONTO=null;
function bkModal(html,larga){const m=$('#modal');m.innerHTML=html;m.classList.toggle('larga',!!larga);$('#scrim').classList.add('on')}
async function fazerBackup(){
  if(!souRafael()){toast('Só o Rafael pode baixar o backup completo.');return}
  if(!DOWNLOADS){toast('Download indisponível nesta sessão.');return}
  const passo=t=>{const el=document.getElementById('bkPasso');if(el)el.textContent=t};
  bkModal(`<h2>Preparando o backup…</h2><p class="muted" id="bkPasso">Reunindo jobs, base de dados e planilhas…</p><div class="row"><span class="spacer"></span><button class="btn" data-act="fechar">Cancelar</button></div>`);
  try{
    const dados={};COLLS.forEach(c=>dados[c]=[...S[c].values()]);
    if(DB){passo('Reunindo o histórico de atividades…');try{const sn=await Promise.race([DB.collection('atividade').get(),new Promise((_,r)=>setTimeout(()=>r(new Error('tempo')),8000))]);if(sn&&sn.docs)dados.atividade=sn.docs.map(d=>({...d.data(),id:d.id}))}catch(e){}}
    const arquivos=[];
    if(DB){const fids=[...refsArquivos(dados)];
      let feitos=0;passo(fids.length?`Registrando anexos: 0 de ${fids.length}…`:'Finalizando…');
      /* anexos (PDF, imagem…): só o registro com o endereço na pasta de arquivos, sem o conteúdo.
         textos grandes guardados em partes (lixeira, planilhas de proposta): vão inteiros, são dados do HUB. */
      const um=async fid=>{try{const m=(await DB.collection('arquivos').doc(fid).get()).data();if(m)arquivos.push(m.storage?{...m,id:fid}:{...m,id:fid,conteudo:await lerPartes(fid,m)})}catch(e){}
        feitos++;passo(`Registrando anexos: ${feitos} de ${fids.length}…`)};
      for(let i=0;i<fids.length;i+=4)await Promise.all(fids.slice(i,i+4).map(um))}
    if(!$('#scrim').classList.contains('on'))return; // cancelado
    const ts=new Date(),nome=`backup-hub-eventos-${ts.getFullYear()}-${String(ts.getMonth()+1).padStart(2,'0')}-${String(ts.getDate()).padStart(2,'0')}.json`;
    const bk={tipo:'backup-hub-eventos',versao:2,geradoEm:ts.toISOString(),geradoPor:MYEMAIL||ME||'',contagem:Object.fromEntries(Object.entries(dados).map(([k,v])=>[k,v.length])),arquivosAnexos:arquivos.length,
      observacao:'Contém todos os jobs, tarefas, custos, planilhas, versões, equipe, base de dados e lixeira. Os anexos (PDFs, imagens, planilhas) continuam na pasta de arquivos do Supabase: o backup guarda só o registro de cada um (nome, tamanho e onde está), para que voltem a ser reconhecidos se o backup for importado.',dados,arquivos};
    const blob=new Blob([JSON.stringify(bk)],{type:'application/json'});BKPRONTO={nome,blob};
    const mb=blob.size/1048576,c=bk.contagem;
    bkModal(`<h2>Backup pronto</h2><p><b>${esc(nome)}</b> · ${mb<0.1?Math.max(1,Math.round(blob.size/1024))+' KB':mb.toFixed(1).replace('.',',')+' MB'}</p>
      <p class="small muted" style="margin-top:-4px">${c.eventos} job(s) · ${c.tarefas} tarefa(s) · ${c.orcamento} custo(s) · ${c.planilhas} planilha(s) · ${c.versoes} versão(ões) · ${c.base} cadastro(s) na base · ${arquivos.filter(a=>a.storage).length} anexo(s) registrado(s) (os arquivos em si ficam na pasta de arquivos)</p>
      <div class="row"><span class="spacer"></span><button class="btn" data-act="fechar">Fechar</button><button class="btn pri" data-act="baixarBackup">⬇ Baixar arquivo</button></div><p class="small muted" id="bkMsg" style="margin:0"></p>`);
  }catch(e){bkModal(`<h2>Não foi possível montar o backup</h2><p class="muted">${esc(e?.message||'Erro desconhecido')}</p><div class="row"><span class="spacer"></span><button class="btn" data-act="fechar">Fechar</button><button class="btn pri" data-act="fazerBackup">Tentar de novo</button></div>`)}
}
async function baixarBackup(){
  if(!BKPRONTO)return;const msg=document.getElementById('bkMsg');
  try{await DOWNLOADS.save({filename:BKPRONTO.nome,data:BKPRONTO.blob})}
  catch(e){const c=e?.code||'';if(msg)msg.textContent=['cancelled','aborted'].includes(c)?'Download cancelado.':c==='declined'?'O download foi recusado. Clique em Baixar arquivo e confirme.':`Não foi possível baixar (${c||e?.message||'erro'}).`;return}
  BKINFO={ultimo:Date.now(),por:MYEMAIL||ME||'',arquivo:BKPRONTO.nome};if(DB){try{await DB.collection('config').doc('backup').set(BKINFO)}catch(e){}}
  fechar();toast(`Backup salvo: ${BKPRONTO.nome}`);BKPRONTO=null;render()}
function route(){const h=location.hash.slice(1);if(h==='comercial'&&verComercial()){UI.view='comercial';UI.ev=null;UI.comOpp=null;return}if(h.startsWith('opp-')&&verComercial()){UI.view='comercial';UI.ev=null;UI.comOpp=h.slice(4);return}if(!restrito()&&h==='base'){UI.view='base';return}if(h==='financeiro'&&verFinanceiro()){UI.view='financeiro';UI.ev=null;return}if(!restrito()&&h==='lixeira'){UI.view='lixeira';return}UI.view=null;if(h.startsWith('ev-')&&S.eventos.has(h.slice(3))){UI.ev=h.slice(3)}else if(h==='portfolio'||!h){UI.ev=null;if(!h&&soComercial())UI.view='comercial'}}
window.addEventListener('hashchange',()=>{route();render()});
function setConn(t){$('#conn').innerHTML=t}
async function resolveNames(){
  if(!USER)return; const els=[...document.querySelectorAll('[data-uid]:not([data-done])')];els.forEach(e=>e.dataset.done='1'); if(!els.length)return;
  try{const ids=[...new Set(els.map(e=>e.dataset.uid))];const ps=await USER.profiles(ids);els.forEach(e=>e.textContent=(ps[e.dataset.uid]?.name||'Alguém')+(e.dataset.suf??':'))}catch(e){}
}
new MutationObserver(()=>{clearTimeout(resolveNames._t);resolveNames._t=setTimeout(resolveNames,60)}).observe(document.getElementById('main'),{childList:true,subtree:true});

(async function init(){
  if(!window.claude?.use){setConn('<span style="color:var(--crit)">● Não foi possível iniciar o HUB. Recarregue a página.</span>');return}
  render();
  const [db,user,sample,assets,dls]=await Promise.all([claude.use('db').catch(()=>null),claude.use('user').catch(()=>null),claude.use('sample').catch(()=>null),claude.use('assets').catch(()=>null),claude.use('downloads').catch(()=>null)]);
  ASSETS=assets; DOWNLOADS=dls;
  DB=db;USER=user;SAMPLE=sample;
  if(USER){try{const m=await USER.me();ME=m.id;MYEMAIL=m.email?norm(m.email):null;ISOWNER=!!m.isOwner}catch(e){} try{if(USER.can&&await USER.can('data.write')===false)READONLY=true}catch(e){}}
  if(!DB){setConn('<span style="color:var(--crit)">● Não foi possível conectar ao banco. Recarregue a página.</span>');return}
  MODE='db'; setConn('● Sincronizando…');
  /* Começa a baixar todas as coleções já agora, em paralelo com as configurações (antes era tudo em fila) */
  COLLS.forEach(c=>{if(!PRIV.has(c)&&c!=='atividade')DB.collection(c).get().catch(()=>{})});
  await DB.collection('config').get().catch(()=>{});
  await Promise.all([lerPapeis(),lerModelos(),lerNpsCfg(),lerComCfg()]); marcarPresenca();
  /* configurações (papéis, modelos, NPS, comercial) ficam atualizadas assim que mudam ou chegam do servidor */
  DB.collection('config').onSnapshot(()=>{Promise.all([lerPapeis(),lerModelos(),lerNpsCfg(),lerComCfg()]).then(()=>{route();schedule()})},()=>{}); iniciarPresenca(); iniciarAvisos(); lerBackupInfo().then(()=>render()); iniciarCarteiras();
  const timer=setTimeout(()=>setConn('<span style="color:var(--warn)">● Dados ainda não alcançados. Verifique a conexão.</span>'),10000);
  COLLS.forEach(c=>{if(PRIV.has(c))return;
    const q=c==='atividade'?DB.collection(c).orderBy('ts','desc').limit(400):DB.collection(c);
    q.onSnapshot(snap=>{const m=new Map();snap.docs.forEach(d=>{if(d.exists)m.set(d.id,c==='planilhas'?{...JSON.parse(JSON.stringify(d.data())),id:d.id}:{...d.data(),id:d.id})});m.forEach(d=>guardaVers(c,d));
      if(c==='planilhas'){m.forEach((inc,id)=>{const loc=S.planilhas.get(id);
          if(loc&&PLDIRTY.has(id)){if(!igualJ({...inc,atualizadoEm:0},{...loc,atualizadoEm:0})){const r=mesclarPlanilha(PLBASE.get(id)||inc,loc,inc);m.set(id,{...r.pl,rev:Math.max(loc.rev||0,inc.rev||0)})}else m.set(id,loc);PLBASE.set(id,clonar(inc))}
          else PLBASE.set(id,clonar(inc))});
        S.planilhas.forEach((loc,id)=>{if(!m.has(id)&&PLDIRTY.has(id))m.set(id,loc)})}
      GRAV.forEach((o,pk)=>{const [cc,id]=pk.split('/');if(cc!==c)return;const inc=m.get(id);if(!inc||(+inc.atualizadoEm||0)<(+o.atualizadoEm||0))m.set(id,o)});
      S[c]=new LMap(m);DATAVER++;
      VISTO.add(c); if(!snap.metadata.fromCache)loaded.add(c);
      if(loaded.size===COLLS.length-PRIV.size){clearTimeout(timer);registrarCarteira();setTimeout(pedirIdentificacao,300);setConn(`● Compartilhado com a equipe${READONLY?' · somente leitura':''}`);if(!limparLixeira._f){limparLixeira._f=1;(window.requestIdleCallback||setTimeout)(()=>loadXLSX().catch(()=>{}),{timeout:5000});limparLixeira().then(()=>limparArquivosOrfaos());sincronizarUmaVez()}}
      route();scheduleDados()},
     err=>{clearTimeout(timer);setConn('<span style="color:var(--crit)">● Conexão perdida. Recarregue a página.</span>')});
  });
})();
