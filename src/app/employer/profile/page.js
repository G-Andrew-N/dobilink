"use client";

import { useEffect, useState } from "react";
import ProfileCard from "@/components/ProfileCard";
import { supabase } from "@/lib/supabaseClient";
import { getInitials } from "@/lib/live-data";
import styles from "@/styles/dashboard.module.css";

export default function EmployerProfilePage() {
  const [user, setUser] = useState(null);

  useEffect(() => {
    async function load() {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;
      const { data } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", session.user.id)
        .single();
      if (data) setUser(data);
    }
    load();
  }, []);

  if (!user) return <p style={{ padding: 32 }}>Loading profile…</p>;

  return (
    <div className={styles.profileGrid}>
      <ProfileCard
        user={{
          ...user,
          initials: getInitials(user.name),
          rating: user.rating_avg ?? 0,
          reviewCount: user.rating_count ?? 0,
        }}
        actionLabel="POST JOB"
        actionHref="/employer/post-job"
        role="employer"
      />
    </div>
  );
}

