import DashboardHeader from "@/components/DashboardHeader";
import {
  DetailPanel,
  DetailSection,
  PageHeader,
} from "@/components/PageHeader";
import { MOCK_EMPLOYER_JOBS } from "@/lib/mock-data";
import { notFound } from "next/navigation";

export default function JobDetailPage({ params }) {
  const job = MOCK_EMPLOYER_JOBS.find((j) => j.id === params.id);
  if (!job) notFound();

  return (
    <>
      <DashboardHeader />
      <PageHeader title={job.title} />

      <DetailPanel>
        <DetailSection label="Period">{job.period}</DetailSection>
        <DetailSection label="Attendee">{job.attendee}</DetailSection>
        <DetailSection label="Salary">{job.salary}</DetailSection>
        <DetailSection label="Location">{job.location}</DetailSection>
        <DetailSection label="Job Description">{job.description}</DetailSection>
      </DetailPanel>
    </>
  );
}
