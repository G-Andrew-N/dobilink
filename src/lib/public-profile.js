export async function fetchPublicProfile(id) {
  if (!id || typeof fetch === "undefined") return null;

  const response = await fetch(`/api/profiles/${encodeURIComponent(id)}`, {
    cache: "no-store",
  });

  if (!response.ok) {
    return null;
  }

  const data = await response.json();
  return data?.profile || null;
}