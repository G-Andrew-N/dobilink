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
import { createNotification } from "@/lib/notifications";
import { formatKes } from "@/lib/live-data";
import { showToast } from "@/lib/toast";
import styles from "@/styles/dashboard.module.css";

export default function EmployerRecentJobDetailPage() {
  const params = useParams();
  const [assignment, setAssignment] = useState(null);
  const [existingReviewId, setExistingReviewId] = useState(null);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewText, setReviewText] = useState("");
  const [isSubmittingReview, setIsSubmittingReview] = useState(false);
  const [reviewStatus, setReviewStatus] = useState({ type: "", text: "" });

  useEffect(() => {
    async function load() {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session) return;

      const { data } = await supabase
        .from("assignments")
        .select("id, attendee_id, employer_id, status, paid_salary_amount, attendee:profiles!assignments_attendee_id_fkey(name, rating_avg), job:jobs!assignments_job_id_fkey(title, period, description)")
        .eq("job_id", params.id)
        .eq("employer_id", session.user.id)
        .maybeSingle();
      setAssignment(data || null);

      if (data?.attendee_id) {
        const { data: existingReview } = await supabase
          .from("reviews")
          .select("id, rating, text")
          .eq("reviewer_id", session.user.id)
          .eq("reviewee_id", data.attendee_id)
          .order("created_at", { ascending: false })
          .limit(1)
          .maybeSingle();

        if (existingReview) {
          setExistingReviewId(existingReview.id);
          setReviewRating(existingReview.rating || 5);
          setReviewText(existingReview.text || "");
          const message = "Review already submitted. It cannot be changed.";
          setReviewStatus({ type: "success", text: message });
          showToast({ message, type: "success" });
        }
      }
    }
    if (params?.id) load();
  }, [params?.id]);

  const handleSubmitReview = async (event) => {
    event.preventDefault();
    if (!assignment || isSubmittingReview) return;

    if (existingReviewId) {
      const message = "Review already submitted. It cannot be changed.";
      setReviewStatus({ type: "error", text: message });
      showToast({ message, type: "error" });
      return;
    }

    if (!reviewText.trim()) {
      const message = "Please add a short review before submitting.";
      setReviewStatus({ type: "error", text: message });
      showToast({ message, type: "error" });
      return;
    }

    setIsSubmittingReview(true);
    setReviewStatus({ type: "", text: "" });

    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session) {
        const message = "Please log in and try again.";
        setReviewStatus({ type: "error", text: message });
        showToast({ message, type: "error" });
        return;
      }

      const payload = {
        reviewer_id: session.user.id,
        reviewee_id: assignment.attendee_id,
        rating: Math.max(1, Math.min(5, Number(reviewRating) || 1)),
        text: reviewText.trim(),
      };

      const result = await supabase
        .from("reviews")
        .insert(payload)
        .select("id")
        .single();

      const error = result.error;
      const reviewId = result.data?.id || null;
      if (reviewId) setExistingReviewId(reviewId);

      if (error) {
        const message = "Could not submit review. Please try again.";
        setReviewStatus({ type: "error", text: message });
        showToast({ message, type: "error" });
        return;
      }

      await createNotification({
        recipientId: assignment.attendee_id,
        actorId: session.user.id,
        role: "attendee",
        type: "work_rated",
        title: "Work rated",
        message: `Your work on ${assignment.job?.title || "this job"} was rated ${payload.rating}/5 by the employer.`,
        link: `/attendee/recent-jobs/${assignment.job_id || params.id}`,
        metadata: {
          assignment_id: assignment.id,
          job_id: assignment.job_id || params.id,
          rating: payload.rating,
          review_id: reviewId,
        },
      });

      setAssignment((current) => ({
        ...current,
        attendee: {
          ...(current?.attendee || {}),
          rating_avg: payload.rating,
        },
      }));

      const successMessage = "Review submitted successfully. It cannot be changed.";
      setReviewStatus({
        type: "success",
        text: successMessage,
      });
      showToast({ message: successMessage, type: "success" });
    } catch (error) {
      console.error(error);
      const message = "Could not submit review. Please try again.";
      setReviewStatus({ type: "error", text: message });
      showToast({ message, type: "error" });
    } finally {
      setIsSubmittingReview(false);
    }
  };

  if (!assignment) return <p style={{ padding: 20 }}>Loading assignment...</p>;

  const job = assignment.job || {};
  const attendee = assignment.attendee || {};
  const isCompleted = String(assignment.status || "").toLowerCase() === "completed";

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
          <DetailSection label="Status:">{isCompleted ? "Completed" : "Active"}</DetailSection>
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

          {isCompleted && (
            <form onSubmit={handleSubmitReview} style={{ marginTop: 16 }}>
              <DetailSection label="Rating">
                <div role="radiogroup" aria-label="Rating" style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  {[1, 2, 3, 4, 5].map((value) => {
                    const active = value <= reviewRating;
                    return (
                      <button
                        key={value}
                        type="button"
                        onClick={() => {
                          if (!existingReviewId) setReviewRating(value);
                        }}
                        aria-label={`Rate ${value} star${value > 1 ? "s" : ""}`}
                        aria-pressed={reviewRating === value}
                        disabled={Boolean(existingReviewId)}
                        style={{
                          border: "none",
                          background: "transparent",
                          cursor: existingReviewId ? "not-allowed" : "pointer",
                          fontSize: "1.5rem",
                          lineHeight: 1,
                          color: active ? "#f59e0b" : "#d1d5db",
                          padding: 0,
                          opacity: existingReviewId ? 0.8 : 1,
                        }}
                      >
                        ★
                      </button>
                    );
                  })}
                  <span style={{ marginLeft: 6 }}>
                    <StarRating rating={reviewRating} size="sm" />
                  </span>
                </div>
              </DetailSection>

              <DetailSection label="Review">
                <textarea
                  value={reviewText}
                  onChange={(event) => setReviewText(event.target.value)}
                  rows={4}
                  style={{ width: "100%", padding: "10px 12px", borderRadius: 6, border: "1px solid #cbd5e1" }}
                  placeholder="Rate the work and leave a short review"
                  disabled={Boolean(existingReviewId)}
                  required
                />
              </DetailSection>

              <div className={styles.actions}>
                {!existingReviewId && (
                  <Button variant="primary" size="sm" type="submit" disabled={isSubmittingReview}>
                    {isSubmittingReview ? "Submitting..." : "Submit Review"}
                  </Button>
                )}
              </div>

              {reviewStatus.text && (
                <p
                  className={`${styles.statusMessage} ${
                    reviewStatus.type === "success" ? styles.statusSuccess : styles.statusError
                  }`}
                >
                  {reviewStatus.text}
                </p>
              )}
            </form>
          )}
        </DetailPanel>
      </div>
    </>
  );
}
