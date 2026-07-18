"use client";

import { useState } from "react";
import Input, { TextArea } from "@/components/Input";
import Button from "@/components/Button";
import { TagGroup } from "@/components/TagSelect";
import { PageHeader } from "@/components/PageHeader";
import { supabase } from "@/lib/supabaseClient";
import styles from "@/styles/dashboard.module.css";

const ROLES = ["NANNY", "CLEANER", "COOK", "GROUNDSMAN"];
const PERIODS = ["DAY JOB", "WEEK JOB", "MONTH JOB"];

const PERIOD_MAP = {
  "DAY JOB": "Day Job",
  "WEEK JOB": "Week Job",
  "MONTH JOB": "Month Job",
};

function toTitleCase(value) {
  return value
    .toLowerCase()
    .split(" ")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

export default function PostJobPage() {
  const [role, setRole] = useState("NANNY");
  const [period, setPeriod] = useState("MONTH JOB");
  const [status, setStatus] = useState({ type: "", text: "" });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (isSubmitting) return;
    const form = event.currentTarget;

    const formData = new FormData(form);
    const salaryRaw = String(formData.get("salary") || "").replace(/[^0-9]/g, "");
    const salaryAmount = Number(salaryRaw);
    const location = String(formData.get("location") || "").trim();
    const description = String(formData.get("description") || "").trim();

    if (!salaryAmount || salaryAmount <= 0) {
      setStatus({ type: "error", text: "Job post not successful. Please enter a valid salary amount." });
      return;
    }

    setIsSubmitting(true);
    setStatus({ type: "", text: "" });

    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session) {
        setStatus({ type: "error", text: "Job post not successful. Please log in and try again." });
        return;
      }

      const roleTitle = toTitleCase(role);
      const { error } = await supabase.from("jobs").insert({
        employer_id: session.user.id,
        title: roleTitle,
        description,
        period: PERIOD_MAP[period],
        role_needed: roleTitle,
        location,
        salary_amount: salaryAmount,
        status: "open",
      });

      if (error) {
        setStatus({ type: "error", text: "Job post not successful. Please try again." });
        return;
      }

      setStatus({
        type: "success",
        text: "Job post successful. The job has been saved to the database and is now listed under Pending Jobs.",
      });
      form.reset();
      setRole("NANNY");
      setPeriod("MONTH JOB");
    } catch (error) {
      console.error(error);
      setStatus({ type: "error", text: "Job post not successful. Please try again." });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <PageHeader title="Post Job" />

      <form className={styles.form} onSubmit={handleSubmit}>
        <TagGroup
          label="Job Type"
          options={ROLES}
          value={role}
          onChange={setRole}
        />
        <TagGroup
          label="Duration"
          options={PERIODS}
          value={period}
          onChange={setPeriod}
        />
        <Input name="salary" label="Salary" placeholder="Enter Amount" required />
        <Input name="location" label="Location" placeholder="Pick Location" required />
        <TextArea
          name="description"
          label="Job Description"
          placeholder="Describe the job..."
          required
        />
        <Button variant="accent" size="lg" type="submit" disabled={isSubmitting}>
          {isSubmitting ? "POSTING..." : "POST JOB"}
        </Button>
        {status.text && (
          <p
            className={`${styles.statusMessage} ${
              status.type === "success" ? styles.statusSuccess : styles.statusError
            }`}
          >
            {status.text}
          </p>
        )}
      </form>
    </>
  );
}
