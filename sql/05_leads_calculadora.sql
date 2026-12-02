-- Leads da calculadora "Quanto custa seu evento" (hubevent.com.br/custaseuevento).
-- Rode uma vez no SQL Editor do Supabase.
-- Visitantes sem login só conseguem INSERIR; ninguém sem login lê, altera ou apaga.
-- O administrador do HUB lê e exporta pelo Table Editor ou pelo próprio HUB.

create table if not exists public.leads_calculadora (
  id                bigint generated always as identity primary key,
  criado_em         timestamptz not null default now(),
  evento            text not null check (evento in ('lead','pedido_proposta','clique_comprar','pagamento_retorno')),
  prioridade        text check (char_length(prioridade) <= 20),
  nome              text not null check (char_length(nome) between 3 and 120),
  empresa           text not null check (char_length(empresa) between 1 and 120),
  cargo             text check (char_length(cargo) <= 80),
  email             text not null check (char_length(email) <= 160 and email ~* '^[^@\s]+@[^@\s]+\.[^@\s]{2,}$'),
  email_corporativo boolean,
  telefone          text check (char_length(telefone) <= 30),
  cidade_lead       text check (char_length(cidade_lead) <= 120),
  formato           text check (char_length(formato) <= 80),
  publico           integer check (publico between 0 and 100000),
  area_m2           integer check (area_m2 between 0 and 100000),
  dias              integer check (dias between 0 and 400),
  montagem          integer check (montagem between 0 and 60),
  cidade_evento     text check (char_length(cidade_evento) <= 80),
  tipo_local        text check (char_length(tipo_local) <= 80),
  locacao           boolean,
  padrao            text check (char_length(padrao) <= 30),
  escopo            text check (char_length(escopo) <= 600),
  prazo             text check (char_length(prazo) <= 40),
  estimativa_min    numeric(14,2) check (estimativa_min between 0 and 1e10),
  estimativa_ref    numeric(14,2) check (estimativa_ref between 0 and 1e10),
  estimativa_max    numeric(14,2) check (estimativa_max between 0 and 1e10),
  aceita_marketing  boolean not null default false,
  consentimento_em  timestamptz,
  pagina            text check (char_length(pagina) <= 300)
);

create index if not exists leads_calc_criado on public.leads_calculadora (criado_em desc);
create index if not exists leads_calc_email  on public.leads_calculadora (email);

alter table public.leads_calculadora enable row level security;

drop policy if exists leads_calc_inserir on public.leads_calculadora;
drop policy if exists leads_calc_admin   on public.leads_calculadora;
create policy leads_calc_inserir on public.leads_calculadora for insert to anon, authenticated with check (true);
create policy leads_calc_admin   on public.leads_calculadora for all to authenticated
  using (public.sou_admin()) with check (public.sou_admin());

revoke all on public.leads_calculadora from anon;
grant insert on public.leads_calculadora to anon;
grant select, insert, update, delete on public.leads_calculadora to authenticated;
