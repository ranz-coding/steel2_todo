import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders, handleCorsPreflight } from "../_shared/cors.mjs";

const jsonHeaders = { ...corsHeaders, "Content-Type": "application/json" };
const userIdPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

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

  let input: Record<string, unknown>;
  try {
    const body = await request.json();
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return respond(400, { error: "Data user tidak valid." });
    }
    input = body as Record<string, unknown>;
  } catch {
    return respond(400, { error: "Data user tidak valid." });
  }

  const action = String(input.action || "");
  if (!["list", "update", "delete"].includes(action)) {
    return respond(400, { error: "Aksi user tidak valid." });
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const adminKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ||
    Deno.env.get("APP_SUPABASE_SECRET_KEY");
  if (!supabaseUrl || !adminKey) {
    console.error("Supabase admin key is not configured.");
    return respond(500, { error: "Layanan pengelolaan user belum dikonfigurasi." });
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
  if (requesterError) {
    console.error("Could not load requester profile.", requesterError);
    return respond(500, {
      error: `Profil akun tidak dapat dibaca oleh Edge Function. Kode: ${requesterError.code || "unknown"}.`,
    });
  }
  if (!requester) {
    return respond(403, { error: "Profil akun login tidak ditemukan." });
  }
  if (!["manager", "supervisor"].includes(requester.role)) {
    return respond(403, {
      error: `Role akun terdeteksi sebagai "${String(requester.role || "(kosong)")}", bukan manager atau supervisor.`,
    });
  }

  if (action === "list") {
    const { data: profiles, error: profilesError } = await admin
      .from("profiles")
      .select("id, full_name, nik, role")
      .order("full_name");
    if (profilesError || !profiles) {
      console.error("Could not load user profiles.", profilesError);
      return respond(500, { error: "Daftar user tidak berhasil dimuat." });
    }

    const authUsers = new Map<string, string>();
    const perPage = 1000;
    for (let page = 1; ; page += 1) {
      const { data, error } = await admin.auth.admin.listUsers({ page, perPage });
      if (error) {
        console.error("Could not load Auth users.", error);
        return respond(500, { error: "Email user tidak berhasil dimuat." });
      }
      for (const user of data.users) {
        authUsers.set(user.id, user.email || "");
      }
      if (data.users.length < perPage) {
        break;
      }
    }

    return respond(200, {
      users: profiles.map((profile) => ({
        id: profile.id,
        fullName: profile.full_name,
        nik: profile.nik,
        email: authUsers.get(profile.id) || "",
        role: profile.role,
      })),
    });
  }

  const userId = String(input.userId || "");
  if (!userIdPattern.test(userId)) {
    return respond(400, { error: "ID user tidak valid." });
  }

  const { data: target, error: targetError } = await admin
    .from("profiles")
    .select("id, full_name, nik, role")
    .eq("id", userId)
    .maybeSingle();
  if (targetError) {
    console.error("Could not load target user profile.", targetError);
    return respond(500, { error: "Data user tidak berhasil dimuat." });
  }
  if (!target) {
    return respond(404, { error: "User tidak ditemukan." });
  }
  if (
    requester.role === "supervisor" &&
    target.role !== "staff"
  ) {
    return respond(403, { error: "Supervisor hanya dapat mengelola user dengan role staff." });
  }

  if (action === "delete") {
    if (userId === authData.user.id) {
      return respond(400, { error: "Akun yang sedang digunakan tidak dapat dihapus." });
    }
    const { error } = await admin.auth.admin.deleteUser(userId);
    if (error) {
      console.error("Could not delete Auth user.", error);
      return respond(409, {
        error: `User tidak dapat dihapus. Pastikan tidak ada data todo atau log yang masih terkait. Detail: ${error.message}`,
      });
    }
    return respond(200, { deleted: true });
  }

  const fullName = String(input.fullName || "").trim();
  const nik = String(input.nik || "").trim().toUpperCase();
  const email = String(input.email || "").trim().toLowerCase();
  const role = String(input.role || "");
  if (!fullName || !nik || !email || !role) {
    return respond(400, { error: "Semua field wajib diisi." });
  }
  if (fullName.length > 160 || nik.length > 64 || nik.length < 8) {
    return respond(400, { error: "Nama lengkap atau NIK tidak memenuhi batas karakter." });
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return respond(400, { error: "Format email tidak valid." });
  }

  const allowedRoles = target.role === "manager"
    ? ["manager"]
    : requester.role === "manager"
    ? ["staff", "supervisor"]
    : ["staff"];
  if (!allowedRoles.includes(role)) {
    return respond(403, { error: "Anda tidak memiliki izin mengatur role tersebut." });
  }

  const { data: existingNik, error: nikError } = await admin
    .from("profiles")
    .select("id")
    .eq("nik", nik)
    .neq("id", userId)
    .maybeSingle();
  if (nikError) {
    console.error("Could not check NIK uniqueness.", nikError);
    return respond(500, { error: "NIK tidak berhasil diverifikasi." });
  }
  if (existingNik) {
    return respond(409, { error: "NIK tersebut sudah terdaftar." });
  }

  const { data: targetAuth, error: targetAuthError } = await admin.auth.admin
    .getUserById(userId);
  if (targetAuthError || !targetAuth.user) {
    return respond(404, { error: "Akun Auth user tidak ditemukan." });
  }

  const previousMetadata = targetAuth.user.user_metadata || {};
  const { error: authUpdateError } = await admin.auth.admin.updateUserById(userId, {
    email,
    email_confirm: true,
    user_metadata: { ...previousMetadata, full_name: fullName, nik },
  });
  if (authUpdateError) {
    return respond(409, { error: authUpdateError.message });
  }

  const { error: profileUpdateError } = await admin
    .from("profiles")
    .update({ full_name: fullName, nik, role })
    .eq("id", userId);
  if (profileUpdateError) {
    const { error: rollbackError } = await admin.auth.admin.updateUserById(userId, {
      email: targetAuth.user.email,
      email_confirm: true,
      user_metadata: previousMetadata,
    });
    if (rollbackError) {
      console.error("Could not roll back Auth user after profile update failed.", rollbackError);
      return respond(500, {
        error: "Profil gagal diperbarui dan email Auth gagal dipulihkan. Hubungi administrator.",
      });
    }

    console.error("Could not update user profile.", profileUpdateError);
    return respond(500, { error: "Profil user tidak berhasil diperbarui." });
  }

  return respond(200, { updated: true });
});
