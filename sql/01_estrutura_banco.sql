-- =====================================================================
-- HUB de Eventos · Script 01 · Estrutura do banco (Supabase)
-- Rodar UMA vez em: Supabase → SQL Editor → New query → colar → Run
-- Pode ser rodado de novo sem estragar nada (ele recria só a estrutura,
-- não apaga dados já existentes na tabela docs).
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------
-- 1. Tabelas
-- ---------------------------------------------------------------------

-- Pessoas que usam o HUB (1 linha por login).
-- legacy_id = o ID que a pessoa tinha no HUB antigo (u_...), para que
-- jobs, carteiras, vendedor e históricos continuem ligados a ela.
create table if not exists public.perfis (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  legacy_id  text unique not null,
  nome       text,
  email      text,
  is_admin   boolean not null default false,
  criado_em  timestamptz not null default now()
);

-- Lista de quem será convidado, preenchida pelo admin ANTES do convite.
-- Quando a pessoa cria o login com esse e-mail, ela herda o legacy_id.
create table if not exists public.pre_cadastro (
  email      text primary key,
  legacy_id  text unique not null,
  nome       text,
  is_admin   boolean not null default false
);

-- Todos os dados do HUB, no mesmo formato do banco atual:
-- col = coleção (ex.: 'eventos', 'orcamento', 'carteiras/u_xxx/oportunidades')
-- id  = id do registro;  data = o registro inteiro.
create table if not exists public.docs (
  col         text not null,
  id          text not null,
  data        jsonb not null default '{}'::jsonb,
  version     integer not null default 1,
  criado_por  text,
  updated_at  timestamptz not null default now(),
  primary key (col, id)
);
create index if not exists docs_col_idx     on public.docs (col);
create index if not exists docs_evento_idx  on public.docs ((data->>'eventoId'));
create index if not exists docs_updated_idx on public.docs (updated_at);

-- ---------------------------------------------------------------------
-- 2. Funções de apoio (quem sou eu, sou admin, o que posso fazer)
-- ---------------------------------------------------------------------

create or replace function public.meu_id() returns text
language sql stable security definer set search_path = public as $$
  select legacy_id from public.perfis where user_id = auth.uid()
$$;

create or replace function public.sou_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select is_admin from public.perfis where user_id = auth.uid()), false)
$$;

-- Leitura
create or replace function public.pode_ler(p_col text, p_id text) returns boolean
language sql stable set search_path = public as $$
  select case
    when auth.uid() is null                       then false
    when public.sou_admin()                        then true
    -- carteiras antigas (antes da carteira privada): só admin
    when p_col in ('oportunidades', 'oppativ')     then false
    -- carteira privada do Comercial: só o dono
    when p_col = 'carteiras'                       then p_id = public.meu_id()
    when p_col like 'carteiras/%'                  then split_part(p_col, '/', 2) = public.meu_id()
    else true
  end
$$;

-- Criar / alterar
create or replace function public.pode_gravar(p_col text, p_id text) returns boolean
language sql stable set search_path = public as $$
  select case
    when auth.uid() is null                                 then false
    when public.sou_admin()                                  then true
    when p_col in ('oportunidades', 'oppativ', 'config')     then false
    -- Acessos: cada um só altera o próprio vínculo (o admin altera todos)
    when p_col = 'vinculos'                                  then p_id = public.meu_id()
    when p_col = 'carteiras'                                 then p_id = public.meu_id()
    when p_col like 'carteiras/%'                            then split_part(p_col, '/', 2) = public.meu_id()
    else true
  end
$$;

-- Apagar: igual a gravar, mas job (eventos) só o admin apaga
create or replace function public.pode_apagar(p_col text, p_id text) returns boolean
language sql stable set search_path = public as $$
  select case
    when public.sou_admin() then true
    when p_col = 'eventos'  then false
    else public.pode_gravar(p_col, p_id)
  end
$$;

-- ---------------------------------------------------------------------
-- 3. Versão e data automáticas em cada gravação
-- ---------------------------------------------------------------------

create or replace function public.docs_touch() returns trigger
language plpgsql set search_path = public as $$
begin
  if tg_op = 'UPDATE' then
    new.version    := old.version + 1;
    new.criado_por := old.criado_por;
  else
    new.version    := coalesce(new.version, 1);
    new.criado_por := coalesce(new.criado_por, public.meu_id());
  end if;
  new.updated_at := now();
  return new;
end
$$;

drop trigger if exists docs_touch on public.docs;
create trigger docs_touch before insert or update on public.docs
  for each row execute function public.docs_touch();

-- ---------------------------------------------------------------------
-- 4. Novo login → cria o perfil (usando o pré-cadastro, se houver)
-- ---------------------------------------------------------------------

create or replace function public.novo_usuario() returns trigger
language plpgsql security definer set search_path = public as $$
declare pc public.pre_cadastro%rowtype;
begin
  select * into pc from public.pre_cadastro where lower(email) = lower(new.email);
  insert into public.perfis (user_id, legacy_id, nome, email, is_admin)
  values (
    new.id,
    coalesce(pc.legacy_id, 'u_' || replace(new.id::text, '-', '')),
    coalesce(pc.nome, new.raw_user_meta_data->>'nome', split_part(new.email, '@', 1)),
    new.email,
    coalesce(pc.is_admin, false)
  )
  on conflict (user_id) do nothing;
  return new;
end
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.novo_usuario();

-- ---------------------------------------------------------------------
-- 5. Segurança por linha (RLS)
-- ---------------------------------------------------------------------

alter table public.docs         enable row level security;
alter table public.perfis       enable row level security;
alter table public.pre_cadastro enable row level security;

drop policy if exists docs_select on public.docs;
drop policy if exists docs_insert on public.docs;
drop policy if exists docs_update on public.docs;
drop policy if exists docs_delete on public.docs;
create policy docs_select on public.docs for select to authenticated
  using (public.pode_ler(col, id));
create policy docs_insert on public.docs for insert to authenticated
  with check (public.pode_gravar(col, id));
create policy docs_update on public.docs for update to authenticated
  using (public.pode_gravar(col, id)) with check (public.pode_gravar(col, id));
create policy docs_delete on public.docs for delete to authenticated
  using (public.pode_apagar(col, id));

-- Perfis: todos veem nomes (para "Online agora", responsáveis etc.);
-- só o admin altera (ninguém consegue se promover a admin).
drop policy if exists perfis_select on public.perfis;
drop policy if exists perfis_admin  on public.perfis;
create policy perfis_select on public.perfis for select to authenticated using (true);
create policy perfis_admin  on public.perfis for all to authenticated
  using (public.sou_admin()) with check (public.sou_admin());

-- Pré-cadastro: só o admin
drop policy if exists pre_admin on public.pre_cadastro;
create policy pre_admin on public.pre_cadastro for all to authenticated
  using (public.sou_admin()) with check (public.sou_admin());

-- ---------------------------------------------------------------------
-- 6. Permissões da API (a opção automática ficou desligada de propósito)
-- ---------------------------------------------------------------------

revoke all on public.docs, public.perfis, public.pre_cadastro from anon;
grant usage on schema public to authenticated;
grant select, insert, update, delete on public.docs         to authenticated;
grant select, insert, update, delete on public.perfis       to authenticated;
grant select, insert, update, delete on public.pre_cadastro to authenticated;
grant execute on function public.meu_id(), public.sou_admin(),
  public.pode_ler(text, text), public.pode_gravar(text, text),
  public.pode_apagar(text, text) to authenticated;

-- ---------------------------------------------------------------------
-- 7. Tempo real (as telas se atualizam sozinhas quando alguém salva)
-- ---------------------------------------------------------------------

do $$
begin
  if not exists (select 1 from pg_publication_tables
                 where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'docs') then
    alter publication supabase_realtime add table public.docs;
  end if;
end
$$;

-- ---------------------------------------------------------------------
-- 8. Arquivos (anexos): pasta privada "arquivos", até 50 MB por arquivo
-- ---------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit)
values ('arquivos', 'arquivos', false, 52428800)
on conflict (id) do nothing;

drop policy if exists arq_ler    on storage.objects;
drop policy if exists arq_enviar on storage.objects;
drop policy if exists arq_apagar on storage.objects;
create policy arq_ler on storage.objects for select to authenticated
  using (bucket_id = 'arquivos');
create policy arq_enviar on storage.objects for insert to authenticated
  with check (bucket_id = 'arquivos');
create policy arq_apagar on storage.objects for delete to authenticated
  using (bucket_id = 'arquivos' and (owner = auth.uid() or public.sou_admin()));

-- ---------------------------------------------------------------------
-- 9. Pré-cadastro do administrador (Rafael), ligado ao ID do HUB antigo
-- ---------------------------------------------------------------------

insert into public.pre_cadastro (email, legacy_id, nome, is_admin)
values ('rafael@rstcom.com.br', 'u_VvrInuRABwZ82Emvjcu1hQ', 'Rafael', true)
on conflict (email) do update
  set legacy_id = excluded.legacy_id, nome = excluded.nome, is_admin = excluded.is_admin;

-- Fim. Resultado esperado: "Success. No rows returned".
