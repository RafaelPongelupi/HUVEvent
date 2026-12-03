-- HUB de Eventos · Agendamento do resumo diário por e-mail
-- Chama a função "resumo" nos dias úteis às 8h (Brasília = 11:00 UTC).
-- Antes de rodar:
--   1. Publique a função supabase/functions/resumo (Edge Functions → Deploy a new function → Via Editor,
--      nome: resumo, "Verify JWT" desligado).
--   2. Em Edge Functions → Secrets, crie RESUMO_SEGREDO com um texto longo qualquer
--      (ex.: gere uma senha de 30+ caracteres) e confira se RESEND_API_KEY já existe.
--   3. Troque COLE_AQUI_O_MESMO_RESUMO_SEGREDO abaixo pelo mesmo texto e rode este script.

create extension if not exists pg_net with schema extensions;

select cron.unschedule(jobid) from cron.job where jobname = 'hub-resumo-diario';
select cron.schedule(
  'hub-resumo-diario',
  '0 11 * * 1-5',
  $$
  select net.http_post(
    url     := 'https://zvzqlryrcehbweinidex.supabase.co/functions/v1/resumo',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-hub-segredo', 'COLE_AQUI_O_MESMO_RESUMO_SEGREDO'),
    body    := '{}'::jsonb,
    timeout_milliseconds := 60000
  );
  $$
);

-- conferência
select jobname, schedule, active from cron.job where jobname like 'hub-%' order by jobname;
