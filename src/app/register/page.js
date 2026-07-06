import Logo from "@/components/Logo";
import Input, { Select } from "@/components/Input";
import Button from "@/components/Button";
import Link from "next/link";
import styles from "../login/auth.module.css";

export default function RegisterPage() {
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
            options={[
              { value: "", label: "Select role" },
              { value: "employer", label: "Employer" },
              { value: "attendee", label: "Attendee (Worker)" },
            ]}
          />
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
