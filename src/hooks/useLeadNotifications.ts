"use client";

import {
  createContext,
  createElement,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { usePathname } from "next/navigation";
import { feedForPath } from "@/lib/leadFeeds";

export interface LeadNotification {
  id: string;
  name: string;
  detail: string | null;
  feed: string;
  feedLabel: string;
  href: string;
  createdAt: string;
}

interface LeadNotificationsState {
  counts: Record<string, number>;
  total: number;
  recent: LeadNotification[];
  refresh: () => void;
  markSeen: (feed: string) => void;
  markAllSeen: () => void;
}

const POLL_MS = 45_000;

const empty: LeadNotificationsState = {
  counts: {},
  total: 0,
  recent: [],
  refresh: () => {},
  markSeen: () => {},
  markAllSeen: () => {},
};

const NotificationsContext = createContext<LeadNotificationsState>(empty);

/**
 * Polls /api/notifications for unseen leads (header bell + sidebar badges) and marks a lead
 * list as seen whenever its page is opened.
 */
export function LeadNotificationsProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [data, setData] = useState<{
    counts: Record<string, number>;
    total: number;
    recent: LeadNotification[];
  }>({ counts: {}, total: 0, recent: [] });
  // Only the newest request may update the counts, so an older poll that finishes after a
  // "mark as seen" can't bring a cleared badge back
  const latest = useRef(0);

  const refresh = useCallback(async () => {
    const id = ++latest.current;
    try {
      const res = await fetch("/api/notifications", { cache: "no-store" });
      if (!res.ok || id !== latest.current) return;
      const json = await res.json();
      if (id !== latest.current) return;
      setData({ counts: json.counts || {}, total: json.total || 0, recent: json.recent || [] });
    } catch {
      // Network hiccup: keep the last counts, the next poll retries
    }
  }, []);

  const post = useCallback(
    async (body: object) => {
      latest.current++; // drop any poll already in flight
      try {
        await fetch("/api/notifications", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
      } catch {
        // ignore
      }
      refresh();
    },
    [refresh]
  );

  const markSeen = useCallback(
    (feed: string) => {
      // Clear the badge right away; the server confirms on the next refresh
      setData((d) => {
        const n = d.counts[feed] || 0;
        const counts = { ...d.counts };
        delete counts[feed];
        return {
          counts,
          total: Math.max(0, d.total - n),
          recent: d.recent.filter((r) => r.feed !== feed),
        };
      });
      post({ feed });
    },
    [post]
  );

  const markAllSeen = useCallback(() => {
    setData({ counts: {}, total: 0, recent: [] });
    post({ all: true });
  }, [post]);

  // Opening a lead list marks it as seen
  useEffect(() => {
    const feed = feedForPath(pathname);
    if (feed) markSeen(feed.key);
    else refresh();
  }, [pathname, markSeen, refresh]);

  // Poll while the tab is visible, and refresh as soon as the admin comes back to it
  useEffect(() => {
    const tick = () => {
      if (document.visibilityState === "visible") refresh();
    };
    const id = window.setInterval(tick, POLL_MS);
    document.addEventListener("visibilitychange", tick);
    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [refresh]);

  return createElement(
    NotificationsContext.Provider,
    { value: { ...data, refresh, markSeen, markAllSeen } },
    children
  );
}

export function useLeadNotifications() {
  return useContext(NotificationsContext);
}
