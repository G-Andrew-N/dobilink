import DashboardHeader from "@/components/DashboardHeader";
import Button from "@/components/Button";
import {
  DetailPanel,
  DetailSection,
  StatusBadge,
  PageHeader,
} from "@/components/PageHeader";
import { MOCK_APPLICATIONS } from "@/lib/mock-data";
import { notFound } from "next/navigation";
import styles from "@/styles/dashboard.module.css";

export default function ApplicationDetailPage({ params }) {
  const application = MOCK_APPLICATIONS.find((a) => a.id === params.id);
  if (!application) notFound();

  return (
    <>
      <DashboardHeader />
      <PageHeader
        title={application.title}
        actions={<StatusBadge status={application.status} />}
      />

      <div className={styles.detailGrid}>
        <DetailPanel>
          <DetailSection label="Period:">{application.period}</DetailSection>
          <DetailSection label="Employer">{application.employer}</DetailSection>
          <DetailSection label="Job Description:">
            {application.description}
          </DetailSection>
          <DetailSection label="Expected salary:">
            {application.salary}
          </DetailSection>
          {application.status === "Approved" && (
            <div className={styles.actions}>
              <Button variant="primary" size="md">
                Contact Employer
              </Button>
            </div>
          )}
        </DetailPanel>
      </div>
    </>
  );
}
