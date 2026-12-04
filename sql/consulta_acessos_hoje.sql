-- HUB de Eventos · Relatório de acessos de HOJE (horário de Brasília)
-- Só leitura: não altera nada. Rode no SQL Editor do Supabase (cada bloco separado ou tudo junto;
-- o Supabase mostra o resultado da última consulta, então rode um bloco por vez).

-- 1) Entradas no sistema hoje (cada login, com horário e IP)
select to_char(a.created_at at time zone 'America/Sao_Paulo', 'HH24:MI')            as horario,
       coalesce(p.nome, a.payload->>'actor_username')                                 as pessoa,
       a.payload->>'actor_username'                                                    as email,
       case a.payload->>'action' when 'login' then 'Entrou' when 'logout' then 'Saiu'
            when 'user_recovery_requested' then 'Pediu nova senha' else a.payload->>'action' end as acao,
       a.ip_address                                                                    as ip
from auth.audit_log_entries a
left join public.perfis p on lower(p.email) = lower(a.payload->>'actor_username')
where a.created_at >= (date_trunc('day', now() at time zone 'America/Sao_Paulo') at time zone 'America/Sao_Paulo')
  and a.payload->>'action' in ('login', 'logout', 'user_recovery_requested')
order by a.created_at;

-- 2) Resumo por pessoa hoje: primeira e última atividade (o HUB renova o acesso enquanto está aberto)
select coalesce(p.nome, u.email)                                                         as pessoa,
       u.email,
       to_char(min(a.created_at) at time zone 'America/Sao_Paulo', 'HH24:MI')           as primeira_atividade,
       to_char(max(a.created_at) at time zone 'America/Sao_Paulo', 'HH24:MI')           as ultima_atividade,
       count(*) filter (where a.payload->>'action' = 'login')                            as logins
from auth.audit_log_entries a
join auth.users u on u.id::text = a.payload->>'actor_id'
left join public.perfis p on p.user_id = u.id
where a.created_at >= (date_trunc('day', now() at time zone 'America/Sao_Paulo') at time zone 'America/Sao_Paulo')
group by 1, 2
order by min(a.created_at);

-- 3) Quem ainda não entrou hoje (último login de cada um)
select coalesce(p.nome, u.email) as pessoa, u.email,
       to_char(u.last_sign_in_at at time zone 'America/Sao_Paulo', 'DD/MM HH24:MI') as ultimo_login,
       case when p.ativo = false then 'congelado' else '' end as situacao
from auth.users u left join public.perfis p on p.user_id = u.id
where u.last_sign_in_at is null
   or u.last_sign_in_at < (date_trunc('day', now() at time zone 'America/Sao_Paulo') at time zone 'America/Sao_Paulo')
order by u.last_sign_in_at desc nulls last;
