"use client";

import { useEffect, useState } from "react";
import ProfileCard, { ReviewsList } from "@/components/ProfileCard";
import { supabase } from "@/lib/supabaseClient";
import { getInitials } from "@/lib/live-data";
import styles from "@/styles/dashboard.module.css";

export default function AttendeeProfilePage() {
  const [user, setUser] = useState(null);
  const [reviews, setReviews] = useState([]);

  useEffect(() => {
    async function load() {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;
      const { data } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", session.user.id)
        .single();
      if (data) setUser(data);

      const { data: reviewRows } = await supabase
        .from("reviews")
        .select("rating, text, reviewer:profiles!reviews_reviewer_id_fkey(name)")
        .eq("reviewee_id", session.user.id)
        .order("created_at", { ascending: false });

      setReviews(
        (reviewRows || []).map((item) => ({
          author: item.reviewer?.name || "Reviewer",
          rating: item.rating,
          text: item.text,
        }))
      );
    }
    load();
  }, []);

  if (!user) return <p style={{ padding: 32 }}>Loading profile…</p>;

  return (
    <div className={styles.profileGrid}>
      <ProfileCard
        user={{
          ...user,
          initials: getInitials(user.name),
          rating: user.rating_avg ?? 0,
          reviewCount: user.rating_count ?? 0,
        }}
        skills={user.skills ?? []}
        age={user.age}
        actionLabel="SEARCH JOB"
        actionHref="/attendee/search-jobs"
        role="attendee"
      />
      <ReviewsList reviews={reviews} />
    </div>
  );
}

