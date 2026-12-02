-- Ligação entre o lead da calculadora e a oportunidade criada no Comercial do HUB.
-- Rode uma vez no SQL Editor do Supabase.

alter table public.leads_calculadora
  add column if not exists oportunidade_id   text check (char_length(oportunidade_id) <= 60),
  add column if not exists oportunidade_dono text check (char_length(oportunidade_dono) <= 60);
