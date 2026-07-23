"use client";

import { useState } from "react";
import StarRating from "./StarRating";
import Button from "./Button";
import styles from "./profile-card.module.css";
import { supabase } from "@/lib/supabaseClient";
import { hasRequiredProfileFields } from "@/lib/profile-completion";
import { uploadProfileImage } from "@/lib/profile-image";
import { isValidKenyanPhone, normalizeKenyanPhone } from "@/lib/phone";

function calculateAge(dateOfBirth) {
  if (!dateOfBirth) return null;
  const today = new Date();
  const birthDate = new Date(dateOfBirth);
  let years = today.getFullYear() - birthDate.getFullYear();
  const monthDiff = today.getMonth() - birthDate.getMonth();

  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
    years -= 1;
  }

  return years;
}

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
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [uploadMessage, setUploadMessage] = useState("");
  const [profile, setProfile] = useState({
    ...user,
    email: user.email || "",
    phone: user.phone || "",
    date_of_birth: user.date_of_birth || "",
    location: user.location || "",
    national_id: user.national_id || "",
    profile_picture_url: user.profile_picture_url || "",
    about: user.about || "",
    skills: skills ? [...skills] : [],
    age: age || "",
  });

  const derivedAge = calculateAge(profile.date_of_birth);

  const handleSubmit = async (event) => {
    event.preventDefault();
    const form = event.currentTarget;

    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }

    if (!isValidKenyanPhone(profile.phone)) {
      setUploadMessage("Use a valid Kenyan phone number, for example 0712345678 or +254712345678.");
      return;
    }

    // Persist to Supabase
    const { data: { session } } = await supabase.auth.getSession();
    if (session) {
      const nextProfile = {
        ...profile,
        age: derivedAge,
        role,
      };

      await supabase.from("profiles").upsert({
        id: session.user.id,
        name: profile.name,
        email: profile.email,
        phone: normalizeKenyanPhone(profile.phone),
        date_of_birth: profile.date_of_birth,
        location: profile.location,
        national_id: profile.national_id,
        profile_picture_url: profile.profile_picture_url,
        about: profile.about,
        skills: isAttendee ? profile.skills : null,
        age: Number.isFinite(derivedAge) ? derivedAge : null,
        complete: hasRequiredProfileFields(nextProfile, role),
      });
    }

    setIsEditing(false);
  };

  const handleChange = (event) => {
    const { name, value } = event.target;
    setProfile((current) => ({ ...current, [name]: value }));
  };

  const handleImageUpload = async (event) => {
    const file = event.target.files?.[0];
    if (!file || isUploadingImage) return;

    setIsUploadingImage(true);
    setUploadMessage("");

    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session) return;

      const { data, error } = await uploadProfileImage({ file, userId: session.user.id });
      if (error || !data?.publicUrl) {
        setUploadMessage(error?.message || "Could not upload image.");
        return;
      }

      setProfile((current) => ({
        ...current,
        profile_picture_url: data.publicUrl,
      }));
      setUploadMessage("Profile picture uploaded.");
    } catch (error) {
      console.error(error);
      setUploadMessage("Could not upload image.");
    } finally {
      setIsUploadingImage(false);
    }
  };

  return (
    <div className={styles.card}>
      <div className={styles.avatar}>
        {profile.profile_picture_url ? (
          <div
            className={styles.avatarImage}
            role="img"
            aria-label={profile.name || "Profile"}
            style={{ backgroundImage: `url(${profile.profile_picture_url})` }}
          />
        ) : (
          user.initials
        )}
      </div>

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
                placeholder="e.g. 0712345678 or +254712345678"
                pattern="^(?:\\+254|254|0)(7\\d{8}|1\\d{8})$"
                title="Use a valid Kenyan phone number, for example 0712345678 or +254712345678"
                required
              />
            </label>

            <label className={styles.field}>
              <span className={styles.fieldLabel}>Date Of Birth</span>
              <input
                name="date_of_birth"
                type="date"
                value={profile.date_of_birth || ""}
                onChange={handleChange}
                required
              />
            </label>

            <label className={styles.field}>
              <span className={styles.fieldLabel}>Age</span>
              <input
                name="age"
                type="number"
                value={derivedAge || ""}
                readOnly
                disabled
              />
            </label>

            <label className={styles.field}>
              <span className={styles.fieldLabel}>Location</span>
              <input
                name="location"
                value={profile.location || ""}
                onChange={handleChange}
                required
              />
            </label>

            <label className={styles.field}>
              <span className={styles.fieldLabel}>Profile Picture</span>
              <input
                type="file"
                accept="image/*"
                onChange={handleImageUpload}
                disabled={isUploadingImage}
              />
              {uploadMessage && <span className={styles.helperText}>{uploadMessage}</span>}
            </label>

            <label className={styles.field}>
              <span className={styles.fieldLabel}>ID Number</span>
              <input
                name="national_id"
                value={profile.national_id || ""}
                readOnly
                disabled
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
              required={isAttendee}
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
              {derivedAge && <span className={styles.skill}>AGE {derivedAge}</span>}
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
              <span className={styles.detailLabel}>ID</span>
              <span className={styles.detailValue}>{profile.national_id || "Not set"}</span>
            </div>
            <div className={styles.detail}>
              <span className={styles.detailLabel}>PHONE</span>
              <span className={styles.detailValue}>{profile.phone}</span>
            </div>
            <div className={styles.detail}>
              <span className={styles.detailLabel}>DATE OF BIRTH</span>
              <span className={styles.detailValue}>{profile.date_of_birth || "Not set"}</span>
            </div>
            <div className={styles.detail}>
              <span className={styles.detailLabel}>AGE</span>
              <span className={styles.detailValue}>{derivedAge || "Not set"}</span>
            </div>
            <div className={styles.detail}>
              <span className={styles.detailLabel}>LOCATION</span>
              <span className={styles.detailValue}>{profile.location || "Not set"}</span>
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
