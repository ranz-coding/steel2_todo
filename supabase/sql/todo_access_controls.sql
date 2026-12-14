create or replace function public.enforce_todo_mutation_permissions()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  actor_id uuid := auth.uid();
  actor_role text;
begin
  if new.status is distinct from old.status
    or new.recovery_date is distinct from old.recovery_date then
    if actor_id is null and coalesce(auth.role(), '') <> 'service_role' then
      raise exception 'Login diperlukan untuk mengubah todo.'
        using errcode = '42501';
    end if;

    if actor_id is not null then
      select role
      into actor_role
      from public.profiles
      where id = actor_id;
    end if;

    if actor_id is not null
      and actor_id is distinct from old.assigned_to
      and coalesce(actor_role, '') not in ('manager', 'supervisor') then
      raise exception 'Hanya PIC terkait, supervisor, atau manager yang dapat mengubah todo.'
        using errcode = '42501';
    end if;
  end if;

  if new.status = 'done' and old.status is distinct from 'done'
    and coalesce(old.status, '') not in ('open', 'in_progress') then
    raise exception 'Hanya todo yang terbuka yang dapat ditandai selesai.'
      using errcode = '22023';
  end if;

  if new.status = 'open' and old.status = 'done' then
    new.actual_date := null;
  elsif new.status = 'done' and old.status is distinct from 'done' then
    new.actual_date := coalesce(new.actual_date, current_date);
  end if;

  return new;
end;
$$;

drop trigger if exists todos_enforce_mutation_permissions on public.todos;

create trigger todos_enforce_mutation_permissions
before update of status, recovery_date on public.todos
for each row
execute function public.enforce_todo_mutation_permissions();

create index if not exists todos_cursor_page_idx
  on public.todos (created_at desc, id desc);

create index if not exists todo_due_date_logs_cursor_page_idx
  on public.todo_due_date_logs (changed_at desc, id desc);

alter table public.todo_due_date_logs enable row level security;

drop policy if exists todo_due_date_logs_related_read
  on public.todo_due_date_logs;
create policy todo_due_date_logs_related_read
  on public.todo_due_date_logs
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.todos todo
      where todo.id = todo_due_date_logs.todo_id
        and (
          todo.assigned_to = auth.uid()
          or exists (
            select 1
            from public.profiles profile
            where profile.id = auth.uid()
              and profile.role in ('manager', 'supervisor')
          )
        )
    )
  );

drop policy if exists todo_due_date_logs_related_read_restrictive
  on public.todo_due_date_logs;
create policy todo_due_date_logs_related_read_restrictive
  on public.todo_due_date_logs
  as restrictive
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.todos todo
      where todo.id = todo_due_date_logs.todo_id
        and (
          todo.assigned_to = auth.uid()
          or exists (
            select 1
            from public.profiles profile
            where profile.id = auth.uid()
              and profile.role in ('manager', 'supervisor')
          )
        )
    )
  );
