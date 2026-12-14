import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

serve(async (req) => {
  try {
    const authHeader = req.headers.get("Authorization");
    const accessToken = authHeader?.startsWith("Bearer ")
      ? authHeader.slice(7)
      : null;

    if (!accessToken) {
      return new Response(
        JSON.stringify({ error: "Authentication required." }),
        { status: 401, headers: { "Content-Type": "application/json" } }
      );
    }

    const { full_name, email, school, committee, portfolio } = await req.json();

    if (!email || !full_name) {
      return new Response(
        JSON.stringify({ error: "Full name and email are required." }),
        { status: 400, headers: { "Content-Type": "application/json" } }
      );
    }

    // Create client with service role key for admin operations
    const supabase = createClient(supabaseUrl, supabaseServiceKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const { data: authData, error: authError } =
      await supabase.auth.getUser(accessToken);

    if (authError || !authData.user) {
      return new Response(
        JSON.stringify({ error: "Invalid or expired session." }),
        { status: 401, headers: { "Content-Type": "application/json" } }
      );
    }

    const { data: roleRow, error: roleError } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", authData.user.id)
      .single();

    if (
      roleError ||
      !roleRow ||
      !["secretariat", "admin"].includes(roleRow.role)
    ) {
      return new Response(
        JSON.stringify({ error: "Insufficient permissions." }),
        { status: 403, headers: { "Content-Type": "application/json" } }
      );
    }

    // Check if user already exists
    const { data: existing } = await supabase
      .from("delegate_profiles")
      .select("user_id")
      .eq("email", email.toLowerCase())
      .single();

    if (existing) {
      return new Response(
        JSON.stringify({ error: "A delegate with this email already exists." }),
        { status: 409, headers: { "Content-Type": "application/json" } }
      );
    }

    // Create the auth user
    const { data: createdAuthData, error: createAuthError } =
      await supabase.auth.admin.createUser({
      email: email.toLowerCase(),
      password: email.toLowerCase(), // Temporary password; user must reset on first login
      email_confirm: true,
      user_metadata: { full_name },
    });

    if (createAuthError) throw createAuthError;

    if (!createdAuthData.user) {
      throw new Error("Failed to create auth user.");
    }

    // Create the delegate profile
    const { error: profileError } = await supabase
      .from("delegate_profiles")
      .insert({
        user_id: createdAuthData.user.id,
        full_name,
        email: email.toLowerCase(),
        school: school || null,
        committee: committee || null,
        portfolio: portfolio || null,
        registration_status: "pending",
      });

    if (profileError) throw profileError;

    return new Response(
      JSON.stringify({ success: true, user_id: createdAuthData.user.id }),
      { status: 200, headers: { "Content-Type": "application/json" } }
    );
  } catch (error) {
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }
});