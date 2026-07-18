"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import Logo from "./Logo";
import Sidebar from "./Sidebar";
import { supabase } from "@/lib/supabaseClient";
import { getInitials } from "@/lib/live-data";
import { getProfileSetupPath, isProfileComplete } from "@/lib/profile-completion";
import styles from "./dashboard-layout.module.css";

export default function DashboardLayout({ children, role = "employer" }) {
  const router = useRouter();
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [user, setUser] = useState({ name: "User", initials: "U", profilePictureUrl: "" });
  const [unreadCount, setUnreadCount] = useState(0);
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
        .select("name, role, complete, phone, national_id, location, date_of_birth, age, profile_picture_url, about, skills")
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
              : profileRole === "attendee"
                ? "/attendee/dashboard"
                : "/setup"
          );
        }
        return;
      }

      const setupPath = getProfileSetupPath(role);
      const completed = isProfileComplete(data, role);

      if (!completed && pathname !== setupPath) {
        if (!cancelled) {
          sessionStorage.setItem(
            "auth_notice",
            "Complete your profile setup before accessing the rest of your account."
          );
          setAccessState("denied");
          router.replace(setupPath);
        }
        return;
      }

      if (completed && pathname === setupPath) {
        if (!cancelled) {
          setAccessState("denied");
          router.replace(role === "employer" ? "/employer/dashboard" : "/attendee/dashboard");
        }
        return;
      }

      const name = data?.name || session.user.email || "User";

      const { count } = await supabase
        .from("notifications")
        .select("id", { count: "exact", head: true })
        .eq("recipient_id", session.user.id)
        .is("read_at", null);

      if (!cancelled) {
        setUser({
          name,
          initials: getInitials(name),
          profilePictureUrl: data?.profile_picture_url || "",
        });
        setUnreadCount(count || 0);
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
        <div className={styles.topActions}>
          <Link
            href={`/${role}/notifications`}
            className={styles.bellLink}
            aria-label="Notifications"
          >
            <svg className={styles.bellIcon} viewBox="0 0 24 24" aria-hidden="true">
              <path
                d="M12 4.5a4 4 0 0 0-4 4V11c0 1.7-.6 2.9-1.4 3.8-.6.7-.2 1.7.7 1.7h9.4c.9 0 1.3-1 .7-1.7-.8-.9-1.4-2.1-1.4-3.8V8.5a4 4 0 0 0-4-4Z"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M10 18.5a2 2 0 0 0 4 0"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
            </svg>
            {unreadCount > 0 && <span className={styles.bellBadge}>{unreadCount}</span>}
          </Link>
          <Link href={`/${role}/profile`} className={styles.avatarLink} aria-label={user.name}>
            <div className={styles.avatar}>
              {user.profilePictureUrl ? (
                <div
                  className={styles.avatarImage}
                  role="img"
                  aria-label={user.name}
                  style={{ backgroundImage: `url(${user.profilePictureUrl})` }}
                />
              ) : (
                user.initials
              )}
            </div>
          </Link>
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
