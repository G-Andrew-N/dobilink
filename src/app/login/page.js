"use client";

import { useState } from "react";
import Logo from "@/components/Logo";
import Input from "@/components/Input";
import Button from "@/components/Button";
import Link from "next/link";
import styles from "./auth.module.css";
import { supabase } from "@/lib/supabaseClient";
import { getProfileSetupPath, isProfileComplete } from "@/lib/profile-completion";
import { showToast } from "@/lib/toast";

export default function LoginPage() {
  const [showPassword, setShowPassword] = useState(false);
  const [notice] = useState(() => {
    if (typeof window === "undefined") return "";
    const message = sessionStorage.getItem("auth_notice");
    if (message) {
      sessionStorage.removeItem("auth_notice");
    }
    if (message === "Complete your profile setup before accessing the rest of your account.") {
      return "";
    }
    return message || "";
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    const form = e.target;
    const formData = new FormData(form);
    const email = formData.get("email");
    const password = formData.get("password");

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      if (error) {
        showToast({ message: error.message, type: "error" });
        return;
      }

      // Check if the user has completed their profile
      const { data: profile } = await supabase
        .from("profiles")
        .select("role, complete, phone, national_id, location, date_of_birth, age, profile_picture_url, about, skills")
        .eq("id", data.user.id)
        .single();

      const role = profile?.role ?? data.user.user_metadata?.role;
      const isComplete = isProfileComplete(profile, role);

      if (!isComplete) {
        // New user — send to wizard profile setup and block access until complete
        window.location.href = getProfileSetupPath(role);
      } else {
        // Returning user — send straight to dashboard
        window.location.href = role === "employer"
          ? "/employer/dashboard"
          : "/attendee/dashboard";
      }
    } catch (err) {
      console.error(err);
      showToast({ message: "Login failed. See console for details.", type: "error" });
    }
  };

  return (
    <div className={styles.page}>
      <div className={styles.card}>
        <Logo size="md" />
        <h1 className={styles.title}>Welcome back</h1>

        {notice && <p className={styles.infoNotice}>{notice}</p>}

        <form className={styles.form} onSubmit={handleSubmit}>
          <Input name="email" label="Email" type="email" placeholder="Enter your email" />
          <Input
            name="password"
            label="Password"
            type={showPassword ? "text" : "password"}
            placeholder="Enter your password"
          />
          <label className={styles.passwordToggle}>
            <input
              type="checkbox"
              checked={showPassword}
              onChange={(event) => setShowPassword(event.target.checked)}
            />
            {showPassword ? "Hide password" : "Show password"}
          </label>
          <Button type="submit" variant="primary" fullWidth size="lg">
            CONTINUE
          </Button>
        </form>

        <div className={styles.divider}>
          <span>or</span>
        </div>

        <p className={styles.footer}>
          No Account?{" "}
          <Link href="/register" className={styles.link}>
            Sign Up Here
          </Link>
        </p>
      </div>
    </div>
  );
}
