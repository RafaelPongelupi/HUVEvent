/* =====================================================================
   HUB de Eventos · Camada Supabase
   Fornece ao HUB as mesmas peças que ele usava dentro do Claude
   (window.claude.use: db, user, sample, assets, downloads), agora
   ligadas ao Supabase: banco, login, arquivos e IA.
   Também cuida da tela de login, "esqueci minha senha", convite e "Sair".
   ===================================================================== */
(function () {
  'use strict';
  const CFG = window.HUB_CONFIG || {};
  const TIPO_LINK = (/[#&]type=(invite|recovery|signup|magiclink)/.exec(location.hash) || [])[1] || null;
  const ACESSO = (() => { const m = /[#&]acesso=([^&]+)&t=(invite|recovery)/.exec(location.hash); return m ? { token: decodeURIComponent(m[1]), tipo: m[2] } : null; })();
  const ERRO_LINK = (/[#&]error_description=([^&]+)/.exec(location.hash) || [])[1] || null;

  if (!window.supabase || !CFG.supabaseUrl || !CFG.supabaseKey) {
    document.addEventListener('DOMContentLoaded', () => {
      document.body.innerHTML = '<p style="font:16px system-ui;padding:40px">Configuração do HUB incompleta (config.js).</p>';
    });
    return;
  }

  const sb = window.supabase.createClient(CFG.supabaseUrl, CFG.supabaseKey, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: 'implicit' },
    realtime: { params: { eventsPerSecond: 20 } }
  });
  window.HUB_SB = sb;
  const BUCKET = CFG.bucket || 'arquivos';

  /* ------------------------------------------------------------------
     Utilitários
     ------------------------------------------------------------------ */
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const clone = v => (v === undefined ? undefined : JSON.parse(JSON.stringify(v)));
  const ehObj = v => v && typeof v === 'object' && !Array.isArray(v);
  function juntar(a, b) {               // mesma regra do servidor: objetos se juntam, o resto substitui
    if (!ehObj(a) || !ehObj(b)) return clone(b);
    const out = clone(a);
    for (const k of Object.keys(b)) out[k] = ehObj(out[k]) && ehObj(b[k]) ? juntar(out[k], b[k]) : clone(b[k]);
    return out;
  }
  function erro(code, message) { const e = new Error(message || code); e.code = code; return e; }
  function mapErr(e) {
    if (!e) return erro('unavailable');
    if (e.code && ['invalid_argument', 'unavailable', 'quota_exceeded', 'rate_limited', 'revoked'].includes(e.code)) return e;
    const msg = e.message || String(e);
    if (/fetch|network|Failed to fetch|timeout|ECONN/i.test(msg)) return erro('unavailable', msg);
    if (e.code === '42501' || e.code === 'P0002' || /row-level security|permission|nao_encontrado/i.test(msg)) return erro('invalid_argument', msg);
    if (e.code === '53100' || /disk|quota|exceed/i.test(msg)) return erro('quota_exceeded', msg);
    if (e.status >= 500) return erro('unavailable', msg);
    return erro('invalid_argument', msg);
  }
  async function tentar(fn) {           // uma nova tentativa em falha passageira de rede
    try { return await fn(); }
    catch (e) {
      const m = mapErr(e);
      if (m.code !== 'unavailable') throw m;
      await new Promise(r => setTimeout(r, 400 + Math.random() * 600));
      try { return await fn(); } catch (e2) { throw mapErr(e2); }
    }
  }
  function partes(path) {
    const s = String(path || '').split('/').filter(Boolean);
    if (!s.length) throw new TypeError('caminho vazio');
    return s;
  }

  /* ------------------------------------------------------------------
     Banco de dados (mesma interface que o HUB já usava)
     ------------------------------------------------------------------ */
  const COLS = new Map();               // col -> {docs: Map(id -> {data, version}), carregado, ouvintes:Set, carregando}
  const CONSULTAS = new Set();          // consultas com filtro/ordem/limite que estão sendo ouvidas
  const DOC_OUVINTES = new Map();       // 'col/id' -> Set(fn)

  function estadoCol(col) {
    let st = COLS.get(col);
    if (!st) { st = { docs: new Map(), carregado: false, ouvintes: new Set(), carregando: null }; COLS.set(col, st); }
    return st;
  }
  function snapDoc(id, reg, pend) {
    const data = reg ? reg.data : undefined;
    return { id, exists: !!reg, data: () => data, metadata: { fromCache: false, hasPendingWrites: !!pend } };
  }
  function snapLista(regs, pend, doCache) {
    const docs = regs.map(([id, reg]) => snapDoc(id, reg, pend));
    return { docs, size: docs.length, empty: !docs.length, docChanges: () => docs.map((d, i) => ({ type: 'added', doc: d, oldIndex: -1, newIndex: i })), metadata: { fromCache: !!doCache, hasPendingWrites: !!pend } };
  }

  /* ------------------------------------------------------------------
     Cópia local (cache) no navegador, para abrir a tela na hora.
     - Uma cópia por usuário; só depois do login; apagada ao clicar em Sair.
     - Fica de fora: Comercial (oportunidades, atividades comerciais, carteiras),
       arquivos e presença.
     - A tela abre com a cópia e logo em seguida é atualizada pelo servidor.
     ------------------------------------------------------------------ */
  const CACHE_VER = 1;
  const semCache = col => /^(oportunidades|oppativ|carteiras|arquivos|arquivosparte|presenca)(\/|$)/.test(col) || col.includes('/');
  const CACHE = { db: null, uid: null, mem: new Map(), timers: new Map() };
  function idb() {
    if (CACHE.db) return CACHE.db;
    CACHE.db = new Promise(res => {
      try {
        const r = indexedDB.open('hub-cache', 1);
        r.onupgradeneeded = () => r.result.createObjectStore('c');
        r.onsuccess = () => res(r.result); r.onerror = () => res(null); r.onblocked = () => res(null);
      } catch (e) { res(null); }
    });
    return CACHE.db;
  }
  async function idbOp(modo, fn) {
    const d = await idb(); if (!d) return null;
    return new Promise(res => { try { const tx = d.transaction('c', modo); const st = tx.objectStore('c'); const r = fn(st); tx.oncomplete = () => res(r && r.result); tx.onerror = tx.onabort = () => res(null); } catch (e) { res(null); } });
  }
  async function cachePreparar(uid) {          // lê de uma vez as cópias deste usuário e descarta as de outros
    CACHE.uid = uid;
    const tudo = await idbOp('readonly', st => st.getAll());
    const chaves = await idbOp('readonly', st => st.getAllKeys());
    if (!tudo || !chaves) return;
    const outras = [];
    chaves.forEach((k, i) => { const v = tudo[i]; if (String(k).startsWith(uid + '|') && v && v.ver === CACHE_VER) CACHE.mem.set(String(k).slice(uid.length + 1), v.rows); else outras.push(k); });
    if (outras.length) idbOp('readwrite', st => outras.forEach(k => st.delete(k)));
  }
  function cacheLer(chave) { return CACHE.uid ? CACHE.mem.get(chave) || null : null; }
  function cacheGuardar(chave, rows) {          // grava com folga de 1,5 s para juntar várias mudanças
    if (!CACHE.uid) return;
    clearTimeout(CACHE.timers.get(chave));
    CACHE.timers.set(chave, setTimeout(() => { CACHE.timers.delete(chave); if (!CACHE.uid) return; const uid = CACHE.uid; idbOp('readwrite', st => st.put({ ver: CACHE_VER, ts: Date.now(), rows }, uid + '|' + chave)); }, 1500));
  }
  async function cacheApagar() {
    CACHE.uid = null; CACHE.mem.clear(); CACHE.timers.forEach(t => clearTimeout(t)); CACHE.timers.clear();
    await idbOp('readwrite', st => st.clear());
  }
  window.HUB_LIMPAR_CACHE = cacheApagar;
  const linhas = docs => [...docs.entries()].map(([id, r]) => [id, r.data, r.version]);
  const ordenarId = m => [...m.entries()].sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));

  function passa(data, w) {
    const v = data ? data[w.f] : undefined;
    switch (w.op) {
      case '==': return v === w.v;
      case '!=': return v !== w.v;
      case '<': return v < w.v;
      case '<=': return v <= w.v;
      case '>': return v > w.v;
      case '>=': return v >= w.v;
      case 'in': return Array.isArray(w.v) && w.v.includes(v);
      case 'not-in': return Array.isArray(w.v) && !w.v.includes(v);
      case 'array-contains': return Array.isArray(v) && v.includes(w.v);
      default: return true;
    }
  }

  async function buscar(col, q) {       // lê do servidor, em páginas de 1000
    q = q || { wh: [], ord: null, lim: 0 };
    const out = []; const passo = 1000; let de = 0;
    for (;;) {
      let r = sb.from('docs').select('id,data,version').eq('col', col);
      for (const w of q.wh) if (w.op === '==' && typeof w.v === 'string') r = r.eq('data->>' + w.f, w.v);
      r = q.ord ? r.order('data->' + q.ord.f, { ascending: q.ord.dir !== 'desc', nullsFirst: false }).order('id') : r.order('id');
      const n = q.lim ? Math.min(passo, q.lim - out.length) : passo;
      r = r.range(de, de + n - 1);
      const { data, error } = await r;
      if (error) throw error;
      out.push(...data);
      if (data.length < n || (q.lim && out.length >= q.lim)) break;
      de += n;
    }
    return out.filter(row => q.wh.every(w => passa(row.data, w)));
  }

  async function carregarCol(col, forcar) {
    const st = estadoCol(col);
    if (st.carregado && !forcar && !st.daCache) return st;
    if (st.carregando) return st.daCache ? st : st.carregando;
    st.carregando = (async () => {
      try {
        const rows = await tentar(() => buscar(col));
        const m = new Map(); rows.forEach(r => m.set(r.id, { data: r.data, version: r.version }));
        st.docs = m; st.carregado = true; st.daCache = false;
        avisarCol(col);
        if (!semCache(col)) cacheGuardar('col:' + col, linhas(m));
        return st;
      } finally { st.carregando = null; }
    })();
    if (!st.carregado && !forcar && !semCache(col)) {       // abre já com a cópia local; o servidor atualiza logo depois
      const c = cacheLer('col:' + col);
      if (c) {
        st.docs = new Map(c.map(([id, data, version]) => [id, { data, version }])); st.carregado = true; st.daCache = true;
        st.carregando.catch(() => { });
        avisarCol(col);
        return st;
      }
    }
    return st.carregando;
  }

  /* mud = {rows:[{id,data,version}], del:[id]} quando se sabe exatamente o que mudou:
     as consultas ordenadas/limitadas se atualizam sem baixar tudo de novo. */
  function avisarConsultas(col, mud) { CONSULTAS.forEach(c => { if (c.col === col) { if (mud && c.aplicar) c.aplicar(mud); else c.reler(); } }); }
  function avisarCol(col, pend, mud) {
    const st = COLS.get(col); if (!st) return;
    if (st.ouvintes.size) { const s = snapLista(ordenarId(st.docs), pend, st.daCache); st.ouvintes.forEach(o => { try { o.next(s); } catch (e) { console.error(e); } }); }
    if (st.carregado && !st.daCache && !semCache(col)) cacheGuardar('col:' + col, linhas(st.docs));
    avisarConsultas(col, mud);
  }
  /* reg: o registro novo (null = apagado); sem reg, usa o que a coleção tem em memória */
  function avisarDoc(col, id, pend, novo) {
    const set = DOC_OUVINTES.get(col + '/' + id); if (!set) return;
    const st = COLS.get(col); const reg = novo !== undefined ? (novo || undefined) : st && st.docs.get(id);
    set.forEach(fn => { try { fn(snapDoc(id, reg, pend)); } catch (e) { console.error(e); } });
  }
  function aplicarLocal(col, id, reg, pend) {
    const st = COLS.get(col);
    const mud = reg ? { rows: [{ id, data: reg.data, version: reg.version }], del: [] } : { rows: [], del: [id] };
    if (st && st.carregado) { if (reg) st.docs.set(id, reg); else st.docs.delete(id); avisarCol(col, pend, mud); }
    else avisarConsultas(col, mud);
    avisarDoc(col, id, pend, reg || null);
  }

  /* Tempo real: um único canal para a tabela; cada mudança é relida do servidor
     (assim registros grandes chegam inteiros e as regras de acesso valem). */
  const PEND_RELER = new Map();         // col -> Set(id)
  let timerReler = null;
  function agendarReler(col, id) {
    if (!PEND_RELER.has(col)) PEND_RELER.set(col, new Set());
    PEND_RELER.get(col).add(id);
    clearTimeout(timerReler); timerReler = setTimeout(relerPendentes, 120);
  }
  async function relerPendentes() {
    const lote = [...PEND_RELER.entries()]; PEND_RELER.clear();
    for (const [col, ids] of lote) {
      const st = COLS.get(col);
      const interessa = (st && (st.carregado || st.ouvintes.size)) || [...ids].some(id => DOC_OUVINTES.has(col + '/' + id)) || [...CONSULTAS].some(c => c.col === col);
      if (!interessa) continue;
      const lista = [...ids]; const mud = { rows: [], del: [] }; let saiu = false;
      try {
        for (let i = 0; i < lista.length; i += 100) {
          const pedaco = lista.slice(i, i + 100);
          const { data, error } = await sb.from('docs').select('id,data,version').eq('col', col).in('id', pedaco);
          if (error) throw error;
          const achou = new Set(data.map(r => r.id));
          data.forEach(r => {
            const atual = st && st.docs.get(r.id);
            if (atual && JSON.stringify(atual.data) === JSON.stringify(r.data)) { atual.version = r.version; return; }   // só confirmou o que já está na tela
            if (st && st.carregado) st.docs.set(r.id, { data: r.data, version: r.version });
            mud.rows.push(r); avisarDoc(col, r.id, false, { data: r.data, version: r.version });
          });
          pedaco.forEach(id => { if (!achou.has(id)) { if (st && st.docs.has(id)) { st.docs.delete(id); avisarDoc(col, id, false, null); saiu = true; } else avisarDoc(col, id, false, null); mud.del.push(id); } });
        }
        if (st && st.carregado) { if (mud.rows.length || saiu) avisarCol(col, false, mud); }
        else if (mud.rows.length || mud.del.length) avisarConsultas(col, mud);
      } catch (e) { console.warn('releitura', col, e); }
    }
  }
  let canal = null, caiu = false;
  function ligarTempoReal() {
    if (canal) return;
    canal = sb.channel('hub-docs')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'docs' }, p => {
        const r = p.new && p.new.col ? p.new : p.old;
        if (!r || !r.col) return;
        if (p.eventType === 'DELETE') { const st = COLS.get(r.col); if (st && st.docs.has(r.id)) aplicarLocal(r.col, r.id, null); else { avisarDoc(r.col, r.id, false, null); avisarConsultas(r.col, { rows: [], del: [r.id] }); } return; }
        agendarReler(r.col, r.id);
      })
      .subscribe(status => {
        if (status === 'SUBSCRIBED') { if (caiu) { caiu = false; ressincronizar(); } }
        else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') caiu = true;
      });
  }
  async function ressincronizar() {
    for (const [col, st] of COLS) if (st.carregado || st.ouvintes.size) { try { await carregarCol(col, true); } catch (e) { } }
    CONSULTAS.forEach(c => c.reler());
    DOC_OUVINTES.forEach((_, k) => { const i = k.lastIndexOf('/'); agendarReler(k.slice(0, i), k.slice(i + 1)); });
  }
  let escondidoEm = 0;
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) escondidoEm = Date.now();
    else if (escondidoEm && Date.now() - escondidoEm > 60000) ressincronizar();
  });

  function docRef(col, id) {
    const path = col + '/' + id;
    return {
      id, path,
      async get() {
        const st = COLS.get(col);
        if (st && st.carregado && !PEND_RELER.has(col)) return snapDoc(id, st.docs.get(id));
        const { data, error } = await tentar(async () => { const r = await sb.from('docs').select('data,version').eq('col', col).eq('id', id).maybeSingle(); if (r.error) throw r.error; return r; });
        if (error) throw mapErr(error);
        return snapDoc(id, data ? { data: data.data, version: data.version } : null);
      },
      async set(obj) {
        if (!ehObj(obj)) throw erro('invalid_argument', 'o registro precisa ser um objeto');
        const corpo = clone(obj);
        const st = COLS.get(col); const antes = st && st.docs.get(id);
        aplicarLocal(col, id, { data: corpo, version: (antes ? antes.version : 0) + 1 }, true);
        try {
          await tentar(async () => { const { error } = await sb.from('docs').upsert({ col, id, data: corpo }, { onConflict: 'col,id' }); if (error) throw error; });
        } catch (e) { agendarReler(col, id); throw mapErr(e); }
      },
      async update(patch) {
        if (!ehObj(patch)) throw erro('invalid_argument', 'a alteração precisa ser um objeto');
        const st = COLS.get(col); const antes = st && st.docs.get(id);
        if (antes) aplicarLocal(col, id, { data: juntar(antes.data, patch), version: antes.version + 1 }, true);
        try {
          await tentar(async () => { const { error } = await sb.rpc('docs_atualizar', { p_col: col, p_id: id, p_patch: clone(patch) }); if (error) throw error; });
        } catch (e) { agendarReler(col, id); throw mapErr(e); }
      },
      async delete() {
        const st = COLS.get(col); const antes = st && st.docs.get(id);
        if (antes) aplicarLocal(col, id, null, true);
        try {
          await tentar(async () => { const { error } = await sb.from('docs').delete().eq('col', col).eq('id', id); if (error) throw error; });
        } catch (e) { agendarReler(col, id); throw mapErr(e); }
      },
      onSnapshot(next, onErr) {
        ligarTempoReal();
        const k = col + '/' + id; if (!DOC_OUVINTES.has(k)) DOC_OUVINTES.set(k, new Set());
        const fn = s => next(s); DOC_OUVINTES.get(k).add(fn);
        this.get().then(s => { if (DOC_OUVINTES.get(k)?.has(fn)) next(s); }).catch(e => onErr && onErr(mapErr(e)));
        return () => { const s = DOC_OUVINTES.get(k); if (s) { s.delete(fn); if (!s.size) DOC_OUVINTES.delete(k); } };
      },
      collection(sub) { return colRef(path + '/' + sub); },
      async acquire() { return { acquired: true }; }
    };
  }

  function consulta(col, q) {
    const temFiltro = q.wh.length || q.ord || q.lim;
    const api = {
      where(f, op, v) { return consulta(col, { ...q, wh: [...q.wh, { f, op, v }] }); },
      orderBy(f, dir) { return consulta(col, { ...q, ord: { f, dir: dir || 'asc' } }); },
      limit(n) { return consulta(col, { ...q, lim: Math.max(1, Math.min(1000, +n || 1)) }); },
      async get() {
        if (!temFiltro) { const st = await carregarCol(col); return snapLista(ordenarId(st.docs)); }
        const rows = await tentar(() => buscar(col, q));
        return snapLista(rows.map(r => [r.id, { data: r.data, version: r.version }]));
      },
      onSnapshot(next, onErr) {
        ligarTempoReal();
        if (!temFiltro) {
          const st = estadoCol(col); const o = { next };
          st.ouvintes.add(o);
          if (st.carregado) setTimeout(() => { if (st.ouvintes.has(o)) next(snapLista(ordenarId(st.docs), false, st.daCache)); }, 0);
          else carregarCol(col).catch(e => onErr && onErr(mapErr(e)));
          return () => st.ouvintes.delete(o);
        }
        let vivo = true, t = null, atual = null;   // atual: lista que o HUB está vendo
        const chaveQ = 'q:' + col + ':' + JSON.stringify(q);
        const entregar = (rows, doCache) => {
          atual = rows.map(r => ({ id: r.id, data: r.data, version: r.version }));
          next(snapLista(atual.map(r => [r.id, { data: r.data, version: r.version }]), false, doCache));
          if (!doCache && !semCache(col)) cacheGuardar(chaveQ, atual.map(r => [r.id, r.data, r.version]));
        };
        const cmp = (a, b) => {                  // mesma ordem do servidor: campo (vazios por último) e depois id
          if (q.ord) {
            const x = a.data ? a.data[q.ord.f] : undefined, y = b.data ? b.data[q.ord.f] : undefined;
            const nx = x === undefined || x === null, ny = y === undefined || y === null;
            if (nx !== ny) return nx ? 1 : -1;
            if (!nx && x !== y) { const r = x < y ? -1 : 1; return q.ord.dir === 'desc' ? -r : r; }
          }
          return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
        };
        const c = {
          col,
          reler() { clearTimeout(t); t = setTimeout(async () => { if (!vivo) return; try { const rows = await buscar(col, q); if (vivo) entregar(rows); } catch (e) { console.warn(e); } }, 250); },
          aplicar(mud) {
            if (!atual || q.wh.some(w => w.op !== '==' || typeof w.v !== 'string')) return c.reler();
            const m = new Map(atual.map(r => [r.id, r])); let mudou = false;
            mud.del.forEach(id => { if (m.delete(id)) mudou = true; });
            mud.rows.forEach(r => {
              const ok = q.wh.every(w => passa(r.data, w)), tinha = m.get(r.id);
              if (ok) { if (!tinha || JSON.stringify(tinha.data) !== JSON.stringify(r.data)) { m.set(r.id, { id: r.id, data: r.data, version: r.version }); mudou = true; } else tinha.version = r.version; }
              else if (tinha) { m.delete(r.id); mudou = true; }
            });
            if (!mudou) return;
            let lista = [...m.values()].sort(cmp);
            if (q.lim && atual.length >= q.lim && lista.length < q.lim) return c.reler();   // saiu alguém do topo: busca o próximo
            if (q.lim) lista = lista.slice(0, q.lim);
            if (vivo) entregar(lista);
          }
        };
        CONSULTAS.add(c);
        const daCopia = !semCache(col) && cacheLer(chaveQ);
        if (daCopia) setTimeout(() => { if (vivo && !atual) entregar(daCopia.map(([id, data, version]) => ({ id, data, version })), true); }, 0);
        (async () => { try { const rows = await tentar(() => buscar(col, q)); if (vivo) entregar(rows); } catch (e) { onErr && onErr(mapErr(e)); } })();
        return () => { vivo = false; CONSULTAS.delete(c); };
      }
    };
    return api;
  }

  function colRef(path) {
    const s = partes(path);
    if (s.length % 2 !== 1) throw new TypeError('caminho de coleção precisa ter número ímpar de partes: ' + path);
    const col = s.join('/');
    const base = consulta(col, { wh: [], ord: null, lim: 0 });
    return Object.assign({}, base, {
      path: col,
      doc(id) { return docRef(col, id || (Date.now().toString(36) + Math.random().toString(36).slice(2, 8))); },
      async add(data) { const r = this.doc(); await r.set(data); return r; }
    });
  }

  const db = Object.freeze({
    doc(path) { const s = partes(path); if (s.length % 2 !== 0) throw new TypeError('caminho de documento precisa ter número par de partes: ' + path); return docRef(s.slice(0, -1).join('/'), s[s.length - 1]); },
    collection: colRef
  });

  /* ------------------------------------------------------------------
     Pessoas (quem sou eu, nomes)
     ------------------------------------------------------------------ */
  let PERFIL = null; const NOMES = new Map();
  const user = Object.freeze({
    async me() { return { id: PERFIL.legacy_id, email: PERFIL.email, name: PERFIL.nome, isOwner: !!PERFIL.is_admin }; },
    async id() { return PERFIL.legacy_id; },
    async isOwner() { return !!PERFIL.is_admin; },
    async canEdit() { return !!PERFIL.is_admin; },
    async can() { return true; },
    async profiles(ids) {
      const faltam = [...new Set(ids || [])].filter(id => id && !NOMES.has(id));
      if (faltam.length) {
        try { const { data } = await sb.from('perfis').select('legacy_id,nome,email').in('legacy_id', faltam); (data || []).forEach(p => NOMES.set(p.legacy_id, { name: p.nome || p.email, email: p.email })); } catch (e) { }
        faltam.forEach(id => { if (!NOMES.has(id)) NOMES.set(id, {}); });
      }
      const out = {}; (ids || []).forEach(id => { const p = NOMES.get(id); if (p && p.name) out[id] = { name: p.name }; }); return out;
    }
  });

  /* ------------------------------------------------------------------
     Arquivos (pasta privada "arquivos" do Supabase)
     ------------------------------------------------------------------ */
  const nomeSeguro = n => String(n || 'arquivo').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\w.\-]+/g, '_').slice(-120);
  const HUB_ARQ = window.HUB_ARQ = Object.freeze({
    limite: 50e6,
    async enviar(file, pasta, fid) {
      const caminho = `${nomeSeguro(pasta || 'geral')}/${fid}/${nomeSeguro(file.name)}`;
      const { error } = await sb.storage.from(BUCKET).upload(caminho, file, { contentType: file.type || 'application/octet-stream', upsert: false });
      if (error) throw mapErr(error);
      return caminho;
    },
    async baixar(caminho) {
      const { data, error } = await sb.storage.from(BUCKET).download(caminho);
      if (error) throw mapErr(error);
      return data;
    },
    async apagar(caminho) { if (!caminho) return; const { error } = await sb.storage.from(BUCKET).remove([caminho]); if (error) throw mapErr(error); }
  });
  const assets = Object.freeze({
    async upload(file) { const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 8); const p = await HUB_ARQ.enviar(file, 'assets', id); return { id: p, url: 'storage:' + p }; }
  });

  /* ------------------------------------------------------------------
     Downloads
     ------------------------------------------------------------------ */
  const downloads = Object.freeze({
    async save({ filename, data }) {
      const blob = data instanceof Blob ? data : new Blob([data]);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a'); a.href = url; a.download = filename || 'arquivo'; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 30000);
    }
  });

  /* ------------------------------------------------------------------
     IA (função "ia" no Supabase, que guarda a chave da Anthropic)
     ------------------------------------------------------------------ */
  async function chamarIA(input, opts, json) {
    opts = opts || {};
    const { data: { session } } = await sb.auth.getSession();
    if (!session) throw erro('not_granted', 'sessão expirada');
    const mensagens = typeof input === 'string' ? [{ role: 'user', content: input }] : input;
    const corpo = { messages: mensagens, modelTier: opts.modelTier || 'default', json: !!json, stream: !json && typeof opts.onText === 'function' };
    let r;
    try {
      r = await fetch(CFG.supabaseUrl + '/functions/v1/ia', {
        method: 'POST', signal: opts.signal,
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + session.access_token, apikey: CFG.supabaseKey },
        body: JSON.stringify(corpo)
      });
    } catch (e) { if (e.name === 'AbortError') throw erro('aborted'); throw erro('unavailable', e.message); }
    if (r.status === 429) throw erro('rate_limited', 'limite de uso');
    if (!r.ok) { let m = ''; try { m = (await r.json()).error || ''; } catch (e) { } throw erro(r.status === 401 ? 'not_granted' : 'unavailable', m || ('http ' + r.status)); }
    if (corpo.stream && r.body) {
      const leitor = r.body.getReader(); const dec = new TextDecoder(); let buf = '', texto = '';
      for (;;) {
        const { value, done } = await leitor.read(); if (done) break;
        buf += dec.decode(value, { stream: true });
        let i;
        while ((i = buf.indexOf('\n')) >= 0) {
          const linha = buf.slice(0, i).trim(); buf = buf.slice(i + 1);
          if (!linha.startsWith('data:')) continue;
          let ev; try { ev = JSON.parse(linha.slice(5)); } catch (e) { continue; }
          if (ev.type === 'content_block_delta' && ev.delta && ev.delta.type === 'text_delta') { texto += ev.delta.text; try { opts.onText({ text: texto, delta: ev.delta.text }); } catch (e) { } }
          else if (ev.type === 'error') throw erro(ev.error && ev.error.type === 'rate_limit_error' ? 'rate_limited' : 'unavailable', ev.error && ev.error.message);
        }
      }
      return { text: texto, truncated: false };
    }
    const out = await r.json();
    if (json) return out.json;
    if (typeof opts.onText === 'function') try { opts.onText({ text: out.text, delta: out.text }); } catch (e) { }
    return { text: out.text, truncated: !!out.truncated };
  }
  const sample = Object.freeze(Object.assign(function (input, opts) { return chamarIA(input, opts, false); }, {
    json(input, opts) { return chamarIA(input, opts, true); },
    async limits() { return { images: false }; }
  }));

  /* ------------------------------------------------------------------
     Login, convite e "esqueci minha senha"
     ------------------------------------------------------------------ */
  const CSS = `
  #hubAuth{color-scheme:light;position:fixed;inset:0;z-index:9999;overflow:auto;display:flex;flex-direction:column;
    font:16px/1.55 "IBM Plex Sans","Segoe UI",system-ui,-apple-system,sans-serif;color:#111733;
    background:radial-gradient(60% 70% at 85% 20%,rgba(24,182,230,.35),transparent 60%),radial-gradient(50% 60% at 10% 90%,rgba(67,97,238,.45),transparent 60%),linear-gradient(135deg,#070b1a 0%,#101a52 55%,#1d2b8f 100%)}
  #hubAuth .stage{flex:1;display:grid;place-items:center;padding:32px 20px}
  #hubAuth .moldura{position:relative;width:min(1080px,100%);display:grid;grid-template-columns:minmax(0,440px) minmax(0,1fr);align-items:stretch;
    border:1.5px solid rgba(255,255,255,.18);border-radius:44px;padding:14px;background:rgba(255,255,255,.03);backdrop-filter:blur(4px);box-shadow:0 40px 90px -40px rgba(0,0,0,.7)}
  #hubAuth .cx{background:#fff;border-radius:32px;padding:44px 42px 36px;box-shadow:0 24px 60px -30px rgba(10,16,48,.6)}
  #hubAuth .marca{display:flex;align-items:center;gap:10px;margin-bottom:26px}
  #hubAuth .marca i{width:38px;height:38px;border-radius:12px;background:linear-gradient(135deg,#4361ee,#18b6e6);box-shadow:0 8px 20px -8px #4361ee;display:grid;place-items:center;color:#fff;font:700 15px/1 "Bricolage Grotesque",system-ui,sans-serif;font-style:normal}
  #hubAuth .marca b{font:700 18px/1.1 "Bricolage Grotesque",system-ui,sans-serif;letter-spacing:-.01em}
  #hubAuth .marca span{display:block;font-size:12px;color:#5b6382;font-weight:500}
  #hubAuth h1{font:700 26px/1.15 "Bricolage Grotesque",system-ui,sans-serif;letter-spacing:-.02em;margin:0 0 6px}
  #hubAuth p{margin:0 0 18px;color:#5b6382;font-size:14.5px}
  #hubAuth label{display:block;font-size:13px;font-weight:600;margin:14px 0 6px;color:#2a3150}
  #hubAuth .fi{position:relative}
  #hubAuth .fi>svg{position:absolute;left:14px;top:50%;transform:translateY(-50%);width:20px;height:20px;color:#7a84a6;pointer-events:none}
  #hubAuth input{width:100%;box-sizing:border-box;font-family:inherit;font-size:16px;line-height:1.4;padding:13px 14px 13px 46px;border:1.5px solid #d6dbea;border-radius:12px;background:#fff;color:#111733;transition:border-color .15s,box-shadow .15s}
  #hubAuth input:hover{border-color:#b9c1dc}
  #hubAuth input:focus{outline:none;border-color:#4361ee;box-shadow:0 0 0 4px rgba(67,97,238,.15)}
  #hubAuth input:-webkit-autofill{-webkit-box-shadow:0 0 0 40px #fff inset;-webkit-text-fill-color:#111733}
  #hubAuth input::placeholder{color:#9aa2bd}
  #hubAuth .pw input{padding-right:52px}
  #hubAuth .pw .olho{box-shadow:none;position:absolute;right:4px;top:50%;transform:translateY(-50%);width:44px;height:44px;min-height:0;margin:0;padding:0;border:0;border-radius:10px;background:transparent;color:#5b6382;display:grid;place-items:center;cursor:pointer}
  #hubAuth .pw .olho:hover{background:#eef1fb;color:#111733;filter:none}#hubAuth .pw .olho svg{width:21px;height:21px}
  #hubAuth button{width:100%;margin-top:22px;min-height:48px;border:0;border-radius:12px;background:linear-gradient(135deg,#4361ee,#3a63f0 60%,#2f8fe8);color:#fff;font:600 16px/1 "IBM Plex Sans",system-ui,sans-serif;cursor:pointer;box-shadow:0 12px 26px -12px #4361ee;transition:filter .15s,transform .15s}
  #hubAuth button:hover{filter:brightness(1.06)}#hubAuth button:active{transform:translateY(1px)}
  #hubAuth button:focus-visible{outline:3px solid #18b6e6;outline-offset:2px}
  #hubAuth button[disabled]{opacity:.6;cursor:wait}
  #hubAuth .lk{background:none;box-shadow:none;color:#3a55e0;font-weight:500;margin-top:12px;min-height:38px;font-size:14px}
  #hubAuth .lk:hover{text-decoration:underline;filter:none}
  #hubAuth .msg{margin-top:10px;font-size:14px;min-height:20px;text-align:center}#hubAuth .msg.err{color:#b42318}#hubAuth .msg.ok{color:#067647}
  #hubAuth .rest{display:flex;align-items:center;gap:8px;justify-content:center;margin-top:18px;padding-top:16px;border-top:1px solid #eceff7;font-size:12.5px;color:#7a84a6}
  #hubAuth .rest svg{width:15px;height:15px}
  #hubAuth .msgp{color:#fff;padding:48px 52px 40px 60px;display:flex;flex-direction:column;justify-content:center;position:relative;overflow:hidden}
  #hubAuth .msgp .tag{display:inline-flex;align-self:flex-start;gap:8px;align-items:center;font-size:12.5px;font-weight:600;letter-spacing:.02em;padding:6px 12px;border-radius:999px;background:rgba(255,255,255,.1);border:1px solid rgba(255,255,255,.18);margin-bottom:22px}
  #hubAuth .msgp .tag:before{content:'';width:8px;height:8px;border-radius:50%;background:#3fd2ff;box-shadow:0 0 12px #3fd2ff}
  #hubAuth .msgp h2{font:700 clamp(30px,3.4vw,44px)/1.08 "Bricolage Grotesque",system-ui,sans-serif;letter-spacing:-.025em;margin:0 0 16px;max-width:16ch;text-wrap:balance}
  #hubAuth .msgp h2 em{font-style:normal;background:linear-gradient(90deg,#8fd8ff,#b9c6ff);-webkit-background-clip:text;background-clip:text;color:transparent}
  #hubAuth .msgp p{color:rgba(235,240,255,.82);font-size:16px;max-width:46ch;margin:0 0 28px}
  #hubAuth .msgp ul{list-style:none;margin:0;padding:0;display:grid;gap:12px}
  #hubAuth .msgp li{display:flex;gap:12px;align-items:center;font-size:14.5px;color:rgba(240,244,255,.92)}
  #hubAuth .msgp li i{flex:none;width:34px;height:34px;border-radius:10px;display:grid;place-items:center;background:rgba(255,255,255,.1);border:1px solid rgba(255,255,255,.16)}
  #hubAuth .msgp li svg{width:18px;height:18px;color:#8fd8ff}
  #hubAuth .orb{position:absolute;right:-80px;bottom:-120px;width:340px;height:340px;border-radius:50%;border:56px solid rgba(255,255,255,.05);pointer-events:none}
  #hubAuth footer{display:flex;flex-wrap:wrap;gap:8px 20px;justify-content:space-between;padding:14px clamp(20px,5vw,64px) 22px;font-size:12.5px;color:rgba(220,228,255,.7)}
  #hubAuth footer b{color:#fff;font-weight:600}
  @media (max-width:900px){#hubAuth .moldura{grid-template-columns:1fr;border-radius:32px;max-width:480px}#hubAuth .msgp{display:none}#hubAuth .cx{padding:34px 26px 28px}}
  @media (prefers-reduced-motion:no-preference){#hubAuth .moldura{animation:hubEntra .6s cubic-bezier(.2,.8,.2,1) both}}
  @keyframes hubEntra{from{opacity:0;transform:translateY(12px) scale(.99)}to{opacity:1;transform:none}}
  #hubSair{margin-top:6px}`;
  function telaAuth(html) {
    let el = document.getElementById('hubAuth');
    if (!el) { const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st); el = document.createElement('div'); el.id = 'hubAuth'; document.body.appendChild(el); }
    el.innerHTML = `<div class="stage"><div class="moldura"><div class="cx" role="dialog" aria-modal="true" aria-labelledby="hubAuthT">
        <div class="marca"><i>H</i><div><b>${titulo}</b><span>RSTcom · BFrees</span></div></div>${html}
        <div class="rest">${ICO.cad}Acesso restrito à equipe. Seus dados são protegidos.</div></div>
      <section class="msgp" aria-label="Sobre o HUB"><span class="orb"></span><span class="tag">Gestão de eventos</span>
        <h2>Do briefing ao pós&#8209;evento, <em>sem gaps.</em></h2>
        <p>Jobs, tarefas, custos, propostas e toda a comunicação de cada evento em um só lugar, para a equipe decidir rápido e entregar com segurança.</p>
        <ul><li><i>${ICO.graf}</i>Carteira e saúde dos jobs em tempo real</li><li><i>${ICO.sino}</i>Avisos do que é seu, todos os dias</li><li><i>${ICO.hist}</i>Histórico completo de cada job, com arquivos</li></ul></section></div></div>
      <footer><span>© ${new Date().getFullYear()} <b>RSTcom · BFrees</b> · uso interno</span><span>Precisa de acesso? Fale com o administrador do HUB.</span></footer>`;
    const f = el.querySelector('input'); if (f) setTimeout(() => f.focus(), 30);
    return el;
  }
  const svg = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const ICO = {
    user: svg('<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-7 8-7s8 3 8 7"/>'),
    cad: svg('<rect x="4" y="10" width="16" height="11" rx="2.5"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/><circle cx="12" cy="15.5" r="1.3"/>'),
    graf: svg('<path d="M4 19h16"/><path d="M7 15l4-4 3 3 5-6"/>'),
    sino: svg('<path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.7 21a2 2 0 0 1-3.4 0"/>'),
    hist: svg('<path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v4h4"/><path d="M12 7v5l3 2"/>')
  };
  const OLHO_ABERTO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>';
  const OLHO_FECHADO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17.9 17.9A10.4 10.4 0 0 1 12 19C5.6 19 2 12 2 12a18.5 18.5 0 0 1 5.1-5.9"/><path d="M9.9 5.2A9.6 9.6 0 0 1 12 5c6.4 0 10 7 10 7a18.6 18.6 0 0 1-2.2 3.2"/><path d="M14.1 14.1a3 3 0 1 1-4.2-4.2"/><path d="M2 2l20 20"/></svg>';
  const campoSenha = (id, auto, extra) => `<div class="pw fi">${ICO.cad}<input id="${id}" type="password" autocomplete="${auto}" required ${extra || ''}><button type="button" class="olho" data-olho="${id}" aria-label="Mostrar senha" title="Mostrar senha">${OLHO_ABERTO}</button></div>`;
  function ligarOlhos(el) {
    el.querySelectorAll('[data-olho]').forEach(b => b.addEventListener('click', () => {
      const inp = el.querySelector('#' + b.dataset.olho); const ver = inp.type === 'password';
      inp.type = ver ? 'text' : 'password'; b.innerHTML = ver ? OLHO_FECHADO : OLHO_ABERTO;
      const t = ver ? 'Esconder senha' : 'Mostrar senha'; b.setAttribute('aria-label', t); b.title = t; inp.focus();
    }));
  }
  function fecharAuth() { const el = document.getElementById('hubAuth'); if (el) el.remove(); }
  const titulo = esc(CFG.nomeSistema || 'HUB de Eventos');

  function pedirLogin(aviso) {
    return new Promise(resolve => {
      const el = telaAuth(`<h1 id="hubAuthT">Acesse sua conta</h1><p>Entre com o seu e-mail e senha de trabalho.</p>
        <form id="fLogin"><label for="aEmail">E-mail</label><div class="fi">${ICO.user}<input id="aEmail" type="email" autocomplete="username" placeholder="nome@empresa.com.br" required></div>
        <label for="aSenha">Senha</label>${campoSenha('aSenha', 'current-password')}
        <button type="submit">Entrar</button></form>
        <button type="button" class="lk" id="aEsqueci">Esqueci minha senha</button>
        <div class="msg ${aviso && aviso.ok ? 'ok' : 'err'}" id="aMsg">${esc(aviso ? aviso.t : '')}</div>`);
      ligarOlhos(el);
      const msg = (t, ok) => { const m = el.querySelector('#aMsg'); m.textContent = t; m.className = 'msg ' + (ok ? 'ok' : 'err'); };
      el.querySelector('#fLogin').addEventListener('submit', async e => {
        e.preventDefault(); const b = el.querySelector('button[type=submit]'); b.disabled = true; msg('');
        const { data, error } = await sb.auth.signInWithPassword({ email: el.querySelector('#aEmail').value.trim(), password: el.querySelector('#aSenha').value });
        b.disabled = false;
        if (error) { msg(/invalid/i.test(error.message) ? 'E-mail ou senha incorretos.' : 'Não foi possível entrar: ' + error.message); return; }
        resolve(data.session);
      });
      el.querySelector('#aEsqueci').addEventListener('click', async () => {
        const email = el.querySelector('#aEmail').value.trim();
        if (!email) { msg('Digite o seu e-mail acima e clique de novo em "Esqueci minha senha".'); return; }
        const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname });
        msg(error ? 'Não foi possível enviar: ' + error.message : 'Se este e-mail tiver acesso, você vai receber um link para criar uma nova senha.', !error);
      });
    });
  }

  function definirSenha(tipo) {
    return new Promise(resolve => {
      const el = telaAuth(`<h1 id="hubAuthT">${tipo === 'invite' ? 'Bem-vindo(a) ao ' + titulo : 'Nova senha'}</h1>
        <p>${tipo === 'invite' ? 'Crie a sua senha para entrar.' : 'Digite a sua nova senha.'}</p>
        <form id="fSenha"><label for="sN1">Senha (mínimo 8 caracteres)</label>${campoSenha('sN1', 'new-password', 'minlength="8"')}
        <label for="sN2">Repita a senha</label>${campoSenha('sN2', 'new-password', 'minlength="8"')}
        <button type="submit">Salvar senha e entrar</button></form><div class="msg err" id="sMsg"></div>`);
      ligarOlhos(el);
      el.querySelector('#fSenha').addEventListener('submit', async e => {
        e.preventDefault(); const a = el.querySelector('#sN1').value, b2 = el.querySelector('#sN2').value, m = el.querySelector('#sMsg');
        if (a.length < 8) { m.textContent = 'A senha precisa ter pelo menos 8 caracteres.'; return; }
        if (a !== b2) { m.textContent = 'As duas senhas não são iguais.'; return; }
        const bt = el.querySelector('button[type=submit]'); bt.disabled = true;
        const { error } = await sb.auth.updateUser({ password: a });
        bt.disabled = false;
        if (error) { m.textContent = 'Não foi possível salvar: ' + error.message; return; }
        resolve();
      });
    });
  }

  function confirmarAcesso(ac) {
    return new Promise(resolve => {
      const el = telaAuth(`<h1 id="hubAuthT">${ac.tipo === 'invite' ? 'Bem-vindo(a) ao ' + titulo : titulo}</h1>
        <p>${ac.tipo === 'invite' ? 'Clique em Continuar para criar a sua senha.' : 'Clique em Continuar para criar uma nova senha.'}</p>
        <button type="button" id="acOk">Continuar</button><div class="msg err" id="acMsg"></div>`);
      el.querySelector('#acOk').addEventListener('click', async () => {
        const b = el.querySelector('#acOk'); b.disabled = true;
        const { data, error } = await sb.auth.verifyOtp({ token_hash: ac.token, type: ac.tipo });
        b.disabled = false;
        if (error || !data.session) { el.querySelector('#acMsg').textContent = 'Este link expirou ou já foi usado. Peça um novo ao administrador.'; return; }
        resolve(data.session);
      });
    });
  }

  async function carregarPerfil(session) {
    const { data, error } = await sb.from('perfis').select('*').eq('user_id', session.user.id).maybeSingle();
    if (error) throw error;
    return data;
  }

  // ===== saída automática: acesso congelado e logout semanal (sexta 11h, horário de Brasília) =====
  const SEXTA_H = 11, AVISO_MIN = 10;               // aviso 10 min antes (10h50)
  function ultimaSextaCorte(agora = Date.now()) {    // Brasília = UTC-3 (sem horário de verão)
    const br = new Date(agora - 3 * 3600e3);         // "relógio" de Brasília em campos UTC
    const d = new Date(Date.UTC(br.getUTCFullYear(), br.getUTCMonth(), br.getUTCDate(), SEXTA_H + 3));
    d.setUTCDate(d.getUTCDate() - ((br.getUTCDay() - 5 + 7) % 7));
    if (d.getTime() > agora) d.setUTCDate(d.getUTCDate() - 7);
    return d.getTime();
  }
  function proximaSextaCorte(agora = Date.now()) { return ultimaSextaCorte(agora) + 7 * 864e5; }
  const INICIO_SEXTA = Date.parse('2026-12-04T14:00:00Z'); // primeira sexta valendo: 04/12/2026 11h (ninguém cai antes disso)
  const loginEm = (ses) => Date.parse(ses?.user?.last_sign_in_at || '') || 0;
  const loginVencido = (ses, agora = Date.now()) => { const c = ultimaSextaCorte(agora); return c >= INICIO_SEXTA && loginEm(ses) > 0 && loginEm(ses) < c; };
  async function sairPor(motivo) {
    try { sessionStorage.setItem('hub-saida', motivo); } catch (e) { }
    PERFIL = null; try { await cacheApagar(); } catch (e) { } await sb.auth.signOut(); location.reload();
  }
  function avisoSaida() {
    let m = ''; try { m = sessionStorage.getItem('hub-saida') || ''; sessionStorage.removeItem('hub-saida'); } catch (e) { }
    if (m === 'sexta') return { t: 'Por segurança, todos saem do HUB toda sexta às 11h. É só entrar de novo.' };
    if (m === 'congelado') return { t: 'Seu acesso ao HUB foi desativado. Fale com o administrador.' };
    return null;
  }
  function faixaSexta(min) {
    let f = document.getElementById('hubFaixaSexta');
    if (!f) {
      f = document.createElement('div'); f.id = 'hubFaixaSexta'; f.setAttribute('role', 'alert');
      f.style.cssText = 'position:fixed;left:50%;top:12px;transform:translateX(-50%);z-index:99999;background:#B45309;color:#fff;padding:10px 16px;border-radius:10px;font:600 14px/1.35 inherit;box-shadow:0 8px 24px rgba(0,0,0,.25);max-width:92vw;text-align:center';
      document.body.appendChild(f);
    }
    f.textContent = `Às 11h o HUB vai pedir login de novo (faltam ${min} min). Salve o que estiver editando.`;
  }
  function vigiarSaida(session) {
    const conferir = async () => {
      if (!PERFIL) return;
      const agora = Date.now(), prox = proximaSextaCorte(agora);
      if (loginVencido(session, agora)) return sairPor('sexta');
      const falta = prox - agora;
      if (falta <= AVISO_MIN * 60e3 && falta > 0) faixaSexta(Math.max(1, Math.ceil(falta / 60e3)));
    };
    const ativo = async () => {
      if (!PERFIL) return;
      try { const { data, error } = await sb.from('perfis').select('ativo').eq('user_id', PERFIL.user_id || session.user.id).maybeSingle();
        if (!error && (!data || data.ativo === false)) sairPor('congelado'); } catch (e) { }
    };
    conferir(); setInterval(conferir, 20e3); setInterval(ativo, 60e3);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) { conferir(); ativo(); } });
  }

  let RECUPERANDO = false;
  sb.auth.onAuthStateChange((ev) => {
    if (ev === 'PASSWORD_RECOVERY') RECUPERANDO = true;
    if (ev === 'SIGNED_OUT') { cacheApagar().finally(() => { if (PERFIL) location.reload(); }); }
  });

  const pronto = (async () => {
    await new Promise(r => (document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', r) : r()));
    let { data: { session } } = await sb.auth.getSession();
    if (ACESSO) {
      history.replaceState(null, '', location.pathname);
      if (session) await sb.auth.signOut();
      session = await confirmarAcesso(ACESSO);
      await definirSenha(ACESSO.tipo);
    }
    if (session && (TIPO_LINK === 'invite' || TIPO_LINK === 'recovery' || RECUPERANDO)) { await definirSenha(TIPO_LINK === 'invite' ? 'invite' : 'recovery'); }
    if (TIPO_LINK && location.hash.includes('access_token')) history.replaceState(null, '', location.pathname);
    let aviso = ERRO_LINK ? { t: 'O link expirou ou já foi usado. Peça um novo convite ou use "Esqueci minha senha".' } : avisoSaida();
    for (;;) {
      if (session && loginVencido(session)) { aviso = aviso || { t: 'Por segurança, todos saem do HUB toda sexta às 11h. É só entrar de novo.' }; await sb.auth.signOut(); session = null; }
      if (!session) session = await pedirLogin(aviso);
      try {
        PERFIL = await carregarPerfil(session);
        if (PERFIL && PERFIL.ativo === false) { PERFIL = null; aviso = { t: 'Seu acesso ao HUB foi desativado. Fale com o administrador.' }; await sb.auth.signOut(); session = null; continue; }
        if (PERFIL) break;
        aviso = { t: 'Seu login existe, mas o acesso ao HUB ainda não foi liberado. Fale com o administrador.' };
      } catch (e) { aviso = { t: 'Não foi possível carregar o seu acesso. Verifique a conexão e tente de novo.' }; }
      await sb.auth.signOut(); session = null;
    }
    try { await cachePreparar(PERFIL.user_id || session.user.id); } catch (e) { }
    fecharAuth();
    NOMES.set(PERFIL.legacy_id, { name: PERFIL.nome || PERFIL.email, email: PERFIL.email });
    const bt = document.getElementById('hubSair');
    if (bt) { bt.hidden = false; bt.title = 'Conectado como ' + (PERFIL.email || ''); bt.addEventListener('click', async () => { PERFIL = null; await cacheApagar(); await sb.auth.signOut(); location.reload(); }); }
    ligarTempoReal();
    vigiarSaida(session);
    return true;
  })();

  const CAPS = { db, user, sample, assets, downloads };
  window.HUB_SEXTA = { ultimaSextaCorte, proximaSextaCorte, loginVencido };
  window.claude = Object.freeze({
    async use(nome) { await pronto; return CAPS[nome] || null; }
  });
})();
