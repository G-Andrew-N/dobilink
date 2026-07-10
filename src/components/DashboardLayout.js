import Sidebar from "./Sidebar";
import styles from "./dashboard-layout.module.css";

export default function DashboardLayout({ children, role = "employer" }) {
  return (
    <div className={styles.layout} data-role={role}>
      <Sidebar role={role} />
      <main className={styles.main}>{children}</main>
    </div>
  );
}
