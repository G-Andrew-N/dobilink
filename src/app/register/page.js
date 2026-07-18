"use client";

import { useState } from "react";
import Logo from "@/components/Logo";
import Input, { Select } from "@/components/Input";
import Button from "@/components/Button";
import Link from "next/link";
import styles from "../login/auth.module.css";
import { supabase } from "@/lib/supabaseClient";
import { getProfileSetupPath } from "@/lib/profile-completion";

export default function RegisterPage() {
  const [role, setRole] = useState("");
  const [expertise, setExpertise] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const validatePasswordStrength = (password) => {
    if (!password || password.length < 8) {
      return "Password must be at least 8 characters long.";
    }
    if (!/[A-Z]/.test(password)) {
      return "Password must include at least one uppercase letter.";
    }
    if (!/[a-z]/.test(password)) {
      return "Password must include at least one lowercase letter.";
    }
    if (!/[0-9]/.test(password)) {
      return "Password must include at least one number.";
    }
    if (!/[^A-Za-z0-9]/.test(password)) {
      return "Password must include at least one special character.";
    }
    return "";
  };

  const handleRoleChange = (event) => {
    const nextRole = event.target.value;
    setRole(nextRole);
    if (nextRole !== "attendee") {
      setExpertise("");
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const form = e.target;
    const formData = new FormData(form);
    const name = formData.get("name");
    const email = formData.get("email");
    const password = formData.get("password");
    const confirmPassword = formData.get("confirmPassword");
    const role = formData.get("role");
    const expertise = formData.get("expertise") || null;
    const phone = formData.get("phone") || null;
    const national_id = formData.get("id") || null;

    if (password !== confirmPassword) {
      alert("Password and Confirm Password do not match.");
      return;
    }

    const passwordError = validatePasswordStrength(password);
    if (passwordError) {
      alert(passwordError);
      return;
    }

    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { name, role, expertise },
        },
      });

      if (error) {
        alert(error.message);
        return;
      }

      // Insert a skeleton profile row so login can detect it later
      if (data.user) {
        await supabase.from("profiles").insert({
          id: data.user.id,
          name,
          email,
          phone,
          national_id,
          role,
          expertise,
          complete: false,
        });
      }

      // If email confirmation is disabled in Supabase, a session is returned.
      // In that case, send the new user straight to profile setup.
      if (data.session) {
        window.location.href = getProfileSetupPath(role);
        return;
      }

      // If no session is returned, email confirmation is likely still enabled.
      alert(
        "Registration created. To skip email confirmation, disable 'Confirm email' in Supabase Auth settings."
      );
      window.location.href = "/login";
    } catch (err) {
      console.error(err);
      alert("Registration failed. See console for details.");
    }
  };

  return (
    <div className={styles.page}>
      <div className={styles.card}>
        <Logo size="md" />
        <h1 className={styles.title}>Create your account</h1>

        <form className={styles.form} onSubmit={handleSubmit}>
          <Input name="name" label="Full Name:" placeholder="Enter your full name" />
          <Input name="email" label="Email:" type="email" placeholder="Enter your email" />
          <Input
            name="password"
            label="Password"
            type={showPassword ? "text" : "password"}
            placeholder="Choose a password"
            minLength={8}
            required
          />
          <Input
            name="confirmPassword"
            label="Confirm Password"
            type={showPassword ? "text" : "password"}
            placeholder="Re-enter your password"
            minLength={8}
            required
          />
          <label className={styles.passwordToggle}>
            <input
              type="checkbox"
              checked={showPassword}
              onChange={(event) => setShowPassword(event.target.checked)}
            />
            <span>{showPassword ? "Hide passwords" : "Show passwords"}</span>
          </label>
          <p className={styles.passwordHint}>
            Use at least 8 characters including uppercase, lowercase, number, and special character.
          </p>
          <Select
            name="role"
            label="Role:"
            value={role}
            onChange={handleRoleChange}
            required
            options={[
              { value: "", label: "Select role" },
              { value: "employer", label: "Employer" },
              { value: "attendee", label: "Attendee (Worker)" },
            ]}
          />
          {role === "attendee" && (
            <Select
              name="expertise"
              label="Expertise:"
              value={expertise}
              onChange={(event) => setExpertise(event.target.value)}
              required
              options={[
                { value: "", label: "Select expertise", disabled: true, hidden: true },
                { value: "groundsman", label: "Groundsman" },
                { value: "nanny", label: "Nanny" },
                { value: "chef", label: "Chef" },
                { value: "cleaner", label: "Cleaner" },
              ]}
            />
          )}

          <Input name="id" label="ID:" placeholder="National ID number" />
          <Input name="phone" label="Phone No." type="tel" placeholder="Enter phone number" />
          <Button type="submit" variant="primary" fullWidth size="lg">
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
