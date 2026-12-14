alter table public.profiles
  add column if not exists nik text;

create or replace function public.normalize_profile_nik()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  if new.nik is not null then
    new.nik := nullif(upper(btrim(new.nik)), '');
  end if;

  return new;
end;
$$;

drop trigger if exists profiles_normalize_nik on public.profiles;

create trigger profiles_normalize_nik
before insert or update of nik on public.profiles
for each row
execute function public.normalize_profile_nik();

create unique index if not exists profiles_nik_unique_idx
  on public.profiles (nik)
  where nik is not null;
