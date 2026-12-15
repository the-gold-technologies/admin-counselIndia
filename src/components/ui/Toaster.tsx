"use client";

import { useEffect } from "react";
import hotToast, { Toaster as HotToaster } from "react-hot-toast";
import { Info } from "lucide-react";

/**
 * Toast messages for the whole admin panel (react-hot-toast).
 *
 *   import { toast } from "@/components/ui/Toaster";
 *   toast.success("Saved");  toast.error("Could not save");  toast.info("Nothing to export");
 *
 * <Toaster /> (mounted once in AdminShell) also shows a toast for EVERY save / update / delete
 * request to this admin's /api/... automatically, using the API's `message` (success) or
 * `error` (failure). So pages get toasts without extra code. A request that shows its own toast
 * can opt out with the header  "x-no-toast": "1".
 */

// The same message is shown once: a failed request is often reported twice (by the API
// watcher below and by the page itself). Reusing the id updates the toast in place.
const idFor = (type: string, message: string) => `${type}:${message}`;

export const toast = {
  success: (message: string) => {
    if (message) hotToast.success(message, { id: idFor("success", message) });
  },
  error: (message: string) => {
    if (message) hotToast.error(message, { id: idFor("error", message) });
  },
  info: (message: string) => {
    if (message)
      hotToast(message, {
        id: idFor("info", message),
        icon: <Info className="w-[18px] h-[18px] text-sky-600 shrink-0" />,
      });
  },
};

// ---------------------------------------------------------------------------
// Automatic toasts for API changes
// ---------------------------------------------------------------------------

const WRITE_METHODS = ["POST", "PUT", "PATCH", "DELETE"];
// Login / logout have their own screens; nothing to toast.
const SKIP_PATHS = [/^\/api\/auth\/(login|logout)/];

function defaultMessage(method: string, path: string): string {
  if (path.startsWith("/api/upload")) return method === "DELETE" ? "File removed" : "File uploaded";
  if (method === "DELETE") return "Deleted successfully";
  if (method === "POST") return "Saved successfully";
  return "Updated successfully";
}

let installed = false;

function installApiToasts() {
  if (installed || typeof window === "undefined") return;
  installed = true;
  const originalFetch = window.fetch.bind(window);

  window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
    const req = input instanceof Request ? input : null;
    const method = (init?.method || req?.method || "GET").toUpperCase();
    let url: URL | null = null;
    try {
      url = new URL(req ? req.url : String(input), window.location.origin);
    } catch {
      url = null;
    }
    const headers = new Headers(init?.headers || req?.headers);
    const watch =
      url !== null &&
      url.origin === window.location.origin &&
      url.pathname.startsWith("/api/") &&
      WRITE_METHODS.includes(method) &&
      !SKIP_PATHS.some((re) => re.test(url!.pathname)) &&
      headers.get("x-no-toast") !== "1";

    if (!watch) return originalFetch(input, init);

    let res: Response;
    try {
      res = await originalFetch(input, init);
    } catch (err) {
      toast.error("Network error. Please check your connection and try again.");
      throw err;
    }

    // Read a copy so the page can still read the original body.
    res
      .clone()
      .json()
      .catch(() => ({}))
      .then((json: any) => {
        if (res.ok && json?.success !== false) {
          toast.success(json?.message || defaultMessage(method, url!.pathname));
        } else {
          toast.error(
            json?.error ||
              json?.message ||
              (res.status === 401
                ? "Your session has expired. Please log in again."
                : res.status === 403
                  ? "You do not have permission to do this."
                  : "Something went wrong. Please try again.")
          );
        }
      });

    return res;
  };
}

// ---------------------------------------------------------------------------

export function Toaster() {
  useEffect(() => {
    installApiToasts();
  }, []);

  return (
    <HotToaster
      position="top-right"
      gutter={10}
      containerStyle={{ top: 20, right: 20 }}
      toastOptions={{
        duration: 4000,
        style: {
          background: "#ffffff",
          color: "#1f2937",
          fontSize: "13px",
          fontWeight: 600,
          lineHeight: 1.5,
          padding: "12px 16px",
          borderRadius: "14px",
          border: "1px solid #e5e7eb",
          boxShadow: "0 12px 32px -8px rgba(15, 23, 42, 0.22)",
          maxWidth: "380px",
        },
        success: {
          iconTheme: { primary: "#09A64A", secondary: "#ffffff" },
          style: { borderLeft: "4px solid #09A64A" },
        },
        error: {
          duration: 6000,
          iconTheme: { primary: "#e11d48", secondary: "#ffffff" },
          style: { borderLeft: "4px solid #e11d48" },
        },
        blank: { style: { borderLeft: "4px solid #0284c7" } },
      }}
    />
  );
}
