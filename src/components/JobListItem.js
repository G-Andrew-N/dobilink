import Link from "next/link";
import StarRating from "./StarRating";
import styles from "./job-list-item.module.css";

export default function JobListItem({
  title,
  subtitle,
  rating,
  href,
  meta,
  actions,
  onClick,
  itemClassName = "",
}) {
  const content = (
    <div className={`${styles.item} ${itemClassName}`.trim()}>
      <div className={styles.info}>
        <h3 className={styles.title}>{title}</h3>
        {subtitle && <p className={styles.subtitle}>{subtitle}</p>}
        {meta && <p className={styles.meta}>{meta}</p>}
      </div>
      {rating != null && <StarRating rating={rating} size="sm" />}
      {actions && <div className={styles.actions}>{actions}</div>}
    </div>
  );

  if (href) {
    return (
      <Link href={href} className={styles.link} onClick={onClick}>
        {content}
      </Link>
    );
  }

  if (onClick) {
    return (
      <button type="button" className={styles.buttonReset} onClick={onClick}>
        {content}
      </button>
    );
  }

  return content;
}
