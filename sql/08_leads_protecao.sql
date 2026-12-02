-- Proteção contra spam na calculadora (parte 1 de 2). Rode ANTES de publicar a versão com captcha.
-- Acrescenta os campos que a função "lead" usa para limitar envios e ligar eventos ao lead.

alter table public.leads_calculadora
  add column if not exists ip_hash text check (char_length(ip_hash) <= 64),
  add column if not exists lead_id bigint references public.leads_calculadora(id) on delete cascade;

create index if not exists leads_calc_ip   on public.leads_calculadora (ip_hash, criado_em desc);
create index if not exists leads_calc_lead on public.leads_calculadora (lead_id);

-- A função "lead" grava com a conta de serviço; alguns projetos não dão acesso automático a tabelas novas.
grant select, insert, update, delete on public.leads_calculadora to service_role;
