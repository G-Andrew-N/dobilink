import Link from "next/link";
import styles from "./logo.module.css";

export default function Logo({ size = "md" }) {
  return (
    <Link href="/" className={`${styles.logo} ${styles[size]}`}>
      <span className={styles.icon}>D</span>
      <span className={styles.text}>
        Dobi<span className={styles.highlight}>Link</span>
      </span>
    </Link>
  );
}
