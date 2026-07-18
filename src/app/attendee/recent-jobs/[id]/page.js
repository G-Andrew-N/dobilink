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

export default function AttendeeRecentJobDetailPage() {
  const params = useParams();
  const [task, setTask] = useState(null);

  useEffect(() => {
    async function load() {
      const { data } = await supabase
        .from("v_active_tasks")
        .select("job_id, title, employer_name, paid_salary_amount, period, description")
        .eq("job_id", params.id)
        .maybeSingle();
      setTask(data || null);
    }
    if (params?.id) load();
  }, [params?.id]);

  if (!task) return <p style={{ padding: 20 }}>Loading task...</p>;

  return (
    <>
      <PageHeader title={`${task.title}; ${task.employer_name}`} />

      <div className={styles.detailGrid}>
        <DetailPanel>
          <div style={{ marginBottom: 16 }}>
            <StarRating rating={4.5} size="lg" />
          </div>
          <DetailSection label="Employer">{task.employer_name}</DetailSection>
          <DetailSection label="Paid salary:">{formatKes(task.paid_salary_amount)}</DetailSection>
          <DetailSection label="Period:">{task.period}</DetailSection>
          <DetailSection label="Job Description:">
            {task.description}
          </DetailSection>
          <div className={styles.actions}>
            <Button variant="danger" size="sm">
              Delete
            </Button>
          </div>
        </DetailPanel>
      </div>
    </>
  );
}
