"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Input from "@/components/Input";
import Button from "@/components/Button";
import TagSelect from "@/components/TagSelect";
import { supabase } from "@/lib/supabaseClient";
import { getProfileSetupPath, hasRequiredProfileFields } from "@/lib/profile-completion";
import { uploadProfileImage } from "@/lib/profile-image";
import { isValidKenyanPhone, normalizeKenyanPhone } from "@/lib/phone";
import styles from "./profile-setup-wizard.module.css";

const ATTENDEE_SKILLS = ["NANNY", "CLEANER", "COOK", "GROUNDSMAN"];

function calculateAge(dateOfBirth) {
  if (!dateOfBirth) return null;
  const today = new Date();
  const birthDate = new Date(dateOfBirth);
  let age = today.getFullYear() - birthDate.getFullYear();
  const monthDiff = today.getMonth() - birthDate.getMonth();

  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
    age -= 1;
  }

  return age;
}

export default function ProfileSetupWizard({ role = "employer" }) {
  const router = useRouter();
  const isAttendee = role === "attendee";
  const [step, setStep] = useState(1);
  const [isSaving, setIsSaving] = useState(false);
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [status, setStatus] = useState({ type: "", text: "" });
  const [profile, setProfile] = useState({
    name: "",
    phone: "",
    date_of_birth: "",
    location: "",
    national_id: "",
    profile_picture_url: "",
    about: "",
    skills: [],
  });

  const maxStep = isAttendee ? 3 : 2;

  useEffect(() => {
    let cancelled = false;

    async function loadProfile() {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session) {
        router.replace("/login");
        return;
      }

      const { data } = await supabase
        .from("profiles")
        .select("name, role, complete, phone, date_of_birth, age, location, national_id, profile_picture_url, about, skills")
        .eq("id", session.user.id)
        .maybeSingle();

      if (!data || cancelled) return;

      if (data.role !== role) {
        router.replace(data.role === "employer" ? "/employer/dashboard" : "/attendee/dashboard");
        return;
      }

      if (data.complete === true && hasRequiredProfileFields(data, role)) {
        router.replace(role === "employer" ? "/employer/dashboard" : "/attendee/dashboard");
        return;
      }

      setProfile((current) => ({
        ...current,
        name: data.name || "",
        phone: data.phone || "",
        date_of_birth: data.date_of_birth || "",
        location: data.location || "",
        national_id: data.national_id || "",
        profile_picture_url: data.profile_picture_url || "",
        about: data.about || "",
        skills: Array.isArray(data.skills) ? data.skills : [],
      }));
    }

    loadProfile();

    return () => {
      cancelled = true;
    };
  }, [role, router]);

  const progressLabel = useMemo(() => `Step ${step} of ${maxStep}`, [step, maxStep]);
  const derivedAge = calculateAge(profile.date_of_birth);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setProfile((current) => ({ ...current, [name]: value }));
  };

  const validateStep = (targetStep = step) => {
    if (targetStep === 1) {
      if (!profile.name.trim()) return "Full name is required.";
      if (!profile.phone.trim()) return "Phone number is required.";
      if (!isValidKenyanPhone(profile.phone)) {
        return "Use a valid Kenyan phone number, for example 0712345678 or +254712345678.";
      }
      if (!profile.date_of_birth) return "Date of birth is required.";
      if (!profile.location.trim()) return "Location is required.";
    }

    if (targetStep === 2) {
      if (!profile.national_id.trim()) return "ID number is required.";
      if (!profile.profile_picture_url.trim()) return "Profile picture is required.";
    }

    if (isAttendee && targetStep === 3) {
      if (!profile.about.trim()) return "About is required for attendees.";
      if (!Array.isArray(profile.skills) || profile.skills.length === 0) {
        return "Select at least one skill.";
      }
    }

    return "";
  };

  const moveStep = (nextStep) => {
    const errorText = validateStep(step);
    if (errorText) {
      setStatus({ type: "error", text: errorText });
      return;
    }

    setStatus({ type: "", text: "" });
    setStep(nextStep);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    const errorText = validateStep(step);
    if (errorText) {
      setStatus({ type: "error", text: errorText });
      return;
    }

    setIsSaving(true);
    setStatus({ type: "", text: "" });

    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session) {
        router.replace("/login");
        return;
      }

      const age = calculateAge(profile.date_of_birth);

      const payload = {
        id: session.user.id,
        name: profile.name,
        phone: normalizeKenyanPhone(profile.phone),
        date_of_birth: profile.date_of_birth,
        location: profile.location,
        national_id: profile.national_id,
        profile_picture_url: profile.profile_picture_url,
        about: isAttendee ? profile.about : profile.about || null,
        skills: isAttendee ? profile.skills : null,
        expertise: isAttendee ? profile.skills[0]?.toLowerCase() || null : null,
        age: Number.isFinite(age) ? age : null,
        complete: true,
      };

      const { error } = await supabase.from("profiles").upsert(payload);

      if (error) {
        setStatus({ type: "error", text: "Could not save profile setup. Please try again." });
        return;
      }

      router.replace(role === "employer" ? "/employer/dashboard" : "/attendee/dashboard");
    } catch (error) {
      console.error(error);
      setStatus({ type: "error", text: "Could not save profile setup. Please try again." });
    } finally {
      setIsSaving(false);
    }
  };

  const handleImageUpload = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setIsUploadingImage(true);
    setStatus({ type: "", text: "" });

    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session) {
        router.replace("/login");
        return;
      }

      const { data, error } = await uploadProfileImage({
        file,
        userId: session.user.id,
      });

      if (error || !data?.publicUrl) {
        setStatus({
          type: "error",
          text: error?.message || "Could not upload profile picture. Please try again.",
        });
        return;
      }

      setProfile((current) => ({
        ...current,
        profile_picture_url: data.publicUrl,
      }));
      setStatus({ type: "success", text: "Profile picture uploaded." });
    } catch (error) {
      console.error(error);
      setStatus({ type: "error", text: "Could not upload profile picture. Please try again." });
    } finally {
      setIsUploadingImage(false);
    }
  };

  return (
    <div className={styles.page}>
      <div className={styles.card}>
        <h1 className={styles.title}>Complete Your Profile</h1>
        <p className={styles.subtitle}>
          {progressLabel}. You must finish setup before accessing the rest of your account.
        </p>

        <form className={styles.form} onSubmit={handleSubmit}>
          {step === 1 && (
            <div className={styles.step}>
              <Input
                name="name"
                label="Full Name"
                value={profile.name}
                onChange={handleChange}
                required
              />
              <Input
                name="phone"
                label="Phone Number"
                type="tel"
                value={profile.phone}
                onChange={handleChange}
                placeholder="e.g. 0712345678 or +254712345678"
                pattern="^(?:\\+254|254|0)(7\\d{8}|1\\d{8})$"
                title="Use a valid Kenyan phone number, for example 0712345678 or +254712345678"
                required
              />
              <Input
                name="date_of_birth"
                label="Date Of Birth"
                type="date"
                value={profile.date_of_birth}
                onChange={handleChange}
                required
              />
              <Input
                name="age"
                label="Age"
                type="number"
                value={derivedAge || ""}
                readOnly
                disabled
              />
              <Input
                name="location"
                label="Location"
                value={profile.location}
                onChange={handleChange}
                placeholder="e.g. Westlands, Nairobi"
                required
              />
            </div>
          )}

          {step === 2 && (
            <div className={styles.step}>
              <Input
                name="national_id"
                label="ID Number"
                value={profile.national_id}
                onChange={handleChange}
                required
              />
              <label className={styles.label}>Profile Picture</label>
              <input
                type="file"
                accept="image/*"
                className={styles.fileInput}
                onChange={handleImageUpload}
                disabled={isUploadingImage}
              />
              {isUploadingImage && <p className={styles.helper}>Uploading profile picture...</p>}
              {profile.profile_picture_url && (
                <div className={styles.previewWrap}>
                  <div
                    className={styles.previewImage}
                    style={{ backgroundImage: `url(${profile.profile_picture_url})` }}
                    aria-label="Uploaded profile picture"
                    role="img"
                  />
                </div>
              )}
            </div>
          )}

          {isAttendee && step === 3 && (
            <div className={styles.step}>
              <label className={styles.label}>About</label>
              <textarea
                name="about"
                rows="5"
                className={styles.textarea}
                value={profile.about}
                onChange={handleChange}
                required
              />
              <TagSelect
                label="Skills"
                options={ATTENDEE_SKILLS}
                selected={profile.skills}
                onChange={(skills) => setProfile((current) => ({ ...current, skills }))}
              />
            </div>
          )}

          {status.text && (
            <p className={status.type === "error" ? styles.error : styles.success}>
              {status.text}
            </p>
          )}

          <div className={styles.actions}>
            {step > 1 && (
              <Button type="button" variant="outline" onClick={() => setStep(step - 1)}>
                Back
              </Button>
            )}
            {step < maxStep ? (
              <Button type="button" variant="primary" onClick={() => moveStep(step + 1)}>
                Next
              </Button>
            ) : (
              <Button type="submit" variant="accent" disabled={isSaving}>
                {isSaving ? "Saving..." : "Finish Setup"}
              </Button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
