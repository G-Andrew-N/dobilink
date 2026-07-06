import styles from "./page-header.module.css";

export function PageHeader({ title, actions }) {
  return (
    <div className={styles.header}>
      {title && <h2 className={styles.title}>{title}</h2>}
      {actions && <div className={styles.actions}>{actions}</div>}
    </div>
  );
}

export function ActionBar({ children }) {
  return <div className={styles.actionBar}>{children}</div>;
}

export function DetailPanel({ children }) {
  return <div className={styles.detailPanel}>{children}</div>;
}

export function DetailSection({ label, children }) {
  return (
    <div className={styles.detailSection}>
      <span className={styles.detailLabel}>{label}</span>
      <div className={styles.detailContent}>{children}</div>
    </div>
  );
}

export function StatusBadge({ status }) {
  const normalized = status?.toLowerCase();
  return (
    <span className={`${styles.badge} ${styles[normalized] || ""}`}>
      {status}
    </span>
  );
}
