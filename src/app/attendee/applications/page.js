"use client";

import { useEffect, useState } from "react";
import JobListItem from "@/components/JobListItem";
import { StatusBadge, PageHeader } from "@/components/PageHeader";
import { supabase } from "@/lib/supabaseClient";
import { formatKes } from "@/lib/live-data";
import styles from "@/styles/dashboard.module.css";

export default function ApplicationsPage() {
  const [applications, setApplications] = useState([]);

  useEffect(() => {
    async function load() {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session) return;
      const { data } = await supabase
        .from("v_attendee_applications")
        .select("application_id, title, period, salary_amount, status")
        .eq("attendee_id", session.user.id)
        .order("applied_at", { ascending: false });
      setApplications(data || []);
    }
    load();
  }, []);

  return (
    <>
      <PageHeader title="Applications" />

      <div className={styles.list}>
        {applications.map((app) => (
          <JobListItem
            key={app.application_id}
            title={app.title}
            subtitle={`Period: ${app.period}`}
            meta={`Expected salary: ${formatKes(app.salary_amount)}`}
            href={`/attendee/applications/${app.application_id}`}
            actions={<StatusBadge status={app.status} />}
          />
        ))}
      </div>
    </>
  );
}
