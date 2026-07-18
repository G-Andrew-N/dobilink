"use client";

import { useEffect, useState } from "react";
import JobListItem from "@/components/JobListItem";
import { PageHeader } from "@/components/PageHeader";
import { supabase } from "@/lib/supabaseClient";
import { formatKes } from "@/lib/live-data";
import styles from "@/styles/dashboard.module.css";

export default function EmployerRecentJobsPage() {
  const [jobs, setJobs] = useState([]);

  useEffect(() => {
    async function load() {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session) return;
      const { data } = await supabase
        .from("jobs")
        .select("id, title, salary_amount, attendee:profiles!jobs_assigned_attendee_id_fkey(name)")
        .eq("employer_id", session.user.id)
        .eq("status", "completed")
        .order("created_at", { ascending: false });

      setJobs(data || []);
    }
    load();
  }, []);

  return (
    <>
      <PageHeader title="Recent Jobs" />

      <h2 className={styles.sectionTitle}>Completed Jobs</h2>

      <div className={styles.list}>
        {jobs.map((job) => (
          <JobListItem
            key={job.id}
            title={`${job.title}; ${job.attendee?.name || "Pending"}`}
            subtitle={`Paid salary: ${formatKes(job.salary_amount)}`}
            rating={4.5}
            href={`/employer/recent-jobs/${job.id}`}
          />
        ))}
      </div>
    </>
  );
}
