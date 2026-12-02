// =====================================================================
// Calculadora "Quanto custa seu evento" · Função "lead" (Supabase Edge Function)
// Única porta de entrada dos leads: confere o captcha da Cloudflare (Turnstile),
// limita envios repetidos e grava em public.leads_calculadora com a chave de serviço.
// Depois do sql/09, visitantes não conseguem mais gravar direto na tabela.
//
// Segredos usados (Supabase → Edge Functions → Secrets):
//   TURNSTILE_SECRET  (obrigatório; Secret Key do widget "Calculadora" na Cloudflare)
// SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY já existem em toda função.
// Nos detalhes da função, desligue "Verify JWT" (visitantes não têm login).
// =====================================================================

const URL_SB = Deno.env.get("SUPABASE_URL") ?? "";
const SERVICO = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
const SEGREDO = Deno.env.get("TURNSTILE_SECRET") ?? "";
const VERIFICAR = Deno.env.get("TURNSTILE_VERIFICAR_URL") ?? "https://challenges.cloudflare.com/turnstile/v0/siteverify"; // só para testes

const SITES = ["https://hubevent.com.br", "https://www.hubevent.com.br"];
const HOSTS = ["hubevent.com.br", "www.hubevent.com.br"];
const LIMITE_IP_HORA = 5;      // leads por visitante por hora
const LIMITE_EMAIL_DIA = 10;   // leads por e-mail por dia
const VALIDADE_REF_H = 48;     // horas em que o lead pode registrar proposta / compra

// Campos que o formulário pode enviar (o resto é ignorado)
const CAMPOS = [
  "prioridade", "nome", "empresa", "cargo", "email", "email_corporativo", "telefone", "cidade_lead",
  "formato", "publico", "area_m2", "dias", "montagem", "cidade_evento", "tipo_local", "locacao", "padrao",
  "escopo", "prazo", "estimativa_min", "estimativa_ref", "estimativa_max", "aceita_marketing",
  "consentimento_em", "pagina", "origem", "origem_meio", "origem_campanha", "origem_conteudo", "origem_referencia",
];
const EVENTOS = new Set(["pedido_proposta", "clique_comprar", "pagamento_retorno"]);

const cors = (origem: string) => ({
  "Access-Control-Allow-Origin": SITES.includes(origem) ? origem : SITES[0],
  "Access-Control-Allow-Headers": "apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Vary": "Origin",
});

const enc = new TextEncoder();
const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
const sha256 = async (s: string) => hex(await crypto.subtle.digest("SHA-256", enc.encode(s)));
async function assinar(msg: string): Promise<string> {
  const chave = await crypto.subtle.importKey("raw", enc.encode(SEGREDO + "|ref-lead"), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return hex(await crypto.subtle.sign("HMAC", chave, enc.encode(msg))).slice(0, 40);
}

async function banco(caminho: string, init: RequestInit = {}) {
  return await fetch(`${URL_SB}/rest/v1/${caminho}`, {
    ...init,
    headers: { apikey: SERVICO, Authorization: `Bearer ${SERVICO}`, "Content-Type": "application/json", ...(init.headers ?? {}) },
  });
}
async function contar(filtro: string): Promise<number> {
  const r = await banco(`leads_calculadora?select=id&${filtro}`, { method: "HEAD", headers: { Prefer: "count=exact" } });
  const total = (r.headers.get("content-range") ?? "*/0").split("/")[1];
  return Number(total) || 0;
}

Deno.serve(async (req) => {
  const origem = req.headers.get("origin") ?? "";
  const h = cors(origem);
  const resp = (corpo: unknown, status = 200) =>
    new Response(JSON.stringify(corpo), { status, headers: { ...h, "Content-Type": "application/json" } });

  if (req.method === "OPTIONS") return new Response("ok", { headers: h });
  if (req.method !== "POST") return resp({ erro: "metodo" }, 405);
  if (!SITES.includes(origem)) return resp({ erro: "origem" }, 403);
  if (!SEGREDO || !SERVICO || !URL_SB) return resp({ erro: "configuracao" }, 500);

  let corpo: { tipo?: string; token?: string; ref?: string; dados?: Record<string, unknown> };
  try { corpo = await req.json(); } catch { return resp({ erro: "pedido" }, 400); }

  const ip = (req.headers.get("cf-connecting-ip") ?? req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim();
  const ipHash = (await sha256(SEGREDO + "|" + ip)).slice(0, 32);

  // ---------- Lead novo: captcha + limites + gravação ----------
  if (corpo.tipo === "lead") {
    const fd = new FormData();
    fd.append("secret", SEGREDO);
    fd.append("response", String(corpo.token ?? ""));
    if (ip) fd.append("remoteip", ip);
    const v = await (await fetch(VERIFICAR, { method: "POST", body: fd })).json();
    if (!v.success || (v.hostname && !HOSTS.includes(v.hostname))) return resp({ erro: "captcha" }, 400);

    const d = corpo.dados ?? {};
    const linha: Record<string, unknown> = { evento: "lead", ip_hash: ipHash };
    for (const k of CAMPOS) if (d[k] !== undefined) linha[k] = d[k];
    const email = String(linha.email ?? "").trim().toLowerCase();
    if (!email) return resp({ erro: "dados" }, 400);
    linha.email = email;

    const hora = new Date(Date.now() - 3600e3).toISOString();
    const dia = new Date(Date.now() - 86400e3).toISOString();
    if (await contar(`evento=eq.lead&ip_hash=eq.${ipHash}&criado_em=gte.${encodeURIComponent(hora)}`) >= LIMITE_IP_HORA) return resp({ erro: "limite" }, 429);
    if (await contar(`evento=eq.lead&email=eq.${encodeURIComponent(email)}&criado_em=gte.${encodeURIComponent(dia)}`) >= LIMITE_EMAIL_DIA) return resp({ erro: "limite" }, 429);

    const r = await banco("leads_calculadora?select=id", { method: "POST", headers: { Prefer: "return=representation" }, body: JSON.stringify(linha) });
    if (!r.ok) { const t = (await r.text()).slice(0, 300); console.error("lead nao gravado:", t); return resp({ erro: "dados", detalhe: t }, 400); }
    const [{ id }] = await r.json();
    const expira = Date.now() + VALIDADE_REF_H * 3600e3;
    return resp({ ok: true, ref: `${id}.${expira}.${await assinar(`${id}.${expira}`)}` });
  }

  // ---------- Pedido de proposta, clique em comprar, volta do pagamento ----------
  if (EVENTOS.has(String(corpo.tipo))) {
    const [id, expira, assinatura] = String(corpo.ref ?? "").split(".");
    if (!id || !expira || Number(expira) < Date.now() || assinatura !== await assinar(`${id}.${expira}`)) return resp({ erro: "ref" }, 403);
    if (await contar(`lead_id=eq.${Number(id)}&evento=eq.${corpo.tipo}`) >= 1) return resp({ ok: true, repetido: true });
    const r = await banco(`leads_calculadora?select=${CAMPOS.join(",")}&id=eq.${Number(id)}&evento=eq.lead`);
    const [lead] = r.ok ? await r.json() : [];
    if (!lead) return resp({ erro: "ref" }, 404);
    const g = await banco("leads_calculadora", { method: "POST", headers: { Prefer: "return=minimal" }, body: JSON.stringify({ ...lead, evento: corpo.tipo, lead_id: Number(id), ip_hash: ipHash }) });
    return g.ok ? resp({ ok: true }) : resp({ erro: "dados" }, 400);
  }

  return resp({ erro: "tipo" }, 400);
});
