"use client";

import { useState, useEffect, useRef } from "react";
import {
  Search,
  GraduationCap,
  Users,
  UserCheck,
  TrendingUp,
  BookOpen,
  MailQuestion,
  BrainCircuit,
  Settings,
  X,
  Bell,
  RefreshCw,
  Newspaper,
} from "lucide-react";
import { useAdminAccess } from "@/hooks/useAdminAccess";
import { useLeadNotifications } from "@/hooks/useLeadNotifications";
import { LEAD_FEED_BY_KEY } from "@/lib/leadFeeds";
import { useRouter } from "next/navigation";

function timeAgo(iso: string) {
  const s = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (s < 60) return "just now";
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  return d < 30 ? `${d}d ago` : new Date(iso).toLocaleDateString();
}

interface SearchItem {
  title: string;
  category: string;
  url: string;
  icon: any;
}

const STATIC_SEARCH_ITEMS: SearchItem[] = [
  {
    title: "Admissions Management",
    category: "Learners",
    url: "/admissions",
    icon: GraduationCap,
  },
  {
    title: "Alumni Management",
    category: "Registry",
    url: "/alumni",
    icon: Users,
  },
  {
    title: "Counsellor Management",
    category: "Network",
    url: "/counsellors",
    icon: UserCheck,
  },
  {
    title: "Course Leads Management",
    category: "Pipelines",
    url: "/course-leads",
    icon: TrendingUp,
  },
  {
    title: "Course Programs Catalog",
    category: "Academics",
    url: "/courses",
    icon: BookOpen,
  },
  {
    title: "Blogs",
    category: "Content",
    url: "/blogs",
    icon: Newspaper,
  },
  {
    title: "Staff & Roles",
    category: "Access",
    url: "/staff",
    icon: Users,
  },
  {
    title: "Leads & Enquiries",
    category: "Submissions",
    url: "/leads",
    icon: MailQuestion,
  },
  {
    title: "Personality Test Assessment",
    category: "Psychology",
    url: "/personality-test/questions",
    icon: BrainCircuit,
  },
  {
    title: "Personality Test Info",
    category: "Psychology",
    url: "/personality-test/personality-test-info",
    icon: BrainCircuit,
  },
  {
    title: "Personality Test Entries",
    category: "Psychology",
    url: "/personality-test/personality-entry",
    icon: Users,
  },
  {
    title: "Personality Tab Results",
    category: "Psychology",
    url: "/personality-test/tab-result",
    icon: BrainCircuit,
  },
  {
    title: "Platform Settings & Brand",
    category: "Settings",
    url: "/settings",
    icon: Settings,
  },
];

interface AdminHeaderProps {
  onRefresh?: () => void;
  userName?: string;
}

export function AdminHeader({ onRefresh, userName = "Superadmin" }: AdminHeaderProps) {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState("");
  const [results, setResults] = useState<SearchItem[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);
  const { access, canOpen } = useAdminAccess();
  const { total, counts, recent, markAllSeen, refresh } = useLeadNotifications();
  const [bellOpen, setBellOpen] = useState(false);
  const bellRef = useRef<HTMLDivElement>(null);

  const userInitials = (userName || "Admin")
    .split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  useEffect(() => {
    if (!searchQuery.trim()) {
      setResults([]);
      return;
    }

    const query = searchQuery.toLowerCase();
    const filtered = STATIC_SEARCH_ITEMS.filter(
      (item) =>
        canOpen(item.url) &&
        (item.title.toLowerCase().includes(query) || item.category.toLowerCase().includes(query))
    );
    setResults(filtered);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchQuery, access]);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
      if (bellRef.current && !bellRef.current.contains(event.target as Node)) {
        setBellOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <section className="flex flex-col gap-6">
      <header className="flex justify-between items-center w-full">
        <h1 className="text-[28px] font-bold tracking-tight text-[#0B0F29] flex items-center gap-2">
          Welcome back <span className="text-[#09A64A]">{userName}</span>
          <span className="text-2xl animate-bounce origin-bottom-right delay-700">👋</span>
        </h1>

        <div className="flex items-center gap-3">
          {onRefresh && (
            <button
              onClick={onRefresh}
              title="Refresh Data"
              className="p-2.5 rounded-full bg-white border border-gray-100 text-gray-600 hover:text-gray-900 hover:bg-gray-50 shadow-sm transition-all cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          )}

          <div className="relative" ref={bellRef}>
            <button
              type="button"
              title="New leads"
              onClick={() => {
                if (!bellOpen) refresh();
                setBellOpen((o) => !o);
              }}
              className="p-2.5 rounded-full bg-white border border-gray-100 text-gray-600 hover:bg-gray-50 shadow-sm cursor-pointer"
            >
              <Bell className="w-4 h-4" />
            </button>
            {total > 0 && (
              <span className="absolute -top-1 -right-1 bg-rose-500 text-white font-bold text-[9px] px-1.5 py-0.2 rounded-full border border-white pointer-events-none">
                {total > 99 ? "99+" : total}
              </span>
            )}

            {bellOpen && (
              <div className="absolute right-0 mt-2 w-[360px] bg-white rounded-3xl shadow-xl ring-1 ring-black/5 overflow-hidden z-50">
                <div className="flex items-center justify-between px-5 py-3.5 border-b border-gray-100">
                  <div>
                    <p className="text-sm font-bold text-[#0B0F29]">New leads</p>
                    <p className="text-[11px] text-gray-400 font-medium">
                      {total ? `${total} you haven't seen yet` : "You're all caught up"}
                    </p>
                  </div>
                  {total > 0 && (
                    <button
                      type="button"
                      onClick={markAllSeen}
                      className="text-[11px] font-bold text-[#09A64A] hover:underline cursor-pointer"
                    >
                      Mark all as seen
                    </button>
                  )}
                </div>

                <div className="max-h-[360px] overflow-y-auto py-1">
                  {recent.length === 0 ? (
                    <div className="px-5 py-8 text-center text-xs text-gray-400 font-medium">
                      New leads from the website will show up here.
                    </div>
                  ) : (
                    recent.map((n) => (
                      <button
                        key={`${n.feed}-${n.id}`}
                        type="button"
                        onClick={() => {
                          setBellOpen(false);
                          router.push(n.href);
                        }}
                        className="w-full text-left px-5 py-2.5 hover:bg-gray-50 flex items-start gap-3 cursor-pointer"
                      >
                        <span className="mt-1.5 h-2 w-2 rounded-full bg-[#09A64A] shrink-0" />
                        <span className="min-w-0 flex-1">
                          <span className="block text-[13px] font-bold text-[#0B0F29] truncate">
                            {n.name}
                          </span>
                          <span className="block text-[11px] text-gray-500 font-medium truncate">
                            {n.feedLabel}
                            {n.detail ? ` · ${n.detail}` : ""}
                          </span>
                        </span>
                        <span className="text-[10px] text-gray-400 font-semibold whitespace-nowrap mt-0.5">
                          {timeAgo(n.createdAt)}
                        </span>
                      </button>
                    ))
                  )}
                </div>

                {total > recent.length && (
                  <div className="border-t border-gray-100 px-5 py-3 flex flex-wrap gap-1.5">
                    {Object.entries(counts).map(([feed, count]) => {
                      const info = LEAD_FEED_BY_KEY.get(feed);
                      if (!info) return null;
                      return (
                        <button
                          key={feed}
                          type="button"
                          onClick={() => {
                            setBellOpen(false);
                            router.push(info.href);
                          }}
                          className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-emerald-50 text-[#09A64A] hover:bg-emerald-100 cursor-pointer"
                        >
                          {info.label} · {count}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="h-10 w-10 rounded-full border-2 border-white shadow-sm overflow-hidden bg-emerald-100 flex items-center justify-center font-bold text-emerald-800 text-sm">
            {userInitials}
          </div>
        </div>
      </header>

      {/* Pill Search Bar matching Jaideva CMS */}
      <div className="flex justify-between items-center relative">
        <div className="relative group w-[360px]" ref={searchRef}>
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 group-focus-within:text-[#09A64A] transition-colors" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setIsOpen(true);
            }}
            onFocus={() => setIsOpen(true)}
            placeholder="Search CMS modules & settings..."
            className="pl-10 pr-10 py-3.5 bg-white border-0 ring-1 ring-gray-100 w-full rounded-full text-sm font-medium focus:ring-2 focus:ring-[#09A64A] focus:outline-none shadow-sm transition-all"
          />
          {searchQuery && (
            <button
              onClick={() => {
                setSearchQuery("");
                setIsOpen(false);
              }}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}

          {/* Results Dropdown */}
          {isOpen && searchQuery && (
            <div className="absolute left-0 right-0 mt-2 bg-white rounded-3xl shadow-xl ring-1 ring-black/5 overflow-hidden z-50 py-2 max-h-[320px] overflow-y-auto">
              {results.length === 0 ? (
                <div className="px-5 py-4 text-xs font-semibold text-gray-400 text-center italic">
                  No matching CMS modules found
                </div>
              ) : (
                <div className="flex flex-col">
                  {results.map((item, idx) => (
                    <button
                      key={idx}
                      onClick={() => {
                        router.push(item.url);
                        setIsOpen(false);
                      }}
                      className="flex items-center gap-3 px-5 py-3 text-left hover:bg-gray-50 transition-colors w-full cursor-pointer"
                    >
                      <div className="p-2 rounded-xl bg-emerald-50 text-[#09A64A]">
                        <item.icon className="w-4 h-4" />
                      </div>
                      <div className="flex flex-col">
                        <span className="text-[13px] font-bold text-gray-800">{item.title}</span>
                        <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">
                          {item.category}
                        </span>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

export default AdminHeader;
