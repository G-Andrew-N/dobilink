import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";

function getAdminClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceRoleKey) {
    return null;
  }

  return createClient(supabaseUrl, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}

export async function GET(request, context) {
  const supabase = getAdminClient();

  if (!supabase) {
    return NextResponse.json({ error: "Profile lookup is not configured." }, { status: 500 });
  }

  const params = await context?.params;
  const id = params?.id;
  if (!id) {
    return NextResponse.json({ error: "Missing profile id." }, { status: 400 });
  }

  const { data, error } = await supabase
    .from("profiles")
    .select("id, name, email, phone, location, about, skills, profile_picture_url, rating_avg, age, national_id")
    .eq("id", id)
    .maybeSingle();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ profile: data || null });
}