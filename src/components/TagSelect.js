"use client";

import styles from "./tag-select.module.css";

export default function TagSelect({
  options = [],
  selected = [],
  onChange,
  label,
}) {
  function toggle(value) {
    if (!onChange) return;
    if (selected.includes(value)) {
      onChange(selected.filter((v) => v !== value));
    } else {
      onChange([...selected, value]);
    }
  }

  return (
    <div className={styles.wrapper}>
      {label && <span className={styles.label}>{label}</span>}
      <div className={styles.tags}>
        {options.map((opt) => (
          <button
            key={opt}
            type="button"
            className={`${styles.tag} ${selected.includes(opt) ? styles.selected : ""}`}
            onClick={() => toggle(opt)}
          >
            {opt}
          </button>
        ))}
      </div>
    </div>
  );
}

export function TagGroup({ options = [], value, onChange, label }) {
  return (
    <div className={styles.wrapper}>
      {label && <span className={styles.label}>{label}</span>}
      <div className={styles.tags}>
        {options.map((opt) => (
          <button
            key={opt}
            type="button"
            className={`${styles.tag} ${value === opt ? styles.selected : ""}`}
            onClick={() => onChange?.(opt)}
          >
            {opt}
          </button>
        ))}
      </div>
    </div>
  );
}
