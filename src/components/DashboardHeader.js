import { MOCK_USER, getGreeting } from "@/lib/mock-data";
import styles from "./dashboard-header.module.css";

export default function DashboardHeader({ user = MOCK_USER }) {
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
