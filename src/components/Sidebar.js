"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import styles from "./sidebar.module.css";

const employerLinks = [
  { href: "/employer/profile", label: "Profile" },
  { href: "/employer/job-requests", label: "Job Requests" },
  { href: "/employer/post-job", label: "Post Jobs" },
  { href: "/employer/dashboard", label: "Dashboard" },
  { href: "/employer/recent-jobs", label: "Recent Jobs" },
];

const attendeeLinks = [
  { href: "/attendee/profile", label: "Profile" },
  { href: "/attendee/applications", label: "Applications" },
  { href: "/attendee/search-jobs", label: "Search Jobs" },
  { href: "/attendee/dashboard", label: "Dashboard" },
  { href: "/attendee/recent-jobs", label: "Recent Jobs" },
];

export default function Sidebar({
  role = "employer",
  mobileOpen = false,
  onCloseMobile = () => {},
}) {
  const pathname = usePathname();
  const links = role === "employer" ? employerLinks : attendeeLinks;
  const roleLabel = role === "employer" ? "Employer" : "Attendee";

  return (
    <aside className={`${styles.sidebar} ${mobileOpen ? styles.mobileOpen : ""}`}>
      <nav className={styles.nav}>
        {links.map((link) => {
          const isActive =
            pathname === link.href ||
            (link.href !== `/${role}/dashboard` &&
              pathname.startsWith(link.href));

          return (
            <Link
              key={link.href}
              href={link.href}
              className={`${styles.link} ${isActive ? styles.active : ""}`}
              onClick={onCloseMobile}
            >
              {link.label}
            </Link>
          );
        })}
      </nav>

      <div className={styles.footer}>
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
