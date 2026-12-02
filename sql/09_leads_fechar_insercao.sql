-- Proteção contra spam na calculadora (parte 2 de 2).
-- Rode SÓ DEPOIS de publicar a função "lead" e a versão da calculadora com captcha.
-- A partir daqui, visitantes não gravam mais direto na tabela: tudo passa pela função "lead",
-- que confere o captcha e os limites. O administrador continua lendo, alterando e apagando.

revoke insert on public.leads_calculadora from anon;
drop policy if exists leads_calc_inserir on public.leads_calculadora;
