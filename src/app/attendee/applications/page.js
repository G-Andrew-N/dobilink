import DashboardHeader from "@/components/DashboardHeader";
import JobListItem from "@/components/JobListItem";
import { StatusBadge, PageHeader } from "@/components/PageHeader";
import { MOCK_APPLICATIONS } from "@/lib/mock-data";
import styles from "@/styles/dashboard.module.css";

export default function ApplicationsPage() {
  return (
    <>
      <DashboardHeader />
      <PageHeader title="Applications" />

      <div className={styles.list}>
        {MOCK_APPLICATIONS.map((app) => (
          <JobListItem
            key={app.id}
            title={app.title}
            subtitle={`Period: ${app.period}`}
            meta={`Expected salary: ${app.salary}`}
            href={`/attendee/applications/${app.id}`}
            actions={<StatusBadge status={app.status} />}
          />
        ))}
      </div>
    </>
  );
}
