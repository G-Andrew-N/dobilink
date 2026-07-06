import DashboardHeader from "@/components/DashboardHeader";
import JobListItem from "@/components/JobListItem";
import { PageHeader } from "@/components/PageHeader";
import { MOCK_ATTENDEE_JOBS } from "@/lib/mock-data";
import styles from "@/styles/dashboard.module.css";

export default function SearchJobsPage() {
  return (
    <>
      <DashboardHeader />
      <PageHeader title="Search Jobs" />

      <div className={styles.list}>
        {MOCK_ATTENDEE_JOBS.map((job) => (
          <JobListItem
            key={job.id}
            title={job.title}
            subtitle={`${job.location} · ${job.salary}`}
            href={`/attendee/search-jobs/${job.id}`}
          />
        ))}
      </div>
    </>
  );
}
