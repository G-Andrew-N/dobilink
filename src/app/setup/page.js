"use client";

import { useState } from "react";
import Logo from "@/components/Logo";
import Button from "@/components/Button";
import { Select } from "@/components/Input";
import styles from "@/app/login/auth.module.css";
import { supabase } from "@/lib/supabaseClient";
import { getProfileSetupPath } from "@/lib/profile-completion";

export default function SetupPage() {
  const [role, setRole] = useState("");
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!role) return;
    setSaving(true);

    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      window.location.href = "/login";
      return;
    }

    await supabase
      .from("profiles")
      .update({ role })
      .eq("id", session.user.id);

    window.location.href = getProfileSetupPath(role);
  };

  return (
    <div className={styles.page}>
      <div className={styles.card}>
        <Logo size="md" />
        <h1 className={styles.title}>One more step</h1>
        <p style={{ color: "var(--color-text-muted)", fontSize: "0.9rem" }}>
          Tell us how you&apos;ll be using DobiLink.
        </p>

        <form className={styles.form} onSubmit={handleSubmit}>
          <Select
            label="I am a:"
            value={role}
            onChange={(e) => setRole(e.target.value)}
            options={[
              { value: "", label: "Select role" },
              { value: "employer", label: "Employer (I hire)" },
              { value: "attendee", label: "Attendee (I work)" },
            ]}
          />
          <Button type="submit" variant="primary" fullWidth size="lg" disabled={!role || saving}>
            {saving ? "Saving…" : "CONTINUE"}
          </Button>
        </form>
      </div>
    </div>
  );
}
