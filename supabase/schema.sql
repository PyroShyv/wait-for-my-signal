-- Meu Cantinho — esquema do banco (rode no SQL Editor do Supabase)
-- Idempotente: pode ser executado mais de uma vez.

create extension if not exists pgcrypto;

-- ───────────── Tabelas ─────────────
create table if not exists public.profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  name text,
  avatar_url text,
  created_at timestamptz not null default now()
);

create table if not exists public.diary_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  content text not null default '',
  entry_date date not null default current_date,
  image_urls text[] not null default '{}',
  is_favorite boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.albums (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  description text,
  cover_url text,
  created_at timestamptz not null default now()
);

create table if not exists public.memories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  description text,
  image_url text not null,
  memory_date date not null default current_date,
  album_id uuid references public.albums(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  description text,
  image_url text,
  progress int not null default 0 check (progress between 0 and 100),
  deadline date,
  completed boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  description text,
  category text,
  priority text not null default 'media' check (priority in ('alta','media','baixa')),
  due_date date,
  completed boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.habits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  description text,
  created_at timestamptz not null default now()
);

create table if not exists public.habit_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  habit_id uuid not null references public.habits(id) on delete cascade,
  completed_at date not null default current_date,
  unique (habit_id, completed_at)
);

create table if not exists public.favorites (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  content text,
  type text not null default 'frase' check (type in ('frase','imagem','link','inspiracao','ideia','referencia')),
  image_url text,
  created_at timestamptz not null default now()
);

create table if not exists public.user_customization (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  theme text not null default 'vintage',
  background_url text,
  primary_color text,
  secondary_color text,
  font_family text,
  layout_config jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create index if not exists idx_diary_user on public.diary_entries(user_id, entry_date desc);
create index if not exists idx_tasks_user on public.tasks(user_id, completed, due_date);
create index if not exists idx_memories_user on public.memories(user_id, memory_date desc);
create index if not exists idx_logs_user on public.habit_logs(user_id, completed_at desc);

-- updated_at automático
create or replace function public.touch_updated_at() returns trigger
language plpgsql as $$ begin new.updated_at = now(); return new; end $$;

drop trigger if exists trg_diary_touch on public.diary_entries;
create trigger trg_diary_touch before update on public.diary_entries
  for each row execute function public.touch_updated_at();
drop trigger if exists trg_custom_touch on public.user_customization;
create trigger trg_custom_touch before update on public.user_customization
  for each row execute function public.touch_updated_at();

-- ───────────── RLS: cada usuário só vê/altera os próprios registros ─────────────
do $$
declare t text;
begin
  foreach t in array array['profiles','diary_entries','albums','memories','goals','tasks',
                           'habits','habit_logs','favorites','user_customization']
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "own_rows" on public.%I', t);
    execute format(
      'create policy "own_rows" on public.%I for all to authenticated
         using (user_id = auth.uid()) with check (user_id = auth.uid())', t);
  end loop;
end $$;

-- Impede ligar um registro a álbum/hábito de OUTRO usuário
create or replace function public.check_same_owner() returns trigger
language plpgsql as $$
begin
  if tg_table_name = 'memories' and new.album_id is not null then
    if not exists (select 1 from public.albums a where a.id = new.album_id and a.user_id = new.user_id) then
      raise exception 'Álbum inválido';
    end if;
  elsif tg_table_name = 'habit_logs' then
    if not exists (select 1 from public.habits h where h.id = new.habit_id and h.user_id = new.user_id) then
      raise exception 'Hábito inválido';
    end if;
  end if;
  return new;
end $$;

drop trigger if exists trg_mem_owner on public.memories;
create trigger trg_mem_owner before insert or update on public.memories
  for each row execute function public.check_same_owner();
drop trigger if exists trg_log_owner on public.habit_logs;
create trigger trg_log_owner before insert or update on public.habit_logs
  for each row execute function public.check_same_owner();

-- ───────────── Novo usuário => perfil + personalização padrão ─────────────
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (user_id, name)
    values (new.id, coalesce(new.raw_user_meta_data->>'name', split_part(new.email, '@', 1)))
    on conflict (user_id) do nothing;
  insert into public.user_customization (user_id) values (new.id)
    on conflict (user_id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ───────────── Exclusão da conta (dados em cascata) ─────────────
create or replace function public.delete_my_account() returns void
language plpgsql security definer set search_path = public, auth as $$
begin
  if auth.uid() is null then raise exception 'Não autenticado'; end if;
  delete from auth.users where id = auth.uid();
end $$;
revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;

-- ───────────── Storage: bucket privado, pastas por usuário ─────────────
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('cantinho', 'cantinho', false, 5242880,
        array['image/jpeg','image/png','image/webp','image/gif'])
on conflict (id) do update
  set public = false, file_size_limit = 5242880,
      allowed_mime_types = array['image/jpeg','image/png','image/webp','image/gif'];

drop policy if exists "cantinho_own_files" on storage.objects;
create policy "cantinho_own_files" on storage.objects for all to authenticated
  using (bucket_id = 'cantinho' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'cantinho' and (storage.foldername(name))[1] = auth.uid()::text);
