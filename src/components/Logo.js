import Link from "next/link";
import styles from "./logo.module.css";

export default function Logo({ size = "md" }) {
  return (
    <Link href="/" className={`${styles.logo} ${styles[size]}`}>
      <span className={styles.text}>
        <span className={styles.dobi}>Dobi</span>
        <span className={styles.linkText}>Link</span>
      </span>
    </Link>
  );
}
