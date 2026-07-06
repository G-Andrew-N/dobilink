"use client";

import { useState } from "react";
import DashboardHeader from "@/components/DashboardHeader";
import Input, { TextArea } from "@/components/Input";
import Button from "@/components/Button";
import { TagGroup } from "@/components/TagSelect";
import { PageHeader } from "@/components/PageHeader";
import styles from "@/styles/dashboard.module.css";

const ROLES = ["NANNY", "CLEANER", "COOK", "GROUNDSMAN"];
const PERIODS = ["DAY JOB", "WEEK JOB", "MONTH JOB"];

export default function PostJobPage() {
  const [role, setRole] = useState("NANNY");
  const [period, setPeriod] = useState("MONTH JOB");

  return (
    <>
      <DashboardHeader />
      <PageHeader title="Post Job" />

      <form className={styles.form}>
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
        <Input label="Salary" placeholder="Enter Amount" />
        <Input label="Location" placeholder="Pick Location" />
        <TextArea label="Job Description" placeholder="Describe the job..." />
        <Button variant="accent" size="lg">
          POST JOB
        </Button>
      </form>
    </>
  );
}
