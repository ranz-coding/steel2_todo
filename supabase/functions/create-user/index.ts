import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders, handleCorsPreflight } from "../_shared/cors.mjs";

const jsonHeaders = { ...corsHeaders, "Content-Type": "application/json" };

function respond(status: number, body: Record<string, unknown>) {
  return new Response(JSON.stringify(body), { status, headers: jsonHeaders });
}

Deno.serve(async (request: Request) => {
  const preflight = handleCorsPreflight(request);
  if (preflight) {
    return preflight;
  }

  if (request.method !== "POST") {
    return respond(405, { error: "Metode request tidak didukung." });
  }

  const authorization = request.headers.get("Authorization") || "";
  const accessToken = authorization.replace(/^Bearer\s+/i, "").trim();
  if (!accessToken) {
    return respond(401, { error: "Silakan login kembali." });
  }

  let input: {
    fullName?: unknown;
    nik?: unknown;
    email?: unknown;
    role?: unknown;
  };
  try {
    const body = await request.json();
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return respond(400, { error: "Data user tidak valid." });
    }
    input = body as {
      fullName?: unknown;
      nik?: unknown;
      email?: unknown;
      role?: unknown;
    };
  } catch {
    return respond(400, { error: "Data user tidak valid." });
  }

  const fullName = String(input.fullName || "").trim();
  const nik = String(input.nik || "").trim().toUpperCase();
  const email = String(input.email || "").trim().toLowerCase();
  const password = nik;
  const role = String(input.role || "");

  if (!fullName || !nik || !email || !role) {
    return respond(400, { error: "Semua field wajib diisi." });
  }
  if (fullName.length > 160 || nik.length > 64) {
    return respond(400, { error: "Nama lengkap atau NIK melebihi batas karakter." });
  }
  if (password.length < 8) {
    return respond(400, { error: "NIK minimal harus 8 karakter karena dipakai sebagai password awal." });
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const adminKey = Deno.env.get("APP_SUPABASE_SECRET_KEY") ||
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !adminKey) {
    console.error("Supabase admin key is not configured.");
    return respond(500, { error: "Layanan tambah user belum dikonfigurasi." });
  }

  const admin = createClient(supabaseUrl, adminKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const { data: authData, error: authError } = await admin.auth.getUser(accessToken);
  if (authError || !authData.user) {
    return respond(401, { error: "Silakan login kembali." });
  }

  const { data: requester, error: requesterError } = await admin
    .from("profiles")
    .select("role")
    .eq("id", authData.user.id)
    .single();

  if (requesterError || !requester) {
    console.error("Could not load requester profile.", requesterError);
    return respond(403, { error: "Akun ini tidak memiliki izin tambah user." });
  }

  const allowedRoles = requester.role === "manager"
    ? ["staff", "supervisor"]
    : requester.role === "supervisor"
    ? ["staff"]
    : [];

  if (!allowedRoles.includes(role)) {
    return respond(403, { error: "Anda tidak memiliki izin membuat role tersebut." });
  }

  const { data: createdUser, error: createError } = await admin.auth.admin
    .createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { full_name: fullName, nik },
    });

  if (createError || !createdUser.user) {
    return respond(400, {
      error: createError?.message || "Akun Auth tidak berhasil dibuat.",
    });
  }

  const { error: profileError } = await admin
    .from("profiles")
    .upsert(
      {
        id: createdUser.user.id,
        full_name: fullName,
        nik,
        role,
      },
      { onConflict: "id" },
    );

  if (profileError) {
    const { error: rollbackError } = await admin.auth.admin
      .deleteUser(createdUser.user.id);
    if (rollbackError) {
      console.error("Could not roll back Auth user after profile creation failed.", rollbackError);
    }

    console.error("Could not create user profile.", profileError);
    if (profileError.code === "23505") {
      return respond(409, { error: "NIK tersebut sudah terdaftar." });
    }
    return respond(500, { error: "Profil user tidak berhasil dibuat." });
  }

  return respond(200, { created: true });
});
