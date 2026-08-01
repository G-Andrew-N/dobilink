"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useParams } from "next/navigation";
import { PageHeader } from "@/components/PageHeader";
import { createNotification } from "@/lib/notifications";
import { supabase } from "@/lib/supabaseClient";
import styles from "@/styles/dashboard.module.css";

export default function ChatPanel({ role = "attendee" }) {
  const params = useParams();
  const [sessionUser, setSessionUser] = useState(null);
  const [participantProfile, setParticipantProfile] = useState(null);
  const [conversationId, setConversationId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [sendError, setSendError] = useState("");
  const [chatLoadError, setChatLoadError] = useState("");
  const [draft, setDraft] = useState("");
  const messagesEndRef = useRef(null);
  const [isSending, setIsSending] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  const participantId = params?.participantId;
  const roleLabel = role === "employer" ? "Employer" : "Attendee";
  const pathPrefix = role === "employer" ? "/employer" : "/attendee";

  const participantName = useMemo(() => {
    if (participantProfile?.name) return participantProfile.name;
    if (participantProfile?.email) return participantProfile.email;
    return "Contact";
  }, [participantProfile]);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      if (!participantId) return;

      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session || cancelled) return;

      const currentUserId = session.user.id;
      setSessionUser({ id: currentUserId, email: session.user.email || "" });

      const [{ data: participantData }, { data: currentProfileData }] = await Promise.all([
        supabase.from("profiles").select("id, name, email, profile_picture_url").eq("id", participantId).maybeSingle(),
        supabase.from("profiles").select("id, name, email").eq("id", currentUserId).maybeSingle(),
      ]);

      if (!cancelled) {
        setParticipantProfile(participantData || null);
        setSessionUser((current) => ({
          ...(current || {}),
          id: currentUserId,
          email: session.user.email || current?.email || "",
          name: currentProfileData?.name || session.user.user_metadata?.name || session.user.email || current?.name || "You",
        }));
      }

      const { data: conversationRows } = await supabase
        .from("chat_conversations")
        .select("id, participant_a, participant_b")
        .or(`participant_a.eq.${currentUserId},participant_b.eq.${currentUserId}`);

      const conversation = (conversationRows || []).find((row) => {
        const participantA = row.participant_a;
        const participantB = row.participant_b;
        return (participantA === currentUserId && participantB === participantId) || (participantA === participantId && participantB === currentUserId);
      });

      let activeConversationId = conversation?.id || null;

      if (!activeConversationId) {
        const { data: insertedConversation, error: insertError } = await supabase
          .from("chat_conversations")
          .insert({
            participant_a: currentUserId,
            participant_b: participantId,
          })
          .select("id")
          .maybeSingle();

        if (insertError) {
          console.error("chat_conversations insert error:", insertError);
          if (!cancelled) {
            setChatLoadError("Could not start conversation. The chat tables may not exist in the database yet. Run the SQL migration and try again.");
            setIsLoading(false);
          }
          return;
        }
        activeConversationId = insertedConversation?.id || null;
      }

      if (!cancelled) {
        setConversationId(activeConversationId);
      }

      if (activeConversationId) {
        const { data: messageRows } = await supabase
          .from("chat_messages")
          .select("id, conversation_id, sender_id, recipient_id, body, created_at")
          .eq("conversation_id", activeConversationId)
          .order("created_at", { ascending: true });

        if (!cancelled) {
          setMessages(messageRows || []);
          setIsLoading(false);
        }

        // Mark all unread messages sent TO the current user as read
        const now = new Date().toISOString();
        const { data: unreadRows } = await supabase
          .from("chat_messages")
          .select("id")
          .eq("conversation_id", activeConversationId)
          .eq("recipient_id", currentUserId)
          .is("read_at", null);

        if (unreadRows && unreadRows.length > 0) {
          await supabase
            .from("chat_messages")
            .update({ read_at: now })
            .eq("conversation_id", activeConversationId)
            .eq("recipient_id", currentUserId)
            .is("read_at", null);

          if (!cancelled) {
            window.dispatchEvent(
              new CustomEvent("messages:read", { detail: { count: unreadRows.length } })
            );
          }
        }
      } else {
        if (!cancelled) {
          setMessages([]);
          setIsLoading(false);
        }
      }
    }

    load();

    return () => {
      cancelled = true;
    };
  }, [participantId, role]);

  // Poll for new messages every 3 seconds — simpler and more reliable than
  // a realtime WebSocket subscription which can break navigation in dev.
  useEffect(() => {
    if (!conversationId) return;

    const interval = setInterval(() => {
      refreshMessages(conversationId);
    }, 3000);

    return () => clearInterval(interval);
  }, [conversationId]);

  // Auto-scroll to latest message
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  async function refreshMessages(activeConversationId) {
    if (!activeConversationId) return;

    const { data: messageRows } = await supabase
      .from("chat_messages")
      .select("id, conversation_id, sender_id, recipient_id, body, created_at")
      .eq("conversation_id", activeConversationId)
      .order("created_at", { ascending: true });

    setMessages(messageRows || []);
  }

  async function handleSend(event) {
    event.preventDefault();
    if (!draft.trim() || !sessionUser?.id || !participantId || isSending) return;

    if (!conversationId) {
      setSendError("Cannot send message — conversation could not be created. Please refresh the page or check that the database migration has been applied.");
      return;
    }

    const trimmedMessage = draft.trim();
    const createdAt = new Date().toISOString();

    setIsSending(true);
    setDraft("");

    const optimisticId = `local-${Date.now()}`;
    const optimisticMessage = {
      id: optimisticId,
      conversation_id: conversationId,
      sender_id: sessionUser.id,
      recipient_id: participantId,
      body: trimmedMessage,
      created_at: createdAt,
      pending: true,
    };

    setMessages((current) => [...current, optimisticMessage]);
    setSendError("");

    const { error } = await supabase.from("chat_messages").insert({
      conversation_id: conversationId,
      sender_id: sessionUser.id,
      recipient_id: participantId,
      body: trimmedMessage,
      created_at: createdAt,
    });

    if (!error) {
      await refreshMessages(conversationId);

      // Build the notification explicitly using the recipient's perspective
      const recipientId = participantId;                                    // always the OTHER person
      const recipientRole = role === "attendee" ? "employer" : "attendee"; // always the OTHER role
      const recipientChatLink = `/${recipientRole}/chat/${sessionUser.id}`; // link opens THEIR chat with us

      // Safety guard: never notify yourself
      if (recipientId && recipientId !== sessionUser.id) {
        await createNotification({
          recipientId,
          actorId: sessionUser.id,
          role: recipientRole,
          type: "new_message",
          title: "New message",
          message: `${sessionUser.name || "A contact"} sent you a message.`,
          link: recipientChatLink,
          metadata: {
            conversation_id: conversationId,
            sender_id: sessionUser.id,
          },
        });
      }
    } else {
      // Remove the failed optimistic bubble and surface an error
      setMessages((current) => current.filter((m) => m.id !== optimisticId));
      setSendError("Message failed to send. Please try again.");
    }

    setIsSending(false);
  }

  return (
    <>
      <PageHeader title={`Chat with ${participantName}`} />

      <section className={styles.chatShell}>
        <div className={styles.chatCard}>
          <div className={styles.chatHeader}>
            <div>
              <p className={styles.chatEyebrow}>{roleLabel}</p>
              <h2 className={styles.chatTitle}>{participantName}</h2>
            </div>
            <p className={styles.chatHint}>Messages sent here will also appear as notifications for the other person.</p>
          </div>

          {chatLoadError ? (
            <p className={styles.chatSendError} style={{ padding: "12px 0" }}>{chatLoadError}</p>
          ) : isLoading ? (
            <p className={styles.chatEmpty}>Loading conversation...</p>
          ) : messages.length === 0 ? (
            <p className={styles.chatEmpty}>Start the conversation by sending a short message.</p>
          ) : (
            <div className={styles.chatMessages}>
              {messages.map((message) => {
                const isMine = message.sender_id === sessionUser?.id;
                return (
                  <div
                    key={message.id}
                    className={isMine ? styles.chatMessageMine : styles.chatMessageOther}
                    style={message.pending ? { opacity: 0.55 } : undefined}
                  >
                    <p>{message.body}</p>
                    <span>
                      {message.pending ? "Sending…" : new Date(message.created_at).toLocaleString()}
                    </span>
                  </div>
                );
              })}
              <div ref={messagesEndRef} />
            </div>
          )}

          <form className={styles.chatComposer} onSubmit={handleSend}>
            <textarea
              className={styles.chatInput}
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              placeholder="Write a message..."
              rows={4}
            />
            {sendError && (
              <p className={styles.chatSendError}>{sendError}</p>
            )}
            <button className={styles.chatSendButton} type="submit" disabled={isSending || !draft.trim()}>
              {isSending ? "Sending…" : "Send"}
            </button>
          </form>
        </div>
      </section>
    </>
  );
}
