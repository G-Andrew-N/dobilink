"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import { getGreeting, getInitials } from "@/lib/live-data";
import styles from "./dashboard-header.module.css";

export default function DashboardHeader() {
  const [user, setUser] = useState({ name: "User", initials: "U" });

  useEffect(() => {
    async function loadUser() {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session) return;

      const { data } = await supabase
        .from("profiles")
        .select("name")
        .eq("id", session.user.id)
        .maybeSingle();

      const name = data?.name || session.user.email || "User";
      setUser({ name, initials: getInitials(name) });
    }

    loadUser();
  }, []);

  return (
    <header className={styles.header}>
      <div className={styles.greeting}>
        <p className={styles.time}>{getGreeting()}</p>
        <h1 className={styles.name}>{user.name}</h1>
      </div>
      <div className={styles.avatar} aria-label={user.name}>
        {user.initials}
      </div>
    </header>
  );
}
