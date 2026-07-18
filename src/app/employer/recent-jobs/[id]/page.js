"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Button from "@/components/Button";
import StarRating from "@/components/StarRating";
import {
  DetailPanel,
  DetailSection,
  PageHeader,
} from "@/components/PageHeader";
import { supabase } from "@/lib/supabaseClient";
import { formatKes } from "@/lib/live-data";
import styles from "@/styles/dashboard.module.css";

export default function EmployerRecentJobDetailPage() {
  const params = useParams();
  const [assignment, setAssignment] = useState(null);

  useEffect(() => {
    async function load() {
      const { data } = await supabase
        .from("assignments")
        .select("id, paid_salary_amount, attendee:profiles!assignments_attendee_id_fkey(name, rating_avg), job:jobs!assignments_job_id_fkey(title, period, description)")
        .eq("job_id", params.id)
        .maybeSingle();
      setAssignment(data || null);
    }
    if (params?.id) load();
  }, [params?.id]);

  if (!assignment) return <p style={{ padding: 20 }}>Loading assignment...</p>;

  const job = assignment.job || {};
  const attendee = assignment.attendee || {};

  return (
    <>
      <PageHeader title={`${job.title}; ${attendee.name || "Attendee"}`} />

      <div className={styles.detailGrid}>
        <DetailPanel>
          <div style={{ marginBottom: 16 }}>
            <StarRating rating={attendee.rating_avg || 0} size="lg" />
          </div>
          <DetailSection label="Attendee:">{attendee.name || "N/A"}</DetailSection>
          <DetailSection label="Paid salary:">{formatKes(assignment.paid_salary_amount)}</DetailSection>
          <DetailSection label="Period:">{job.period}</DetailSection>
          <DetailSection label="Job Description:">
            {job.description}
          </DetailSection>
          <div className={styles.actions}>
            <Button variant="danger" size="sm">
              Delete
            </Button>
            <Button variant="outline" size="sm">
              RECALL
            </Button>
          </div>
        </DetailPanel>
      </div>
    </>
  );
}
