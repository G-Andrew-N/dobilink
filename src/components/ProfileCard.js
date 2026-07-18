"use client";

import { useState } from "react";
import StarRating from "./StarRating";
import Button from "./Button";
import styles from "./profile-card.module.css";
import { supabase } from "@/lib/supabaseClient";

export default function ProfileCard({
  user,
  skills,
  age,
  actionLabel,
  actionHref,
  secondaryActionLabel,
  secondaryActionHref,
  role = "employer",
}) {
  const isAttendee = role === "attendee";
  const [isEditing, setIsEditing] = useState(false);
  const [profile, setProfile] = useState({
    ...user,
    email: user.email || "",
    phone: user.phone || "",
    about: user.about || "",
    skills: skills ? [...skills] : [],
    age: age || "",
  });

  const handleSubmit = async (event) => {
    event.preventDefault();
    const form = event.currentTarget;

    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }

    // Persist to Supabase
    const { data: { session } } = await supabase.auth.getSession();
    if (session) {
      await supabase.from("profiles").upsert({
        id: session.user.id,
        name: profile.name,
        email: profile.email,
        phone: profile.phone,
        about: profile.about,
        skills: isAttendee ? profile.skills : null,
        age: isAttendee ? profile.age : null,
        complete: true,
      });
    }

    setIsEditing(false);
  };

  const handleChange = (event) => {
    const { name, value } = event.target;
    setProfile((current) => ({ ...current, [name]: value }));
  };

  return (
    <div className={styles.card}>
      <div className={styles.avatar}>{user.initials}</div>

      <div className={styles.ratingRow}>
        <StarRating rating={user.rating} size="lg" />
        <span className={styles.reviewCount}>({user.reviewCount} reviews)</span>
      </div>

      {isEditing ? (
        <form className={styles.form} onSubmit={handleSubmit}>
          <div className={styles.formGrid}>
            <label className={styles.field}>
              <span className={styles.fieldLabel}>Full Name</span>
              <input
                name="name"
                value={profile.name || ""}
                onChange={handleChange}
                required
              />
            </label>

            <label className={styles.field}>
              <span className={styles.fieldLabel}>Email</span>
              <input
                name="email"
                type="email"
                value={profile.email || ""}
                onChange={handleChange}
                required
              />
            </label>

            <label className={styles.field}>
              <span className={styles.fieldLabel}>Phone</span>
              <input
                name="phone"
                type="tel"
                value={profile.phone || ""}
                onChange={handleChange}
                required
              />
            </label>

            {isAttendee && (
              <>
                <label className={styles.field}>
                  <span className={styles.fieldLabel}>Expertise</span>
                  <input
                    name="skills"
                    value={(profile.skills || []).join(", ")}
                    onChange={(event) =>
                      setProfile((current) => ({
                        ...current,
                        skills: event.target.value
                          .split(",")
                          .map((skill) => skill.trim())
                          .filter(Boolean),
                      }))
                    }
                    required
                    placeholder="Nanny, Cleaning, Cooking"
                  />
                </label>

                <label className={styles.field}>
                  <span className={styles.fieldLabel}>Age</span>
                  <input
                    name="age"
                    type="number"
                    min="18"
                    value={profile.age || ""}
                    onChange={handleChange}
                    required
                  />
                </label>
              </>
            )}
          </div>

          <label className={styles.fieldWide}>
            <span className={styles.fieldLabel}>About Me</span>
            <textarea
              name="about"
              rows="5"
              value={profile.about || ""}
              onChange={handleChange}
              required
            />
          </label>

          <div className={styles.actions}>
            <Button variant="accent" size="sm" type="submit">
              SAVE
            </Button>
            <Button variant="ghost" size="sm" type="button" onClick={() => setIsEditing(false)}>
              CANCEL
            </Button>
          </div>
        </form>
      ) : (
        <>
          {profile.skills && profile.skills.length > 0 && (
            <div className={styles.skills}>
              {profile.skills.map((skill) => (
                <span key={skill} className={styles.skill}>
                  {skill}
                </span>
              ))}
              {profile.age && <span className={styles.skill}>AGE {profile.age}</span>}
            </div>
          )}

          <section className={styles.section}>
            <h2 className={styles.sectionTitle}>About Me</h2>
            <p className={styles.about}>{profile.about}</p>
          </section>

          <div className={styles.details}>
            <div className={styles.detail}>
              <span className={styles.detailLabel}>NAME</span>
              <span className={styles.detailValue}>{profile.name}</span>
            </div>
            <div className={styles.detail}>
              <span className={styles.detailLabel}>EMAIL</span>
              <span className={styles.detailValue}>{profile.email}</span>
            </div>
            <div className={styles.detail}>
              <span className={styles.detailLabel}>ID (Generative)</span>
              <span className={styles.detailValue}>{profile.id}</span>
            </div>
            <div className={styles.detail}>
              <span className={styles.detailLabel}>PHONE</span>
              <span className={styles.detailValue}>{profile.phone}</span>
            </div>
          </div>

          <div className={styles.actions}>
            <Button variant="outline" size="sm" type="button" onClick={() => setIsEditing(true)}>
              EDIT
            </Button>
            {actionLabel && (
              <Button variant="accent" size="sm" href={actionHref}>
                {actionLabel}
              </Button>
            )}
            {secondaryActionLabel && (
              <Button variant="primary" size="sm" href={secondaryActionHref}>
                {secondaryActionLabel}
              </Button>
            )}
          </div>
        </>
      )}
    </div>
  );
}

export function ReviewsList({ reviews }) {
  return (
    <section className={styles.reviews}>
      <h2 className={styles.sectionTitle}>Reviews</h2>
      <div className={styles.reviewList}>
        {reviews.map((review, i) => (
          <div key={i} className={styles.review}>
            <div className={styles.reviewHeader}>
              <span className={styles.reviewAuthor}>{review.author}</span>
              <StarRating rating={review.rating} size="sm" />
            </div>
            <p className={styles.reviewText}>{review.text}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
