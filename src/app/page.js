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
          <Button href="/register" variant="outline" size="lg">
            Sign in
          </Button>
        </div>
      </div>
      <div className={styles.illustration}>
        <div className={styles.card}>
          <span className={styles.cardIcon}>👩‍🍼</span>
          <span>Nannies</span>
        </div>
        <div className={styles.card}>
          <span className={styles.cardIcon}>🧹</span>
          <span>Cleaners</span>
        </div>
        <div className={styles.card}>
          <span className={styles.cardIcon}>👨‍🍳</span>
          <span>Cooks</span>
        </div>
        <div className={styles.card}>
          <span className={styles.cardIcon}>🌿</span>
          <span>Groundsmen</span>
        </div>
      </div>
    </div>
  );
}
