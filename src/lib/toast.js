export function showToast({ message, type = "success", duration = 3000 }) {
  if (!message || typeof window === "undefined") return;

  window.dispatchEvent(
    new CustomEvent("app:toast", {
      detail: { message, type, duration },
    })
  );
}
