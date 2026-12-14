create table if not exists public.shops (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  created_at timestamptz not null default now(),
  constraint shops_name_length check (char_length(btrim(name)) between 1 and 120)
);

create or replace function public.normalize_shop_name()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  new.name := btrim(new.name);
  return new;
end;
$$;

drop trigger if exists shops_normalize_name on public.shops;
create trigger shops_normalize_name
before insert or update of name on public.shops
for each row
execute function public.normalize_shop_name();

create unique index if not exists shops_name_lower_unique_idx
  on public.shops (lower(btrim(name)));

alter table public.todos
  add column if not exists shop_id uuid;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'todos_shop_id_fkey'
      and conrelid = 'public.todos'::regclass
  ) then
    alter table public.todos
      add constraint todos_shop_id_fkey
      foreign key (shop_id)
      references public.shops (id)
      on delete restrict;
  end if;
end;
$$;

create index if not exists todos_shop_id_idx
  on public.todos (shop_id);

alter table public.shops enable row level security;

drop policy if exists shops_authenticated_read on public.shops;
create policy shops_authenticated_read
  on public.shops
  for select
  to authenticated
  using (true);

drop policy if exists shops_manager_insert on public.shops;
create policy shops_manager_insert
  on public.shops
  for insert
  to authenticated
  with check (
    exists (
      select 1
      from public.profiles profile
      where profile.id = auth.uid()
        and profile.role in ('manager', 'supervisor')
    )
  );

drop policy if exists shops_manager_update on public.shops;
create policy shops_manager_update
  on public.shops
  for update
  to authenticated
  using (
    exists (
      select 1
      from public.profiles profile
      where profile.id = auth.uid()
        and profile.role in ('manager', 'supervisor')
    )
  )
  with check (
    exists (
      select 1
      from public.profiles profile
      where profile.id = auth.uid()
        and profile.role in ('manager', 'supervisor')
    )
  );

grant select, insert, update
on table public.shops
to authenticated;
