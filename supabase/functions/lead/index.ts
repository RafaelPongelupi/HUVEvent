// =====================================================================
// Calculadora "Quanto custa seu evento" · Função "lead" (Supabase Edge Function)
// Única porta de entrada dos leads: confere o captcha da Cloudflare (Turnstile),
// limita envios repetidos e grava em public.leads_calculadora com a chave de serviço.
// Depois do sql/09, visitantes não conseguem mais gravar direto na tabela.
//
// Segredos usados (Supabase → Edge Functions → Secrets):
//   TURNSTILE_SECRET  (obrigatório; Secret Key do widget "Calculadora" na Cloudflare)
//   RESEND_API_KEY    (opcional; liga os e-mails. Sem ela, nada é enviado e o resto funciona)
//   ALERTA_EMAIL      (opcional; quem recebe aviso de lead quente, separados por vírgula)
//   EMAIL_REMETENTE   (opcional; padrão "Quanto Custa Meu Evento <contato@hubevent.com.br>")
// SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY já existem em toda função.
// Nos detalhes da função, desligue "Verify JWT" (visitantes não têm login).
// =====================================================================

const URL_SB = Deno.env.get("SUPABASE_URL") ?? "";
const SERVICO = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
const SEGREDO = Deno.env.get("TURNSTILE_SECRET") ?? "";
const VERIFICAR = Deno.env.get("TURNSTILE_VERIFICAR_URL") ?? "https://challenges.cloudflare.com/turnstile/v0/siteverify"; // só para testes
const RESEND = Deno.env.get("RESEND_API_KEY") ?? "";
const RESEND_URL = Deno.env.get("RESEND_URL") ?? "https://api.resend.com/emails"; // só para testes
const ALERTA = (Deno.env.get("ALERTA_EMAIL") ?? "").split(",").map((x) => x.trim()).filter(Boolean);
const REMETENTE = Deno.env.get("EMAIL_REMETENTE") ?? "Quanto Custa Meu Evento <contato@hubevent.com.br>";
const RESPONDER_A = "contato@hubevent.com.br";
const WHATSAPP = "5511965748646";
const PAINEL = "https://hubevent.com.br/leads";
const CALCULADORA = "https://hubevent.com.br/custaseuevento";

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

// ---------- E-mails (Resend) ----------
const h = (v: unknown) => String(v ?? "").replace(/[&<>"']/g, (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]!));
const curto = (v: unknown) => {
  const n = Number(v);
  if (!n) return "";
  return n >= 1e6 ? "R$ " + (n / 1e6).toLocaleString("pt-BR", { maximumFractionDigits: 2 }) + " mi" : "R$ " + Math.round(n / 1e3).toLocaleString("pt-BR") + " mil";
};
const quente = (l: Record<string, unknown>) => l.prioridade === "Alta" || l.prioridade === "Estratégica";

async function enviar(para: string[], assunto: string, html: string, texto: string, responder?: string) {
  if (!RESEND || !para.length) return;
  try {
    const r = await fetch(RESEND_URL, {
      method: "POST",
      headers: { Authorization: `Bearer ${RESEND}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: REMETENTE, to: para, subject: assunto, html, text: texto, reply_to: responder ?? RESPONDER_A }),
    });
    if (!r.ok) console.error("e-mail nao enviado:", r.status, (await r.text()).slice(0, 300));
  } catch (e) { console.error("e-mail falhou:", String(e)); }
}
// Roda o envio sem atrasar a resposta ao visitante
function depois(p: Promise<unknown>) {
  // deno-lint-ignore no-explicit-any
  const rt = (globalThis as any).EdgeRuntime;
  if (rt?.waitUntil) rt.waitUntil(p); else return p;
}

const moldura = (titulo: string, corpo: string) => `<!doctype html><html><body style="margin:0;background:#f3f1fa;font-family:Arial,Helvetica,sans-serif;color:#1d1a2e">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f3f1fa;padding:24px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:12px;overflow:hidden">
<tr><td style="background:#392392;color:#ffffff;padding:20px 28px;font-size:13px;letter-spacing:.08em;text-transform:uppercase;font-weight:bold">${h(titulo)}</td></tr>
<tr><td style="padding:28px;font-size:15px;line-height:1.55">${corpo}</td></tr>
</table></td></tr></table></body></html>`;
const linha = (k: string, v: unknown) => v === undefined || v === null || v === "" ? "" : `<tr><td style="padding:6px 12px 6px 0;color:#6b6780;font-size:13px;vertical-align:top;white-space:nowrap">${h(k)}</td><td style="padding:6px 0;font-size:14px">${h(v)}</td></tr>`;

function emailLead(l: Record<string, unknown>) {
  const nome = String(l.nome ?? "").split(" ")[0];
  const faixa = `${curto(l.estimativa_min)} a ${curto(l.estimativa_max)}`;
  const wa = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(`Olá, vim pelo site Quanto custa seu evento. Fiz a estimativa de ${l.formato ?? "evento"} (${faixa}) e gostaria de conversar.`)}`;
  const detalhes = [l.publico && `${l.publico} pessoas por dia`, l.area_m2 && `${l.area_m2} m²`, l.dias && `${l.dias} ${Number(l.dias) > 1 ? "dias" : "dia"}`, l.padrao && `padrão ${l.padrao}`].filter(Boolean).join(" · ");
  const corpo = `<p style="margin:0 0 16px">Olá, ${h(nome)}!</p>
<p style="margin:0 0 20px">Aqui está a estimativa que você fez na calculadora <b>Quanto Custa Meu Evento</b>.</p>
<div style="background:#f3f1fa;border-radius:10px;padding:18px 20px;margin:0 0 20px">
<div style="font-size:13px;color:#6b6780">${h(l.formato)}</div>
<div style="font-size:26px;font-weight:bold;color:#392392;margin:4px 0">${h(faixa)}</div>
<div style="font-size:13px;color:#6b6780">Valor de referência: ${h(curto(l.estimativa_ref))}</div></div>
<table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 0 20px">${linha("Evento", detalhes)}${linha("Local", [l.cidade_evento, l.tipo_local].filter(Boolean).join(" · "))}${linha("Prazo", l.prazo)}${linha("Na conta", l.escopo)}</table>
<p style="margin:0 0 20px">A faixa é uma estimativa a partir de orçamentos reais de eventos corporativos. Para chegar ao valor do seu evento, com fornecedores e escolhas definidas, fale com a gente:</p>
<p style="margin:0 0 24px"><a href="${wa}" style="display:inline-block;background:#1f8f4e;color:#ffffff;text-decoration:none;font-weight:bold;padding:12px 20px;border-radius:8px">Conversar no WhatsApp</a></p>
<p style="margin:0 0 6px;font-size:13px;color:#6b6780">Quer refazer a conta com outras escolhas? <a href="${CALCULADORA}" style="color:#392392">Abrir a calculadora</a></p>
<p style="margin:16px 0 0;font-size:12px;color:#8a869b">BFrees · eventos corporativos. Você recebeu esta mensagem porque fez uma estimativa em hubevent.com.br/custaseuevento. Para falar com a gente, é só responder este e-mail.</p>`;
  const texto = `Olá, ${nome}!\n\nSua estimativa na calculadora Quanto Custa Meu Evento:\n${l.formato ?? ""}: ${faixa} (referência ${curto(l.estimativa_ref)})\n${detalhes}\n\nPara chegar ao valor do seu evento, fale com a gente no WhatsApp: ${wa}\n\nBFrees · eventos corporativos`;
  return enviar([String(l.email)], `Sua estimativa de evento: ${faixa}`, moldura("Quanto Custa Meu Evento", corpo), texto);
}

function emailAlerta(l: Record<string, unknown>, motivo: string) {
  const faixa = `${curto(l.estimativa_min)} a ${curto(l.estimativa_max)}`;
  const corpo = `<p style="margin:0 0 6px;font-size:13px;color:#6b6780">${h(motivo)}</p>
<p style="margin:0 0 4px;font-size:20px;font-weight:bold">${h(l.nome)} · ${h(l.empresa)}</p>
<p style="margin:0 0 18px;color:#6b6780">${h(l.cargo)}</p>
<table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 0 20px">
${linha("Prioridade", l.prioridade)}${linha("E-mail", l.email)}${linha("Telefone", l.telefone)}${linha("Cidade", l.cidade_lead)}
${linha("Formato", l.formato)}${linha("Faixa", faixa)}${linha("Público", l.publico ? l.publico + " pessoas por dia" : "")}${linha("Local", [l.cidade_evento, l.tipo_local].filter(Boolean).join(" · "))}${linha("Prazo", l.prazo)}
${linha("Origem", [l.origem, l.origem_campanha].filter(Boolean).join(" · "))}</table>
<p style="margin:0"><a href="${PAINEL}" style="display:inline-block;background:#392392;color:#ffffff;text-decoration:none;font-weight:bold;padding:12px 20px;border-radius:8px">Abrir o painel de leads</a></p>`;
  const texto = `${motivo}\n${l.nome} · ${l.empresa} (${l.cargo ?? ""})\nPrioridade: ${l.prioridade}\n${l.email} · ${l.telefone ?? ""}\n${l.formato}: ${faixa}\nPainel: ${PAINEL}`;
  return enviar(ALERTA, `${motivo}: ${l.empresa ?? l.nome} · ${faixa}`, moldura("Lead da calculadora", corpo), texto, String(l.email ?? "") || undefined);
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
    const doDia = await contar(`evento=eq.lead&email=eq.${encodeURIComponent(email)}&criado_em=gte.${encodeURIComponent(dia)}`);
    if (doDia >= LIMITE_EMAIL_DIA) return resp({ erro: "limite" }, 429);

    const r = await banco("leads_calculadora?select=id", { method: "POST", headers: { Prefer: "return=representation" }, body: JSON.stringify(linha) });
    if (!r.ok) { const t = (await r.text()).slice(0, 300); console.error("lead nao gravado:", t); return resp({ erro: "dados", detalhe: t }, 400); }
    const [{ id }] = await r.json();
    // E-mail para quem calculou (no máximo um por dia por endereço) e aviso de lead quente para a equipe
    const envios: Promise<unknown>[] = [];
    if (doDia === 0) envios.push(emailLead(linha));
    if (doDia === 0 && quente(linha)) envios.push(emailAlerta(linha, `Lead ${linha.prioridade} na calculadora`));
    if (envios.length) await depois(Promise.all(envios));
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
    if (g.ok && corpo.tipo === "pedido_proposta") await depois(emailAlerta(lead, "Pediu proposta na calculadora"));
    return g.ok ? resp({ ok: true }) : resp({ erro: "dados" }, 400);
  }

  return resp({ erro: "tipo" }, 400);
});
