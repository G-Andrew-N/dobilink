import DashboardHeader from "@/components/DashboardHeader";
import Button from "@/components/Button";
import DataTable from "@/components/DataTable";
import { PageHeader } from "@/components/PageHeader";
import { MOCK_ACTIVE_TASKS } from "@/lib/mock-data";
import styles from "@/styles/dashboard.module.css";

export default function AttendeeDashboard() {
  const columns = [
    { key: "title", label: "Job Title" },
    { key: "period", label: "Period" },
    { key: "employer", label: "Employer" },
    { key: "location", label: "Location" },
  ];

  const rows = MOCK_ACTIVE_TASKS.map((task) => ({
    id: task.id,
    title: task.title,
    period: task.period,
    employer: task.employer,
    location: "Nairobi",
  }));

  return (
    <>
      <DashboardHeader />

      <PageHeader
        actions={
          <>
            <Button href="/attendee/search-jobs" variant="accent">
              SEARCH JOBS
            </Button>
            <Button href="/attendee/applications" variant="primary">
              APPLICATIONS
            </Button>
          </>
        }
      />

      <section>
        <h2 className={styles.sectionTitle}>Active Task</h2>
        <DataTable
          columns={columns}
          rows={rows}
          rowHref={(row) => `/attendee/recent-jobs/${row.id}`}
        />
      </section>
    </>
  );
}
