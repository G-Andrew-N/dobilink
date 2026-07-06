import Link from "next/link";
import styles from "./data-table.module.css";

export default function DataTable({ columns, rows, rowHref }) {
  return (
    <div className={styles.wrapper}>
      <table className={styles.table}>
        <thead>
          <tr>
            {columns.map((col) => (
              <th key={col.key}>{col.label}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => {
            const href = rowHref ? rowHref(row) : null;
            const content = (
              <tr key={row.id || i} className={href ? styles.clickable : ""}>
                {columns.map((col) => (
                  <td key={col.key}>{row[col.key]}</td>
                ))}
              </tr>
            );

            if (href) {
              return (
                <Link key={row.id || i} href={href} className={styles.rowLink}>
                  {content}
                </Link>
              );
            }

            return content;
          })}
        </tbody>
      </table>
    </div>
  );
}
