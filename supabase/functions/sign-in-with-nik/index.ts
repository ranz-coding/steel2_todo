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

  let input: { nik?: unknown; password?: unknown };
  try {
    const body = await request.json();
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return respond(400, { error: "Data login tidak valid." });
    }
    input = body as { nik?: unknown; password?: unknown };
  } catch {
    return respond(400, { error: "Data login tidak valid." });
  }

  const nik = String(input.nik || "").trim().toUpperCase();
  const password = String(input.password || "");
  if (!nik || !password) {
    return respond(400, { error: "NIK dan password wajib diisi." });
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY") ||
    Deno.env.get("APP_SUPABASE_PUBLISHABLE_KEY");
  const adminKey = Deno.env.get("APP_SUPABASE_SECRET_KEY") ||
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

  if (!supabaseUrl || !anonKey || !adminKey) {
    console.error("Supabase Edge Function keys are not configured.");
    return respond(500, { error: "Layanan login belum dikonfigurasi." });
  }

  const admin = createClient(supabaseUrl, adminKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const authClient = createClient(supabaseUrl, anonKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const { data: profile, error: profileError } = await admin
    .from("profiles")
    .select("id")
    .eq("nik", nik)
    .maybeSingle();

  if (profileError) {
    console.error("Could not resolve NIK for login.", profileError);
    return respond(500, { error: "Login gagal. Silakan coba kembali." });
  }
  if (!profile) {
    return respond(401, { error: "NIK atau password salah." });
  }

  const { data: userResult, error: userError } = await admin.auth.admin
    .getUserById(profile.id);
  if (userError || !userResult.user?.email) {
    if (userError) {
      console.error("Could not resolve Auth user for NIK.", userError);
    }
    return respond(401, { error: "NIK atau password salah." });
  }

  const { data, error } = await authClient.auth.signInWithPassword({
    email: userResult.user.email,
    password,
  });
  if (error || !data.session) {
    return respond(401, { error: "NIK atau password salah." });
  }

  return respond(200, {
    access_token: data.session.access_token,
    refresh_token: data.session.refresh_token,
  });
});
