"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Button from "@/components/Button";
import StarRating from "@/components/StarRating";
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

function getTaskEndDate(startedAt, period) {
  if (!startedAt) return null;

  const endDate = new Date(startedAt);
  const normalizedPeriod = String(period || "").toLowerCase();

  if (normalizedPeriod.includes("day")) {
    endDate.setDate(endDate.getDate() + 1);
  } else if (normalizedPeriod.includes("week")) {
    endDate.setDate(endDate.getDate() + 7);
  } else if (normalizedPeriod.includes("month")) {
    endDate.setMonth(endDate.getMonth() + 1);
  }

  return endDate;
}

function formatDate(value) {
  if (!value) return "N/A";
  return new Date(value).toLocaleDateString();
}

function isTaskCompleted(assignmentStatus, jobStatus, startedAt, period) {
  const normalizedAssignment = String(assignmentStatus || "").toLowerCase();
  const normalizedJob = String(jobStatus || "").toLowerCase();

  if (normalizedAssignment === "completed" || normalizedJob === "completed") {
    return true;
  }

  const endDate = getTaskEndDate(startedAt, period);
  return !!endDate && endDate <= new Date();
}

export default function AttendeeRecentJobDetailPage() {
  const params = useParams();
  const [task, setTask] = useState(null);
  const [isCompleting, setIsCompleting] = useState(false);
  const [status, setStatus] = useState({ type: "", text: "" });

  useEffect(() => {
    async function load() {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session) return;

      const { data } = await supabase
        .from("assignments")
        .select("id, job_id, employer_id, attendee_id, started_at, status, paid_salary_amount, employer:profiles!assignments_employer_id_fkey(name), job:jobs!assignments_job_id_fkey(title, period, description, status)")
        .eq("job_id", params.id)
        .eq("attendee_id", session.user.id)
        .maybeSingle();
      setTask(data || null);
    }
    if (params?.id) load();
  }, [params?.id]);

  const handleMarkCompleted = async () => {
    if (!task || isCompleting) return;

    const alreadyCompleted = isTaskCompleted(
      task.status,
      task.job?.status,
      task.started_at,
      task.job?.period
    );

    if (alreadyCompleted) {
      const message = "Task is already completed.";
      setStatus({ type: "error", text: message });
      showToast({ message, type: "error" });
      return;
    }

    setIsCompleting(true);
    setStatus({ type: "", text: "" });

    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session) {
        const message = "Please log in and try again.";
        setStatus({ type: "error", text: message });
        showToast({ message, type: "error" });
        return;
      }

      const { error: assignmentError } = await supabase
        .from("assignments")
        .update({ status: "completed" })
        .eq("id", task.id)
        .eq("attendee_id", session.user.id);

      if (assignmentError) {
        const message = "Could not mark task complete. Please try again.";
        setStatus({ type: "error", text: message });
        showToast({ message, type: "error" });
        return;
      }

      await supabase
        .from("jobs")
        .update({ status: "completed" })
        .eq("id", task.job_id)
        .eq("assigned_attendee_id", session.user.id);

      const { data: attendeeProfile } = await supabase
        .from("profiles")
        .select("name")
        .eq("id", session.user.id)
        .maybeSingle();

      const attendeeName = attendeeProfile?.name || "Your attendee";

      await createNotification({
        recipientId: task.employer_id,
        actorId: session.user.id,
        role: "employer",
        type: "task_completed_by_attendee",
        title: "Task marked as complete",
        message: `${attendeeName} has marked "${task.job?.title || "a job"}" as complete. Please review their work and submit a rating.`,
        link: `/employer/recent-jobs/${task.job_id}`,
        metadata: {
          assignment_id: task.id,
          job_id: task.job_id,
        },
      });

      setTask((current) => ({
        ...current,
        status: "completed",
        job: {
          ...(current?.job || {}),
          status: "completed",
        },
      }));
      const successMessage = "Task marked as complete. Your employer has been notified and will submit a review shortly.";
      setStatus({ type: "success", text: successMessage });
      showToast({ message: successMessage, type: "success" });
    } catch (error) {
      console.error(error);
      const message = "Could not mark task complete. Please try again.";
      setStatus({ type: "error", text: message });
      showToast({ message, type: "error" });
    } finally {
      setIsCompleting(false);
    }
  };

  if (!task) return <p style={{ padding: 20 }}>Loading task...</p>;

  const taskCompleted = isTaskCompleted(task.status, task.job?.status, task.started_at, task.job?.period);
  const endDate = getTaskEndDate(task.started_at, task.job?.period);

  const employerName = task.employer?.name || "Employer";
  const job = task.job || {};

  return (
    <>
      <PageHeader title={`${job.title || "Job"}; ${employerName}`} />

      <div className={styles.detailGrid}>
        <DetailPanel>
          <div style={{ marginBottom: 16 }}>
            <StarRating rating={4.5} size="lg" />
          </div>
          <DetailSection label="Employer">{employerName}</DetailSection>
          <DetailSection label="Paid salary:">{formatKes(task.paid_salary_amount)}</DetailSection>
          <DetailSection label="Period:">{job.period}</DetailSection>
          <DetailSection label="Started:">{formatDate(task.started_at)}</DetailSection>
          <DetailSection label="Ends:">{formatDate(endDate)}</DetailSection>
          <DetailSection label="Status:">{taskCompleted ? "Completed" : "Active"}</DetailSection>
          <DetailSection label="Job Description:">
            {job.description}
          </DetailSection>
          <div className={styles.actions}>
            <Button
              variant="accent"
              size="sm"
              onClick={handleMarkCompleted}
              disabled={isCompleting || taskCompleted}
            >
              {taskCompleted ? "Completed" : isCompleting ? "Marking..." : "Mark Completed"}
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
      </div>
    </>
  );
}
