"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import JobListItem from "@/components/JobListItem";
import { PageHeader } from "@/components/PageHeader";
import { supabase } from "@/lib/supabaseClient";
import styles from "@/styles/dashboard.module.css";

function formatDateTime(value) {
  if (!value) return "";
  return new Date(value).toLocaleString();
}

export default function AttendeeNotificationsPage() {
  const router = useRouter();
  const [notifications, setNotifications] = useState([]);

  const markAsOpened = async (notificationId) => {
    const now = new Date().toISOString();

    const { error } = await supabase
      .from("notifications")
      .update({ read_at: now })
      .eq("id", notificationId)
      .is("read_at", null);

    if (!error) {
      setNotifications((current) =>
        current.map((notification) =>
          notification.id === notificationId
            ? { ...notification, read_at: notification.read_at || now }
            : notification
        )
      );

      window.dispatchEvent(
        new CustomEvent("notifications:opened", {
          detail: { count: 1 },
        })
      );
    }
  };

  const handleNotificationOpen = async (notification, event) => {
    if (notification.link) {
      event.preventDefault();
    }

    if (!notification.read_at) {
      await markAsOpened(notification.id);
    }

    if (notification.link) {
      router.push(notification.link);
    }
  };

  useEffect(() => {
    async function load() {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session) return;

      const { data } = await supabase
        .from("notifications")
        .select("id, title, message, link, created_at, read_at")
        .eq("recipient_id", session.user.id)
        .eq("role", "attendee")
        .order("created_at", { ascending: false });

      setNotifications(data || []);
    }

    load();
  }, []);

  return (
    <>
      <PageHeader title="Notifications" />

      <div className={styles.list}>
        {notifications.map((notification) => (
          <JobListItem
            key={notification.id}
            title={notification.title}
            subtitle={notification.message}
            meta={formatDateTime(notification.created_at)}
            href={notification.link || undefined}
            onClick={(event) => handleNotificationOpen(notification, event)}
            itemClassName={
              notification.read_at ? styles.notificationItemOpened : styles.notificationItemNew
            }
            actions={
              <div className={styles.notificationMeta}>
                <span
                  className={
                    notification.read_at
                      ? styles.notificationRead
                      : styles.notificationUnread
                  }
                >
                  {notification.read_at ? "Opened" : "New"}
                </span>
                {notification.read_at && (
                  <span className={styles.notificationOpenedAt}>
                    Opened: {formatDateTime(notification.read_at)}
                  </span>
                )}
              </div>
            }
          />
        ))}
      </div>
    </>
  );
}
