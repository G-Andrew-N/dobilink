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
import { buildScheduleWindow, windowsOverlap } from "@/lib/schedule-overlap";
import { showToast } from "@/lib/toast";
import { fetchPublicProfile } from "@/lib/public-profile";
import styles from "@/styles/dashboard.module.css";

export default function JobRequestDetailPage() {
  const params = useParams();
  const [application, setApplication] = useState(null);
  const [agreedStartDate, setAgreedStartDate] = useState("");
  const [isApproving, setIsApproving] = useState(false);
  const [isRejecting, setIsRejecting] = useState(false);
  const [status, setStatus] = useState({ type: "", text: "" });
  const [attendeeProfile, setAttendeeProfile] = useState(null);
  const minStartDate = new Date().toISOString().split("T")[0];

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
        .select("id, job_id, attendee_id, expected_salary_amount, preferred_start_date, agreed_start_date, status, job:jobs!inner(employer_id, salary_amount, title, period)")
        .eq("id", params.id)
        .eq("job.employer_id", session.user.id)
        .maybeSingle();

      if (!data) {
        setApplication(null);
        return;
      }

      const attendeeProfile = await fetchPublicProfile(data.attendee_id);

      const merged = {
        ...data,
      };

      setApplication(merged);
      setAttendeeProfile(attendeeProfile || null);
      setAgreedStartDate(merged.agreed_start_date || merged.preferred_start_date || "");
    }
    if (params?.id) load();
  }, [params?.id]);

  const handleApprove = async () => {
    if (!application || isApproving || isRejecting) return;
    setIsApproving(true);
    setStatus({ type: "", text: "" });

    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session) {
        const message = "Approval not successful. Please log in and try again.";
        setStatus({
          type: "error",
          text: message,
        });
        showToast({ message, type: "error" });
        return;
      }

      if (application.job?.employer_id !== session.user.id) {
        const message = "Approval not successful. You are not allowed to approve this request.";
        setStatus({
          type: "error",
          text: message,
        });
        showToast({ message, type: "error" });
        return;
      }

      if (!agreedStartDate) {
        const message = "Approval not successful. Please set the start date first.";
        setStatus({
          type: "error",
          text: message,
        });
        showToast({ message, type: "error" });
        return;
      }

      const normalizedAgreedStartDate = String(agreedStartDate).split("T")[0];
      const requestedWindow = buildScheduleWindow(normalizedAgreedStartDate, application.job?.period);

      const { data: approvedApplications } = await supabase
        .from("applications")
        .select("id, preferred_start_date, agreed_start_date, status, job:jobs!inner(period)")
        .eq("attendee_id", application.attendee_id)
        .eq("status", "Approved")
        .neq("id", application.id)
        .order("reviewed_at", { ascending: false });

      const { data: activeAssignments } = await supabase
        .from("assignments")
        .select("id, started_at, status, job:jobs!assignments_job_id_fkey(period)")
        .eq("attendee_id", application.attendee_id)
        .eq("status", "active");

      const conflictsWithApprovedJob = (approvedApplications || []).some((item) => {
        const scheduledStart = item.agreed_start_date || item.preferred_start_date;
        const approvedWindow = buildScheduleWindow(scheduledStart, item.job?.period);
        return windowsOverlap(requestedWindow, approvedWindow);
      });

      if (conflictsWithApprovedJob) {
        const message = "Approval not successful. This attendee already has another approved job at that time.";
        setStatus({
          type: "error",
          text: message,
        });
        showToast({ message, type: "error" });
        return;
      }

      const conflictsWithActiveJob = (activeAssignments || []).some((assignment) => {
        const activeWindow = buildScheduleWindow(assignment.started_at, assignment.job?.period);
        return windowsOverlap(requestedWindow, activeWindow);
      });

      if (conflictsWithActiveJob) {
        const message = "Approval not successful. This attendee already has an ongoing job during that time.";
        setStatus({
          type: "error",
          text: message,
        });
        showToast({ message, type: "error" });
        return;
      }

      const { error: applicationError } = await supabase
        .from("applications")
        .update({
          status: "Approved",
          agreed_start_date: normalizedAgreedStartDate,
          reviewed_by: session.user.id,
          reviewed_at: new Date().toISOString(),
        })
        .eq("id", application.id);

      if (applicationError) {
        const message = "Approval not successful. Could not update application status.";
        setStatus({
          type: "error",
          text: message,
        });
        showToast({ message, type: "error" });
        return;
      }

      const { error: jobError } = await supabase
        .from("jobs")
        .update({
          assigned_attendee_id: application.attendee_id,
        })
        .eq("id", application.job_id);

      if (jobError) {
        const message = "Approval partly completed but failed to update job status.";
        setStatus({
          type: "error",
          text: message,
        });
        showToast({ message, type: "error" });
        return;
      }

      setApplication((current) => ({
        ...current,
        status: "Approved",
        agreed_start_date: normalizedAgreedStartDate,
      }));

      await createNotification({
        recipientId: application.attendee_id,
        actorId: session.user.id,
        role: "attendee",
        type: "application_approved",
        title: "Application approved",
        message: `Your application for ${application.job?.title || "a job"} was approved by your employer. Start date: ${formatDate(normalizedAgreedStartDate)}.`,
        link: `/attendee/applications/${application.id}`,
        metadata: {
          application_id: application.id,
          job_id: application.job_id,
          agreed_start_date: normalizedAgreedStartDate,
          employer_name: session.user.user_metadata?.name || "Employer",
        },
      });

      const successMessage = "Application approved successfully. The employer-defined start date is now set.";
      setStatus({
        type: "success",
        text: successMessage,
      });
      showToast({ message: successMessage, type: "success" });
    } catch (error) {
      console.error(error);
      const message = "Approval not successful. Please try again.";
      setStatus({
        type: "error",
        text: message,
      });
      showToast({ message, type: "error" });
    } finally {
      setIsApproving(false);
    }
  };

  const handleReject = async () => {
    if (!application || isRejecting || isApproving) return;

    setIsRejecting(true);
    setStatus({ type: "", text: "" });

    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session) {
        const message = "Rejection not successful. Please log in and try again.";
        setStatus({
          type: "error",
          text: message,
        });
        showToast({ message, type: "error" });
        return;
      }

      if (application.job?.employer_id !== session.user.id) {
        const message = "Rejection not successful. You are not allowed to reject this request.";
        setStatus({
          type: "error",
          text: message,
        });
        showToast({ message, type: "error" });
        return;
      }

      const { error } = await supabase
        .from("applications")
        .update({
          status: "Rejected",
          reviewed_by: session.user.id,
          reviewed_at: new Date().toISOString(),
        })
        .eq("id", application.id);

      if (error) {
        const message = "Rejection not successful. Please try again.";
        setStatus({
          type: "error",
          text: message,
        });
        showToast({ message, type: "error" });
        return;
      }

      setApplication((current) => ({
        ...current,
        status: "Rejected",
      }));

      await createNotification({
        recipientId: application.attendee_id,
        actorId: session.user.id,
        role: "attendee",
        type: "application_rejected",
        title: "Application rejected",
        message: `Your application for ${application.job?.title || "a job"} was not approved by your employer at this time.`,
        link: `/attendee/applications/${application.id}`,
        metadata: {
          application_id: application.id,
          job_id: application.job_id,
          employer_name: session.user.user_metadata?.name || "Employer",
        },
      });

      const successMessage = "Application rejected successfully.";
      setStatus({
        type: "success",
        text: successMessage,
      });
      showToast({ message: successMessage, type: "success" });
    } catch (error) {
      console.error(error);
      const message = "Rejection not successful. Please try again.";
      setStatus({
        type: "error",
        text: message,
      });
      showToast({ message, type: "error" });
    } finally {
      setIsRejecting(false);
    }
  };

  if (!application) return <p style={{ padding: 20 }}>Loading request...</p>;

  const applicant = attendeeProfile || application.attendee || {};

  return (
    <>
      <PageHeader title={`Applicant: ${applicant.name || "Unknown"}`} />

      <div className={styles.detailGrid}>
        <DetailPanel>
          <div className={styles.personSummary}>
            {applicant.profile_picture_url ? (
              <div
                className={styles.personAvatarImage}
                role="img"
                aria-label={applicant.name || "Applicant"}
                style={{ backgroundImage: `url(${applicant.profile_picture_url})` }}
              />
            ) : (
              <div className={styles.personAvatarFallback} aria-hidden="true">
                {(applicant.name || "A").charAt(0).toUpperCase()}
              </div>
            )}
            <div className={styles.personSummaryText}>
              <p className={styles.personSummaryLabel}>Applicant</p>
              <p className={styles.personSummaryName}>{applicant.name || "Unknown"}</p>
            </div>
          </div>

          <div style={{ marginBottom: 16 }}>
            <StarRating rating={applicant.rating_avg || 0} size="lg" />
          </div>
          <DetailSection label="Name:">
            {applicant.name || "Unknown"}
          </DetailSection>
          <DetailSection label="About Attendee:">
            {applicant.about || "Not provided"}
          </DetailSection>
          <DetailSection label="Phone:">
            {applicant.phone || "Not provided"}
          </DetailSection>
          <DetailSection label="Location:">
            {applicant.location || "Not provided"}
          </DetailSection>
          <DetailSection label="Expected salary:">
            {formatKes(application.expected_salary_amount)}
          </DetailSection>
          <DetailSection label="Attendee availability:">
            {formatDate(application.preferred_start_date)}
          </DetailSection>
          <Input
            type="date"
            label="Start Date"
            value={agreedStartDate}
            onChange={(event) => setAgreedStartDate(event.target.value)}
            min={minStartDate}
            disabled={application.status === "Approved" || application.status === "Rejected"}
            required
          />
          <DetailSection label="Skills:">
            {(applicant.skills || []).join(", ")}
          </DetailSection>
          <div className={styles.actions}>
            <Button variant="outline" size="sm">
              PROFILE
            </Button>
            {application.status === "Approved" && (
              <Button
                variant="primary"
                size="sm"
                href={`/employer/chat/${application.attendee_id}`}
              >
                CONTACT ATTENDEE
              </Button>
            )}
            <Button
              variant="accent"
              size="sm"
              onClick={handleApprove}
              disabled={isApproving || isRejecting || application.status === "Approved" || application.status === "Rejected"}
            >
              {application.status === "Approved"
                ? "Approved"
                : application.status === "Rejected"
                  ? "Rejected"
                : isApproving
                  ? "Approving..."
                  : "Approve & Schedule"}
            </Button>
            <Button
              variant="danger"
              size="sm"
              onClick={handleReject}
              disabled={isRejecting || isApproving || application.status === "Approved" || application.status === "Rejected"}
            >
              {isRejecting ? "Rejecting..." : "Reject"}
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
