import StarRating from "./StarRating";
import Button from "./Button";
import styles from "./profile-card.module.css";

export default function ProfileCard({
  user,
  skills,
  age,
  actionLabel,
  actionHref,
  secondaryActionLabel,
  secondaryActionHref,
}) {
  return (
    <div className={styles.card}>
      <div className={styles.avatar}>{user.initials}</div>

      <div className={styles.ratingRow}>
        <StarRating rating={user.rating} size="lg" />
        <span className={styles.reviewCount}>({user.reviewCount} reviews)</span>
      </div>

      {skills && (
        <div className={styles.skills}>
          {skills.map((skill) => (
            <span key={skill} className={styles.skill}>
              {skill}
            </span>
          ))}
          {age && <span className={styles.skill}>AGE {age}</span>}
        </div>
      )}

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>About Me</h2>
        <p className={styles.about}>{user.about}</p>
      </section>

      <div className={styles.details}>
        <div className={styles.detail}>
          <span className={styles.detailLabel}>NAME</span>
          <span className={styles.detailValue}>{user.name}</span>
        </div>
        <div className={styles.detail}>
          <span className={styles.detailLabel}>ID (Generative)</span>
          <span className={styles.detailValue}>{user.id}</span>
        </div>
        <div className={styles.detail}>
          <span className={styles.detailLabel}>TELL</span>
          <span className={styles.detailValue}>{user.phone}</span>
        </div>
      </div>

      <div className={styles.actions}>
        <Button variant="outline" size="sm">
          EDIT
        </Button>
        {actionLabel && (
          <Button variant="accent" size="sm" href={actionHref}>
            {actionLabel}
          </Button>
        )}
        {secondaryActionLabel && (
          <Button variant="primary" size="sm" href={secondaryActionHref}>
            {secondaryActionLabel}
          </Button>
        )}
      </div>
    </div>
  );
}

export function ReviewsList({ reviews }) {
  return (
    <section className={styles.reviews}>
      <h2 className={styles.sectionTitle}>Reviews</h2>
      <div className={styles.reviewList}>
        {reviews.map((review, i) => (
          <div key={i} className={styles.review}>
            <div className={styles.reviewHeader}>
              <span className={styles.reviewAuthor}>{review.author}</span>
              <StarRating rating={review.rating} size="sm" />
            </div>
            <p className={styles.reviewText}>{review.text}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
