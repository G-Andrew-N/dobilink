import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { getProfileSetupPath, isProfileComplete } from "@/lib/profile-completion";

export async function GET(request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");

  if (!code) {
    return NextResponse.redirect(`${origin}/login`);
  }

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );

  const { data, error } = await supabase.auth.exchangeCodeForSession(code);

  if (error || !data.user) {
    console.error("OAuth callback error:", error);
    return NextResponse.redirect(`${origin}/login`);
  }

  const user = data.user;

  // Check if a profile row already exists
  const { data: profile } = await supabase
    .from("profiles")
    .select("role, complete, phone, national_id, location, date_of_birth, age, profile_picture_url, about, skills")
    .eq("id", user.id)
    .single();

  if (!profile) {
    // First Google login — create a skeleton profile
    const name = user.user_metadata?.full_name ?? user.email;
    await supabase.from("profiles").insert({
      id: user.id,
      name,
      email: user.email,
      role: null,       // Google users must pick a role on their profile page
      complete: false,
    });

    // Send to a neutral setup page — they need to choose a role first
    return NextResponse.redirect(`${origin}/setup`);
  }

  const role = profile.role;
  const isComplete = isProfileComplete(profile, role);

  if (!isComplete) {
    const dest = getProfileSetupPath(role);
    return NextResponse.redirect(`${origin}${dest}`);
  }

  const dest = role === "employer" ? "/employer/dashboard" : "/attendee/dashboard";
  return NextResponse.redirect(`${origin}${dest}`);
}
