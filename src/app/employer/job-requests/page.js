"use client";

import { useEffect, useState } from "react";
import JobListItem from "@/components/JobListItem";
import { PageHeader } from "@/components/PageHeader";
import { supabase } from "@/lib/supabaseClient";
import { formatKes } from "@/lib/live-data";
import styles from "@/styles/dashboard.module.css";

export default function JobRequestsPage() {
  const [groupedRequests, setGroupedRequests] = useState([]);

  useEffect(() => {
    async function load() {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session) return;

      const { data } = await supabase
        .from("applications")
        .select("id, job_id, attendee_id, expected_salary_amount, status, job:jobs!inner(id, employer_id, title, period)")
        .eq("job.employer_id", session.user.id)
        .order("created_at", { ascending: false });

      const attendeeIds = Array.from(
        new Set((data || []).map((request) => request.attendee_id).filter(Boolean))
      );

      const { data: profiles } = attendeeIds.length
        ? await supabase
            .from("profiles")
            .select("id, name, rating_avg")
            .in("id", attendeeIds)
        : { data: [] };

      const profilesById = new Map((profiles || []).map((profile) => [profile.id, profile]));

      const requestsWithProfiles = (data || []).map((request) => ({
        ...request,
        attendee: profilesById.get(request.attendee_id) || null,
      }));

      const pendingRequests = requestsWithProfiles.filter(
        (request) => String(request.status || "").toLowerCase() === "pending"
      );

      const groups = pendingRequests.reduce((accumulator, request) => {
        const jobId = request.job_id;
        if (!jobId) return accumulator;

        if (!accumulator[jobId]) {
          accumulator[jobId] = {
            jobId,
            title: request.job?.title || "Untitled job",
            period: request.job?.period || "N/A",
            requests: [],
          };
        }

        accumulator[jobId].requests.push(request);
        return accumulator;
      }, {});

      setGroupedRequests(Object.values(groups));
    }

    load();
  }, []);

  return (
    <>
      <PageHeader title="Job Requests" />

      {groupedRequests.map((group) => (
        <section key={group.jobId} style={{ marginBottom: 24 }}>
          <h2 className={styles.sectionTitle}>
            {group.title} - {group.period} ({group.requests.length} application{group.requests.length > 1 ? "s" : ""})
          </h2>
          <div className={styles.applicantList}>
            {group.requests.map((applicant) => (
              <JobListItem
                key={applicant.id}
                title={applicant.attendee?.name || "Applicant"}
                subtitle={`Average rating: ${(applicant.attendee?.rating_avg || 0).toFixed(1)} / 5`}
                meta={`Expected salary: ${formatKes(applicant.expected_salary_amount)}`}
                rating={applicant.attendee?.rating_avg || 0}
                href={`/employer/job-requests/${applicant.id}`}
              />
            ))}
          </div>
        </section>
      ))}

      {groupedRequests.length === 0 && (
        <p style={{ color: "var(--color-text-muted)" }}>No pending applications right now.</p>
      )}
    </>
  );
}
