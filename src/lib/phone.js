const KENYAN_PHONE_REGEX = /^(?:\+254|254|0)(7\d{8}|1\d{8})$/;

export function isValidKenyanPhone(value) {
  const phone = String(value || "").replace(/\s+/g, "").trim();
  return KENYAN_PHONE_REGEX.test(phone);
}

export function normalizeKenyanPhone(value) {
  const phone = String(value || "").replace(/\s+/g, "").trim();

  if (!isValidKenyanPhone(phone)) return null;
  if (phone.startsWith("+254")) return phone;
  if (phone.startsWith("254")) return `+${phone}`;
  return `+254${phone.slice(1)}`;
}
