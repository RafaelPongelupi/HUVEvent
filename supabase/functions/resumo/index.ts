// HUB de Eventos · Resumo diário por e-mail (fase 2 da central de avisos)
//
// Envia, para cada pessoa da equipe que tem algo pendente, um e-mail curto com:
//   atrasadas · para hoje · novidades (avisos ainda não lidos) — e o link para o HUB.
// Quem não tem nada pendente não recebe nada. Cada pessoa pode desligar o resumo no sino do HUB.
//
// Quem chama:
//   • o agendamento do banco (pg_cron), em dias úteis às 8h, com o cabeçalho x-hub-segredo
//   • o administrador, pelo HUB: { "modo": "teste" } envia só para ele mesmo;
//     { "modo": "simular" } devolve quem receberia, sem enviar nada.
// Envia no máximo uma rodada por dia (marca em docs: config/resumo-envio). Histórico de cada dia em docs: resumos/<dia>.
//
// Segredos (Edge Functions → Secrets):
//   RESEND_API_KEY     chave do Resend (o domínio hubevent.com.br precisa estar verificado lá)
//   RESUMO_SEGREDO     texto qualquer, o mesmo colado no script sql/12_resumo_diario.sql
//   EMAIL_REMETENTE    opcional (padrão: HUB de Eventos <contato@hubevent.com.br>)
//   HUB_URL            opcional (padrão: https://hubevent.com.br/Bfrees)
// "Verify JWT" desligado (a função confere o segredo ou o login do administrador).

const URL_SB = Deno.env.get("SUPABASE_URL") ?? "";
const SERVICO = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
const RESEND = Deno.env.get("RESEND_API_KEY") ?? "";
const RESEND_URL = Deno.env.get("RESEND_URL") ?? "https://api.resend.com/emails";
const SEGREDO = Deno.env.get("RESUMO_SEGREDO") ?? "";
const REMETENTE = Deno.env.get("EMAIL_REMETENTE") ?? "HUB de Eventos <contato@hubevent.com.br>";
const HUB = Deno.env.get("HUB_URL") ?? "https://hubevent.com.br/Bfrees";

const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-hub-segredo" };
const resp = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { ...CORS, "Content-Type": "application/json" } });
const adm = { apikey: SERVICO, Authorization: `Bearer ${SERVICO}` };

type Doc = { col: string; id: string; data: Record<string, any> };
const norm = (x: unknown) => String(x ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").trim().toLowerCase();
const esc = (x: unknown) => String(x ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));
// "hoje" no fuso de São Paulo, em AAAA-MM-DD
const hojeSP = () => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date());
const dias = (iso: string, hoje: string) => Math.round((Date.parse(iso.slice(0, 10) + "T00:00:00Z") - Date.parse(hoje + "T00:00:00Z")) / 864e5);
const fd = (iso: string) => { const [y, m, d] = String(iso).slice(0, 10).split("-"); return d && m ? `${d}/${m}` : ""; };
const brl = (n: number) => (Number(n) || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const ABERTAS = new Set(["lead", "qualificado", "briefing", "proposta", "negociacao"]);

async function rest(caminho: string, init: RequestInit = {}) {
  const r = await fetch(`${URL_SB}/rest/v1/${caminho}`, { ...init, headers: { ...adm, ...(init.headers ?? {}) } });
  if (!r.ok) throw new Error(`${caminho.split("?")[0]}: ${r.status} ${await r.text()}`);
  return r;
}
async function docs(filtro: string): Promise<Doc[]> {
  const out: Doc[] = [];
  for (let de = 0; ; de += 1000) {
    const r = await rest(`docs?select=col,id,data&${filtro}&order=col,id`, { headers: { Range: `${de}-${de + 999}` } });
    const lote = await r.json(); out.push(...lote);
    if (lote.length < 1000) return out;
  }
}

type Linha = { titulo: string; sub: string };
type Resumo = { nome: string; email: string; atr: Linha[]; hoje: Linha[]; novas: Linha[] };

async function montar(): Promise<Resumo[]> {
  const hoje = hojeSP(), agora = Date.now();
  const [perfis, base, priv] = await Promise.all([
    rest("perfis?select=user_id,legacy_id,nome,email").then((r) => r.json()),
    docs("col=in.(pessoas,vinculos,eventos,tarefas,orcamento,avisos)"),
    docs("col=like.carteiras/*"),
  ]);
  const por = (c: string) => base.filter((d) => d.col === c).map((d) => ({ ...d.data, id: d.id }));
  const pessoas = por("pessoas"), vinc = new Map(por("vinculos").map((v) => [v.id, v]));
  const eventos = new Map(por("eventos").map((e) => [e.id, e]));
  const ativo = (id: string) => { const e = eventos.get(id); return !!e && !["Perdido", "Concluído"].includes(e.status); };
  const evn = (id: string) => eventos.get(id)?.nome ?? "";
  const tarefas = por("tarefas").filter((t) => t.status !== "Concluída" && ativo(t.eventoId));
  const custos = por("orcamento").filter((x) => x.pagamento !== "Pago" && x.dataPagamento && ativo(x.eventoId));
  const avisos = por("avisos").filter((a) => typeof a.ts === "number" && a.ts > agora - 3 * 864e5);
  const privDe = (legacy: string, nome: string) => priv.filter((d) => d.col === `carteiras/${legacy}/${nome}`);

  const lista: Resumo[] = [];
  for (const p of perfis) {
    if (!p.email || !p.legacy_id) continue;
    // mesmas regras do HUB para achar "as minhas pessoas": pelo e-mail; se não houver, pelo nome vinculado
    let ids = new Set(pessoas.filter((x) => norm(x.email) === norm(p.email)).map((x) => x.id));
    const v = vinc.get(p.legacy_id);
    if (!ids.size && v?.nome) ids = new Set(pessoas.filter((x) => norm(x.nome) === norm(v.nome)).map((x) => x.id));
    const prefs = privDe(p.legacy_id, "leituras").find((d) => d.id === "email")?.data ?? {};
    if (prefs.resumoDiario === false) continue;
    const leit = privDe(p.legacy_id, "leituras").find((d) => d.id === "avisos")?.data ?? {};
    const lidos = new Set<string>(Array.isArray(leit.lidos) ? leit.lidos : []), lidoAte = Number(leit.lidoAte) || 0;
    const r: Resumo = { nome: v?.nome || p.nome || "", email: p.email, atr: [], hoje: [], novas: [] };

    for (const t of tarefas.filter((t) => ids.has(t.responsavelId) && t.prazo).sort((a, b) => String(a.prazo).localeCompare(String(b.prazo)))) {
      const d = dias(t.prazo, hoje);
      if (d < 0) r.atr.push({ titulo: t.titulo, sub: `${evn(t.eventoId)} · atrasada ${-d} dia(s) (${fd(t.prazo)})` });
      else if (d === 0) r.hoje.push({ titulo: t.titulo, sub: `${evn(t.eventoId)} · vence hoje` });
    }
    for (const x of custos.filter((x) => ids.has(x.responsavelFinId))) {
      const d = dias(x.dataPagamento, hoje), valor = brl(Number(x.valorFechado) || Number(x.custoRealizado) || Number(x.custoPrevisto) || 0); // mesma regra do HUB
      if (d < 0) r.atr.push({ titulo: `Pagamento: ${x.item}`, sub: `${evn(x.eventoId)} · ${valor} · vencido desde ${fd(x.dataPagamento)}` });
      else if (d === 0) r.hoje.push({ titulo: `Pagamento: ${x.item}`, sub: `${evn(x.eventoId)} · ${valor} · vence hoje` });
    }
    for (const o of privDe(p.legacy_id, "oportunidades").map((d) => d.data)) {
      if (!ABERTAS.has(o.etapa) || !o.proximoPasso || !o.proximoData) continue;
      const d = dias(o.proximoData, hoje), nomeO = [o.empresa, o.titulo].filter(Boolean).join(" · ");
      if (d < 0) r.atr.push({ titulo: `Comercial: ${nomeO}`, sub: `${o.proximoPasso} · passo vencido desde ${fd(o.proximoData)}` });
      else if (d === 0) r.hoje.push({ titulo: `Comercial: ${nomeO}`, sub: `${o.proximoPasso} · para hoje` });
    }
    const frase: Record<string, string> = { atribuida: "atribuiu a você", backup: "colocou você como backup", prazo: "mudou o prazo", bloqueada: "marcou como bloqueada", desbloqueada: "desbloqueou", reaberta: "reabriu", marcado: "marcou você" };
    for (const a of avisos.filter((a) => ids.has(a.para) && a.porId !== p.legacy_id && a.ts > lidoAte && !lidos.has(a.id)).sort((a, b) => b.ts - a.ts)) {
      const extra = a.tipo === "prazo" && a.depois ? `: novo prazo ${fd(a.depois)}` : "";
      r.novas.push({ titulo: a.titulo, sub: `${a.porNome || "Alguém"} ${frase[a.tipo] ?? "atualizou"}${extra} · ${evn(a.eventoId)}` });
    }
    lista.push(r);
  }
  return lista;
}

function email(r: Resumo) {
  const n = { atr: r.atr.length, hoje: r.hoje.length, novas: r.novas.length };
  const primeiro = (r.nome || "").split(" ")[0];
  const partes = [n.atr && `${n.atr} atrasada(s)`, n.hoje && `${n.hoje} para hoje`, n.novas && `${n.novas} novidade(s)`].filter(Boolean);
  const assunto = `HUB · ${partes.join(", ")}`;
  const caixa = (num: number, rot: string, cor: string, fundo: string) =>
    `<td style="padding:4px"><div style="border:1px solid ${cor}55;background:${num ? fundo : "#f6f7f9"};border-radius:10px;padding:10px 12px">
      <div style="font-size:24px;font-weight:700;color:${num ? cor : "#8a94a3"};line-height:1">${num}</div><div style="font-size:12px;color:#5b6573;margin-top:3px">${rot}</div></div></td>`;
  const bloco = (titulo: string, itens: Linha[], cor: string) => !itens.length ? "" :
    `<h3 style="margin:22px 0 6px;font-size:12px;letter-spacing:.05em;text-transform:uppercase;color:#5b6573">${titulo}</h3>` +
    itens.slice(0, 12).map((i) => `<div style="border-left:3px solid ${cor};padding:6px 0 6px 10px;margin:4px 0"><div style="font-weight:600;color:#1a2230">${esc(i.titulo)}</div><div style="font-size:13px;color:#5b6573">${esc(i.sub)}</div></div>`).join("") +
    (itens.length > 12 ? `<div style="font-size:13px;color:#5b6573;padding:4px 0 0 13px">e mais ${itens.length - 12} no HUB</div>` : "");
  const html = `<!doctype html><html><body style="margin:0;background:#f2f4f7;font-family:Segoe UI,Arial,sans-serif;color:#1a2230">
  <div style="max-width:560px;margin:0 auto;padding:24px 16px"><div style="background:#fff;border-radius:14px;padding:24px">
  <div style="font-size:13px;color:#5b6573">HUB de Eventos · resumo do dia</div>
  <h1 style="font-size:20px;margin:6px 0 14px">Bom dia${primeiro ? ", " + esc(primeiro) : ""}.</h1>
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr>${caixa(n.atr, "Atrasadas", "#c62f3b", "#fbe7e9")}${caixa(n.hoje, "Para hoje", "#b86e00", "#fdf0dc")}${caixa(n.novas, "Novidades", "#2f49d1", "#e8ecfd")}</tr></table>
  ${bloco("Atrasadas", r.atr, "#c62f3b")}${bloco("Para hoje", r.hoje, "#b86e00")}${bloco("Novidades para você", r.novas, "#2f49d1")}
  <div style="margin:26px 0 6px"><a href="${HUB}" style="background:#2f49d1;color:#fff;text-decoration:none;padding:11px 18px;border-radius:8px;font-weight:600;display:inline-block">Abrir o HUB</a></div>
  </div><p style="font-size:12px;color:#8a94a3;margin:12px 4px">Você recebe este resumo nos dias úteis em que tem algo pendente. Para desligar: no HUB, clique no sino e desmarque "Resumo diário por e-mail".</p></div></body></html>`;
  const texto = [`Bom dia${primeiro ? ", " + primeiro : ""}. ${partes.join(" · ")}`, "",
    ...([["ATRASADAS", r.atr], ["PARA HOJE", r.hoje], ["NOVIDADES PARA VOCÊ", r.novas]] as [string, Linha[]][]).flatMap(([t, it]) => it.length ? [t, ...it.slice(0, 12).map((i) => `- ${i.titulo} (${i.sub})`), ""] : []),
    `Abrir o HUB: ${HUB}`].join("\n");
  return { assunto, html, texto };
}

async function enviar(para: string, e: { assunto: string; html: string; texto: string }) {
  const r = await fetch(RESEND_URL, {
    method: "POST", headers: { Authorization: `Bearer ${RESEND}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: REMETENTE, to: [para], subject: e.assunto, html: e.html, text: e.texto }),
  });
  if (!r.ok) throw new Error(`Resend ${r.status}: ${(await r.text()).slice(0, 200)}`);
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return resp({ error: "método não permitido" }, 405);
  if (!URL_SB || !SERVICO) return resp({ error: "função sem configuração do Supabase" }, 500);
  let corpo: { modo?: string } = {};
  try { corpo = await req.json(); } catch { /* sem corpo = rodada do agendamento */ }

  // quem está chamando?
  const doAgendamento = !!SEGREDO && req.headers.get("x-hub-segredo") === SEGREDO;
  let eu: { email?: string } | null = null;
  if (!doAgendamento) {
    const u = await fetch(`${URL_SB}/auth/v1/user`, { headers: { Authorization: req.headers.get("authorization") ?? "", apikey: req.headers.get("apikey") ?? SERVICO } });
    if (!u.ok) return resp({ error: "acesso negado" }, 401);
    const usr = await u.json();
    const perf = await (await rest(`perfis?user_id=eq.${usr.id}&select=is_admin,email`)).json();
    if (!perf[0]?.is_admin) return resp({ error: "só o administrador pode usar" }, 403);
    eu = { email: perf[0].email || usr.email };
  }
  const modo = doAgendamento ? "envio" : (corpo.modo === "simular" ? "simular" : "teste");

  try {
    const todos = await montar();
    if (modo === "simular") {
      return resp({ hoje: hojeSP(), pessoas: todos.map((r) => ({ nome: r.nome, email: r.email, atrasadas: r.atr.length, hoje: r.hoje.length, novidades: r.novas.length, recebe: !!(r.atr.length + r.hoje.length + r.novas.length) })) });
    }
    if (!RESEND) return resp({ error: "configure o segredo RESEND_API_KEY para enviar e-mails" }, 400);
    if (modo === "teste") {
      const meu = todos.find((r) => norm(r.email) === norm(eu?.email)) ?? { nome: "", email: eu!.email!, atr: [], hoje: [], novas: [] };
      const e = email(meu);
      await enviar(meu.email, { ...e, assunto: "[Teste] " + (meu.atr.length + meu.hoje.length + meu.novas.length ? e.assunto : "HUB · nada pendente hoje") });
      return resp({ ok: true, enviadoPara: meu.email });
    }
    // rodada do dia: uma por dia, só para quem tem algo
    const hoje = hojeSP();
    const marca = await (await rest(`docs?col=eq.config&id=eq.resumo-envio&select=data`)).json();
    if (marca[0]?.data?.dia === hoje) return resp({ ok: true, jaEnviadoHoje: true });
    await rest("docs?on_conflict=col,id", { method: "POST", headers: { "Content-Type": "application/json", Prefer: "resolution=merge-duplicates" },
      body: JSON.stringify([{ col: "config", id: "resumo-envio", data: { id: "resumo-envio", dia: hoje, inicio: Date.now() } }]) });
    let enviados = 0, sem = 0; const erros: string[] = [];
    const hist: { nome: string; email: string; atrasadas: number; hoje: number; novidades: number; ok: boolean; erro?: string }[] = [], semLista: string[] = [];
    for (const r of todos) {
      if (!(r.atr.length + r.hoje.length + r.novas.length)) { sem++; semLista.push(r.nome || r.email); continue; }
      const linha = { nome: r.nome, email: r.email, atrasadas: r.atr.length, hoje: r.hoje.length, novidades: r.novas.length, ok: true } as typeof hist[number];
      try { await enviar(r.email, email(r)); enviados++; } catch (err) { erros.push(`${r.email}: ${(err as Error).message}`); linha.ok = false; linha.erro = (err as Error).message.slice(0, 200); }
      hist.push(linha);
      await new Promise((ok) => setTimeout(ok, 600)); // respeita o limite de envios por segundo do Resend
    }
    if (erros.length) console.error("resumo: falhas", erros);
    // histórico do dia (só o administrador vê no HUB: sino › Histórico de envios)
    try { await rest("docs?on_conflict=col,id", { method: "POST", headers: { "Content-Type": "application/json", Prefer: "resolution=merge-duplicates" },
      body: JSON.stringify([{ col: "resumos", id: hoje, data: { id: hoje, dia: hoje, em: Date.now(), enviados: hist, semPendencias: semLista, falhas: erros.length } }]) }); }
    catch (err) { console.warn("resumo: histórico", err); }
    return resp({ ok: true, dia: hoje, enviados, semPendencias: sem, erros });
  } catch (err) {
    console.error("resumo", err);
    return resp({ error: (err as Error).message }, 500);
  }
});
