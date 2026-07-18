"use client";

import { useState } from "react";
import Logo from "@/components/Logo";
import Input from "@/components/Input";
import Button from "@/components/Button";
import Link from "next/link";
import styles from "./auth.module.css";
import { supabase } from "@/lib/supabaseClient";

export default function LoginPage() {
  const [notice] = useState(() => {
    if (typeof window === "undefined") return "";
    const message = sessionStorage.getItem("auth_notice");
    if (message) {
      sessionStorage.removeItem("auth_notice");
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
        alert(error.message);
        return;
      }

      // Check if the user has completed their profile
      const { data: profile } = await supabase
        .from("profiles")
        .select("role, complete")
        .eq("id", data.user.id)
        .single();

      const role = profile?.role ?? data.user.user_metadata?.role;
      const isComplete = profile?.complete === true;

      if (!isComplete) {
        // New user — send to their profile page to fill in details
        window.location.href = role === "employer"
          ? "/employer/profile"
          : "/attendee/profile";
      } else {
        // Returning user — send straight to dashboard
        window.location.href = role === "employer"
          ? "/employer/dashboard"
          : "/attendee/dashboard";
      }
    } catch (err) {
      console.error(err);
      alert("Login failed. See console for details.");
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
          <Input name="password" label="Password" type="password" placeholder="Enter your password" />
          <Button type="submit" variant="primary" fullWidth size="lg">
            CONTINUE
          </Button>
        </form>

        <div className={styles.divider}>
          <span>or</span>
        </div>

        <Button variant="ghost" fullWidth size="lg" onClick={async () => {
          await supabase.auth.signInWithOAuth({
            provider: "google",
            options: {
              redirectTo: `${window.location.origin}/auth/callback`,
            },
          });
        }}>
          <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="#4285F4"
              d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
            />
            <path
              fill="#34A853"
              d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
            />
            <path
              fill="#FBBC05"
              d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
            />
            <path
              fill="#EA4335"
              d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
            />
          </svg>
          Log In With GOOGLE
        </Button>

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
