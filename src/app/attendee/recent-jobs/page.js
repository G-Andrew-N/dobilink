import DashboardHeader from "@/components/DashboardHeader";
import JobListItem from "@/components/JobListItem";
import { PageHeader } from "@/components/PageHeader";
import { MOCK_ACTIVE_TASKS } from "@/lib/mock-data";
import styles from "@/styles/dashboard.module.css";

export default function AttendeeRecentJobsPage() {
  return (
    <>
      <DashboardHeader />
      <PageHeader title="Recent Jobs" />

      <div className={styles.list}>
        {MOCK_ACTIVE_TASKS.map((task) => (
          <JobListItem
            key={task.id}
            title={`${task.title}; ${task.employer}`}
            subtitle={`Paid salary: ${task.paidSalary}`}
            rating={task.rating}
            href={`/attendee/recent-jobs/${task.id}`}
          />
        ))}
      </div>
    </>
  );
}
