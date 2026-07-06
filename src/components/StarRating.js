import styles from "./star-rating.module.css";

export default function StarRating({ rating, size = "md" }) {
  const stars = [];
  const fullStars = Math.floor(rating);
  const hasHalf = rating % 1 >= 0.5;

  for (let i = 0; i < 5; i++) {
    if (i < fullStars) {
      stars.push("full");
    } else if (i === fullStars && hasHalf) {
      stars.push("half");
    } else {
      stars.push("empty");
    }
  }

  return (
    <span className={`${styles.rating} ${styles[size]}`} aria-label={`${rating} out of 5 stars`}>
      {stars.map((type, i) => (
        <span key={i} className={`${styles.star} ${styles[type]}`}>
          ★
        </span>
      ))}
      <span className={styles.value}>{rating.toFixed(1)}</span>
    </span>
  );
}
