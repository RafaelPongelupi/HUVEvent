-- Origem dos leads da calculadora (de onde a pessoa veio: LinkedIn, WhatsApp, campanha...).
-- Rode uma vez no SQL Editor do Supabase, ANTES de publicar a versão da calculadora que envia esses campos.

alter table public.leads_calculadora
  add column if not exists origem            text check (char_length(origem) <= 100),
  add column if not exists origem_meio       text check (char_length(origem_meio) <= 100),
  add column if not exists origem_campanha   text check (char_length(origem_campanha) <= 100),
  add column if not exists origem_conteudo   text check (char_length(origem_conteudo) <= 100),
  add column if not exists origem_referencia text check (char_length(origem_referencia) <= 120);

create index if not exists leads_calc_origem on public.leads_calculadora (origem);

-- O visitante pode enviar a origem junto com o formulário (inserção por coluna, como no sql/06).
grant insert (origem, origem_meio, origem_campanha, origem_conteudo, origem_referencia)
  on public.leads_calculadora to anon;
