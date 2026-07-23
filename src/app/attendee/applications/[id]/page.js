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
import { fetchPublicProfile } from "@/lib/public-profile";
import styles from "@/styles/dashboard.module.css";

export default function ApplicationDetailPage() {
  const params = useParams();
  const [application, setApplication] = useState(null);
  const [employerProfile, setEmployerProfile] = useState(null);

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
        .select("id, status, preferred_start_date, agreed_start_date, expected_salary_amount, job:jobs!inner(title, period, description, employer_id)")
        .eq("id", params.id)
        .eq("attendee_id", session.user.id)
        .maybeSingle();

      if (data?.job?.employer_id) {
        const profile = await fetchPublicProfile(data.job.employer_id);
        setEmployerProfile(profile);
      }

      setApplication(data || null);
    }
    if (params?.id) load();
  }, [params?.id]);

  if (!application) return <p style={{ padding: 20 }}>Loading application...</p>;

  const employerName = employerProfile?.name || "Employer";
  const employerPictureUrl = employerProfile?.profile_picture_url || "";
  const employerEmail = employerProfile?.email?.trim();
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
          <div className={styles.personSummary}>
            {employerPictureUrl ? (
              <div
                className={styles.personAvatarImage}
                role="img"
                aria-label={employerName}
                style={{ backgroundImage: `url(${employerPictureUrl})` }}
              />
            ) : (
              <div className={styles.personAvatarFallback} aria-hidden="true">
                {employerName.charAt(0).toUpperCase()}
              </div>
            )}
            <div className={styles.personSummaryText}>
              <p className={styles.personSummaryLabel}>Employer</p>
              <p className={styles.personSummaryName}>{employerName}</p>
            </div>
          </div>

          <DetailSection label="Period:">{application.job?.period}</DetailSection>
          <DetailSection label="Employer">{employerName}</DetailSection>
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
