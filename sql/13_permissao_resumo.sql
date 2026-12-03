-- HUB de Eventos · Permissão para a função "resumo" (e-mail diário)
-- A função usa a chave de serviço (service_role) para ler tarefas, jobs, pagamentos e avisos,
-- e grava só a marca "resumo de hoje já enviado" (config/resumo-envio). Sem permissão de apagar.
grant select, insert, update on public.docs to service_role;
