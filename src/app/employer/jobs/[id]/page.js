"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Button from "@/components/Button";
import {
  DetailPanel,
  DetailSection,
  PageHeader,
} from "@/components/PageHeader";
import { supabase } from "@/lib/supabaseClient";
import { createNotification } from "@/lib/notifications";
import { formatKes } from "@/lib/live-data";
import { showToast } from "@/lib/toast";
import styles from "@/styles/dashboard.module.css";

export default function JobDetailPage() {
  const params = useParams();
  const [job, setJob] = useState(null);
  const [approvedApplication, setApprovedApplication] = useState(null);
  const [isStarting, setIsStarting] = useState(false);
  const [isCompleting, setIsCompleting] = useState(false);
  const [status, setStatus] = useState({ type: "", text: "" });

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
        .from("jobs")
        .select("id, title, period, location, description, salary_amount, status, assigned_attendee_id, attendee:profiles!jobs_assigned_attendee_id_fkey(name)")
        .eq("id", params.id)
        .eq("employer_id", session.user.id)
        .maybeSingle();
      setJob(data || null);

      const { data: approved } = await supabase
        .from("applications")
        .select("id, attendee_id, expected_salary_amount, agreed_start_date")
        .eq("job_id", params.id)
        .eq("status", "Approved")
        .maybeSingle();

      setApprovedApplication(approved || null);
    }
    if (params?.id) load();
  }, [params?.id]);

  const handleStart = async () => {
    if (!job || !approvedApplication || isStarting) return;

    const today = new Date().toISOString().split("T")[0];
    const agreedStartDate = String(approvedApplication.agreed_start_date || "").split("T")[0];

    if (!agreedStartDate) {
      const message = "Could not start job. No agreed start date has been set.";
      setStatus({
        type: "error",
        text: message,
      });
      showToast({ message, type: "error" });
      return;
    }

    if (agreedStartDate > today) {
      const message = `This job is scheduled for ${formatDate(agreedStartDate)}. You can start it on or after that date.`;
      setStatus({
        type: "error",
        text: message,
      });
      showToast({ message, type: "error" });
      return;
    }

    setIsStarting(true);
    setStatus({ type: "", text: "" });

    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session) {
        const message = "Could not start job. Please log in and try again.";
        setStatus({
          type: "error",
          text: message,
        });
        showToast({ message, type: "error" });
        return;
      }

      const { error: assignmentError } = await supabase.from("assignments").upsert(
        {
          job_id: job.id,
          application_id: approvedApplication.id,
          employer_id: session.user.id,
          attendee_id: approvedApplication.attendee_id,
          agreed_salary_amount: approvedApplication.expected_salary_amount || job.salary_amount,
          started_at: `${agreedStartDate}T00:00:00.000Z`,
          status: "active",
        },
        { onConflict: "job_id" }
      );

      if (assignmentError) {
        const message = "Could not start job. Failed to activate assignment.";
        setStatus({
          type: "error",
          text: message,
        });
        showToast({ message, type: "error" });
        return;
      }

      const { error: jobError } = await supabase
        .from("jobs")
        .update({ status: "active" })
        .eq("id", job.id)
        .eq("employer_id", session.user.id);

      if (jobError) {
        const message = "Could not start job. Failed to update job status.";
        setStatus({
          type: "error",
          text: message,
        });
        showToast({ message, type: "error" });
        return;
      }

      setJob((current) => ({ ...current, status: "active" }));

      await createNotification({
        recipientId: approvedApplication.attendee_id,
        actorId: session.user.id,
        role: "attendee",
        type: "job_started",
        title: "Job started",
        message: `Your ${job.title} job has started.`,
        link: `/attendee/recent-jobs/${job.id}`,
        metadata: { job_id: job.id },
      });

      await createNotification({
        recipientId: session.user.id,
        actorId: session.user.id,
        role: "employer",
        type: "job_started",
        title: "Job started",
        message: `${job.title} is now active.`,
        link: `/employer/jobs/${job.id}`,
        metadata: { job_id: job.id },
      });

      const successMessage = "Job started successfully. It now appears under Active Jobs.";
      setStatus({
        type: "success",
        text: successMessage,
      });
      showToast({ message: successMessage, type: "success" });
    } catch (error) {
      console.error(error);
      const message = "Could not start job. Please try again.";
      setStatus({
        type: "error",
        text: message,
      });
      showToast({ message, type: "error" });
    } finally {
      setIsStarting(false);
    }
  };

  const handleComplete = async () => {
    if (!job || isCompleting) return;

    setIsCompleting(true);
    setStatus({ type: "", text: "" });

    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session) {
        const message = "Could not complete job. Please log in and try again.";
        setStatus({
          type: "error",
          text: message,
        });
        showToast({ message, type: "error" });
        return;
      }

      const { error: jobError } = await supabase
        .from("jobs")
        .update({ status: "completed" })
        .eq("id", job.id)
        .eq("employer_id", session.user.id);

      if (jobError) {
        const message = "Could not complete job. Please try again.";
        setStatus({
          type: "error",
          text: message,
        });
        showToast({ message, type: "error" });
        return;
      }

      await supabase
        .from("assignments")
        .update({ status: "completed" })
        .eq("job_id", job.id)
        .eq("employer_id", session.user.id);

      setJob((current) => ({ ...current, status: "completed" }));

      if (job.assigned_attendee_id) {
        await createNotification({
          recipientId: job.assigned_attendee_id,
          actorId: session.user.id,
          role: "attendee",
          type: "job_completed",
          title: "Job completed",
          message: `${job.title} has been marked completed by the employer.`,
          link: `/attendee/recent-jobs/${job.id}`,
          metadata: { job_id: job.id },
        });
      }

      await createNotification({
        recipientId: session.user.id,
        actorId: session.user.id,
        role: "employer",
        type: "job_completed",
        title: "Job completed",
        message: `${job.title} is now in Completed Jobs.`,
        link: `/employer/recent-jobs/${job.id}`,
        metadata: { job_id: job.id },
      });

      const successMessage = "Job marked as completed. It will now appear under Completed Jobs.";
      setStatus({
        type: "success",
        text: successMessage,
      });
      showToast({ message: successMessage, type: "success" });
    } catch (error) {
      console.error(error);
      const message = "Could not complete job. Please try again.";
      setStatus({
        type: "error",
        text: message,
      });
      showToast({ message, type: "error" });
    } finally {
      setIsCompleting(false);
    }
  };

  if (!job) return <p style={{ padding: 20 }}>Loading job...</p>;

  return (
    <>
      <PageHeader title={job.title} />

      <DetailPanel>
        <DetailSection label="Status">{job.status || "N/A"}</DetailSection>
        <DetailSection label="Agreed Start Date">
          {formatDate(approvedApplication?.agreed_start_date)}
        </DetailSection>
        <DetailSection label="Period">{job.period}</DetailSection>
        <DetailSection label="Attendee">{job.attendee?.name || "Pending"}</DetailSection>
        <DetailSection label="Salary">{formatKes(job.salary_amount)}</DetailSection>
        <DetailSection label="Location">{job.location}</DetailSection>
        <DetailSection label="Job Description">{job.description}</DetailSection>
        <div className={styles.actions}>
          <Button
            variant="primary"
            size="sm"
            onClick={handleStart}
            disabled={
              isStarting ||
              !approvedApplication ||
              String(job.status || "").toLowerCase() === "active" ||
              String(job.status || "").toLowerCase() === "completed"
            }
          >
            {String(job.status || "").toLowerCase() === "active"
              ? "Started"
              : isStarting
                ? "Starting..."
                : "Start Job"}
          </Button>
          <Button
            variant="accent"
            size="sm"
            onClick={handleComplete}
            disabled={
              isCompleting ||
              String(job.status || "").toLowerCase() !== "active"
            }
          >
            {String(job.status || "").toLowerCase() === "completed"
              ? "Completed"
              : isCompleting
                ? "Completing..."
                : "Mark Completed"}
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
    </>
  );
}
