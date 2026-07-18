"use client";

import { useEffect, useState } from "react";
import DashboardHeader from "@/components/DashboardHeader";
import Button from "@/components/Button";
import DataTable from "@/components/DataTable";
import { PageHeader } from "@/components/PageHeader";
import { supabase } from "@/lib/supabaseClient";
import styles from "@/styles/dashboard.module.css";

export default function AttendeeDashboard() {
  const [rows, setRows] = useState([]);
  const columns = [
    { key: "title", label: "Job Title" },
    { key: "period", label: "Period" },
    { key: "employer", label: "Employer" },
    { key: "location", label: "Location" },
  ];

  useEffect(() => {
    async function load() {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session) return;
      const { data } = await supabase
        .from("v_active_tasks")
        .select("job_id, title, period, employer_name")
        .eq("attendee_id", session.user.id)
        .order("started_at", { ascending: false });

      setRows(
        (data || []).map((task) => ({
          id: task.job_id,
          title: task.title,
          period: task.period,
          employer: task.employer_name,
          location: "Nairobi",
        }))
      );
    }
    load();
  }, []);

  return (
    <>
      <DashboardHeader />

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

      <section>
        <h2 className={styles.sectionTitle}>Active Task</h2>
        <DataTable
          columns={columns}
          rows={rows}
          rowHref={(row) => `/attendee/recent-jobs/${row.id}`}
        />
      </section>
    </>
  );
}
