// =====================================================================
// HUB de Eventos · Função "convite" (Supabase Edge Function)
// Gera um link de acesso (convite ou nova senha) para o administrador
// mandar por WhatsApp, sem depender de e-mail.
// Só o administrador do HUB (perfis.is_admin) consegue usar.
// Usa a chave de serviço que o Supabase já coloca nas funções
// (SUPABASE_SERVICE_ROLE_KEY): ela nunca sai do servidor.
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

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return resp({ error: "método não permitido" }, 405);
  if (!URL_SB || !SERVICO) return resp({ error: "função sem configuração do Supabase" }, 500);

  // 1. Quem está pedindo? Precisa estar logado e ser administrador.
  const auth = req.headers.get("authorization") ?? "";
  const u = await fetch(`${URL_SB}/auth/v1/user`, { headers: { Authorization: auth, apikey: req.headers.get("apikey") ?? SERVICO } });
  if (!u.ok) return resp({ error: "faça login no HUB" }, 401);
  const eu = await u.json();
  const p = await fetch(`${URL_SB}/rest/v1/perfis?user_id=eq.${eu.id}&select=is_admin`, { headers: adm });
  const perf = p.ok ? await p.json() : [];
  if (!perf[0]?.is_admin) return resp({ error: "só o administrador pode gerar links" }, 403);

  // 2. Para quem?
  let corpo: { email?: string; redirectTo?: string };
  try { corpo = await req.json(); } catch { return resp({ error: "pedido inválido" }, 400); }
  const email = String(corpo.email ?? "").trim().toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return resp({ error: "e-mail inválido" }, 400);
  const pc = await fetch(`${URL_SB}/rest/v1/pre_cadastro?email=eq.${encodeURIComponent(email)}&select=nome`, { headers: adm });
  const pre = pc.ok ? await pc.json() : [];
  if (!pre.length) return resp({ error: "este e-mail não está no pré-cadastro do HUB" }, 400);
  const redirect = String(corpo.redirectTo ?? "");

  // 3. Gera o link: convite para quem ainda não tem login; nova senha para quem já tem.
  const gerar = (type: string) => fetch(`${URL_SB}/auth/v1/admin/generate_link`, {
    method: "POST", headers: adm, body: JSON.stringify({ type, email, redirect_to: redirect || undefined }),
  });
  let tipo = "invite";
  let r = await gerar("invite");
  if (!r.ok) { tipo = "recovery"; r = await gerar("recovery"); }
  if (!r.ok) { const t = await r.text(); console.error("generate_link", r.status, t.slice(0, 300)); return resp({ error: "não foi possível gerar o link" }, 502); }
  const out = await r.json();
  const link = out.action_link ?? out.properties?.action_link;
  const token = out.hashed_token ?? out.properties?.hashed_token;
  if (!link && !token) return resp({ error: "o Supabase não devolveu o link" }, 502);
  // token: o HUB monta um link próprio que só é usado quando a pessoa clica em "Continuar"
  // (pré-visualizações do WhatsApp/e-mail não gastam o link)
  return resp({ link, token, tipo, nome: pre[0].nome });
});
