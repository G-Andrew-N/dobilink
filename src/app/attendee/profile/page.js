import DashboardHeader from "@/components/DashboardHeader";
import ProfileCard, { ReviewsList } from "@/components/ProfileCard";
import { MOCK_USER, MOCK_REVIEWS } from "@/lib/mock-data";
import styles from "@/styles/dashboard.module.css";

const ATTENDEE_USER = {
  ...MOCK_USER,
  name: "Grace Wanjiku",
  initials: "GW",
  id: "DL-2024-01203",
};

const SKILLS = ["Childcare", "First Aid", "Meal Prep"];

export default function AttendeeProfilePage() {
  return (
    <>
      <DashboardHeader />

      <div className={styles.profileGrid}>
        <ProfileCard
          user={ATTENDEE_USER}
          skills={SKILLS}
          age={28}
          actionLabel="SEARCH JOB"
          actionHref="/attendee/search-jobs"
        />
        <ReviewsList reviews={MOCK_REVIEWS} />
      </div>
    </>
  );
}
