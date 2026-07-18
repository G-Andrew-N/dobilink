"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Button from "@/components/Button";
import {
  DetailPanel,
  DetailSection,
  StatusBadge,
  PageHeader,
} from "@/components/PageHeader";
import { supabase } from "@/lib/supabaseClient";
import { formatKes } from "@/lib/live-data";
import styles from "@/styles/dashboard.module.css";

export default function ApplicationDetailPage() {
  const params = useParams();
  const [application, setApplication] = useState(null);

  function formatDate(value) {
    if (!value) return "Not set";
    return new Date(`${String(value).split("T")[0]}T00:00:00`).toLocaleDateString();
  }

  useEffect(() => {
    async function load() {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session) return;

      const { data } = await supabase
        .from("applications")
        .select("id, status, preferred_start_date, agreed_start_date, expected_salary_amount, job:jobs!inner(title, period, description, employer:profiles!jobs_employer_id_fkey(name, email))")
        .eq("id", params.id)
        .eq("attendee_id", session.user.id)
        .maybeSingle();
      setApplication(data || null);
    }
    if (params?.id) load();
  }, [params?.id]);

  if (!application) return <p style={{ padding: 20 }}>Loading application...</p>;

  const employerEmail = application.job?.employer?.email?.trim();
  const gmailComposeUrl = employerEmail
    ? `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(
        employerEmail
      )}&su=${encodeURIComponent(`Application follow-up: ${application.job?.title || "Job"}`)}`
    : null;

  return (
    <>
      <PageHeader
        title={application.job?.title || "Application"}
        actions={<StatusBadge status={application.status} />}
      />

      <div className={styles.detailGrid}>
        <DetailPanel>
          <DetailSection label="Period:">{application.job?.period}</DetailSection>
          <DetailSection label="Employer">{application.job?.employer?.name || "N/A"}</DetailSection>
          <DetailSection label="Job Description:">
            {application.job?.description}
          </DetailSection>
          <DetailSection label="Expected salary:">
            {formatKes(application.expected_salary_amount)}
          </DetailSection>
          <DetailSection label="Your preferred start date:">
            {formatDate(application.preferred_start_date)}
          </DetailSection>
          <DetailSection label="Agreed start date:">
            {formatDate(application.agreed_start_date)}
          </DetailSection>
          {application.status === "Approved" && (
            <div className={styles.actions}>
              <Button
                variant="primary"
                size="md"
                href={gmailComposeUrl || undefined}
                target="_blank"
                rel="noopener noreferrer"
                aria-disabled={!gmailComposeUrl}
                style={!gmailComposeUrl ? { opacity: 0.5, pointerEvents: "none" } : undefined}
              >
                Contact Employer
              </Button>
            </div>
          )}
        </DetailPanel>
      </div>
    </>
  );
}
