import Logo from "@/components/Logo";
import Button from "@/components/Button";
import styles from "./landing.module.css";

export default function Home() {
  return (
    <div className={styles.page}>
      <div className={styles.hero}>
        <Logo size="lg" />
        <h1 className={styles.tagline}>
          Find trusted home workers near you
        </h1>
        <p className={styles.subtitle}>
          Connect with nannies, cleaners, cooks, and groundsmen — just like
          requesting a ride, but for your home.
        </p>
        <div className={styles.actions}>
          <Button href="/login" variant="primary" size="lg">
            Log in
          </Button>
          <Button href="/register" variant="primary" size="lg">
            Sign in
          </Button>
        </div>
      </div>
      <div className={styles.illustration}>
        <div className={styles.card}>
          <img
            src="/images/nanny.jpg"
            alt="Nannies"
            className={styles.cardImage}
          />
          <span>Nannies</span>
        </div>
        <div className={styles.card}>
          <img
            src="/images/cleaner.jpg"
            alt="Cleaners"
            className={styles.cardImage}
          />
          <span>Cleaners</span>
        </div>
        <div className={styles.card}>
          <img
            src="/images/chef.jpg"
            alt="Cooks"
            className={styles.cardImage}
          />
          <span>Cooks</span>
        </div>
        <div className={styles.card}>
          <img
            src="/images/groundsman.jpg"
            alt="Groundsmen"
            className={styles.cardImage}
          />
          <span>Groundsmen</span>
        </div>
      </div>
    </div>
  );
}
