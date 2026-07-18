"use client";

import { useEffect, useState } from "react";
import JobListItem from "@/components/JobListItem";
import { PageHeader } from "@/components/PageHeader";
import { supabase } from "@/lib/supabaseClient";
import { formatKes } from "@/lib/live-data";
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

function isCompletedTask(task) {
  const assignmentStatus = String(task.status || "").toLowerCase();
  const jobStatus = String(task.job?.status || "").toLowerCase();

  if (assignmentStatus === "completed" || jobStatus === "completed") {
    return true;
  }

  const endDate = getTaskEndDate(task.started_at, task.job?.period);
  return !!endDate && endDate <= new Date();
}

export default function AttendeeRecentJobsPage() {
  const [activeTasks, setActiveTasks] = useState([]);
  const [completedTasks, setCompletedTasks] = useState([]);

  useEffect(() => {
    async function load() {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session) return;

      const { data } = await supabase
        .from("assignments")
        .select("job_id, status, started_at, paid_salary_amount, employer:profiles!assignments_employer_id_fkey(name), job:jobs!assignments_job_id_fkey(title, status, period)")
        .eq("attendee_id", session.user.id)
        .order("started_at", { ascending: false });

      const normalizedTasks = (data || []).map((task) => ({
        job_id: task.job_id,
        title: task.job?.title || "Untitled",
        employer_name: task.employer?.name || "Employer",
        paid_salary_amount: task.paid_salary_amount,
        period: task.job?.period || "N/A",
        completed: isCompletedTask(task),
      }));

      setActiveTasks(normalizedTasks.filter((task) => !task.completed));
      setCompletedTasks(normalizedTasks.filter((task) => task.completed));
    }

    load();
  }, []);

  return (
    <>
      <PageHeader title="Recent Jobs" />

      <section>
        <h2 className={styles.sectionTitle}>Active Tasks</h2>
        <div className={styles.list}>
          {activeTasks.map((task) => (
            <JobListItem
              key={task.job_id}
              title={`${task.title}; ${task.employer_name}`}
              subtitle={`Paid salary: ${formatKes(task.paid_salary_amount)}`}
              meta={`Period: ${task.period}`}
              rating={4.5}
              href={`/attendee/recent-jobs/${task.job_id}`}
            />
          ))}
          {activeTasks.length === 0 && (
            <p style={{ color: "var(--color-text-muted)", fontSize: "0.875rem" }}>No active tasks right now.</p>
          )}
        </div>
      </section>

      <section style={{ marginTop: 24 }}>
        <h2 className={styles.sectionTitle}>Completed Tasks</h2>
        <div className={styles.list}>
          {completedTasks.map((task) => (
            <JobListItem
              key={`completed-${task.job_id}`}
              title={`${task.title}; ${task.employer_name}`}
              subtitle={`Paid salary: ${formatKes(task.paid_salary_amount)}`}
              meta={`Period: ${task.period}`}
              rating={4.5}
              href={`/attendee/recent-jobs/${task.job_id}`}
            />
          ))}
          {completedTasks.length === 0 && (
            <p style={{ color: "var(--color-text-muted)", fontSize: "0.875rem" }}>No completed tasks yet.</p>
          )}
        </div>
      </section>
    </>
  );
}
