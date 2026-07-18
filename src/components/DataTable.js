"use client";

import { useRouter } from "next/navigation";
import styles from "./data-table.module.css";

export default function DataTable({ columns, rows, rowHref }) {
  const router = useRouter();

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
            return (
              <tr
                key={row.id || i}
                className={href ? styles.clickable : ""}
                onClick={href ? () => router.push(href) : undefined}
                onKeyDown={
                  href
                    ? (event) => {
                        if (event.key === "Enter" || event.key === " ") {
                          event.preventDefault();
                          router.push(href);
                        }
                      }
                    : undefined
                }
                tabIndex={href ? 0 : undefined}
                role={href ? "link" : undefined}
              >
                {columns.map((col) => (
                  <td key={col.key}>{row[col.key]}</td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
