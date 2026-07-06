import DashboardHeader from "@/components/DashboardHeader";
import Button from "@/components/Button";
import StarRating from "@/components/StarRating";
import {
  DetailPanel,
  DetailSection,
  PageHeader,
} from "@/components/PageHeader";
import { MOCK_ACTIVE_TASKS } from "@/lib/mock-data";
import { notFound } from "next/navigation";
import styles from "@/styles/dashboard.module.css";

export default function AttendeeRecentJobDetailPage({ params }) {
  const task = MOCK_ACTIVE_TASKS.find((t) => t.id === params.id);
  if (!task) notFound();

  return (
    <>
      <DashboardHeader />
      <PageHeader title={`${task.title}; ${task.employer}`} />

      <div className={styles.detailGrid}>
        <DetailPanel>
          <div style={{ marginBottom: 16 }}>
            <StarRating rating={task.rating} size="lg" />
          </div>
          <DetailSection label="Employer">{task.employer}</DetailSection>
          <DetailSection label="Paid salary:">{task.paidSalary}</DetailSection>
          <DetailSection label="Period:">{task.period}</DetailSection>
          <DetailSection label="Job Description:">
            {task.description}
          </DetailSection>
          <div className={styles.actions}>
            <Button variant="danger" size="sm">
              Delete
            </Button>
          </div>
        </DetailPanel>
      </div>
    </>
  );
}
