"use client";

import { useEffect, useMemo, useState } from "react";
import JobListItem from "@/components/JobListItem";
import TagSelect from "@/components/TagSelect";
import { PageHeader } from "@/components/PageHeader";
import { supabase } from "@/lib/supabaseClient";
import { formatKes } from "@/lib/live-data";
import styles from "@/styles/dashboard.module.css";

const SKILL_FILTERS = ["Nanny", "Cleaner", "Cook", "Groundsman"];

export default function SearchJobsPage() {
  const [jobs, setJobs] = useState([]);
  const [selectedSkills, setSelectedSkills] = useState([]);

  useEffect(() => {
    async function load() {
      const [{ data: jobsData }, { data: approvedApplications }] = await Promise.all([
        supabase
          .from("jobs")
          .select("id, title, location, salary_amount, assigned_attendee_id, description, period")
          .in("status", ["open", "active"])
          .is("assigned_attendee_id", null)
          .order("created_at", { ascending: false }),
        supabase
          .from("applications")
          .select("job_id")
          .eq("status", "Approved"),
      ]);

      const approvedJobIds = new Set(
        (approvedApplications || []).map((item) => item.job_id).filter(Boolean)
      );

      setJobs((jobsData || []).filter((job) => !approvedJobIds.has(job.id)));
    }
    load();
  }, []);

  // Which categories to show: the selected ones, or all four when nothing is selected
  const activeCategories = selectedSkills.length > 0 ? selectedSkills : SKILL_FILTERS;

  // Pre-bucket jobs by category so each section only shows its own jobs
  const jobsByCategory = useMemo(() => {
    const buckets = {};
    for (const category of SKILL_FILTERS) {
      buckets[category] = jobs.filter((job) =>
        String(job.title || "").toLowerCase().includes(category.toLowerCase())
      );
    }
    return buckets;
  }, [jobs]);

  return (
    <>
      <PageHeader title="Search Jobs" />

      <div className={styles.searchFilterBar}>
        <TagSelect
          options={SKILL_FILTERS}
          selected={selectedSkills}
          onChange={setSelectedSkills}
          label="Filter by skill"
        />
      </div>

      {activeCategories.map((category) => {
        const categoryJobs = jobsByCategory[category] || [];
        return (
          <section key={category} style={{ marginBottom: 28 }}>
            <h2 className={styles.sectionTitle}>{category}s</h2>
            {categoryJobs.length === 0 ? (
              <p className={styles.searchEmpty}>
                No {category.toLowerCase()} jobs available right now.
              </p>
            ) : (
              <div className={styles.list}>
                {categoryJobs.map((job) => (
                  <JobListItem
                    key={job.id}
                    title={job.title}
                    subtitle={`${job.location} · ${formatKes(job.salary_amount)}${job.period ? ` · ${job.period}` : ""}`}
                    href={`/attendee/search-jobs/${job.id}`}
                  />
                ))}
              </div>
            )}
          </section>
        );
      })}
    </>
  );
}
