import DashboardHeader from "@/components/DashboardHeader";
import Button from "@/components/Button";
import {
  DetailPanel,
  DetailSection,
  PageHeader,
} from "@/components/PageHeader";
import { MOCK_ATTENDEE_JOBS } from "@/lib/mock-data";
import { notFound } from "next/navigation";
import styles from "@/styles/dashboard.module.css";

export default function SearchJobDetailPage({ params }) {
  const job = MOCK_ATTENDEE_JOBS.find((j) => j.id === params.id);
  if (!job) notFound();

  return (
    <>
      <DashboardHeader />
      <PageHeader title={job.title} />

      <div className={styles.detailGrid}>
        <DetailPanel>
          <DetailSection label="Salary">{job.salary}</DetailSection>
          <DetailSection label="Location">{job.location}</DetailSection>
          <DetailSection label="Period:">{job.period}</DetailSection>
          <DetailSection label="Job Description:">
            {job.description}
          </DetailSection>
          <DetailSection label="Expected salary:">{job.salary}</DetailSection>
          <div className={styles.actions}>
            <Button variant="outline" size="sm">
              PROFILE
            </Button>
            <Button variant="accent" size="sm">
              Apply
            </Button>
          </div>
        </DetailPanel>
      </div>
    </>
  );
}
