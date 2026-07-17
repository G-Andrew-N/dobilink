"use client";

import { useState } from "react";
import Logo from "@/components/Logo";
import Input, { Select } from "@/components/Input";
import Button from "@/components/Button";
import Link from "next/link";
import styles from "../login/auth.module.css";

export default function RegisterPage() {
  const [role, setRole] = useState("");
  const [expertise, setExpertise] = useState("");

  const handleRoleChange = (event) => {
    const nextRole = event.target.value;
    setRole(nextRole);
    if (nextRole !== "attendee") {
      setExpertise("");
    }
  };

  return (
    <div className={styles.page}>
      <div className={styles.card}>
        <Logo size="md" />
        <h1 className={styles.title}>Create your account</h1>

        <form className={styles.form}>
          <Input label="Full Name:" placeholder="Enter your full name" />
          <Input label="Email:" type="email" placeholder="Enter your email" />
          <Select
            label="Role:"
            value={role}
            onChange={handleRoleChange}
            options={[
              { value: "", label: "Select role" },
              { value: "employer", label: "Employer" },
              { value: "attendee", label: "Attendee (Worker)" },
            ]}
          />
          {role === "attendee" && (
            <Select
              label="Expertise:"
              value={expertise}
              onChange={(event) => setExpertise(event.target.value)}
              options={[
                { value: "", label: "Select expertise", disabled: true, hidden: true },
                { value: "groundsman", label: "Groundsman" },
                { value: "nanny", label: "Nanny" },
                { value: "chef", label: "Chef" },
                { value: "cleaner", label: "Cleaner" },
              ]}
            />
          )}
          <Input label="ID:" placeholder="National ID number" />
          <Input label="Phone No." type="tel" placeholder="Enter phone number" />
          <Button variant="primary" fullWidth size="lg">
            REGISTER
          </Button>
        </form>

        <p className={styles.footer}>
          Already have an account?{" "}
          <Link href="/login" className={styles.link}>
            Log in here
          </Link>
        </p>
      </div>
    </div>
  );
}
