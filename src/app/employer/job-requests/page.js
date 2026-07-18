"use client";

import { useEffect, useState } from "react";
import JobListItem from "@/components/JobListItem";
import { PageHeader } from "@/components/PageHeader";
import { supabase } from "@/lib/supabaseClient";
import { formatKes } from "@/lib/live-data";
import styles from "@/styles/dashboard.module.css";

export default function JobRequestsPage() {
  const [requests, setRequests] = useState([]);

  useEffect(() => {
    async function load() {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session) return;

      const { data } = await supabase
        .from("applications")
        .select("id, expected_salary_amount, status, attendee:profiles!applications_attendee_id_fkey(name, rating_avg), job:jobs!inner(employer_id)")
        .eq("job.employer_id", session.user.id)
        .order("created_at", { ascending: false });

      setRequests(
        (data || []).filter(
          (request) => String(request.status || "").toLowerCase() !== "approved"
        )
      );
    }

    load();
  }, []);

  return (
    <>
      <PageHeader title="Job Requests" />

      <div className={styles.applicantList}>
        {requests.map((applicant) => (
          <JobListItem
            key={applicant.id}
            title={applicant.attendee?.name || "Applicant"}
            subtitle={`Expected salary: ${formatKes(applicant.expected_salary_amount)}`}
            rating={applicant.attendee?.rating_avg || 0}
            href={`/employer/job-requests/${applicant.id}`}
          />
        ))}
      </div>
    </>
  );
}
