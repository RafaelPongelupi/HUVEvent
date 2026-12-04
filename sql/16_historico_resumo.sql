-- HUB de Eventos · Histórico do e-mail diário (quem recebeu o resumo em cada dia)
-- Rode no SQL Editor do Supabase. Pode rodar mais de uma vez.
-- A função "resumo" grava em docs (col = 'resumos', um por dia). Só o administrador lê;
-- ninguém da equipe grava nem apaga. Mantém as regras dos scripts 14 e 15.

create or replace function public.pode_ler(p_col text, p_id text) returns boolean
language sql stable set search_path = public as $$
  select case
    when auth.uid() is null                       then false
    when not public.estou_ativo()                 then false
    when public.sou_admin()                        then true
    when p_col = 'resumos'                         then false
    when p_col in ('oportunidades', 'oppativ')     then false
    when p_col = 'carteiras'                       then p_id = public.meu_id()
    when p_col like 'carteiras/%'                  then split_part(p_col, '/', 2) = public.meu_id()
    else true
  end
$$;

create or replace function public.pode_gravar(p_col text, p_id text) returns boolean
language sql stable set search_path = public as $$
  select case
    when auth.uid() is null                                 then false
    when not public.estou_ativo()                           then false
    when p_col in ('aceites', 'resumos')                    then false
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
    when p_col in ('aceites', 'resumos') then false
    when public.sou_admin() then true
    when p_col = 'eventos'  then false
    else public.pode_gravar(p_col, p_id)
  end
$$;

-- conferência: as duas linhas devem mostrar false
select public.pode_gravar('resumos', 'teste') as equipe_grava_historico, public.pode_gravar('aceites', 'teste') as equipe_grava_aceite;
