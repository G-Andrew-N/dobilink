"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import Input, { TextArea } from "@/components/Input";
import Button from "@/components/Button";
import { TagGroup } from "@/components/TagSelect";
import { PageHeader } from "@/components/PageHeader";
import { supabase } from "@/lib/supabaseClient";
import styles from "@/styles/dashboard.module.css";

const LocationPickerMap = dynamic(() => import("@/components/LocationPickerMap"), {
  ssr: false,
});

const ROLES = ["NANNY", "CLEANER", "COOK", "GROUNDSMAN"];
const PERIODS = ["DAY JOB", "WEEK JOB", "MONTH JOB"];

const PERIOD_MAP = {
  "DAY JOB": "Day Job",
  "WEEK JOB": "Week Job",
  "MONTH JOB": "Month Job",
};

const DEFAULT_LOCATION = "Westlands, Nairobi, Kenya";
const DEFAULT_POSITION = { lat: -1.2672, lng: 36.8103 };

function toTitleCase(value) {
  return value
    .toLowerCase()
    .split(" ")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function hasValidCoordinates(position) {
  if (!position) return false;
  return Number.isFinite(position.lat) && Number.isFinite(position.lng);
}

export default function PostJobPage() {
  const [role, setRole] = useState("NANNY");
  const [period, setPeriod] = useState("MONTH JOB");
  const [location, setLocation] = useState(DEFAULT_LOCATION);
  const [mapPosition, setMapPosition] = useState(DEFAULT_POSITION);
  const [locationSearch, setLocationSearch] = useState(DEFAULT_LOCATION);
  const [isResolvingLocation, setIsResolvingLocation] = useState(false);
  const [isSearchingLocation, setIsSearchingLocation] = useState(false);
  const [status, setStatus] = useState({ type: "", text: "" });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleMapLocationPick = async ({ lat, lng }) => {
    setMapPosition({ lat, lng });
    setIsResolvingLocation(true);

    try {
      const params = new URLSearchParams({
        format: "jsonv2",
        lat: String(lat),
        lon: String(lng),
        zoom: "18",
        addressdetails: "1",
      });

      const response = await fetch(`https://nominatim.openstreetmap.org/reverse?${params.toString()}`);

      if (!response.ok) {
        throw new Error("Could not resolve location.");
      }

      const data = await response.json();
      const resolved = data?.display_name || `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
      setLocation(resolved);
    } catch (error) {
      console.error(error);
      setLocation(`${lat.toFixed(5)}, ${lng.toFixed(5)}`);
    } finally {
      setIsResolvingLocation(false);
    }
  };

  const handleSearchLocation = async () => {
    const query = locationSearch.trim();
    if (!query) return;

    setIsSearchingLocation(true);

    try {
      const params = new URLSearchParams({
        q: query,
        format: "jsonv2",
        limit: "1",
      });

      const response = await fetch(`https://nominatim.openstreetmap.org/search?${params.toString()}`);

      if (!response.ok) {
        throw new Error("Could not find location.");
      }

      const data = await response.json();
      const result = data?.[0];

      if (!result) {
        setStatus({
          type: "error",
          text: "Location search not successful. Try a more specific place name.",
        });
        return;
      }

      const lat = Number(result.lat);
      const lng = Number(result.lon);
      setMapPosition({ lat, lng });
      setLocation(result.display_name || query);
      setStatus({ type: "", text: "" });
    } catch (error) {
      console.error(error);
      setStatus({
        type: "error",
        text: "Location search not successful. Please try again.",
      });
    } finally {
      setIsSearchingLocation(false);
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (isSubmitting) return;
    const form = event.currentTarget;

    const formData = new FormData(form);
    const salaryRaw = String(formData.get("salary") || "").replace(/[^0-9]/g, "");
    const salaryAmount = Number(salaryRaw);
    const locationValue = String(formData.get("location") || "").trim();
    const description = String(formData.get("description") || "").trim();

    if (!locationValue) {
      setStatus({ type: "error", text: "Job post not successful. Please pick a location from the map." });
      return;
    }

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
      const basePayload = {
        employer_id: session.user.id,
        title: roleTitle,
        description,
        period: PERIOD_MAP[period],
        role_needed: roleTitle,
        location: locationValue,
        salary_amount: salaryAmount,
        status: "open",
      };

      const payloadWithCoordinates = hasValidCoordinates(mapPosition)
        ? {
            ...basePayload,
            location_lat: mapPosition.lat,
            location_lng: mapPosition.lng,
          }
        : basePayload;

      let { error } = await supabase.from("jobs").insert(payloadWithCoordinates);

      const isMissingCoordinateColumns =
        !!error &&
        /location_lat|location_lng|column/i.test(String(error.message || ""));

      if (isMissingCoordinateColumns) {
        const fallback = await supabase.from("jobs").insert(basePayload);
        error = fallback.error;

        if (!error) {
          setStatus({
            type: "success",
            text: "Job post successful. Map coordinates were skipped because DB location columns are missing. Run the latest SQL migration to enable attendee map highlighting.",
          });
          form.reset();
          setRole("NANNY");
          setPeriod("MONTH JOB");
          setLocation(DEFAULT_LOCATION);
          setLocationSearch(DEFAULT_LOCATION);
          setMapPosition(DEFAULT_POSITION);
          return;
        }
      }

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
      setLocation(DEFAULT_LOCATION);
      setLocationSearch(DEFAULT_LOCATION);
      setMapPosition(DEFAULT_POSITION);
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
        <div className={styles.mapSection}>
          <p className={styles.mapSectionTitle}>Pick Job Location on Map</p>
          <div className={styles.mapSearchRow}>
            <Input
              label="Search Area"
              placeholder="e.g. Westlands, Nairobi"
              value={locationSearch}
              onChange={(event) => setLocationSearch(event.target.value)}
            />
            <Button
              variant="outline"
              size="md"
              type="button"
              onClick={handleSearchLocation}
              disabled={isSearchingLocation}
            >
              {isSearchingLocation ? "Searching..." : "Find"}
            </Button>
          </div>
          <LocationPickerMap
            position={mapPosition}
            onLocationPick={handleMapLocationPick}
          />
          <p className={styles.mapHint}>
            {isSearchingLocation
              ? "Finding location on the map..."
              : isResolvingLocation
              ? "Resolving selected map location..."
              : "Search a place or tap/click on the map to choose an exact location."}
          </p>
        </div>
        <Input
          name="location"
          label="Location"
          placeholder="Pick location on map"
          value={location}
          onChange={(event) => setLocation(event.target.value)}
          required
        />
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
