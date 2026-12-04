-- HUB de Eventos · Proposta com aceite eletrônico
-- Rode no SQL Editor do Supabase. Pode rodar mais de uma vez.
--
-- O que muda:
--  • "propostas": cópia congelada de cada proposta enviada ao cliente (a equipe cria pelo HUB).
--  • "aceites": registro do aceite do cliente (nome, cargo, e-mail, data, IP, código de verificação
--    e a cópia exata do que foi aceito). Só a função "proposta" grava aqui: ninguém da equipe,
--    nem o administrador, consegue criar, alterar ou apagar um aceite pelo HUB.
--  • Mantém todas as regras do script 14 (login congelado não lê nem grava nada).

create or replace function public.pode_gravar(p_col text, p_id text) returns boolean
language sql stable set search_path = public as $$
  select case
    when auth.uid() is null                                 then false
    when not public.estou_ativo()                           then false
    when p_col = 'aceites'                                  then false
    when public.sou_admin()                                  then true
    when p_col in ('oportunidades', 'oppativ', 'config')     then false
    when p_col = 'vinculos'                                  then p_id = public.meu_id()
    when p_col = 'carteiras'                                 then p_id = public.meu_id()
    when p_col like 'carteiras/%'                            then split_part(p_col, '/', 2) = public.meu_id()
    else true
  end
$$;

create or replace function public.pode_apagar(p_col text, p_id text) returns boolean
language sql stable set search_path = public as $$
  select case
    when not public.estou_ativo() then false
    when p_col = 'aceites'  then false
    when public.sou_admin() then true
    when p_col = 'eventos'  then false
    else public.pode_gravar(p_col, p_id)
  end
$$;

-- a função "proposta" (chave de serviço) lê e grava propostas, aceites, registros e avisos
grant usage on schema public to service_role;
grant select, insert, update on public.docs to service_role;
grant select on public.perfis to service_role;

-- conferência: deve mostrar false para gravar em "aceites"
select public.pode_gravar('aceites', 'teste') as equipe_pode_gravar_aceite;
