const { createClient } = require("@supabase/supabase-js");

const url = process.env.VITE_PROJECT_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !key) {
  throw new Error(
    "VITE_PROJECT_URL dan SUPABASE_SERVICE_ROLE_KEY harus diatur. " +
      "VITE_PUBLISHABLE_KEY tidak memiliki izin Admin API.",
  );
}

const admin = createClient(url, key, {
  auth: { autoRefreshToken: false, persistSession: false },
});

async function main() {
  const { data, error } = await admin.auth.admin.updateUserById(
    "b757a97b-6405-433a-bdbc-8e10b5cbdd4a",
    { email_confirm: true },
  );

  if (error) throw error;

  console.log("Email confirmed at:", data.user.email_confirmed_at);
}

main().catch((error) => {
  console.error("Gagal mengonfirmasi user:", error.message);
  process.exitCode = 1;
});
