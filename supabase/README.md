# Supabase user management

## 1. Add the NIK column

Open the Supabase Dashboard SQL Editor, paste and run [`sql/add_nik.sql`](./sql/add_nik.sql).
The migration normalizes NIK values to uppercase and enforces uniqueness. Existing profiles
remain nullable so current rows are not changed without their real NIK values.

Before using NIK login, populate the NIK for each existing profile in the SQL Editor, for
example:

```sql
update public.profiles
set nik = 'NIK_USER'
where id = 'AUTH_USER_ID';
```

Replace both values with the actual NIK and matching Auth user UUID. Do not reuse NIK values.

Run [`sql/todo_access_controls.sql`](./sql/todo_access_controls.sql) in the SQL Editor as well.
It enforces status and due-date change permissions in the database and restricts revision-log
reads to managers, supervisors, and the assigned PIC.

## 2. Configure Edge Function secrets

In Supabase Dashboard, open **Edge Functions → Secrets**. Supabase provides
`SUPABASE_URL`, `SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY` automatically.
For the newer API keys, add this custom secret (custom names must not start with `SUPABASE_`):

- `APP_SUPABASE_PUBLISHABLE_KEY`: the project's publishable key, the same public key used by the app.

The Edge Functions use `SUPABASE_SERVICE_ROLE_KEY` for privileged database and Auth operations.
Never put this key in the desktop app's `.env`.

## 3. Grant Edge Function profile access

Run [`sql/user_management_permissions.sql`](./sql/user_management_permissions.sql) in the
Supabase Dashboard SQL Editor. It grants the server-only `service_role` access needed to list,
create, and update user profiles; it does not change permissions for app users.

## 4. Deploy the functions

From the project root in PowerShell, authenticate and link the Supabase project, then deploy:

```powershell
npx.cmd supabase login
npx.cmd supabase link --project-ref YOUR_PROJECT_REF
npx.cmd supabase functions deploy sign-in-with-nik
npx.cmd supabase functions deploy create-user
npx.cmd supabase functions deploy manage-user
```

The `sign-in-with-nik` function is public because users need to sign in before they have a
session. It returns a generic error for unknown NIK/password combinations. The `create-user`
function verifies the caller's Auth session and checks their `profiles.role` on the server:
supervisors can create staff; managers can create staff or supervisors.
The `manage-user` function checks the caller's session and role before listing, editing,
or deleting users. Managers can manage all roles; supervisors can manage staff.
The signed-in account cannot be deleted, and the database can reject deletion when related
todo or log records prevent it.

New users are created with a confirmed email. Their initial password is their NIK in
uppercase; their email remains the password-recovery address and NIK is their login identifier.
The **Log** menu displays due-date revision history (the existing `todo_due_date_logs` data).
