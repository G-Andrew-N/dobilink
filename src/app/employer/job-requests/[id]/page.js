"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Button from "@/components/Button";
import Input from "@/components/Input";
import StarRating from "@/components/StarRating";
import {
  DetailPanel,
  DetailSection,
  PageHeader,
} from "@/components/PageHeader";
import { supabase } from "@/lib/supabaseClient";
import { createNotification } from "@/lib/notifications";
import { formatKes } from "@/lib/live-data";
import styles from "@/styles/dashboard.module.css";

export default function JobRequestDetailPage() {
  const params = useParams();
  const [application, setApplication] = useState(null);
  const [agreedStartDate, setAgreedStartDate] = useState("");
  const [isApproving, setIsApproving] = useState(false);
  const [status, setStatus] = useState({ type: "", text: "" });
  const minStartDate = new Date().toISOString().split("T")[0];

  function formatDate(value) {
    if (!value) return "Not set";
    return new Date(`${String(value).split("T")[0]}T00:00:00`).toLocaleDateString();
  }

  useEffect(() => {
    async function load() {
      const { data } = await supabase
        .from("applications")
        .select("id, job_id, attendee_id, expected_salary_amount, preferred_start_date, agreed_start_date, status, attendee:profiles!applications_attendee_id_fkey(name, about, skills, age, rating_avg), job:jobs!applications_job_id_fkey(employer_id, salary_amount, title)")
        .eq("id", params.id)
        .maybeSingle();
      setApplication(data || null);
      setAgreedStartDate(data?.agreed_start_date || data?.preferred_start_date || "");
    }
    if (params?.id) load();
  }, [params?.id]);

  const handleApprove = async () => {
    if (!application || isApproving) return;
    setIsApproving(true);
    setStatus({ type: "", text: "" });

    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session) {
        setStatus({
          type: "error",
          text: "Approval not successful. Please log in and try again.",
        });
        return;
      }

      if (application.job?.employer_id !== session.user.id) {
        setStatus({
          type: "error",
          text: "Approval not successful. You are not allowed to approve this request.",
        });
        return;
      }

      if (!agreedStartDate) {
        setStatus({
          type: "error",
          text: "Approval not successful. Please set the agreed start date first.",
        });
        return;
      }

      const { error: applicationError } = await supabase
        .from("applications")
        .update({
          status: "Approved",
          agreed_start_date: agreedStartDate,
          reviewed_by: session.user.id,
          reviewed_at: new Date().toISOString(),
        })
        .eq("id", application.id);

      if (applicationError) {
        setStatus({
          type: "error",
          text: "Approval not successful. Could not update application status.",
        });
        return;
      }

      const { error: jobError } = await supabase
        .from("jobs")
        .update({
          assigned_attendee_id: application.attendee_id,
        })
        .eq("id", application.job_id);

      if (jobError) {
        setStatus({
          type: "error",
          text: "Approval partly completed but failed to update job status.",
        });
        return;
      }

      setApplication((current) => ({
        ...current,
        status: "Approved",
        agreed_start_date: agreedStartDate,
      }));

      await createNotification({
        recipientId: application.attendee_id,
        actorId: session.user.id,
        role: "attendee",
        type: "application_approved",
        title: "Application approved",
        message: `Your application for ${application.job?.title || "a job"} was approved. Agreed start date: ${formatDate(agreedStartDate)}.`,
        link: `/attendee/applications/${application.id}`,
        metadata: {
          application_id: application.id,
          job_id: application.job_id,
          agreed_start_date: agreedStartDate,
        },
      });

      setStatus({
        type: "success",
        text: "Application approved successfully. The job is pending until the agreed start date.",
      });
    } catch (error) {
      console.error(error);
      setStatus({
        type: "error",
        text: "Approval not successful. Please try again.",
      });
    } finally {
      setIsApproving(false);
    }
  };

  if (!application) return <p style={{ padding: 20 }}>Loading request...</p>;

  const applicant = application.attendee || {};

  return (
    <>
      <PageHeader title={`Applicant: ${applicant.name || "Unknown"}`} />

      <div className={styles.detailGrid}>
        <DetailPanel>
          <div style={{ marginBottom: 16 }}>
            <StarRating rating={applicant.rating_avg || 0} size="lg" />
          </div>
          <DetailSection label="About Attendee:">
            {applicant.about}
          </DetailSection>
          <DetailSection label="Expected salary:">
            {formatKes(application.expected_salary_amount)}
          </DetailSection>
          <DetailSection label="Preferred start date:">
            {formatDate(application.preferred_start_date)}
          </DetailSection>
          <Input
            type="date"
            label="Agreed Start Date"
            value={agreedStartDate}
            onChange={(event) => setAgreedStartDate(event.target.value)}
            min={minStartDate}
            disabled={application.status === "Approved"}
            required
          />
          <DetailSection label="Skills:">
            {(applicant.skills || []).join(", ")}
          </DetailSection>
          <div className={styles.actions}>
            <Button variant="outline" size="sm">
              PROFILE
            </Button>
            <Button
              variant="accent"
              size="sm"
              onClick={handleApprove}
              disabled={isApproving || application.status === "Approved"}
            >
              {application.status === "Approved"
                ? "Approved"
                : isApproving
                  ? "Approving..."
                  : "Approve & Schedule"}
            </Button>
          </div>
          {status.text && (
            <p
              className={`${styles.statusMessage} ${
                status.type === "success" ? styles.statusSuccess : styles.statusError
              }`}
            >
              {status.text}
            </p>
          )}
        </DetailPanel>

        <DetailPanel>
          <DetailSection label="Age">
            {applicant.age || "N/A"} years old
          </DetailSection>
          <DetailSection label="Rating">
            <StarRating rating={applicant.rating_avg || 0} />
          </DetailSection>
        </DetailPanel>
      </div>
    </>
  );
}
