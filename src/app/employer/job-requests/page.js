import DashboardHeader from "@/components/DashboardHeader";
import JobListItem from "@/components/JobListItem";
import { PageHeader } from "@/components/PageHeader";
import { MOCK_APPLICANTS } from "@/lib/mock-data";
import styles from "@/styles/dashboard.module.css";

export default function JobRequestsPage() {
  return (
    <>
      <DashboardHeader />
      <PageHeader title="Job Requests" />

      <div className={styles.applicantList}>
        {MOCK_APPLICANTS.map((applicant) => (
          <JobListItem
            key={applicant.id}
            title={applicant.name}
            subtitle={`Expected salary: ${applicant.expectedSalary}`}
            rating={applicant.rating}
            href={`/employer/job-requests/${applicant.id}`}
          />
        ))}
      </div>
    </>
  );
}
