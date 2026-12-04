// =====================================================================
// HUB de Eventos · Função "proposta" (Supabase Edge Function)
// Página pública do cliente (proposta.html): ver a proposta, aceitar ou pedir ajustes, sem login.
//   GET  ?c=<código>                                   → proposta congelada + situação (aceita, vencida…)
//   POST { c, acao:"aceitar", nome, cargo, email, cpf } → grava o aceite (uma única vez) e avisa a equipe
//   POST { c, acao:"ajuste", nome, email, texto }       → grava o pedido de ajuste e avisa a equipe
// O cliente só enxerga a proposta do próprio código. Publicar com "Verify JWT" desligado.
// Precisa do script sql/15_propostas_aceite.sql. E-mail: usa RESEND_API_KEY e ALERTA_EMAIL (opcional).
// =====================================================================

const URL_SB = Deno.env.get("SUPABASE_URL") ?? "";
const SERVICO = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
const RESEND = Deno.env.get("RESEND_API_KEY") ?? "";
const RESEND_URL = Deno.env.get("RESEND_URL") ?? "https://api.resend.com/emails";
const ALERTA = Deno.env.get("ALERTA_EMAIL") ?? "";
const REMETENTE = Deno.env.get("EMAIL_REMETENTE") ?? "HUB de Eventos <contato@hubevent.com.br>";
const HUB = Deno.env.get("HUB_URL") ?? "https://hubevent.com.br/Bfrees";
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info", "Access-Control-Allow-Methods": "GET, POST, OPTIONS" };
const resp = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { ...CORS, "Content-Type": "application/json" } });
const adm = { apikey: SERVICO, Authorization: `Bearer ${SERVICO}`, "Content-Type": "application/json" };
const esc = (s: unknown) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));
const limpa = (s: unknown, n: number) => String(s ?? "").replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, n);
const limpaTexto = (s: unknown, n: number) => String(s ?? "").replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, " ").trim().slice(0, n);
const R = (v: number) => "R$ " + (+v || 0).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

async function lerDoc(col: string, id: string) {
  const r = await fetch(`${URL_SB}/rest/v1/docs?col=eq.${encodeURIComponent(col)}&id=eq.${encodeURIComponent(id)}&select=data,version`, { headers: adm });
  if (!r.ok) throw new Error(`docs ${r.status}: ${(await r.text()).slice(0, 200)}`);
  return (await r.json())[0] ?? null;
}
async function gravarNovo(col: string, id: string, data: unknown) {
  return fetch(`${URL_SB}/rest/v1/docs`, { method: "POST", headers: { ...adm, Prefer: "return=minimal" }, body: JSON.stringify({ col, id, data, version: 1 }) });
}
async function atualizar(col: string, id: string, data: unknown, versao: number) {
  const r = await fetch(`${URL_SB}/rest/v1/docs?col=eq.${encodeURIComponent(col)}&id=eq.${encodeURIComponent(id)}&version=eq.${versao}`, {
    method: "PATCH", headers: { ...adm, Prefer: "return=representation" }, body: JSON.stringify({ data, version: versao + 1, updated_at: new Date().toISOString() }) });
  if (!r.ok) throw new Error(`docs ${r.status}: ${(await r.text()).slice(0, 200)}`);
  return ((await r.json()) as unknown[]).length > 0;
}
const hojeBR = () => new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10);
const vencida = (p: Record<string, unknown>) => !!p.validaAte && hojeBR() > String(p.validaAte);
async function hash(p: Record<string, unknown>) {
  const base = JSON.stringify({ n: p.numero, v: p.versao, c: p.cliente, e: p.evento, i: p.itens, r: p.resumo, pg: p.pagamento, ob: p.observacoes, va: p.validaAte });
  const h = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(base)));
  return [...h].map((b) => b.toString(16).padStart(2, "0")).join("");
}
function publico(p: Record<string, unknown>) {
  const { eventoId: _e, planilhaId: _p, enviadoPor: _ep, visitas: _v, ultimaVisita: _u, ...resto } = p;
  return { ...resto, ajustes: ((p.ajustes as unknown[]) || []).length };
}
async function email(para: string[], assunto: string, html: string) {
  const dest = [...new Set(para.filter((x) => /.+@.+\..+/.test(x)))];
  if (!RESEND || !dest.length) return;
  try { await fetch(RESEND_URL, { method: "POST", headers: { Authorization: `Bearer ${RESEND}`, "Content-Type": "application/json" }, body: JSON.stringify({ from: REMETENTE, to: dest, subject: assunto, html }) }); }
  catch (e) { console.warn("email", e); }
}
const moldura = (titulo: string, corpo: string) => `<div style="font:15px/1.5 Arial,sans-serif;color:#24204E;max-width:560px"><div style="background:#24204E;color:#fff;padding:14px 18px;border-bottom:4px solid #E8810A;font-weight:700">${titulo}</div><div style="padding:16px 18px;border:1px solid #e3e2ee;border-top:0">${corpo}<p style="margin:16px 0 0"><a href="${HUB}" style="background:#E8810A;color:#fff;padding:10px 16px;border-radius:8px;text-decoration:none;font-weight:600">Abrir o HUB</a></p></div></div>`;
async function registro(p: Record<string, unknown>, id: string, titulo: string, conteudo: string, decisoes = "") {
  await gravarNovo("registros", id, { id, eventoId: p.eventoId, tipo: "Proposta", data: hojeBR(), titulo, origem: "Cliente", participantes: "", conteudo, decisoes, criadoEm: Date.now(), criadoPor: "cliente" });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (!URL_SB || !SERVICO) return resp({ error: "função sem configuração do Supabase" }, 500);
  try {
    const u = new URL(req.url);
    let corpo: Record<string, unknown> = {};
    if (req.method === "POST") { try { corpo = await req.json(); } catch { return resp({ error: "pedido inválido" }, 400); } }
    const c = String(req.method === "GET" ? u.searchParams.get("c") ?? "" : corpo.c ?? "");
    if (!/^[A-Za-z0-9_-]{16,64}$/.test(c)) return resp({ error: "link inválido" }, 400);
    const d = await lerDoc("propostas", c);
    if (!d) return resp({ error: "proposta não encontrada" }, 404);
    const p = d.data as Record<string, unknown>;
    const ac = await lerDoc("aceites", c);
    const aceite = ac ? (({ nome, cargo, email, em, codigo, ipMascarado }) => ({ nome, cargo, email, em, codigo, ip: ipMascarado }))(ac.data as Record<string, string>) : null;

    if (req.method === "GET") {
      // conta a visita (sem travar a resposta se der conflito)
      if (u.searchParams.get("previa") !== "1") try { await atualizar("propostas", c, { ...p, visitas: (+(p.visitas as number) || 0) + 1, ultimaVisita: Date.now() }, d.version); } catch (_) { /* ok */ }
      return resp({ proposta: publico(p), aceite, vencida: vencida(p), substituida: p.status === "substituida" });
    }
    if (req.method !== "POST") return resp({ error: "método não permitido" }, 405);
    const acao = String(corpo.acao ?? "");
    const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || req.headers.get("cf-connecting-ip") || "";
    const ipMascarado = ip.includes(".") ? ip.split(".").slice(0, 2).join(".") + ".xxx.xxx" : ip ? ip.split(":").slice(0, 3).join(":") + ":…" : "";
    const ua = limpa(req.headers.get("user-agent"), 300);
    const equipe = [ALERTA, String((p.enviadoPor as Record<string, string>)?.email ?? "")];
    const num = esc(p.numero || ""), evNome = esc((p.evento as Record<string, string>)?.nome || "");

    if (acao === "aceitar") {
      if (aceite) return resp({ error: "esta proposta já foi aceita", aceite }, 409);
      if (p.status === "substituida") return resp({ error: "esta versão foi substituída por uma mais nova. Peça o link atualizado." }, 409);
      if (vencida(p)) return resp({ error: "a validade desta proposta terminou. Use \"Pedir ajustes\" para pedir uma nova versão." }, 409);
      const nome = limpa(corpo.nome, 120), cargo = limpa(corpo.cargo, 120), mail = limpa(corpo.email, 160).toLowerCase(), cpf = limpa(corpo.cpf, 20).replace(/[^\d.\-]/g, "");
      if (nome.length < 3 || !cargo || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail)) return resp({ error: "preencha nome, cargo e um e-mail válido" }, 400);
      if (corpo.concordo !== true) return resp({ error: "marque a caixa de concordância" }, 400);
      const h = await hash(p), codigo = h.slice(0, 16).toUpperCase().replace(/(.{4})(?=.)/g, "$1-");
      const em = Date.now();
      const reg = { id: c, eventoId: p.eventoId, planilhaId: p.planilhaId, versao: p.versao, numero: p.numero, total: (p.resumo as Record<string, number>)?.tot ?? 0,
        nome, cargo, email: mail, cpf, em, ip, ipMascarado, ua, hash: h, codigo, proposta: p };
      const g = await gravarNovo("aceites", c, reg);
      if (g.status === 409) return resp({ error: "esta proposta já foi aceita" }, 409);
      if (!g.ok) throw new Error(`aceites ${g.status}: ${(await g.text()).slice(0, 200)}`);
      try { const d2 = await lerDoc("propostas", c); if (d2) await atualizar("propostas", c, { ...d2.data, status: "aceita", aceiteEm: em }, d2.version); } catch (e) { console.warn("status", e); }
      const quando = new Date(em).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" });
      await registro(p, `ac_${c}`, `Proposta ${p.numero || ""} (versão ${p.versao}) aceita pelo cliente`,
        `Aceita por ${nome} (${cargo}, ${mail}${cpf ? ", CPF " + cpf : ""}) em ${quando}.\nTotal geral: ${R(reg.total)}.\nCódigo de verificação: ${codigo}. IP: ${ipMascarado}.`, "Cliente aceitou a proposta. Confirmar a mudança da oportunidade para Ganha no HUB.");
      await email(equipe, `✅ Proposta ${p.numero || ""} aceita · ${(p.evento as Record<string, string>)?.nome || ""}`,
        moldura("Proposta aceita pelo cliente", `<p><b>${esc(nome)}</b> (${esc(cargo)}, ${esc(mail)}) aceitou a proposta <b>${num}</b> (versão ${esc(p.versao)}) de <b>${evNome}</b> em ${esc(quando)}.</p><p>Total geral: <b>${R(reg.total)}</b><br>Código de verificação: ${codigo}</p><p>No HUB, confira o aceite no Orçamento do job e confirme a mudança para <b>Ganha</b>.</p>`));
      return resp({ ok: true, aceite: { nome, cargo, email: mail, em, codigo, ip: ipMascarado } });
    }

    if (acao === "ajuste") {
      if (aceite) return resp({ error: "esta proposta já foi aceita" }, 409);
      const nome = limpa(corpo.nome, 120), mail = limpa(corpo.email, 160).toLowerCase(), texto = limpaTexto(corpo.texto, 3000);
      if (nome.length < 3 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail) || texto.length < 3) return resp({ error: "preencha nome, e-mail e o que precisa ajustar" }, 400);
      const ajustes = ((p.ajustes as unknown[]) || []);
      if (ajustes.length >= 20) return resp({ error: "limite de pedidos atingido. Fale direto com a equipe." }, 429);
      const em = Date.now(), novo = { nome, email: mail, texto, em, ip: ipMascarado };
      let ok = false;
      for (let i = 0; i < 3 && !ok; i++) { const d2 = await lerDoc("propostas", c); ok = await atualizar("propostas", c, { ...d2.data, status: d2.data.status === "substituida" ? "substituida" : "ajuste", ajustes: [...(d2.data.ajustes || []), novo] }, d2.version); }
      if (!ok) throw new Error("não foi possível gravar o pedido");
      await registro(p, `aj_${c}_${em}`, `Cliente pediu ajustes na proposta ${p.numero || ""} (versão ${p.versao})`, `${nome} (${mail}):\n${texto}`);
      await email(equipe, `✎ Pedido de ajuste · proposta ${p.numero || ""} · ${(p.evento as Record<string, string>)?.nome || ""}`,
        moldura("Cliente pediu ajustes na proposta", `<p><b>${esc(nome)}</b> (${esc(mail)}) pediu ajustes na proposta <b>${num}</b> (versão ${esc(p.versao)}) de <b>${evNome}</b>:</p><blockquote style="border-left:3px solid #E8810A;margin:0;padding:4px 12px;white-space:pre-line">${esc(texto)}</blockquote>`));
      return resp({ ok: true });
    }
    return resp({ error: "ação inválida" }, 400);
  } catch (err) {
    console.error("proposta", err);
    return resp({ error: "não foi possível concluir agora. Tente de novo em instantes." }, 500);
  }
});
