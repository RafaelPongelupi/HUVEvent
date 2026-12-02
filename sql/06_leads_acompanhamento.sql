-- Acompanhamento dos leads da calculadora (página hubevent.com.br/leads).
-- Rode uma vez no SQL Editor do Supabase, depois de sql/05_leads_calculadora.sql.
-- Acrescenta status de contato e observação. Só o administrador altera (regra leads_calc_admin).

alter table public.leads_calculadora
  add column if not exists status         text not null default 'novo',
  add column if not exists observacao     text,
  add column if not exists atualizado_em  timestamptz,
  add column if not exists atualizado_por text;

alter table public.leads_calculadora drop constraint if exists leads_calc_status_check;
alter table public.leads_calculadora add constraint leads_calc_status_check
  check (status in ('novo','em_contato','qualificado','proposta','ganho','perdido'));
alter table public.leads_calculadora drop constraint if exists leads_calc_obs_check;
alter table public.leads_calculadora add constraint leads_calc_obs_check
  check (observacao is null or char_length(observacao) <= 2000);

-- O visitante da calculadora não pode escolher status nem observação ao inserir.
revoke insert on public.leads_calculadora from anon;
grant insert (evento, prioridade, nome, empresa, cargo, email, email_corporativo, telefone, cidade_lead,
  formato, publico, area_m2, dias, montagem, cidade_evento, tipo_local, locacao, padrao, escopo, prazo,
  estimativa_min, estimativa_ref, estimativa_max, aceita_marketing, consentimento_em, pagina)
  on public.leads_calculadora to anon;
