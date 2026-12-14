"use client";

import { useEffect, useState } from "react";
import { eventPagesFrom, type WebsitePage } from "@/lib/websitePages";

/** The website's event pages (/events/<slug>), loaded from Admin → Events, for Page SEO. */
export function useEventPages(): WebsitePage[] {
  const [pages, setPages] = useState<WebsitePage[]>([]);
  useEffect(() => {
    let cancelled = false;
    fetch("/api/events")
      .then((r) => r.json())
      .then((json) => {
        if (!cancelled && json.success && Array.isArray(json.data))
          setPages(eventPagesFrom(json.data));
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);
  return pages;
}
