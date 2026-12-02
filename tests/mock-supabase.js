// Supabase simulado para testes do HUB (memória do navegador; RLS simplificada).
(function () {
  const S = window.__SB = {
    docs: new Map(),         // 'col\u0000id' -> {col,id,data,version}
    perfis: [], users: [],   // users: {id,email,senha}
    files: new Map(), session: null, chans: [], log: [], falharProx: null
  };
  const k = (c, i) => c + '\u0000' + i;
  const clone = v => JSON.parse(JSON.stringify(v));
  const ehObj = v => v && typeof v === 'object' && !Array.isArray(v);
  const juntar = (a, b) => { if (!ehObj(a) || !ehObj(b)) return clone(b); const o = clone(a); for (const x of Object.keys(b)) o[x] = ehObj(o[x]) && ehObj(b[x]) ? juntar(o[x], b[x]) : clone(b[x]); return o; };
  const meuId = () => { const u = S.session && S.perfis.find(p => p.user_id === S.session.user.id); return u ? u.legacy_id : null; };
  const admin = () => { const u = S.session && S.perfis.find(p => p.user_id === S.session.user.id); return !!(u && u.is_admin); };
  const podeLer = (c, i) => { if (!S.session) return false; if (admin()) return true; if (c === 'oportunidades' || c === 'oppativ') return false; if (c === 'carteiras') return i === meuId(); if (c.startsWith('carteiras/')) return c.split('/')[1] === meuId(); return true; };
  const podeGravar = (c, i) => { if (!S.session) return false; if (admin()) return true; if (['oportunidades', 'oppativ', 'config'].includes(c)) return false; if (c === 'vinculos' || c === 'carteiras') return i === meuId(); if (c.startsWith('carteiras/')) return c.split('/')[1] === meuId(); return true; };
  const emitir = (tipo, row) => setTimeout(() => S.chans.forEach(f => f({ eventType: tipo, new: tipo === 'DELETE' ? {} : { col: row.col, id: row.id }, old: { col: row.col, id: row.id } })), 30);
  S.gravarExterno = (col, id, data) => { const r = S.docs.get(k(col, id)); const v = r ? r.version + 1 : 1; S.docs.set(k(col, id), { col, id, data, version: v }); emitir(r ? 'UPDATE' : 'INSERT', { col, id }); };
  S.apagarExterno = (col, id) => { S.docs.delete(k(col, id)); emitir('DELETE', { col, id }); };
  const val = (row, campo) => {
    if (campo.startsWith('data->>')) { const v = row.data[campo.slice(7)]; return v === undefined || v === null ? null : String(v); }
    if (campo.startsWith('data->')) return row.data[campo.slice(6)];
    return row[campo];
  };
  function erro(msg, code) { return { message: msg, code }; }

  function builder(tabela) {
    const st = { op: 'select', filtros: [], ordem: [], de: 0, ate: Infinity, unico: false, corpo: null };
    const b = {
      select(_c, o) { if (o && o.count) st.contar = true; return b; },
      eq(c, v) { (st.d = st.d || []).push(c + '=' + v); st.filtros.push(r => val(r, c) === v); return b; },
      in(c, vs) { st.filtros.push(r => vs.includes(val(r, c))); return b; },
      order(c, o) { st.ordem.push({ c, asc: !o || o.ascending !== false }); return b; },
      range(a, z) { st.de = a; st.ate = z; return b; },
      maybeSingle() { st.unico = true; return b; },
      upsert(row) { st.op = 'upsert'; st.corpo = row; return b; },
      delete() { st.op = 'delete'; return b; },
      then(ok, ko) { S.reqs = (S.reqs || 0) + 1; (S.trace = S.trace || []).push([Math.round(performance.now()), tabela, st.op, (st.d || []).join('&'), st.de]); return new Promise(r => setTimeout(r, S.lat || 0)).then(exec).then(ok, ko); }
    };
    function exec() {
      if (S.falharProx) { const f = S.falharProx; S.falharProx = null; return { data: null, error: f }; }
      if (tabela === 'perfis') {
        let rows = S.perfis.filter(r => st.filtros.every(f => f(r)));
        return { data: st.unico ? (rows[0] || null) : rows.map(clone), error: null };
      }
      if (st.op === 'upsert') {
        const lista = Array.isArray(st.corpo) ? st.corpo : [st.corpo];
        for (const { col, id } of lista) if (!podeGravar(col, id)) return { data: null, error: erro('new row violates row-level security policy', '42501') };
        for (const { col, id, data } of lista) { const r = S.docs.get(k(col, id)); S.docs.set(k(col, id), { col, id, data: clone(data), version: r ? r.version + 1 : 1 }); S.log.push(['upsert', col, id]); emitir(r ? 'UPDATE' : 'INSERT', { col, id }); }
        return { data: null, error: null };
      }
      let rows = [...S.docs.values()].filter(r => podeLer(r.col, r.id)).filter(r => st.filtros.every(f => f(r)));
      if (st.op === 'delete') { rows.forEach(r => { if (podeGravar(r.col, r.id) && !(r.col === 'eventos' && !admin())) { S.docs.delete(k(r.col, r.id)); S.log.push(['delete', r.col, r.id]); emitir('DELETE', r); } }); return { data: null, error: null }; }
      rows.sort((a, b) => { for (const o of st.ordem) { const x = val(a, o.c), y = val(b, o.c); if (x === y) continue; if (x === undefined || x === null) return 1; if (y === undefined || y === null) return -1; return (x < y ? -1 : 1) * (o.asc ? 1 : -1); } return 0; });
      if (st.contar) return { data: null, count: rows.length, error: null };
      rows = rows.slice(st.de, st.ate + 1).map(r => ({ id: r.id, data: clone(r.data), version: r.version }));
      return { data: st.unico ? (rows[0] || null) : rows, error: null };
    }
    return b;
  }

  window.supabase = {
    createClient() {
      const ouvAuth = [];
      return {
        from: builder,
        async rpc(nome, a) {
          if (nome !== 'docs_atualizar') return { error: erro('rpc?') };
          const r = S.docs.get(k(a.p_col, a.p_id));
          if (!r || !podeLer(a.p_col, a.p_id)) return { data: null, error: erro('nao_encontrado', 'P0002') };
          if (!podeGravar(a.p_col, a.p_id)) return { data: null, error: erro('nao_encontrado', 'P0002') };
          r.data = juntar(r.data, a.p_patch); r.version++; S.log.push(['update', a.p_col, a.p_id, a.p_patch]); emitir('UPDATE', r); return { data: r.version, error: null };
        },
        channel() { const ch = { on(_t, _f, fn) { S.chans.push(fn); return ch; }, subscribe(cb) { setTimeout(() => cb && cb('SUBSCRIBED'), 10); return ch; } }; return ch; },
        auth: {
          async getSession() { return { data: { session: S.session } }; },
          async signInWithPassword({ email, password }) { const u = S.users.find(x => x.email === email && x.senha === password); if (!u) return { data: {}, error: { message: 'Invalid login credentials' } }; S.session = { user: { id: u.id, email }, access_token: 'tok-' + u.id }; return { data: { session: S.session }, error: null }; },
          async verifyOtp({ token_hash, type }) { S.log.push(['verify', token_hash, type]); if (token_hash !== 'TOKBOM') return { data: {}, error: { message: 'Email link is invalid or has expired' } }; S.session = { user: { id: 'uid-ju', email: 'ju@rstcom.net' }, access_token: 't2' }; return { data: { session: S.session }, error: null }; },
          async signOut() { S.session = null; ouvAuth.forEach(f => f('SIGNED_OUT')); return {}; },
          onAuthStateChange(fn) { ouvAuth.push(fn); return { data: { subscription: { unsubscribe() { } } } }; },
          async resetPasswordForEmail(email) { S.log.push(['reset', email]); return { error: null }; },
          async updateUser({ password }) { const u = S.users.find(x => x.id === S.session.user.id); u.senha = password; S.log.push(['senha']); return { error: null }; }
        },
        storage: {
          from() {
            return {
              async upload(p, file, o) { if (S.files.has(p) && !(o && o.upsert)) return { error: { message: 'exists' } }; if (S.files.has(p) && o && o.upsert) return { error: { message: 'new row violates row-level security policy' } }; S.files.set(p, file); S.log.push(['upload', p]); return { data: { path: p }, error: null }; },
              async download(p) { const f = S.files.get(p); return f ? { data: f, error: null } : { data: null, error: { message: 'not found', status: 404 } }; },
              async list(pasta, o) { const n = (o && o.search) || ''; return { data: [...S.files.keys()].filter(k => k.startsWith(pasta + '/') && k.slice(pasta.length + 1).includes(n)).map(k => ({ name: k.slice(pasta.length + 1) })), error: null }; },
              async remove(ps) { ps.forEach(p => S.files.delete(p)); S.log.push(['remove', ...ps]); return { error: null }; }
            };
          }
        }
      };
    }
  };
})();
