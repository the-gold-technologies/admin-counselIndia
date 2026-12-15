"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import {
  CalendarDays,
  Search,
  Plus,
  Edit2,
  Trash2,
  Loader2,
  AlertCircle,
  ExternalLink,
  Eye,
  EyeOff,
  Home,
  MapPin,
  Clock,
  Users,
} from "lucide-react";
import Link from "next/link";
import { CustomSelect } from "@/components/ui/CustomSelect";

import { toast } from "@/components/ui/Toaster";
interface Speaker {
  name: string;
  designation: string;
  image: string;
}

interface Faq {
  question: string;
  answer: string;
}

export interface EventItem {
  id: string;
  slug: string;
  name: string;
  thumbnail: string;
  banner?: string | null;
  date: string;
  time?: string | null;
  type: string;
  address?: string | null;
  price: number;
  seats?: string | null;
  paymentLink?: string | null;
  about: string[];
  perks: string[];
  areasFocused: string[];
  keyBenefits: string[];
  speakers: Speaker[];
  faqs: Faq[];
  showOnHome: boolean;
  homeOrder: number;
  order: number;
  isActive: boolean;
}

const WEBSITE_URL = (process.env.NEXT_PUBLIC_WEBSITE_URL || "").replace(/\/+$/, "");

/** Images of the existing events live on the website (/events/...), uploads are full URLs. */
function assetUrl(value?: string | null): string {
  if (!value) return "";
  return value.startsWith("/") && !value.startsWith("//") ? `${WEBSITE_URL}${value}` : value;
}

export default function EventsPage() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");

  const [deleteTarget, setDeleteTarget] = useState<EventItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const fetchEvents = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const res = await fetch("/api/events");
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || "Failed to load events");
      setEvents(json.data);
    } catch (err: any) {
      setLoadError(err?.message || "Failed to load events");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchEvents();
  }, [fetchEvents]);

  const counts = useMemo(
    () => ({
      all: events.length,
      active: events.filter((e) => e.isActive).length,
      inactive: events.filter((e) => !e.isActive).length,
      home: events.filter((e) => e.showOnHome && e.isActive).length,
    }),
    [events]
  );

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    return events.filter((e) => {
      const matchFilter =
        filter === "all" ||
        (filter === "active" && e.isActive) ||
        (filter === "inactive" && !e.isActive) ||
        (filter === "home" && e.showOnHome && e.isActive);
      const matchSearch =
        !q ||
        e.name.toLowerCase().includes(q) ||
        e.date.toLowerCase().includes(q) ||
        (e.address || "").toLowerCase().includes(q) ||
        e.slug.includes(q);
      return matchFilter && matchSearch;
    });
  }, [events, search, filter]);

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/events/${deleteTarget.id}`, { method: "DELETE" });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.success) throw new Error(json.error || "Failed to delete event");
      setDeleteTarget(null);
      fetchEvents();
    } catch (err: any) {
      toast.error(err?.message || "Failed to delete event");
    } finally {
      setDeleting(false);
    }
  };

  const patch = async (item: EventItem, data: Partial<EventItem>) => {
    try {
      const res = await fetch(`/api/events/${item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.success) throw new Error(json.error || "Failed to update event");
      fetchEvents();
    } catch (err: any) {
      toast.error(err?.message || "Failed to update event");
    }
  };

  const statCard = (
    key: string,
    label: string,
    value: number,
    Icon: React.ComponentType<{ className?: string }>,
    active: string
  ) => (
    <button
      onClick={() => setFilter(key)}
      className={`p-4 rounded-xl text-left border transition-all cursor-pointer ${
        filter === key ? active : "bg-white border-gray-200 hover:border-gray-300"
      }`}
    >
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-gray-500 uppercase tracking-wider">{label}</span>
        <Icon className={`w-4 h-4 ${filter === key ? "text-[#09A64A]" : "text-gray-400"}`} />
      </div>
      <div className="text-2xl font-bold text-gray-900 mt-2">{value}</div>
    </button>
  );

  return (
    <div className="space-y-7 pb-12 w-full">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-[#09A64A]">
            Website Content
          </span>
          <h1 className="text-2xl font-black text-gray-900 tracking-tight">Events</h1>
          <p className="text-xs text-gray-500 mt-0.5">
            Events on the website&apos;s /event page. Each one gets its own page at
            /events/&lt;slug&gt;; the ones marked &quot;Home&quot; also show in the home page
            slider.
          </p>
        </div>
        <Link
          href="/events/new"
          className={`px-5 py-2.5 rounded-xl bg-[#09A64A] hover:bg-[#089341] text-white font-bold text-xs shadow-md shadow-[#09A64A]/20 transition-all cursor-pointer flex items-center gap-2`}
        >
          <Plus className="w-4 h-4" />
          <span>Add Event</span>
        </Link>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {statCard(
          "all",
          "Total Events",
          counts.all,
          CalendarDays,
          "bg-[#09A64A]/5 border-[#09A64A] ring-1 ring-[#09A64A]"
        )}
        {statCard(
          "active",
          "Live on Website",
          counts.active,
          Eye,
          "bg-emerald-50/70 border-emerald-500 ring-1 ring-emerald-500"
        )}
        {statCard(
          "home",
          "On Home Slider",
          counts.home,
          Home,
          "bg-blue-50/70 border-blue-500 ring-1 ring-blue-500"
        )}
        {statCard(
          "inactive",
          "Hidden",
          counts.inactive,
          EyeOff,
          "bg-gray-100 border-gray-400 ring-1 ring-gray-400"
        )}
      </div>

      {/* Search */}
      <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
        <div className="flex flex-col sm:flex-row gap-3 flex-1">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search event by name, date or place..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#09A64A]/30 focus:border-[#09A64A]"
            />
          </div>
          <CustomSelect
            value={filter}
            onChange={(val) => setFilter(val)}
            className="w-full sm:w-44"
            ariaLabel="Filter events"
            options={[
              { value: "all", label: "All Events" },
              { value: "active", label: "Live Only" },
              { value: "home", label: "On Home Slider" },
              { value: "inactive", label: "Hidden Only" },
            ]}
          />
        </div>
        <div className="text-xs text-gray-500 shrink-0 self-end md:self-center">
          Showing <span className="font-semibold text-gray-700">{filtered.length}</span> event
          {filtered.length === 1 ? "" : "s"}
        </div>
      </div>

      {/* Grid */}
      {loading ? (
        <div className="bg-white rounded-xl border border-gray-200 p-12 text-center">
          <Loader2 className="w-8 h-8 text-[#09A64A] animate-spin mx-auto mb-3" />
          <p className="text-sm text-gray-500">Loading events...</p>
        </div>
      ) : loadError ? (
        <div className="bg-white rounded-xl border border-red-200 p-8 text-center">
          <AlertCircle className="w-8 h-8 text-red-500 mx-auto mb-2" />
          <p className="text-sm text-red-600">{loadError}</p>
          <button
            onClick={fetchEvents}
            className="mt-3 text-sm font-semibold text-[#09A64A] hover:underline cursor-pointer"
          >
            Try again
          </button>
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-xl border border-dashed border-gray-300 p-12 text-center">
          <CalendarDays className="w-12 h-12 text-gray-300 mx-auto mb-3" />
          <h3 className="text-base font-semibold text-gray-900">No events found</h3>
          <p className="text-sm text-gray-500 mt-1">
            {search ? "No event matches your search." : "No events added yet."}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {filtered.map((item) => (
            <div
              key={item.id}
              className={`bg-white rounded-xl border border-gray-200 overflow-hidden shadow-sm hover:shadow-md transition-all flex flex-col justify-between ${
                item.isActive ? "" : "bg-gray-50/60 opacity-75"
              }`}
            >
              <Link href={`/events/${item.id}`} className="block">
                <div className="relative aspect-[16/10] bg-gray-100 overflow-hidden">
                  <img
                    src={assetUrl(item.thumbnail)}
                    alt={item.name}
                    loading="lazy"
                    className="w-full h-full object-cover"
                  />
                  <span className="absolute top-2 left-2 bg-[#09A64A] text-white text-[10px] font-semibold px-2 py-0.5 rounded shadow">
                    {item.type}
                  </span>
                  {item.showOnHome && (
                    <span className="absolute bottom-2 left-2 bg-blue-600 text-white text-[10px] font-semibold px-2 py-0.5 rounded shadow inline-flex items-center gap-1">
                      <Home className="w-3 h-3" /> Home #{item.homeOrder}
                    </span>
                  )}
                  {!item.isActive && (
                    <span className="absolute top-2 right-2 bg-gray-800/80 text-white text-[10px] font-semibold px-2 py-0.5 rounded">
                      Hidden
                    </span>
                  )}
                </div>
                <div className="p-4 space-y-1.5">
                  <div className="text-xs text-gray-400">Order #{item.order}</div>
                  <h3 className="font-semibold text-gray-900 text-sm line-clamp-2 leading-snug">
                    {item.name}
                  </h3>
                  <div className="text-[11px] text-gray-500 flex items-center gap-1">
                    <Clock className="w-3 h-3 shrink-0" />
                    <span className="truncate">
                      {item.date}
                      {item.time ? ` · ${item.time}` : ""}
                    </span>
                  </div>
                  {item.address && (
                    <div className="text-[11px] text-gray-500 flex items-center gap-1">
                      <MapPin className="w-3 h-3 shrink-0" />
                      <span className="truncate">{item.address}</span>
                    </div>
                  )}
                  <div className="text-[11px] text-gray-500 flex items-center gap-1">
                    <Users className="w-3 h-3 shrink-0" />
                    {item.speakers?.length || 0} speaker{item.speakers?.length === 1 ? "" : "s"} ·{" "}
                    {item.price ? `₹${item.price}` : "Free"}
                  </div>
                </div>
              </Link>

              <div className="px-4 py-3 bg-gray-50/70 border-t border-gray-100 flex items-center justify-between text-xs">
                <button
                  type="button"
                  onClick={() => patch(item, { isActive: !item.isActive })}
                  className={`inline-flex items-center gap-1 font-medium transition-colors cursor-pointer ${
                    item.isActive
                      ? "text-gray-500 hover:text-gray-700"
                      : "text-amber-600 hover:text-amber-700"
                  }`}
                >
                  {item.isActive ? (
                    <>
                      <Eye className="w-3.5 h-3.5" /> Visible
                    </>
                  ) : (
                    <>
                      <EyeOff className="w-3.5 h-3.5" /> Hidden
                    </>
                  )}
                </button>
                <div className="flex items-center gap-1">
                  {WEBSITE_URL && (
                    <a
                      href={`${WEBSITE_URL}/events/${item.slug}`}
                      target="_blank"
                      rel="noreferrer"
                      title="Open on website"
                      className="p-1.5 text-gray-500 hover:text-[#09A64A] hover:bg-emerald-50 rounded-lg transition-colors"
                    >
                      <ExternalLink className="w-4 h-4" />
                    </a>
                  )}
                  <Link
                    href={`/events/${item.id}`}
                    title="Edit"
                    className="p-1.5 text-gray-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                  >
                    <Edit2 className="w-4 h-4" />
                  </Link>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(item)}
                    title="Delete"
                    className="p-1.5 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Delete confirm */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-xl border border-gray-100">
            <div className="w-10 h-10 rounded-full bg-red-100 text-red-600 flex items-center justify-center mb-3">
              <Trash2 className="w-5 h-5" />
            </div>
            <h3 className="text-base font-bold text-gray-900">Delete Event?</h3>
            <p className="text-xs text-gray-500 mt-1">
              <strong className="text-gray-800">{deleteTarget.name}</strong> and its page /events/
              {deleteTarget.slug} will be removed from the website. To only take it off the website,
              use Hidden instead.
            </p>
            <div className="mt-5 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-3.5 py-1.5 border border-gray-200 text-gray-700 rounded-lg text-xs font-semibold hover:bg-gray-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleDelete}
                className="inline-flex items-center gap-1 px-3.5 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded-lg text-xs font-semibold disabled:opacity-50 cursor-pointer"
              >
                {deleting ? (
                  <>
                    <Loader2 className="w-3 h-3 animate-spin" /> Deleting...
                  </>
                ) : (
                  "Delete"
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
