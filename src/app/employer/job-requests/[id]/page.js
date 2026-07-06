import DashboardHeader from "@/components/DashboardHeader";
import Button from "@/components/Button";
import StarRating from "@/components/StarRating";
import {
  DetailPanel,
  DetailSection,
  PageHeader,
} from "@/components/PageHeader";
import { MOCK_APPLICANTS } from "@/lib/mock-data";
import { notFound } from "next/navigation";
import styles from "@/styles/dashboard.module.css";

export default function JobRequestDetailPage({ params }) {
  const applicant = MOCK_APPLICANTS.find((a) => a.id === params.id);
  if (!applicant) notFound();

  return (
    <>
      <DashboardHeader />
      <PageHeader title={`Applicant: ${applicant.name}`} />

      <div className={styles.detailGrid}>
        <DetailPanel>
          <div style={{ marginBottom: 16 }}>
            <StarRating rating={applicant.rating} size="lg" />
          </div>
          <DetailSection label="About Attendee:">
            {applicant.about}
          </DetailSection>
          <DetailSection label="Expected salary:">
            {applicant.expectedSalary}
          </DetailSection>
          <DetailSection label="Skills:">
            {applicant.skills.join(", ")}
          </DetailSection>
          <div className={styles.actions}>
            <Button variant="outline" size="sm">
              PROFILE
            </Button>
            <Button variant="accent" size="sm">
              Approve
            </Button>
          </div>
        </DetailPanel>

        <DetailPanel>
          <DetailSection label="Age">
            {applicant.age} years old
          </DetailSection>
          <DetailSection label="Rating">
            <StarRating rating={applicant.rating} />
          </DetailSection>
        </DetailPanel>
      </div>
    </>
  );
}
