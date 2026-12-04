// =====================================================================
// HUB de Eventos · Função "usuario" (Supabase Edge Function)
// Congelar, reativar e excluir o login de uma pessoa (tela Acessos e papéis).
// Só o administrador do HUB (perfis.is_admin, ativo) consegue usar, e nunca sobre si mesmo.
//   { acao: "congelar",  legacy_id }  → perfis.ativo = false + bloqueia o login no Supabase
//   { acao: "reativar",  legacy_id }  → perfis.ativo = true  + libera o login
//   { acao: "excluir",   legacy_id }  → só para quem já está congelado: apaga a conta de login
//                                       e o pré-cadastro. O histórico (tarefas, custos,
//                                       atividades, nome na equipe) continua no HUB.
// Publicar com "Verify JWT" desligado (a função confere o login do administrador).
// Precisa do script sql/14_congelar_usuarios.sql.
// =====================================================================

const URL_SB = Deno.env.get("SUPABASE_URL") ?? "";
const SERVICO = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const resp = (c: unknown, s = 200) => new Response(JSON.stringify(c), { status: s, headers: { ...CORS, "Content-Type": "application/json" } });
const adm = { apikey: SERVICO, Authorization: `Bearer ${SERVICO}`, "Content-Type": "application/json" };

async function perfil(filtro: string) {
  const r = await fetch(`${URL_SB}/rest/v1/perfis?${filtro}&select=user_id,legacy_id,nome,email,is_admin,ativo`, { headers: adm });
  if (!r.ok) throw new Error(`perfis ${r.status}: ${(await r.text()).slice(0, 200)}`);
  return (await r.json())[0] ?? null;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return resp({ error: "método não permitido" }, 405);
  if (!URL_SB || !SERVICO) return resp({ error: "função sem configuração do Supabase" }, 500);
  try {
    // 1. quem pede: logado, administrador e ativo
    const u = await fetch(`${URL_SB}/auth/v1/user`, { headers: { Authorization: req.headers.get("authorization") ?? "", apikey: req.headers.get("apikey") ?? SERVICO } });
    if (!u.ok) return resp({ error: "faça login no HUB" }, 401);
    const eu = await u.json();
    const meu = await perfil(`user_id=eq.${eu.id}`);
    if (!meu?.is_admin || meu.ativo === false) return resp({ error: "só o administrador pode fazer isso" }, 403);

    // 2. sobre quem e o quê
    let corpo: { acao?: string; legacy_id?: string };
    try { corpo = await req.json(); } catch { return resp({ error: "pedido inválido" }, 400); }
    const acao = String(corpo.acao ?? ""), alvoId = String(corpo.legacy_id ?? "");
    if (!["congelar", "reativar", "excluir"].includes(acao)) return resp({ error: "ação inválida" }, 400);
    if (!/^[\w-]{3,80}$/.test(alvoId)) return resp({ error: "pessoa inválida" }, 400);
    const alvo = await perfil(`legacy_id=eq.${encodeURIComponent(alvoId)}`);
    if (!alvo) return resp({ error: "login não encontrado" }, 404);
    if (alvo.user_id === meu.user_id) return resp({ error: "você não pode fazer isso com o seu próprio login" }, 400);

    const ban = (duracao: string) => fetch(`${URL_SB}/auth/v1/admin/users/${alvo.user_id}`, { method: "PUT", headers: adm, body: JSON.stringify({ ban_duration: duracao }) });
    const marcar = (ativo: boolean) => fetch(`${URL_SB}/rest/v1/perfis?user_id=eq.${alvo.user_id}`, {
      method: "PATCH", headers: { ...adm, Prefer: "return=minimal" }, body: JSON.stringify({ ativo, desativado_em: ativo ? null : new Date().toISOString() }) });

    if (acao === "congelar") {
      const m = await marcar(false); if (!m.ok) throw new Error(`perfis ${m.status}: ${(await m.text()).slice(0, 200)}`);
      const b = await ban("876000h"); // ~100 anos: o login não renova mais
      if (!b.ok) console.warn("ban", b.status, (await b.text()).slice(0, 200));
      return resp({ ok: true, acao, nome: alvo.nome });
    }
    if (acao === "reativar") {
      const b = await ban("none"); if (!b.ok) console.warn("unban", b.status, (await b.text()).slice(0, 200));
      const m = await marcar(true); if (!m.ok) throw new Error(`perfis ${m.status}: ${(await m.text()).slice(0, 200)}`);
      return resp({ ok: true, acao, nome: alvo.nome });
    }
    // excluir: só quem já está congelado
    if (alvo.ativo !== false) return resp({ error: "congele o acesso antes de excluir o login" }, 400);
    if (alvo.email) {
      const p = await fetch(`${URL_SB}/rest/v1/pre_cadastro?email=ilike.${encodeURIComponent(alvo.email)}`, { method: "DELETE", headers: { ...adm, Prefer: "return=minimal" } });
      if (!p.ok) console.warn("pre_cadastro", p.status, (await p.text()).slice(0, 200));
    }
    const d = await fetch(`${URL_SB}/auth/v1/admin/users/${alvo.user_id}`, { method: "DELETE", headers: adm });
    if (!d.ok) throw new Error(`auth ${d.status}: ${(await d.text()).slice(0, 200)}`);
    // o perfil sai junto (on delete cascade); confere e remove se ainda existir
    await fetch(`${URL_SB}/rest/v1/perfis?user_id=eq.${alvo.user_id}`, { method: "DELETE", headers: { ...adm, Prefer: "return=minimal" } });
    return resp({ ok: true, acao, nome: alvo.nome });
  } catch (err) {
    console.error("usuario", err);
    return resp({ error: (err as Error).message }, 500);
  }
});
