"use client";

import { useEffect, useState } from "react";
import Button from "@/components/Button";
import DataTable from "@/components/DataTable";
import { PageHeader } from "@/components/PageHeader";
import { supabase } from "@/lib/supabaseClient";
import { getGreeting } from "@/lib/live-data";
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

export default function AttendeeDashboard() {
  const [pendingRows, setPendingRows] = useState([]);
  const [activeRows, setActiveRows] = useState([]);
  const [completedRows, setCompletedRows] = useState([]);
  const [userName, setUserName] = useState("");
  const columns = [
    { key: "title", label: "Job Title" },
    { key: "period", label: "Period" },
    { key: "employer", label: "Employer" },
    { key: "location", label: "Location" },
  ];
  const pendingColumns = [
    { key: "title", label: "Job Title" },
    { key: "employer", label: "Employer" },
    { key: "scheduledStart", label: "Scheduled Start" },
  ];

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

      const { data: profile } = await supabase
        .from("profiles")
        .select("name")
        .eq("id", session.user.id)
        .maybeSingle();

      setUserName(profile?.name || session.user.email || "");

      const { data } = await supabase
        .from("assignments")
        .select("application_id, job_id, status, started_at, employer:profiles!assignments_employer_id_fkey(name), job:jobs!assignments_job_id_fkey(title, period, location, status)")
        .eq("attendee_id", session.user.id)
        .order("started_at", { ascending: false });

      const { data: approvedApplications } = await supabase
        .from("applications")
        .select("id, agreed_start_date, job:jobs!inner(title, employer:profiles!jobs_employer_id_fkey(name))")
        .eq("attendee_id", session.user.id)
        .eq("status", "Approved")
        .order("agreed_start_date", { ascending: true });

      const assignmentApplicationIds = new Set(
        (data || []).map((assignment) => assignment.application_id).filter(Boolean)
      );

      const normalizedPendingRows = (approvedApplications || [])
        .filter((application) => !assignmentApplicationIds.has(application.id))
        .map((application) => ({
          id: application.id,
          title: application.job?.title || "Untitled",
          employer: application.job?.employer?.name || "Employer",
          scheduledStart: formatDate(application.agreed_start_date),
        }));

      const normalizedRows = (data || []).map((task) => ({
        id: task.job_id,
        title: task.job?.title || "Untitled",
        period: task.job?.period || "N/A",
        employer: task.employer?.name || "Employer",
        location: task.job?.location || "Nairobi",
        completed: isCompletedTask(task),
      }));

      setPendingRows(normalizedPendingRows);

      setActiveRows(
        normalizedRows.filter((task) => !task.completed)
      );

      setCompletedRows(
        normalizedRows.filter((task) => task.completed)
      );
    }

    load();
  }, []);

  return (
    <>
      <PageHeader
        actions={
          <>
            <Button href="/attendee/search-jobs" variant="accent">
              SEARCH JOBS
            </Button>
            <Button href="/attendee/applications" variant="primary">
              APPLICATIONS
            </Button>
          </>
        }
      />

      <div className={styles.greetingCard}>
        <p className={styles.greetingTime}>{getGreeting()},</p>
        <h2 className={styles.greetingName}>{userName || "there"}</h2>
        <p className={styles.greetingWelcome}>Welcome back</p>
      </div>

      <section>
        <h2 className={styles.sectionTitle}>Pending Jobs</h2>
        <DataTable
          columns={pendingColumns}
          rows={pendingRows}
          rowHref={(row) => `/attendee/applications/${row.id}`}
        />
      </section>

      <section style={{ marginTop: 24 }}>
        <h2 className={styles.sectionTitle}>Active Tasks</h2>
        <DataTable
          columns={columns}
          rows={activeRows}
          rowHref={(row) => `/attendee/recent-jobs/${row.id}`}
        />
      </section>

      <section style={{ marginTop: 24 }}>
        <h2 className={styles.sectionTitle}>Completed Tasks</h2>
        <DataTable
          columns={columns}
          rows={completedRows}
          rowHref={(row) => `/attendee/recent-jobs/${row.id}`}
        />
      </section>
    </>
  );
}
