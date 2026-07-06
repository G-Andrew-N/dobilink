import DashboardHeader from "@/components/DashboardHeader";
import Button from "@/components/Button";
import StarRating from "@/components/StarRating";
import {
  DetailPanel,
  DetailSection,
  PageHeader,
} from "@/components/PageHeader";
import { MOCK_EMPLOYER_JOBS } from "@/lib/mock-data";
import { notFound } from "next/navigation";
import styles from "@/styles/dashboard.module.css";

export default function EmployerRecentJobDetailPage({ params }) {
  const job = MOCK_EMPLOYER_JOBS.find((j) => j.id === params.id);
  if (!job) notFound();

  return (
    <>
      <DashboardHeader />
      <PageHeader title={`${job.title}; ${job.attendee}`} />

      <div className={styles.detailGrid}>
        <DetailPanel>
          <div style={{ marginBottom: 16 }}>
            <StarRating rating={4.5} size="lg" />
          </div>
          <DetailSection label="Attendee:">{job.attendee}</DetailSection>
          <DetailSection label="Paid salary:">{job.salary}</DetailSection>
          <DetailSection label="Period:">{job.period}</DetailSection>
          <DetailSection label="Job Description:">
            {job.description}
          </DetailSection>
          <div className={styles.actions}>
            <Button variant="danger" size="sm">
              Delete
            </Button>
            <Button variant="outline" size="sm">
              RECALL
            </Button>
          </div>
        </DetailPanel>
      </div>
    </>
  );
}
