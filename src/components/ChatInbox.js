"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { PageHeader } from "@/components/PageHeader";
import { supabase } from "@/lib/supabaseClient";
import styles from "@/styles/dashboard.module.css";

export default function ChatInbox({ role = "attendee" }) {
  const [conversations, setConversations] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const chatHref = role === "employer" ? "/employer/chat" : "/attendee/chat";

  useEffect(() => {
    let cancelled = false;

    async function load() {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session || cancelled) return;

      const userId = session.user.id;

      // Load all conversations the current user is part of
      const { data: convRows } = await supabase
        .from("chat_conversations")
        .select("id, participant_a, participant_b, created_at")
        .or(`participant_a.eq.${userId},participant_b.eq.${userId}`)
        .order("created_at", { ascending: false });

      if (!convRows || convRows.length === 0) {
        if (!cancelled) {
          setConversations([]);
          setIsLoading(false);
        }
        return;
      }

      // Collect the other participant IDs
      const otherIds = convRows.map((c) =>
        c.participant_a === userId ? c.participant_b : c.participant_a
      );

      // Fetch profiles for all other participants in one query
      const { data: profiles } = await supabase
        .from("profiles")
        .select("id, name, profile_picture_url")
        .in("id", otherIds);

      const profileMap = Object.fromEntries(
        (profiles || []).map((p) => [p.id, p])
      );

      // For each conversation fetch the last message and unread count
      const enriched = await Promise.all(
        convRows.map(async (conv) => {
          const otherId =
            conv.participant_a === userId ? conv.participant_b : conv.participant_a;

          const [{ data: lastMsgRows }, { count: unread }] = await Promise.all([
            supabase
              .from("chat_messages")
              .select("body, created_at, sender_id")
              .eq("conversation_id", conv.id)
              .order("created_at", { ascending: false })
              .limit(1),
            supabase
              .from("chat_messages")
              .select("id", { count: "exact", head: true })
              .eq("conversation_id", conv.id)
              .eq("recipient_id", userId)
              .is("read_at", null),
          ]);

          const lastMessage = lastMsgRows?.[0] || null;
          const contact = profileMap[otherId] || { id: otherId, name: "Unknown" };

          return {
            id: conv.id,
            otherId,
            contactName: contact.name || "Unknown",
            contactPicture: contact.profile_picture_url || "",
            lastBody: lastMessage?.body || "No messages yet",
            lastAt: lastMessage?.created_at || conv.created_at,
            unread: unread || 0,
          };
        })
      );

      // Sort by most recent message
      enriched.sort((a, b) => new Date(b.lastAt) - new Date(a.lastAt));

      if (!cancelled) {
        setConversations(enriched);
        setIsLoading(false);
      }
    }

    load();
    return () => { cancelled = true; };
  }, [role]);

  return (
    <>
      <PageHeader title="💬 Messages" />

      {isLoading ? (
        <p className={styles.searchEmpty}>Loading conversations...</p>
      ) : conversations.length === 0 ? (
        <p className={styles.searchEmpty}>No conversations yet. Start one by contacting someone after a job is approved.</p>
      ) : (
        <div className={styles.inboxList}>
          {conversations.map((conv) => (
            <Link
              key={conv.id}
              href={`${chatHref}/${conv.otherId}`}
              className={`${styles.inboxItem} ${conv.unread > 0 ? styles.inboxItemUnread : ""}`}
            >
              <div className={styles.inboxAvatar}>
                {conv.contactPicture ? (
                  <div
                    style={{
                      width: "100%",
                      height: "100%",
                      borderRadius: "50%",
                      backgroundImage: `url(${conv.contactPicture})`,
                      backgroundSize: "cover",
                      backgroundPosition: "center",
                    }}
                  />
                ) : (
                  <span>{(conv.contactName || "?").charAt(0).toUpperCase()}</span>
                )}
              </div>

              <div className={styles.inboxContent}>
                <div className={styles.inboxHeader}>
                  <span className={styles.inboxName}>{conv.contactName}</span>
                  <span className={styles.inboxTime}>
                    {new Date(conv.lastAt).toLocaleDateString()}
                  </span>
                </div>
                <p className={styles.inboxPreview}>{conv.lastBody}</p>
              </div>

              {conv.unread > 0 && (
                <span className={styles.inboxUnreadBadge}>
                  {conv.unread > 99 ? "99+" : conv.unread}
                </span>
              )}
            </Link>
          ))}
        </div>
      )}
    </>
  );
}
