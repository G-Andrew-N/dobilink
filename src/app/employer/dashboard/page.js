import DashboardHeader from "@/components/DashboardHeader";
import Button from "@/components/Button";
import DataTable from "@/components/DataTable";
import { PageHeader } from "@/components/PageHeader";
import { MOCK_EMPLOYER_JOBS } from "@/lib/mock-data";
import styles from "@/styles/dashboard.module.css";

export default function EmployerDashboard() {
  const activeJobs = MOCK_EMPLOYER_JOBS.filter((j) => j.status === "active");

  const columns = [
    { key: "title", label: "Job Title" },
    { key: "period", label: "Period" },
    { key: "attendee", label: "Attendee" },
    { key: "salary", label: "Salary" },
  ];

  return (
    <>
      <DashboardHeader />

      <PageHeader
        actions={
          <>
            <Button href="/employer/post-job" variant="accent">
              POST JOB
            </Button>
            <Button href="/employer/job-requests" variant="primary">
              JOB REQUESTS
            </Button>
          </>
        }
      />

      <section>
        <h2 className={styles.sectionTitle}>Active Jobs</h2>
        <DataTable
          columns={columns}
          rows={activeJobs}
          rowHref={(row) => `/employer/jobs/${row.id}`}
        />
      </section>
    </>
  );
}
