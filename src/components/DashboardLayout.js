"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import Logo from "./Logo";
import Sidebar from "./Sidebar";
import { supabase } from "@/lib/supabaseClient";
import { getInitials } from "@/lib/live-data";
import styles from "./dashboard-layout.module.css";

export default function DashboardLayout({ children, role = "employer" }) {
  const router = useRouter();
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [user, setUser] = useState({ name: "User", initials: "U" });
  const [accessState, setAccessState] = useState("checking");

  useEffect(() => {
    let cancelled = false;

    async function validateAccessAndLoadUser() {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session) {
        if (!cancelled) {
          sessionStorage.setItem(
            "auth_notice",
            "Please log in to continue."
          );
          setAccessState("denied");
          router.replace(`/login?next=${encodeURIComponent(pathname || "/")}`);
        }
        return;
      }

      const { data } = await supabase
        .from("profiles")
        .select("name, role")
        .eq("id", session.user.id)
        .maybeSingle();

      const profileRole = data?.role;
      if (profileRole !== role) {
        if (!cancelled) {
          sessionStorage.setItem(
            "auth_notice",
            "Access denied for this section. You were redirected to your dashboard."
          );
          setAccessState("denied");
          router.replace(
            profileRole === "employer"
              ? "/employer/dashboard"
              : "/attendee/dashboard"
          );
        }
        return;
      }

      const name = data?.name || session.user.email || "User";
      if (!cancelled) {
        setUser({ name, initials: getInitials(name) });
        setAccessState("allowed");
      }
    }

    validateAccessAndLoadUser();

    return () => {
      cancelled = true;
    };
  }, [pathname, role, router]);

  if (accessState !== "allowed") {
    return <div style={{ padding: 24 }}>Checking access...</div>;
  }

  return (
    <div className={styles.layout} data-role={role}>
      <header className={styles.topBar}>
        <button
          className={styles.hamburger}
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          aria-label="Toggle menu"
        >
          <span></span>
          <span></span>
          <span></span>
        </button>
        <Logo size="sm" />
        <div className={styles.avatar} aria-label={user.name}>
          {user.initials}
        </div>
      </header>
      {mobileMenuOpen && (
        <div
          className={styles.overlay}
          onClick={() => setMobileMenuOpen(false)}
        ></div>
      )}
      <div className={styles.container}>
        <Sidebar
          role={role}
          mobileOpen={mobileMenuOpen}
          onCloseMobile={() => setMobileMenuOpen(false)}
        />
        <main className={styles.main}>{children}</main>
      </div>
    </div>
  );
}
