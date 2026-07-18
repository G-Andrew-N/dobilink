import { supabase } from "@/lib/supabaseClient";

export async function createNotification({
  recipientId,
  actorId,
  role,
  type,
  title,
  message,
  link,
  metadata = {},
}) {
  if (!recipientId || !actorId || !type || !title || !message) {
    return { error: new Error("Missing notification payload fields.") };
  }

  const { error } = await supabase.from("notifications").insert({
    recipient_id: recipientId,
    actor_id: actorId,
    role,
    type,
    title,
    message,
    link,
    metadata,
  });

  if (error) {
    console.error("Failed to create notification", error);
  }

  return { error };
}
