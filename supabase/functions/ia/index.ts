// =====================================================================
// HUB de Eventos · Função "ia" (Supabase Edge Function)
// Recebe o pedido do HUB, confere se a pessoa está logada e chama a API
// da Anthropic com a chave guardada em segredo (ANTHROPIC_API_KEY).
// A chave nunca vai para o navegador.
// Segredos usados (Supabase → Edge Functions → Secrets):
//   ANTHROPIC_API_KEY  (obrigatório)
//   IA_MODELO_RAPIDO / IA_MODELO_PADRAO / IA_MODELO_COMPLEXO (opcionais)
// =====================================================================

const SUPABASE_URL = Deno.env.get("SUPABASE_URL") ?? "";
const CHAVE = Deno.env.get("ANTHROPIC_API_KEY") ?? "";
const MODELOS: Record<string, string> = {
  quick: Deno.env.get("IA_MODELO_RAPIDO") ?? "claude-haiku-5-5",
  default: Deno.env.get("IA_MODELO_PADRAO") ?? "claude-sonnet-5-5",
  complex: Deno.env.get("IA_MODELO_COMPLEXO") ?? "claude-opus-5-5",
};

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const resp = (corpo: unknown, status = 200) =>
  new Response(JSON.stringify(corpo), { status, headers: { ...CORS, "Content-Type": "application/json" } });

async function usuarioLogado(req: Request): Promise<boolean> {
  const auth = req.headers.get("authorization") ?? "";
  const apikey = req.headers.get("apikey") ?? "";
  if (!auth.startsWith("Bearer ") || !SUPABASE_URL) return false;
  const r = await fetch(`${SUPABASE_URL}/auth/v1/user`, { headers: { Authorization: auth, apikey } });
  if (!r.ok) return false;
  const u = await r.json();
  return !!u?.id;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return resp({ error: "método não permitido" }, 405);
  if (!CHAVE) return resp({ error: "ANTHROPIC_API_KEY não configurada no Supabase" }, 500);
  if (!(await usuarioLogado(req))) return resp({ error: "faça login no HUB" }, 401);

  let corpo: { messages?: { role: string; content: string }[]; modelTier?: string; json?: boolean; stream?: boolean };
  try { corpo = await req.json(); } catch { return resp({ error: "pedido inválido" }, 400); }
  const mensagens = Array.isArray(corpo.messages) ? corpo.messages.filter((m) => m && typeof m.content === "string") : [];
  if (!mensagens.length) return resp({ error: "sem mensagem" }, 400);
  const tamanho = mensagens.reduce((s, m) => s + m.content.length, 0);
  if (tamanho > 400_000) return resp({ error: "texto grande demais" }, 413);

  const modelo = MODELOS[corpo.modelTier ?? "default"] ?? MODELOS.default;
  const pedido: Record<string, unknown> = {
    model: modelo,
    max_tokens: corpo.modelTier === "complex" ? 8000 : 4096,
    messages: mensagens.map((m) => ({ role: m.role === "assistant" ? "assistant" : "user", content: m.content })),
  };
  if (corpo.json) pedido.system = "Responda SOMENTE com um JSON válido, sem texto antes ou depois e sem cercas de código.";
  const stream = !!corpo.stream && !corpo.json;
  if (stream) pedido.stream = true;

  const r = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "x-api-key": CHAVE, "anthropic-version": "2023-06-01", "content-type": "application/json" },
    body: JSON.stringify(pedido),
  });
  if (r.status === 429) return resp({ error: "limite de uso" }, 429);
  if (!r.ok) {
    const t = await r.text();
    console.error("anthropic", r.status, t.slice(0, 500));
    return resp({ error: "falha na IA (" + r.status + ")" }, 502);
  }

  if (stream && r.body) {
    return new Response(r.body, { headers: { ...CORS, "Content-Type": "text/event-stream", "Cache-Control": "no-cache" } });
  }

  const out = await r.json();
  const texto = (out.content ?? []).filter((b: { type: string }) => b.type === "text").map((b: { text: string }) => b.text).join("");
  const truncado = out.stop_reason === "max_tokens";
  if (!corpo.json) return resp({ text: texto, truncated: truncado });

  const limpo = texto.trim().replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/, "").trim();
  try { return resp({ json: JSON.parse(limpo) }); }
  catch {
    const m = limpo.match(/[\[{][\s\S]*[\]}]/);
    if (m) { try { return resp({ json: JSON.parse(m[0]) }); } catch { /* segue */ } }
    return resp({ error: "a IA não devolveu um JSON válido" }, 502);
  }
});
