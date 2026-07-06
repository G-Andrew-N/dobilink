import DashboardHeader from "@/components/DashboardHeader";
import JobListItem from "@/components/JobListItem";
import { PageHeader } from "@/components/PageHeader";
import { MOCK_EMPLOYER_JOBS } from "@/lib/mock-data";
import styles from "@/styles/dashboard.module.css";

export default function EmployerRecentJobsPage() {
  const activeJobs = MOCK_EMPLOYER_JOBS.filter((j) => j.status === "active");

  return (
    <>
      <DashboardHeader />
      <PageHeader title="Recent Jobs" />

      <div className={styles.list}>
        {activeJobs.map((job) => (
          <JobListItem
            key={job.id}
            title={`${job.title}; ${job.attendee}`}
            subtitle={`Paid salary: ${job.salary}`}
            rating={4.5}
            href={`/employer/recent-jobs/${job.id}`}
          />
        ))}
      </div>
    </>
  );
}
