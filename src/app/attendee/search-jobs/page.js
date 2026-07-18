"use client";

import { useEffect, useState } from "react";
import JobListItem from "@/components/JobListItem";
import { PageHeader } from "@/components/PageHeader";
import { supabase } from "@/lib/supabaseClient";
import { formatKes } from "@/lib/live-data";
import styles from "@/styles/dashboard.module.css";

export default function SearchJobsPage() {
  const [jobs, setJobs] = useState([]);

  useEffect(() => {
    async function load() {
      const { data } = await supabase
        .from("jobs")
        .select("id, title, location, salary_amount, assigned_attendee_id")
        .in("status", ["open", "active"])
        .is("assigned_attendee_id", null)
        .order("created_at", { ascending: false });
      setJobs(data || []);
    }
    load();
  }, []);

  return (
    <>
      <PageHeader title="Search Jobs" />

      <div className={styles.list}>
        {jobs.map((job) => (
          <JobListItem
            key={job.id}
            title={job.title}
            subtitle={`${job.location} · ${formatKes(job.salary_amount)}`}
            href={`/attendee/search-jobs/${job.id}`}
          />
        ))}
      </div>
    </>
  );
}
