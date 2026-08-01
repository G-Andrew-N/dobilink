import Logo from "@/components/Logo";
import Button from "@/components/Button";
import styles from "./landing.module.css";

export default function Home() {
  const workerTypes = [
    { image: "/images/nanny.jpg", label: "Nannies", alt: "Nannies" },
    { image: "/images/cleaner.jpg", label: "Cleaners", alt: "Cleaners" },
    { image: "/images/chef.jpg", label: "Cooks", alt: "Cooks" },
    { image: "/images/groundsman.jpg", label: "Groundsmen", alt: "Groundsmen" },
  ];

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
        <p className={styles.illustrationTitle}>Popular Worker Types</p>
        <div className={styles.workerGrid}>
          {workerTypes.map((worker) => (
            <article key={worker.label} className={styles.workerItem}>
              <img src={worker.image} alt={worker.alt} className={styles.cardImage} />
              <div className={styles.cardOverlay}>
                <span className={styles.workerLabel}>{worker.label}</span>
              </div>
            </article>
          ))}
        </div>
      </div>
    </div>
  );
}
