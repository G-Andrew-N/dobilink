"use client";

import { useEffect, useRef, useState } from "react";
import styles from "./dashboard-layout.module.css";

export default function ToastHost() {
  const [toasts, setToasts] = useState([]);
  const toastTimersRef = useRef({});

  const dismissToast = (toastId) => {
    const timer = toastTimersRef.current[toastId];
    if (timer) {
      window.clearTimeout(timer);
      delete toastTimersRef.current[toastId];
    }

    setToasts((current) => current.filter((toast) => toast.id !== toastId));
  };

  useEffect(() => {
    const handleToast = (event) => {
      const message = event?.detail?.message;
      if (!message) return;

      const type = event?.detail?.type || "success";
      const duration = Number(event?.detail?.duration || 3000);
      const id = `${Date.now()}-${Math.random().toString(36).slice(2)}`;

      setToasts((current) => [...current, { id, message, type }]);

      toastTimersRef.current[id] = window.setTimeout(() => {
        setToasts((current) => current.filter((toast) => toast.id !== id));
        delete toastTimersRef.current[id];
      }, duration);
    };

    window.addEventListener("app:toast", handleToast);

    return () => {
      window.removeEventListener("app:toast", handleToast);
      Object.values(toastTimersRef.current).forEach((timer) => {
        window.clearTimeout(timer);
      });
      toastTimersRef.current = {};
    };
  }, []);

  if (toasts.length === 0) return null;

  return (
    <div className={styles.toastViewport} aria-live="polite" aria-atomic="true">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={`${styles.toast} ${toast.type === "error" ? styles.toastError : styles.toastSuccess}`}
        >
          <p className={styles.toastMessage}>{toast.message}</p>
          <button
            type="button"
            className={styles.toastClose}
            onClick={() => dismissToast(toast.id)}
            aria-label="Dismiss notification"
          >
            x
          </button>
        </div>
      ))}
    </div>
  );
}