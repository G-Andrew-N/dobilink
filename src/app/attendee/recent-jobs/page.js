"use client";

import { useEffect, useState } from "react";
import JobListItem from "@/components/JobListItem";
import { PageHeader } from "@/components/PageHeader";
import { supabase } from "@/lib/supabaseClient";
import { formatKes } from "@/lib/live-data";
import styles from "@/styles/dashboard.module.css";

export default function AttendeeRecentJobsPage() {
  const [tasks, setTasks] = useState([]);

  useEffect(() => {
    async function load() {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session) return;
      const { data } = await supabase
        .from("v_active_tasks")
        .select("job_id, title, employer_name, paid_salary_amount")
        .eq("attendee_id", session.user.id)
        .order("started_at", { ascending: false });
      setTasks(data || []);
    }
    load();
  }, []);

  return (
    <>
      <PageHeader title="Recent Jobs" />

      <div className={styles.list}>
        {tasks.map((task) => (
          <JobListItem
            key={task.job_id}
            title={`${task.title}; ${task.employer_name}`}
            subtitle={`Paid salary: ${formatKes(task.paid_salary_amount)}`}
            rating={4.5}
            href={`/attendee/recent-jobs/${task.job_id}`}
          />
        ))}
      </div>
    </>
  );
}
