-- =====================================================================
-- HUB de Eventos · Script 02 · Gravação parcial no servidor
-- Rodar depois do Script 01, em: SQL Editor → New query → colar → Run
-- Junta só os campos alterados ao registro que já está no banco, sem
-- apagar o que outra pessoa salvou ao mesmo tempo (objetos aninhados se
-- juntam; listas e valores simples são substituídos).
-- =====================================================================

create or replace function public.jsonb_juntar(a jsonb, b jsonb) returns jsonb
language sql immutable as $$
  select case
    when jsonb_typeof(a) = 'object' and jsonb_typeof(b) = 'object' then (
      select coalesce(jsonb_object_agg(
               k,
               case
                 when a ? k and b ? k then public.jsonb_juntar(a -> k, b -> k)
                 when b ? k then b -> k
                 else a -> k
               end), '{}'::jsonb)
      from (select jsonb_object_keys(a) as k union select jsonb_object_keys(b)) chaves
    )
    else b
  end
$$;

-- Atualiza um registro existente (respeitando as regras de acesso de quem chama).
-- Devolve a nova versão. Se o registro não existe ou não é visível: erro 'nao_encontrado'.
create or replace function public.docs_atualizar(p_col text, p_id text, p_patch jsonb) returns integer
language plpgsql security invoker set search_path = public as $$
declare v integer;
begin
  update public.docs
     set data = public.jsonb_juntar(data, p_patch)
   where col = p_col and id = p_id
  returning version into v;
  if not found then
    raise exception 'nao_encontrado' using errcode = 'P0002';
  end if;
  return v;
end
$$;

grant execute on function public.jsonb_juntar(jsonb, jsonb) to authenticated;
grant execute on function public.docs_atualizar(text, text, jsonb) to authenticated;

-- Fim. Resultado esperado: "Success. No rows returned".
