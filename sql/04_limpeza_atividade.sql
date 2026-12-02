-- HUB de Eventos · Limpeza automática do histórico de atividades (logs)
-- Apaga, todo dia às 03:00 (horário de Brasília), as atividades com mais de 8 meses.
-- Só mexe na coleção "atividade". Jobs, tarefas, orçamentos e demais dados não são tocados.
-- Para mudar o prazo depois, troque '8 months' abaixo (ex.: '6 months') e rode o script de novo.

create extension if not exists pg_cron with schema pg_catalog;

create or replace function public.limpar_atividade_antiga()
returns integer
language sql
security definer
set search_path = public
as $$
  with apagados as (
    delete from public.docs
     where col = 'atividade'
       and jsonb_typeof(data->'ts') = 'number'
       and (data->>'ts')::numeric < extract(epoch from (now() - interval '8 months')) * 1000
    returning 1
  )
  select count(*)::int from apagados;
$$;

-- ninguém chama pela internet; só o agendamento do próprio banco
revoke all on function public.limpar_atividade_antiga() from public, anon, authenticated;

-- (re)cria o agendamento diário: 06:00 UTC = 03:00 em Brasília
select cron.unschedule(jobid) from cron.job where jobname = 'hub-limpar-atividade';
select cron.schedule('hub-limpar-atividade', '0 6 * * *', $$select public.limpar_atividade_antiga()$$);

-- conferência: deve mostrar o agendamento ativo
select jobname, schedule, active from cron.job where jobname = 'hub-limpar-atividade';
