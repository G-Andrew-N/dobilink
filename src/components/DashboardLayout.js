import Logo from "./Logo";
import Sidebar from "./Sidebar";
import { MOCK_USER } from "@/lib/mock-data";
import styles from "./dashboard-layout.module.css";

export default function DashboardLayout({ children, role = "employer" }) {
  const user = MOCK_USER;

  return (
    <div className={styles.layout} data-role={role}>
      <header className={styles.topBar}>
        <Logo size="sm" />
        <div className={styles.avatar} aria-label={user.name}>
          {user.initials}
        </div>
      </header>
      <div className={styles.container}>
        <Sidebar role={role} />
        <main className={styles.main}>{children}</main>
      </div>
    </div>
  );
}
