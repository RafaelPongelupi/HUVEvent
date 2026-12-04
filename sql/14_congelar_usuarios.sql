-- HUB de Eventos · Congelar / reativar / excluir login (tela Acessos e papéis)
-- Rode no SQL Editor do Supabase. Pode rodar mais de uma vez.
--
-- O que muda:
--  • perfis.ativo: quem está congelado (ativo = false) não lê nem grava nada, na hora,
--    inclusive quem estiver com o HUB aberto, e também não vê nem envia arquivos.
--  • Login criado sem pré-cadastro (alguém que se cadastrasse sozinho) já nasce congelado.
--  • A função "usuario" (administrador) passa a poder congelar, reativar e excluir logins.
--  • Nada do histórico é apagado: tarefas, custos, registros, atividades e nomes continuam.

alter table public.perfis add column if not exists ativo boolean not null default true;
alter table public.perfis add column if not exists desativado_em timestamptz;

-- o usuário logado está ativo? (sem perfil = não)
create or replace function public.estou_ativo() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select ativo from public.perfis where user_id = auth.uid()), false)
$$;

create or replace function public.sou_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select is_admin and ativo from public.perfis where user_id = auth.uid()), false)
$$;

create or replace function public.pode_ler(p_col text, p_id text) returns boolean
language sql stable set search_path = public as $$
  select case
    when auth.uid() is null                       then false
    when not public.estou_ativo()                 then false
    when public.sou_admin()                        then true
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
    when public.sou_admin() then true
    when p_col = 'eventos'  then false
    else public.pode_gravar(p_col, p_id)
  end
$$;

-- arquivos: só quem está ativo vê e envia
drop policy if exists arq_ler    on storage.objects;
drop policy if exists arq_enviar on storage.objects;
create policy arq_ler on storage.objects for select to authenticated
  using (bucket_id = 'arquivos' and public.estou_ativo());
create policy arq_enviar on storage.objects for insert to authenticated
  with check (bucket_id = 'arquivos' and public.estou_ativo());

-- login novo sem pré-cadastro nasce congelado (só entra quem foi convidado)
create or replace function public.novo_usuario() returns trigger
language plpgsql security definer set search_path = public as $$
declare pc public.pre_cadastro%rowtype;
begin
  select * into pc from public.pre_cadastro where lower(email) = lower(new.email);
  insert into public.perfis (user_id, legacy_id, nome, email, is_admin, ativo)
  values (
    new.id,
    coalesce(pc.legacy_id, 'u_' || replace(new.id::text, '-', '')),
    coalesce(pc.nome, new.raw_user_meta_data->>'nome', split_part(new.email, '@', 1)),
    new.email,
    coalesce(pc.is_admin, false),
    pc.email is not null
  )
  on conflict (user_id) do nothing;
  return new;
end $$;

-- permissões da função "usuario" (chave de serviço)
grant usage on schema public to service_role;
grant select, update, delete on public.perfis to service_role;
grant select, delete on public.pre_cadastro to service_role;

-- conferência: quem está ativo e quem está congelado
select nome, email, is_admin, ativo, desativado_em from public.perfis order by ativo, nome;
