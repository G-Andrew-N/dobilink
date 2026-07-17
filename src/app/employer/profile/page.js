import ProfileCard, { ReviewsList } from "@/components/ProfileCard";
import { MOCK_USER, MOCK_REVIEWS } from "@/lib/mock-data";
import styles from "@/styles/dashboard.module.css";

export default function EmployerProfilePage() {
  return (
    <>
      <div className={styles.profileGrid}>
        <ProfileCard
          user={MOCK_USER}
          actionLabel="POST JOB"
          actionHref="/employer/post-job"
          role="employer"
        />
        <ReviewsList reviews={MOCK_REVIEWS} />
      </div>
    </>
  );
}
