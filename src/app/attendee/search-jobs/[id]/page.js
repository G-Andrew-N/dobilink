"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Button from "@/components/Button";
import Input from "@/components/Input";
import {
  DetailPanel,
  DetailSection,
  PageHeader,
} from "@/components/PageHeader";
import { supabase } from "@/lib/supabaseClient";
import { formatKes } from "@/lib/live-data";
import styles from "@/styles/dashboard.module.css";

export default function SearchJobDetailPage() {
  const params = useParams();
  const [job, setJob] = useState(null);
  const [preferredStartDate, setPreferredStartDate] = useState("");
  const [applyStatus, setApplyStatus] = useState({ type: "", text: "" });
  const [isApplying, setIsApplying] = useState(false);
  const minStartDate = new Date().toISOString().split("T")[0];

  useEffect(() => {
    async function load() {
      const { data } = await supabase
        .from("jobs")
        .select("id, title, salary_amount, location, period, description")
        .eq("id", params.id)
        .maybeSingle();
      setJob(data || null);
    }
    if (params?.id) load();
  }, [params?.id]);

  const handleApply = async () => {
    if (!job || isApplying) return;

    if (!preferredStartDate) {
      setApplyStatus({
        type: "error",
        text: "Application not successful. Please select your preferred start date.",
      });
      return;
    }

    setIsApplying(true);
    setApplyStatus({ type: "", text: "" });

    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session) {
        setApplyStatus({
          type: "error",
          text: "Application not successful. Please log in and try again.",
        });
        return;
      }

      const { error } = await supabase.from("applications").insert({
        job_id: job.id,
        attendee_id: session.user.id,
        expected_salary_amount: job.salary_amount,
        preferred_start_date: preferredStartDate,
        status: "Pending",
      });

      if (error) {
        const alreadyApplied = error.code === "23505";
        setApplyStatus({
          type: "error",
          text: alreadyApplied
            ? "Application not successful. You already applied for this job."
            : "Application not successful. Please try again.",
        });
        return;
      }

      setApplyStatus({
        type: "success",
        text: `Application successful. Your preferred start date is ${preferredStartDate}.`,
      });
    } catch (error) {
      console.error(error);
      setApplyStatus({
        type: "error",
        text: "Application not successful. Please try again.",
      });
    } finally {
      setIsApplying(false);
    }
  };

  if (!job) return <p style={{ padding: 20 }}>Loading job...</p>;

  return (
    <>
      <PageHeader title={job.title} />

      <div className={styles.detailGrid}>
        <DetailPanel>
          <DetailSection label="Salary">{formatKes(job.salary_amount)}</DetailSection>
          <DetailSection label="Location">{job.location}</DetailSection>
          <DetailSection label="Period:">{job.period}</DetailSection>
          <DetailSection label="Job Description:">
            {job.description}
          </DetailSection>
          <DetailSection label="Expected salary:">{formatKes(job.salary_amount)}</DetailSection>
          <Input
            type="date"
            label="Preferred Start Date"
            value={preferredStartDate}
            onChange={(event) => setPreferredStartDate(event.target.value)}
            min={minStartDate}
            required
          />
          <div className={styles.actions}>
            <Button variant="outline" size="sm">
              PROFILE
            </Button>
            <Button variant="accent" size="sm" onClick={handleApply} disabled={isApplying}>
              {isApplying ? "Applying..." : "Apply"}
            </Button>
          </div>
          {applyStatus.text && (
            <p
              className={`${styles.statusMessage} ${
                applyStatus.type === "success" ? styles.statusSuccess : styles.statusError
              }`}
            >
              {applyStatus.text}
            </p>
          )}
        </DetailPanel>
      </div>
    </>
  );
}
