-- =====================================================================
-- HUB de Eventos · Script 03 · Pré-cadastro da equipe
-- Liga o e-mail de cada pessoa ao ID que ela tinha no HUB antigo, para
-- que jobs, carteiras, vendedor e históricos continuem dela.
-- Rodar ANTES de enviar os convites. Pode rodar de novo sem duplicar.
-- =====================================================================

insert into public.pre_cadastro (email, legacy_id, nome, is_admin) values
  ('rafael@rstcom.com.br',          'u_VvrInuRABwZ82Emvjcu1hQ', 'Rafael',           true),
  ('bruna.bido@rstcom.net',         'u_dJ2T8YQHpIN0O54ZPN8WWA', 'Bruna Bido',       false),
  ('bruno.albertini@bfrees.com.br', 'u_jWBrS_MRIwfhiFxc0ELZDw', 'Bruno Albertini',  false),
  ('cesar.bizutti@rstcom.com.br',   'u_cesarbizutti',           'Cesar Bizutti',    false),
  ('fatima.ferreira@bfrees.com.br', 'u_wt8swMp0ykxXy9B1QdoaIw', 'Fatima Ferreira',  false),
  ('jose.renato@bfrees.com.br',     'u_qrAmBZtJLq_T5mqKOHZHHg', 'Jose Renato',      false),
  ('juliane.silveira@rstcom.net',   'u_WLOqdbJk44sHKS_FE4e_gA', 'Juliane Silveira', false),
  ('lucas.tavares@bfrees.com.br',   'u_frmak4oTVNQx23zSDzeI3A', 'Lucas Tavares',    false),
  ('rogparros@gmail.com',           'u_yr4_jfJtpOrxHPbMc6RCrQ', 'Roger Parros',     false),
  ('sergio@rstcom.com.br',          'u_Jt2h6WeXCLsydL5EGf1l_g', 'Sergio Rego',      false),
  ('yasmin.paixao@bfrees.com.br',   'u_epwXgKChgKWyqWSvfMZfFg', 'Yasmin Paixão',    false)
on conflict (email) do update
  set legacy_id = excluded.legacy_id, nome = excluded.nome, is_admin = excluded.is_admin;

-- Conferência: deve listar 11 pessoas.
select email, nome, is_admin from public.pre_cadastro order by nome;
