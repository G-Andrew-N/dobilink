"use client";

import { useEffect, useState } from "react";
import Button from "@/components/Button";
import DataTable from "@/components/DataTable";
import { PageHeader } from "@/components/PageHeader";
import { supabase } from "@/lib/supabaseClient";
import { formatKes } from "@/lib/live-data";
import styles from "@/styles/dashboard.module.css";

export default function EmployerDashboard() {
  const [pendingRows, setPendingRows] = useState([]);
  const [activeRows, setActiveRows] = useState([]);

  useEffect(() => {
    async function load() {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session) return;

      const { data } = await supabase
        .from("jobs")
        .select("id, title, period, salary_amount, status, assigned_attendee_id, attendee:profiles!jobs_assigned_attendee_id_fkey(name)")
        .eq("employer_id", session.user.id)
        .in("status", ["open", "active"])
        .order("created_at", { ascending: false });

      const normalizedRows = (data || []).map((job) => ({
        id: job.id,
        title: job.title,
        period: job.period,
        attendee: job.attendee?.name || "Pending",
        salary: formatKes(job.salary_amount),
        status: String(job.status || "").toLowerCase(),
      }));

      setPendingRows(
        normalizedRows.filter((job) => job.status === "open")
      );

      setActiveRows(
        normalizedRows.filter((job) => job.status === "active")
      );
    }

    load();
  }, []);

  const columns = [
    { key: "title", label: "Job Title" },
    { key: "period", label: "Period" },
    { key: "attendee", label: "Attendee" },
    { key: "salary", label: "Salary" },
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

      <section>
        <h2 className={styles.sectionTitle}>Pending Jobs</h2>
        <DataTable columns={columns} rows={pendingRows} rowHref={(row) => `/employer/jobs/${row.id}`} />
      </section>

      <section style={{ marginTop: 24 }}>
        <h2 className={styles.sectionTitle}>Active Jobs</h2>
        <DataTable columns={columns} rows={activeRows} rowHref={(row) => `/employer/jobs/${row.id}`} />
      </section>
    </>
  );
}
