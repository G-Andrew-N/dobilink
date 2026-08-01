"use client";

import { useEffect, useState } from "react";
import Button from "@/components/Button";
import DataTable from "@/components/DataTable";
import { PageHeader } from "@/components/PageHeader";
import { supabase } from "@/lib/supabaseClient";
import { formatKes, getGreeting } from "@/lib/live-data";
import styles from "@/styles/dashboard.module.css";

export default function EmployerDashboard() {
  const [postedRows, setPostedRows] = useState([]);
  const [pendingRows, setPendingRows] = useState([]);
  const [activeRows, setActiveRows] = useState([]);
  const [completedRows, setCompletedRows] = useState([]);
  const [userName, setUserName] = useState("");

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

      const [{ data: jobs }, { data: approvedApplications }, { data: assignments }, { data: applications }] = await Promise.all([
        supabase
          .from("jobs")
          .select("id, title, period, salary_amount, status, assigned_attendee_id, attendee:profiles!jobs_assigned_attendee_id_fkey(name)")
          .eq("employer_id", session.user.id)
          .in("status", ["open", "active", "completed"])
          .order("created_at", { ascending: false }),
        supabase
          .from("applications")
          .select("job_id, agreed_start_date, job:jobs!inner(employer_id)")
          .eq("status", "Approved")
          .eq("job.employer_id", session.user.id)
          .order("reviewed_at", { ascending: false }),
        supabase
          .from("assignments")
          .select("job_id, status, agreed_salary_amount, paid_salary_amount, attendee:profiles!assignments_attendee_id_fkey(name), job:jobs!assignments_job_id_fkey(title, period, salary_amount)")
          .eq("employer_id", session.user.id),
        supabase
          .from("applications")
          .select("job_id, status, job:jobs!inner(employer_id)")
          .eq("job.employer_id", session.user.id),
      ]);

      const approvedByJobId = new Map();
      (approvedApplications || []).forEach((application) => {
        if (!application.job_id || approvedByJobId.has(application.job_id)) return;
        approvedByJobId.set(application.job_id, application);
      });

      const normalizedRows = (jobs || []).map((job) => ({
        id: job.id,
        title: job.title,
        period: job.period,
        attendee: job.attendee?.name || "Pending",
        salary: formatKes(job.salary_amount),
        status: String(job.status || "").toLowerCase(),
        expectedStart: formatDate(approvedByJobId.get(job.id)?.agreed_start_date),
        isApproved: approvedByJobId.has(job.id),
      }));

      const applicationStateByJobId = new Map();
      (applications || []).forEach((application) => {
        const jobId = application.job_id;
        if (!jobId) return;

        const current = applicationStateByJobId.get(jobId) || {
          hasApplications: false,
          hasApproved: false,
        };

        current.hasApplications = true;
        if (String(application.status || "").toLowerCase() === "approved") {
          current.hasApproved = true;
        }

        applicationStateByJobId.set(jobId, current);
      });

      const normalizedAssignmentRows = (assignments || []).map((assignment) => {
        const fallbackSalary = assignment.job?.salary_amount;
        const amount =
          assignment.paid_salary_amount ??
          assignment.agreed_salary_amount ??
          fallbackSalary ??
          0;

        return {
          id: assignment.job_id,
          title: assignment.job?.title || "Untitled",
          period: assignment.job?.period || "N/A",
          attendee: assignment.attendee?.name || "Attendee",
          salary: formatKes(amount),
          status: String(assignment.status || "").toLowerCase(),
        };
      });

      const assignmentByJobId = new Set(normalizedAssignmentRows.map((row) => row.id));

      setPostedRows(
        normalizedRows.map((job) => {
          const appState = applicationStateByJobId.get(job.id);
          const applicationStatus = !appState?.hasApplications
            ? "Not applied for"
            : appState.hasApproved
              ? "Applied and approved"
              : "Applied but not approved";

          return {
            id: job.id,
            title: job.title,
            period: job.period,
            salary: job.salary,
            applicationStatus,
          };
        })
      );

      setPendingRows(
        normalizedRows.filter((job) => job.status === "open" && job.isApproved && !assignmentByJobId.has(job.id))
      );

      setActiveRows(
        normalizedAssignmentRows.filter((assignment) => assignment.status === "active")
      );

      setCompletedRows(
        normalizedAssignmentRows.filter((assignment) => assignment.status === "completed")
      );
    }

    load();
  }, []);

  const pendingColumns = [
    { key: "title", label: "Job Title" },
    { key: "period", label: "Period" },
    { key: "attendee", label: "Attendee" },
    { key: "expectedStart", label: "Expected Start" },
  ];

  const postedColumns = [
    { key: "title", label: "Job Title" },
    { key: "period", label: "Period" },
    { key: "salary", label: "Salary" },
    { key: "applicationStatus", label: "Application Status" },
  ];

  const activeColumns = [
    { key: "title", label: "Job Title" },
    { key: "period", label: "Period" },
    { key: "attendee", label: "Attendee" },
    { key: "salary", label: "Salary" },
  ];

  const completedColumns = [
    { key: "title", label: "Job Title" },
    { key: "period", label: "Period" },
    { key: "attendee", label: "Attendee" },
    { key: "salary", label: "Paid Salary" },
  ];

  return (
    <>
      <PageHeader
        actions={
          <>
            <Button href="/employer/post-job" variant="accent">
              POST JOB
            </Button>
            <Button href="/employer/job-requests" variant="primary">
              JOB REQUESTS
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
        <h2 className={styles.sectionTitle}>Posted Jobs</h2>
        <DataTable
          columns={postedColumns}
          rows={postedRows}
          rowHref={(row) => `/employer/jobs/${row.id}`}
        />
      </section>

      <section style={{ marginTop: 24 }}>
        <h2 className={styles.sectionTitle}>Pending Jobs</h2>
        <DataTable columns={pendingColumns} rows={pendingRows} rowHref={(row) => `/employer/jobs/${row.id}`} />
      </section>

      <section style={{ marginTop: 24 }}>
        <h2 className={styles.sectionTitle}>Active Jobs</h2>
        <DataTable columns={activeColumns} rows={activeRows} rowHref={(row) => `/employer/jobs/${row.id}`} />
      </section>

      <section style={{ marginTop: 24 }}>
        <h2 className={styles.sectionTitle}>Completed Jobs</h2>
        <DataTable
          columns={completedColumns}
          rows={completedRows}
          rowHref={(row) => `/employer/recent-jobs/${row.id}`}
        />
      </section>
    </>
  );
}
