"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { supabase } from "@/lib/supabaseClient";
import styles from "./sidebar.module.css";

const employerLinks = [
  { href: "/employer/dashboard", label: "Dashboard" },
  { href: "/employer/job-requests", label: "Job Requests" },
  { href: "/employer/post-job", label: "Post Jobs" },
  { href: "/employer/recent-jobs", label: "Recent Jobs" },
];

const attendeeLinks = [
  { href: "/attendee/dashboard", label: "Dashboard" },
  { href: "/attendee/applications", label: "Applications" },
  { href: "/attendee/search-jobs", label: "Search Jobs" },
  { href: "/attendee/recent-jobs", label: "Recent Jobs" },
];

const employerBottomLinks = [
  { href: "/employer/profile", label: "Profile" },
  { href: "/employer/notifications", label: "Notifications" },
];

const attendeeBottomLinks = [
  { href: "/attendee/profile", label: "Profile" },
  { href: "/attendee/notifications", label: "Notifications" },
];

export default function Sidebar({
  role = "employer",
  mobileOpen = false,
  onCloseMobile = () => {},
}) {
  const pathname = usePathname();
  const [unreadCount, setUnreadCount] = useState(0);
  const links = role === "employer" ? employerLinks : attendeeLinks;
  const bottomLinks = role === "employer" ? employerBottomLinks : attendeeBottomLinks;
  const roleLabel = role === "employer" ? "Employer" : "Attendee";
  const unreadBadgeLabel = unreadCount > 99 ? "99+" : unreadCount;

  const isLinkActive = (href) =>
    pathname === href || (href !== `/${role}/dashboard` && pathname.startsWith(href));

  useEffect(() => {
    let cancelled = false;

    async function loadUnreadCount() {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session || cancelled) {
        setUnreadCount(0);
        return;
      }

      const { count, error } = await supabase
        .from("notifications")
        .select("id", { count: "exact", head: true })
        .eq("recipient_id", session.user.id)
        .is("read_at", null);

      if (!cancelled) {
        setUnreadCount(error ? 0 : count || 0);
      }
    }

    loadUnreadCount();

    return () => {
      cancelled = true;
    };
  }, [pathname]);

  useEffect(() => {
    const handleNotificationOpened = (event) => {
      const decrementBy = Number(event?.detail?.count || 1);
      setUnreadCount((current) => Math.max(0, current - decrementBy));
    };

    window.addEventListener("notifications:opened", handleNotificationOpened);

    return () => {
      window.removeEventListener("notifications:opened", handleNotificationOpened);
    };
  }, []);

  return (
    <aside className={`${styles.sidebar} ${mobileOpen ? styles.mobileOpen : ""}`}>
      <nav className={styles.nav}>
        {links.map((link) => {
          const isActive = isLinkActive(link.href);

          return (
            <Link
              key={link.href}
              href={link.href}
              className={`${styles.link} ${isActive ? styles.active : ""}`}
              onClick={onCloseMobile}
            >
              <span className={styles.linkLabel}>{link.label}</span>
              {link.label === "Notifications" && unreadCount > 0 && (
                <span className={styles.notifBadge}>{unreadBadgeLabel}</span>
              )}
            </Link>
          );
        })}
      </nav>

      <div className={styles.footer}>
        <div className={styles.bottomNav}>
          {bottomLinks.map((link) => {
            const isActive = isLinkActive(link.href);

            return (
              <Link
                key={link.href}
                href={link.href}
                className={`${styles.link} ${isActive ? styles.active : ""}`}
                onClick={onCloseMobile}
              >
                <span className={styles.linkLabel}>{link.label}</span>
                {link.label === "Notifications" && unreadCount > 0 && (
                  <span className={styles.notifBadge}>{unreadBadgeLabel}</span>
                )}
              </Link>
            );
          })}
        </div>
        <span className={styles.roleBadge}>
          <span className={styles.roleDot}></span>
          {roleLabel}
        </span>
        <Link href="/login" className={styles.logout}>
          LOGOUT
        </Link>
      </div>
    </aside>
  );
}
