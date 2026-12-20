-- Finanças do Casal — Gabriel & Bia
-- Rodar no SQL Editor do projeto NOVO do Supabase (separado do formato-gestão).
-- Depois: Authentication → Sign In / Providers → desligar cadastro público
-- e convidar só os dois e-mails (Gabriel e Bianca).

create table if not exists public.lancamentos (
  id uuid primary key default gen_random_uuid(),
  tipo text not null check (tipo in ('entrada', 'saida')),
  valor numeric(12,2) not null check (valor > 0),
  categoria text not null,
  descricao text not null default '',
  quem text not null check (quem in ('Gabriel', 'Bia')),
  data date not null default current_date,
  criado_por uuid references auth.users (id),
  criado_em timestamptz not null default now()
);

alter table public.lancamentos enable row level security;

-- Só usuário logado (os dois convidados) lê e escreve. Sem login: nada.
create policy "casal le" on public.lancamentos
  for select to authenticated using (true);
create policy "casal insere" on public.lancamentos
  for insert to authenticated with check (true);
create policy "casal atualiza" on public.lancamentos
  for update to authenticated using (true) with check (true);
create policy "casal exclui" on public.lancamentos
  for delete to authenticated using (true);

grant select, insert, update, delete on public.lancamentos to authenticated;

-- Preferência de tema por usuário (rosa, verde, azul, roxo, escuro)
create table if not exists public.perfis (
  id uuid primary key references auth.users (id),
  nome text not null check (nome in ('Gabriel', 'Bia')),
  tema text not null default 'Verde'
);
alter table public.perfis enable row level security;
create policy "proprio perfil" on public.perfis
  for all to authenticated using (id = auth.uid()) with check (id = auth.uid());
grant select, insert, update on public.perfis to authenticated;
