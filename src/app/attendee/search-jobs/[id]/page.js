"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import dynamic from "next/dynamic";
import Button from "@/components/Button";
import Input from "@/components/Input";
import {
  DetailPanel,
  DetailSection,
  PageHeader,
} from "@/components/PageHeader";
import { supabase } from "@/lib/supabaseClient";
import { createNotification } from "@/lib/notifications";
import { formatKes } from "@/lib/live-data";
import { buildScheduleWindow, windowsOverlap } from "@/lib/schedule-overlap";
import { showToast } from "@/lib/toast";
import { fetchPublicProfile } from "@/lib/public-profile";
import styles from "@/styles/dashboard.module.css";

const LocationPickerMap = dynamic(() => import("@/components/LocationPickerMap"), {
  ssr: false,
});

const DEFAULT_MAP_POSITION = { lat: -1.2672, lng: 36.8103 };

function getDistanceKm(from, to) {
  const toRadians = (value) => (value * Math.PI) / 180;
  const earthRadiusKm = 6371;

  const dLat = toRadians(to.lat - from.lat);
  const dLng = toRadians(to.lng - from.lng);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(from.lat)) *
      Math.cos(toRadians(to.lat)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return earthRadiusKm * c;
}

export default function SearchJobDetailPage() {
  const params = useParams();
  const [job, setJob] = useState(null);
  const [mapPosition, setMapPosition] = useState(DEFAULT_MAP_POSITION);
  const [userPosition, setUserPosition] = useState(null);
  const [locationPermission, setLocationPermission] = useState("idle");
  const [isResolvingMap, setIsResolvingMap] = useState(false);
  const [availabilityDate, setAvailabilityDate] = useState("");
  const [applyStatus, setApplyStatus] = useState({ type: "", text: "" });
  const [isApplying, setIsApplying] = useState(false);
  const [employer, setEmployer] = useState(null);
  const minStartDate = new Date().toISOString().split("T")[0];
  const distanceKm = userPosition
    ? getDistanceKm(userPosition, mapPosition)
    : null;

  useEffect(() => {
    let cancelled = false;

    async function resolveAddressToCoords(address) {
      const query = String(address || "").trim();
      if (!query) return;

      try {
        setIsResolvingMap(true);
        const params = new URLSearchParams({
          q: query,
          format: "jsonv2",
          limit: "1",
        });

        const response = await fetch(`https://nominatim.openstreetmap.org/search?${params.toString()}`);

        if (!response.ok) return;

        const data = await response.json();
        const result = data?.[0];

        if (!cancelled && result?.lat && result?.lon) {
          setMapPosition({ lat: Number(result.lat), lng: Number(result.lon) });
        }
      } catch (error) {
        console.error(error);
      } finally {
        if (!cancelled) {
          setIsResolvingMap(false);
        }
      }
    }

    async function load() {
      const { data } = await supabase
        .from("jobs")
        .select("id, title, salary_amount, location, location_lat, location_lng, period, description, employer_id")
        .eq("id", params.id)
        .maybeSingle();

      if (!cancelled) {
        setJob(data || null);
      }

      if (!data || cancelled) return;

      const employerProfile = await fetchPublicProfile(data.employer_id);
      if (!cancelled) {
        setEmployer(employerProfile);
      }

      const hasStoredCoordinates =
        data.location_lat != null && data.location_lng != null;

      if (hasStoredCoordinates) {
        setMapPosition({
          lat: Number(data.location_lat),
          lng: Number(data.location_lng),
        });
      } else {
        await resolveAddressToCoords(data.location);
      }
    }

    if (params?.id) load();

    return () => {
      cancelled = true;
    };
  }, [params?.id]);

  const handleApply = async () => {
    if (!job || isApplying) return;

    if (!availabilityDate) {
      const message = "Application not successful. Please select the date you are available to start.";
      setApplyStatus({
        type: "error",
        text: message,
      });
      showToast({ message, type: "error" });
      return;
    }

    setIsApplying(true);
    setApplyStatus({ type: "", text: "" });

    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session) {
        const message = "Application not successful. Please log in and try again.";
        setApplyStatus({
          type: "error",
          text: message,
        });
        showToast({ message, type: "error" });
        return;
      }

      const selectedStartDate = String(availabilityDate).split("T")[0];

      const currentWindow = buildScheduleWindow(selectedStartDate, job.period);

      const { data: existingApplications } = await supabase
        .from("applications")
        .select("id, job_id, status, preferred_start_date, agreed_start_date, job:jobs!inner(period, title)")
        .eq("attendee_id", session.user.id)
        .order("created_at", { ascending: false });

      const { data: activeAssignments } = await supabase
        .from("assignments")
        .select("id, status, started_at, job:jobs!assignments_job_id_fkey(title, period)")
        .eq("attendee_id", session.user.id)
        .eq("status", "active");

      const conflictsWithExistingApplication = (existingApplications || []).some((application) => {
        const status = String(application.status || "").toLowerCase();
        if (!["pending", "approved"].includes(status)) return false;

        const scheduledStart =
          status === "approved"
            ? application.agreed_start_date || application.preferred_start_date
            : application.preferred_start_date;

        const existingWindow = buildScheduleWindow(scheduledStart, application.job?.period);
        return windowsOverlap(currentWindow, existingWindow);
      });

      if (conflictsWithExistingApplication) {
        const message =
          "Application not successful. You already have another pending/approved job scheduled for this time.";
        setApplyStatus({
          type: "error",
          text: message,
        });
        showToast({ message, type: "error" });
        return;
      }

      const conflictsWithActiveAssignment = (activeAssignments || []).some((assignment) => {
        const assignmentWindow = buildScheduleWindow(assignment.started_at, assignment.job?.period);
        return windowsOverlap(currentWindow, assignmentWindow);
      });

      if (conflictsWithActiveAssignment) {
        const message = "Application not successful. You already have an ongoing job during this time.";
        setApplyStatus({
          type: "error",
          text: message,
        });
        showToast({ message, type: "error" });
        return;
      }

      const { data: insertedApplication, error } = await supabase
        .from("applications")
        .insert({
          job_id: job.id,
          attendee_id: session.user.id,
          expected_salary_amount: job.salary_amount,
          preferred_start_date: selectedStartDate,
          status: "Pending",
        })
        .select("id")
        .maybeSingle();

      if (error) {
        const alreadyApplied = error.code === "23505";
        const message = alreadyApplied
          ? "Application not successful. You already applied for this job."
          : "Application not successful. Please try again.";
        setApplyStatus({
          type: "error",
          text: message,
        });
        showToast({ message, type: "error" });
        return;
      }

      const successMessage = `Application successful. Your availability is recorded for ${selectedStartDate}. The employer will confirm the final start date.`;
      setApplyStatus({
        type: "success",
        text: successMessage,
      });
      showToast({ message: successMessage, type: "success" });

      await createNotification({
        recipientId: job.employer_id,
        actorId: session.user.id,
        role: "employer",
        type: "application_received",
        title: "New job application",
        message: `Your ${job.title} job has a new application.`,
        link: insertedApplication?.id
          ? `/employer/job-requests/${insertedApplication.id}`
          : "/employer/job-requests",
        metadata: {
          job_id: job.id,
          preferred_start_date: selectedStartDate,
        },
      });
    } catch (error) {
      console.error(error);
      const message = "Application not successful. Please try again.";
      setApplyStatus({
        type: "error",
        text: message,
      });
      showToast({ message, type: "error" });
    } finally {
      setIsApplying(false);
    }
  };

  const handleUseMyLocation = () => {
    if (!navigator.geolocation) {
      setLocationPermission("unsupported");
      return;
    }

    setLocationPermission("locating");

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setUserPosition({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        });
        setLocationPermission("granted");
      },
      () => {
        setLocationPermission("denied");
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
      }
    );
  };

  if (!job) return <p style={{ padding: 20 }}>Loading job...</p>;
  const employerProfile = employer || {};

  return (
    <>
      <PageHeader title={job.title} />

      <div className={styles.detailGrid}>
        <DetailPanel>
          <div className={styles.personSummary}>
            {employerProfile.profile_picture_url ? (
              <div
                className={styles.personAvatarImage}
                role="img"
                aria-label={employerProfile.name || "Employer"}
                style={{ backgroundImage: `url(${employerProfile.profile_picture_url})` }}
              />
            ) : (
              <div className={styles.personAvatarFallback} aria-hidden="true">
                {(employerProfile.name || "E").charAt(0).toUpperCase()}
              </div>
            )}
            <div className={styles.personSummaryText}>
              <p className={styles.personSummaryLabel}>Employer</p>
              <p className={styles.personSummaryName}>{employerProfile.name || "Employer"}</p>
            </div>
          </div>

          <DetailSection label="Salary">{formatKes(job.salary_amount)}</DetailSection>
          <DetailSection label="Employer:">{employerProfile.name || "Employer"}</DetailSection>
          <DetailSection label="Phone:">{employerProfile.phone || "Not provided"}</DetailSection>
          <DetailSection label="Location:">{employerProfile.location || "Not provided"}</DetailSection>
          <DetailSection label="About Employer:">{employerProfile.about || "Not provided"}</DetailSection>
          <DetailSection label="Location">{job.location}</DetailSection>
          <DetailSection label="Period:">{job.period}</DetailSection>
          <DetailSection label="Job Description:">
            {job.description}
          </DetailSection>
          <div className={styles.mapSection}>
            <p className={styles.mapSectionTitle}>Pickup / Job Location</p>
            <LocationPickerMap
              position={mapPosition}
              interactive={false}
              zoom={15}
            />
            <div className={styles.mapMetaRow}>
              <Button
                variant="outline"
                size="sm"
                type="button"
                onClick={handleUseMyLocation}
                disabled={locationPermission === "locating"}
              >
                {locationPermission === "locating" ? "Locating..." : "Use My Location"}
              </Button>
              {distanceKm != null && (
                <span className={styles.distanceChip}>
                  {distanceKm < 1
                    ? `${Math.round(distanceKm * 1000)} m away`
                    : `${distanceKm.toFixed(1)} km away`}
                </span>
              )}
            </div>
            <p className={styles.mapHint}>
              {isResolvingMap
                ? "Locating job position on map..."
                : locationPermission === "denied"
                  ? "Location access denied. Enable permission to estimate distance."
                  : locationPermission === "unsupported"
                    ? "Your browser does not support location services."
                    : "This is the selected pickup location for this job."}
            </p>
          </div>
          <DetailSection label="Expected salary:">{formatKes(job.salary_amount)}</DetailSection>
          <Input
            type="date"
            label="Your Availability Date"
            value={availabilityDate}
            onChange={(event) => setAvailabilityDate(event.target.value)}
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
