-- HUB de Eventos · Limpeza automática dos avisos (central de notificações)
-- Apaga, todo dia às 03:10 (Brasília), os avisos com mais de 90 dias.
-- O HUB só mostra avisos dos últimos 60 dias; os demais só ocupam espaço.
-- Não mexe em tarefas, jobs ou qualquer outro dado.

create or replace function public.limpar_avisos_antigos()
returns integer
language sql
security definer
set search_path = public
as $$
  with apagados as (
    delete from public.docs
     where col = 'avisos'
       and jsonb_typeof(data->'ts') = 'number'
       and (data->>'ts')::numeric < extract(epoch from (now() - interval '90 days')) * 1000
    returning 1
  )
  select count(*)::int from apagados;
$$;

revoke all on function public.limpar_avisos_antigos() from public, anon, authenticated;

select cron.unschedule(jobid) from cron.job where jobname = 'hub-limpar-avisos';
select cron.schedule('hub-limpar-avisos', '10 6 * * *', $$select public.limpar_avisos_antigos()$$);

select jobname, schedule, active from cron.job where jobname like 'hub-limpar-%' order by jobname;
