"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ArrowDown,
  Plus,
  Trash2,
  Loader2,
  Check,
  AlertCircle,
  ExternalLink,
  CalendarDays,
  Clock,
  MapPin,
  Monitor,
  Building2,
  IndianRupee,
  Users,
  Link2,
  Home,
  Eye,
  ImageIcon,
  Mic,
  HelpCircle,
  ListChecks,
  FileText,
} from "lucide-react";
import { ImageUploadField } from "@/components/ui/ImageUploadField";
import { formatEventDate, formatEventTime, parseEventDate, parseEventTime } from "@/lib/eventDates";
import { isManagedMediaUrl } from "@/lib/mediaUrl";

interface Speaker {
  name: string;
  designation: string;
  image: string;
}

interface Faq {
  question: string;
  answer: string;
}

interface EventForm {
  name: string;
  slug: string;
  type: "Online" | "Offline";
  address: string;
  dateStart: string;
  dateEnd: string;
  timeStart: string;
  timeEnd: string;
  dateText: string;
  timeText: string;
  price: string;
  isFree: boolean;
  seats: string;
  paymentLink: string;
  thumbnail: string;
  banner: string;
  about: string[];
  perks: string[];
  areasFocused: string[];
  keyBenefits: string[];
  speakers: Speaker[];
  faqs: Faq[];
  isActive: boolean;
  showOnHome: boolean;
  homeOrder: string;
  order: string;
}

const EMPTY: EventForm = {
  name: "",
  slug: "",
  type: "Online",
  address: "",
  dateStart: "",
  dateEnd: "",
  timeStart: "",
  timeEnd: "",
  dateText: "",
  timeText: "",
  price: "",
  isFree: true,
  seats: "",
  paymentLink: "",
  thumbnail: "",
  banner: "",
  about: [""],
  perks: [],
  areasFocused: [],
  keyBenefits: [],
  speakers: [],
  faqs: [],
  isActive: true,
  showOnHome: false,
  homeOrder: "",
  order: "",
};

const WEBSITE_URL = (process.env.NEXT_PUBLIC_WEBSITE_URL || "").replace(/\/+$/, "");

function assetUrl(value?: string | null): string {
  if (!value) return "";
  return value.startsWith("/") && !value.startsWith("//") ? `${WEBSITE_URL}${value}` : value;
}

function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 120);
}

const inputClass =
  "w-full px-3 py-2.5 text-sm border border-gray-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#09A64A]/30 focus:border-[#09A64A] disabled:bg-gray-50 disabled:text-gray-400";
const labelClass = "block text-xs font-semibold text-gray-700 mb-1.5";

function Card({
  title,
  icon: Icon,
  hint,
  children,
}: {
  title: string;
  icon: React.ComponentType<{ className?: string }>;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="bg-white rounded-2xl border border-gray-200 shadow-xs">
      <header className="px-5 py-4 border-b border-gray-100 flex items-start gap-3">
        <div className="w-8 h-8 rounded-lg bg-[#09A64A]/10 text-[#09A64A] flex items-center justify-center shrink-0">
          <Icon className="w-4 h-4" />
        </div>
        <div>
          <h2 className="text-sm font-bold text-gray-900">{title}</h2>
          {hint && <p className="text-[11px] text-gray-500 mt-0.5">{hint}</p>}
        </div>
      </header>
      <div className="p-5 space-y-4">{children}</div>
    </section>
  );
}

function Toggle({
  checked,
  onChange,
  label,
  hint,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  hint?: string;
}) {
  return (
    <label className="flex items-start justify-between gap-3 cursor-pointer">
      <span>
        <span className="block text-sm font-semibold text-gray-800">{label}</span>
        {hint && <span className="block text-[11px] text-gray-500">{hint}</span>}
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative w-10 h-6 rounded-full transition-colors shrink-0 cursor-pointer ${
          checked ? "bg-[#09A64A]" : "bg-gray-300"
        }`}
      >
        <span
          className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${
            checked ? "translate-x-4" : ""
          }`}
        />
      </button>
    </label>
  );
}

/** Small up / down / delete buttons for a row in a repeatable list. */
function RowActions({
  index,
  count,
  onMove,
  onRemove,
  horizontal,
}: {
  index: number;
  count: number;
  horizontal?: boolean;
  onMove: (from: number, to: number) => void;
  onRemove: (i: number) => void;
}) {
  const btn =
    "p-1.5 rounded-lg text-gray-400 hover:bg-gray-100 hover:text-gray-700 disabled:opacity-30 disabled:hover:bg-transparent cursor-pointer";
  return (
    <div className="flex items-center gap-0.5 shrink-0">
      <button
        type="button"
        title={horizontal ? "Move left" : "Move up"}
        disabled={index === 0}
        onClick={() => onMove(index, index - 1)}
        className={btn}
      >
        {horizontal ? <ArrowLeft className="w-3.5 h-3.5" /> : <ArrowUp className="w-3.5 h-3.5" />}
      </button>
      <button
        type="button"
        title={horizontal ? "Move right" : "Move down"}
        disabled={index === count - 1}
        onClick={() => onMove(index, index + 1)}
        className={btn}
      >
        {horizontal ? (
          <ArrowRight className="w-3.5 h-3.5" />
        ) : (
          <ArrowDown className="w-3.5 h-3.5" />
        )}
      </button>
      <button
        type="button"
        title="Remove"
        onClick={() => onRemove(index)}
        className="p-1.5 rounded-lg text-gray-400 hover:bg-red-50 hover:text-red-600 cursor-pointer"
      >
        <Trash2 className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}

/** Small round speaker photo: click to upload / replace (same upload as other admin images). */
function SpeakerPhoto({
  value,
  name,
  onChange,
}: {
  value: string;
  name: string;
  onChange: (url: string) => void;
}) {
  const inputRef = React.useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const upload = async (file: File) => {
    setError(null);
    if (!file.type.startsWith("image/")) return setError("Choose an image");
    setUploading(true);
    try {
      const body = new FormData();
      body.append("file", file);
      body.append("folder", "counselindia/events");
      if (isManagedMediaUrl(value)) body.append("oldUrl", value);
      const res = await fetch("/api/upload", { method: "POST", body });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.success || !json.url) throw new Error(json.error || "Upload failed");
      onChange(json.url);
    } catch {
      setError("Upload failed");
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  const initials = name
    .replace(/^(dr|mr|mrs|ms|prof)\.?\s+/i, "")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();

  return (
    <div className="flex flex-col items-center gap-1 shrink-0 w-[72px]">
      <input
        ref={inputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        className="hidden"
        onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])}
      />
      <button
        type="button"
        title={value ? "Change photo" : "Upload photo"}
        onClick={() => inputRef.current?.click()}
        className="relative w-16 h-16 rounded-full overflow-hidden bg-[#09A64A]/10 text-[#09A64A] border border-gray-200 flex items-center justify-center group cursor-pointer"
      >
        {value ? (
          <img
            src={assetUrl(value)}
            alt={name || "Speaker"}
            className="w-full h-full object-cover"
          />
        ) : (
          <span className="text-lg font-bold">{initials || <ImageIcon className="w-5 h-5" />}</span>
        )}
        <span className="absolute inset-0 bg-black/45 text-white text-[10px] font-bold flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
          {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : value ? "Change" : "Upload"}
        </span>
        {uploading && (
          <span className="absolute inset-0 bg-black/45 flex items-center justify-center">
            <Loader2 className="w-4 h-4 text-white animate-spin" />
          </span>
        )}
      </button>
      {value && !uploading && (
        <button
          type="button"
          onClick={() => onChange("")}
          className="text-[10px] text-gray-400 hover:text-red-600 cursor-pointer"
        >
          Remove
        </button>
      )}
      {error && (
        <span className="text-[10px] text-rose-500 text-center leading-tight">{error}</span>
      )}
    </div>
  );
}

function move<T>(list: T[], from: number, to: number): T[] {
  const next = [...list];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}

function AddButton({ onClick, children }: { onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg border-2 border-dashed border-gray-200 hover:border-[#09A64A] hover:text-[#09A64A] text-gray-500 text-xs font-bold transition-colors cursor-pointer"
    >
      <Plus className="w-3.5 h-3.5" /> {children}
    </button>
  );
}

/** A list of short texts (perks, benefits...): one input per item. */
function ListEditor({
  label,
  items,
  onChange,
  placeholder,
  addLabel,
  multiline,
}: {
  label?: string;
  items: string[];
  onChange: (items: string[]) => void;
  placeholder: string;
  addLabel: string;
  multiline?: boolean;
}) {
  return (
    <div>
      {label && (
        <div className="flex items-center justify-between mb-1.5">
          <span className="text-xs font-semibold text-gray-700">{label}</span>
          <span className="text-[11px] text-gray-400">
            {items.filter((i) => i.trim()).length} added
          </span>
        </div>
      )}
      <div className="space-y-2">
        {items.map((value, i) => (
          <div key={i} className="flex items-start gap-2">
            <span className="w-6 h-[38px] flex items-center justify-center text-[11px] font-bold text-gray-400 shrink-0">
              {i + 1}.
            </span>
            {multiline ? (
              <textarea
                rows={3}
                value={value}
                placeholder={placeholder}
                onChange={(e) => onChange(items.map((v, idx) => (idx === i ? e.target.value : v)))}
                className={`${inputClass} resize-y`}
              />
            ) : (
              <input
                type="text"
                value={value}
                placeholder={placeholder}
                onChange={(e) => onChange(items.map((v, idx) => (idx === i ? e.target.value : v)))}
                className={inputClass}
              />
            )}
            <RowActions
              index={i}
              count={items.length}
              onMove={(from, to) => onChange(move(items, from, to))}
              onRemove={(idx) => onChange(items.filter((_, k) => k !== idx))}
            />
          </div>
        ))}
        <AddButton onClick={() => onChange([...items, ""])}>{addLabel}</AddButton>
      </div>
    </div>
  );
}

const clean = (list: string[]) => list.map((s) => s.trim()).filter(Boolean);

export default function EventEditPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const id = params.id;
  const isNew = id === "new";

  const [form, setForm] = useState<EventForm>(EMPTY);
  const [savedSlug, setSavedSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(!isNew);
  const [customDate, setCustomDate] = useState(false);
  const [customTime, setCustomTime] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const set = <K extends keyof EventForm>(key: K, value: EventForm[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        if (isNew) {
          // Next free list position / home slider position
          const res = await fetch("/api/events");
          const json = await res.json().catch(() => ({}));
          const list: { order: number; homeOrder: number; showOnHome: boolean }[] = json.data || [];
          if (!cancelled)
            setForm({
              ...EMPTY,
              order: String(list.reduce((m, e) => Math.max(m, e.order), 0) + 1),
              homeOrder: String(
                list.reduce((m, e) => Math.max(m, e.showOnHome ? e.homeOrder : 0), 0) + 1
              ),
            });
          return;
        }
        const res = await fetch(`/api/events/${encodeURIComponent(id)}`);
        const json = await res.json().catch(() => ({}));
        if (!res.ok || !json.success) throw new Error(json.error || "Event not found.");
        const e = json.data;
        const d = parseEventDate(e.date);
        const t = parseEventTime(e.time || "");
        if (cancelled) return;
        setSavedSlug(e.slug);
        setCustomDate(!d.start);
        setCustomTime(!!e.time && !t.start);
        setForm({
          name: e.name,
          slug: e.slug,
          type: e.type === "Offline" ? "Offline" : "Online",
          address: e.address || "",
          dateStart: d.start,
          dateEnd: d.end,
          timeStart: t.start,
          timeEnd: t.end,
          dateText: e.date,
          timeText: e.time || "",
          price: e.price ? String(e.price) : "",
          isFree: !e.price,
          seats: /^\d+$/.test(e.seats || "") ? e.seats : (e.seats || "").replace(/\D/g, ""),
          paymentLink: e.paymentLink || "",
          thumbnail: e.thumbnail,
          banner: e.banner || "",
          about: e.about?.length ? e.about : [""],
          perks: e.perks || [],
          areasFocused: e.areasFocused || [],
          keyBenefits: e.keyBenefits || [],
          speakers: (e.speakers || []).map((s: Speaker) => ({ ...s })),
          faqs: (e.faqs || []).map((f: Faq) => ({ ...f })),
          isActive: e.isActive,
          showOnHome: e.showOnHome,
          homeOrder: e.homeOrder ? String(e.homeOrder) : "1",
          order: String(e.order),
        });
      } catch (err: any) {
        if (!cancelled) setLoadError(err?.message || "Could not load the event.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [id, isNew]);

  // Pickers write the text the website shows
  const setDates = (start: string, end: string) =>
    setForm((f) => ({
      ...f,
      dateStart: start,
      dateEnd: end,
      dateText: formatEventDate(start, end),
    }));
  const setTimes = (start: string, end: string) =>
    setForm((f) => ({
      ...f,
      timeStart: start,
      timeEnd: end,
      timeText: formatEventTime(start, end),
    }));

  const setName = (name: string) =>
    setForm((f) => ({ ...f, name, slug: slugTouched ? f.slug : slugify(name) }));

  const timeWarning = useMemo(
    () =>
      !customTime &&
      form.timeStart &&
      form.timeEnd &&
      form.timeEnd !== "00:00" &&
      form.timeEnd <= form.timeStart
        ? "End time is before the start time. Check AM / PM."
        : null,
    [customTime, form.timeStart, form.timeEnd]
  );

  const validate = (): string | null => {
    if (!form.name.trim()) return "Event name is required.";
    if (!form.dateText.trim()) return "Pick the event date.";
    if (!form.thumbnail.trim()) return "Upload the card image (shown on the events list).";
    if (!form.isFree && !(parseInt(form.price, 10) > 0))
      return "Enter the ticket price, or mark the event as free.";
    if (form.paymentLink.trim() && !/^https?:\/\/\S+$/i.test(form.paymentLink.trim()))
      return "Registration link must start with https://";
    if (form.speakers.some((s) => !s.name.trim() && (s.designation.trim() || s.image)))
      return "Every speaker needs a name.";
    if (form.faqs.some((f) => !f.question.trim() && f.answer.trim()))
      return "Every FAQ needs a question.";
    return null;
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const problem = validate();
    if (problem) {
      setError(problem);
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    setSaving(true);
    setError(null);
    const payload = {
      name: form.name.trim(),
      ...(form.slug.trim() ? { slug: form.slug.trim() } : {}),
      type: form.type,
      address: form.address.trim(),
      date: form.dateText.trim(),
      time: form.timeText.trim(),
      price: form.isFree ? 0 : parseInt(form.price, 10) || 0,
      seats: form.seats.trim(),
      paymentLink: form.paymentLink.trim(),
      thumbnail: form.thumbnail,
      banner: form.banner,
      about: clean(form.about),
      perks: clean(form.perks),
      areasFocused: clean(form.areasFocused),
      keyBenefits: clean(form.keyBenefits),
      speakers: form.speakers.filter((s) => s.name.trim()),
      faqs: form.faqs.filter((f) => f.question.trim()),
      isActive: form.isActive,
      showOnHome: form.showOnHome,
      homeOrder: form.showOnHome ? parseInt(form.homeOrder, 10) || 1 : 0,
      ...(form.order.trim() ? { order: parseInt(form.order, 10) || 1 } : {}),
    };
    try {
      const res = await fetch(isNew ? "/api/events" : `/api/events/${id}`, {
        method: isNew ? "POST" : "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.success) throw new Error(json.error || "Could not save the event.");
      router.push("/events");
      router.refresh();
    } catch (err: any) {
      setError(err?.message || "Could not save the event.");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="bg-white rounded-2xl border border-gray-200 p-16 text-center">
        <Loader2 className="w-8 h-8 text-[#09A64A] animate-spin mx-auto mb-3" />
        <p className="text-sm text-gray-500">Loading event...</p>
      </div>
    );
  }
  if (loadError) {
    return (
      <div className="bg-white rounded-2xl border border-red-200 p-10 text-center space-y-3">
        <AlertCircle className="w-8 h-8 text-red-500 mx-auto" />
        <p className="text-sm text-red-600">{loadError}</p>
        <Link href="/events" className="text-sm font-semibold text-[#09A64A] hover:underline">
          Back to events
        </Link>
      </div>
    );
  }

  const slugChanged = !isNew && savedSlug && form.slug && slugify(form.slug) !== savedSlug;
  const saveButton = (
    <button
      type="submit"
      form="event-form"
      disabled={saving}
      className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-[#09A64A] hover:bg-[#07883b] text-white rounded-xl text-xs font-bold shadow-md shadow-[#09A64A]/20 transition-colors disabled:opacity-50 cursor-pointer"
    >
      {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
      {saving ? "Saving..." : isNew ? "Publish Event" : "Save Changes"}
    </button>
  );

  return (
    <div className="pb-16 w-full space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <Link
            href="/events"
            className="inline-flex items-center gap-1 text-xs font-semibold text-gray-500 hover:text-[#09A64A] mb-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> All events
          </Link>
          <h1 className="text-2xl font-black text-gray-900 tracking-tight">
            {isNew ? "Add Event" : "Edit Event"}
          </h1>
          {!isNew && <p className="text-xs text-gray-500 mt-0.5 line-clamp-1">{form.name}</p>}
        </div>
        <div className="flex items-center gap-2">
          {!isNew && WEBSITE_URL && (
            <a
              href={`${WEBSITE_URL}/events/${savedSlug}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 border border-gray-200 bg-white text-gray-700 rounded-xl text-xs font-semibold hover:bg-gray-50"
            >
              <ExternalLink className="w-4 h-4" /> View on website
            </a>
          )}
          {saveButton}
        </div>
      </div>

      {error && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-xl flex items-start gap-2 text-red-700 text-sm">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      <form
        id="event-form"
        onSubmit={handleSave}
        noValidate
        className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start"
      >
        {/* Main column */}
        <div className="lg:col-span-2 space-y-6">
          <Card title="Event details" icon={FileText}>
            <div>
              <label className={labelClass}>Event name *</label>
              <input
                type="text"
                value={form.name}
                maxLength={200}
                placeholder="e.g. Masterclass on Relationship Psychology"
                onChange={(e) => setName(e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Page address</label>
              <div className="flex items-stretch rounded-lg border border-gray-200 overflow-hidden focus-within:ring-2 focus-within:ring-[#09A64A]/30 focus-within:border-[#09A64A]">
                <span className="px-3 flex items-center bg-gray-50 text-xs text-gray-500 border-r border-gray-200 shrink-0">
                  {(WEBSITE_URL || "").replace(/^https?:\/\//, "")}/events/
                </span>
                <input
                  type="text"
                  value={form.slug}
                  placeholder="made-from-the-event-name"
                  onChange={(e) => {
                    setSlugTouched(true);
                    set("slug", e.target.value);
                  }}
                  onBlur={() => set("slug", slugify(form.slug))}
                  className="flex-1 px-3 py-2.5 text-sm focus:outline-none min-w-0"
                />
              </div>
              {slugChanged && (
                <p className="text-[11px] text-amber-600 mt-1">
                  Changing the address breaks old links to /events/{savedSlug} (Google, shared
                  links).
                </p>
              )}
            </div>

            <div>
              <label className={labelClass}>Event mode *</label>
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    {
                      value: "Online",
                      label: "Online",
                      hint: "Zoom, Google Meet...",
                      icon: Monitor,
                    },
                    { value: "Offline", label: "Offline", hint: "At a venue", icon: Building2 },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => set("type", opt.value)}
                    className={`flex items-center gap-3 p-3 rounded-xl border text-left transition-all cursor-pointer ${
                      form.type === opt.value
                        ? "border-[#09A64A] bg-[#09A64A]/5 ring-1 ring-[#09A64A]"
                        : "border-gray-200 hover:border-gray-300"
                    }`}
                  >
                    <opt.icon
                      className={`w-5 h-5 ${form.type === opt.value ? "text-[#09A64A]" : "text-gray-400"}`}
                    />
                    <span>
                      <span className="block text-sm font-semibold text-gray-800">{opt.label}</span>
                      <span className="block text-[11px] text-gray-500">{opt.hint}</span>
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className={labelClass}>
                <MapPin className="w-3.5 h-3.5 inline -mt-0.5 mr-1" />
                {form.type === "Online" ? "Platform / organiser address" : "Venue address"}
              </label>
              <input
                type="text"
                value={form.address}
                placeholder={
                  form.type === "Online"
                    ? "e.g. Zoom"
                    : "e.g. D-7, Fourth Floor, Sector-3, Noida, Uttar Pradesh"
                }
                onChange={(e) => set("address", e.target.value)}
                className={inputClass}
              />
            </div>
          </Card>

          <Card
            title="Date & time"
            icon={CalendarDays}
            hint="For a multi-day event, also pick the last day."
          >
            {!customDate ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={labelClass}>Start date *</label>
                  <input
                    type="date"
                    value={form.dateStart}
                    onChange={(e) => setDates(e.target.value, form.dateEnd)}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>End date (multi-day events)</label>
                  <input
                    type="date"
                    value={form.dateEnd}
                    min={form.dateStart || undefined}
                    disabled={!form.dateStart}
                    onChange={(e) => setDates(form.dateStart, e.target.value)}
                    className={inputClass}
                  />
                </div>
              </div>
            ) : (
              <div>
                <label className={labelClass}>Date text *</label>
                <input
                  type="text"
                  value={form.dateText}
                  placeholder="e.g. August 11th - 13th, 2024"
                  onChange={(e) => set("dateText", e.target.value)}
                  className={inputClass}
                />
              </div>
            )}

            {!customTime ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={labelClass}>
                    <Clock className="w-3.5 h-3.5 inline -mt-0.5 mr-1" />
                    Start time
                  </label>
                  <input
                    type="time"
                    value={form.timeStart}
                    onChange={(e) => setTimes(e.target.value, form.timeEnd)}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>End time</label>
                  <input
                    type="time"
                    value={form.timeEnd}
                    disabled={!form.timeStart}
                    onChange={(e) => setTimes(form.timeStart, e.target.value)}
                    className={inputClass}
                  />
                </div>
              </div>
            ) : (
              <div>
                <label className={labelClass}>Time text</label>
                <input
                  type="text"
                  value={form.timeText}
                  placeholder="e.g. 8:00 PM to 9:30 PM"
                  onChange={(e) => set("timeText", e.target.value)}
                  className={inputClass}
                />
              </div>
            )}
            {timeWarning && <p className="text-[11px] text-amber-600">{timeWarning}</p>}

            <div className="rounded-xl bg-gray-50 border border-gray-100 p-3 text-xs text-gray-600 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <span>
                Shown on website: <strong className="text-gray-900">{form.dateText || "—"}</strong>
                {form.timeText && (
                  <>
                    {" · "}
                    <strong className="text-gray-900">{form.timeText}</strong>
                  </>
                )}
              </span>
              <span className="flex gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => setCustomDate((v) => !v)}
                  className="font-semibold text-[#09A64A] hover:underline cursor-pointer"
                >
                  {customDate ? "Use date picker" : "Type date text"}
                </button>
                <button
                  type="button"
                  onClick={() => setCustomTime((v) => !v)}
                  className="font-semibold text-[#09A64A] hover:underline cursor-pointer"
                >
                  {customTime ? "Use time picker" : "Type time text"}
                </button>
              </span>
            </div>
          </Card>

          <Card
            title="About the event"
            icon={FileText}
            hint="Each box is one paragraph on the event page."
          >
            <ListEditor
              items={form.about}
              onChange={(v) => set("about", v)}
              placeholder="Write a paragraph about the event..."
              addLabel="Add paragraph"
              multiline
            />
          </Card>

          <Card
            title="Highlights"
            icon={ListChecks}
            hint="Short points shown as lists on the event page. Empty lists are hidden."
          >
            <ListEditor
              label="Perks of attending"
              items={form.perks}
              onChange={(v) => set("perks", v)}
              placeholder="e.g. E-certificate of participation"
              addLabel="Add perk"
            />
            <div className="border-t border-gray-100" />
            <ListEditor
              label="Areas focused"
              items={form.areasFocused}
              onChange={(v) => set("areasFocused", v)}
              placeholder="e.g. Communication in relationships"
              addLabel="Add area"
            />
            <div className="border-t border-gray-100" />
            <ListEditor
              label="Key benefits"
              items={form.keyBenefits}
              onChange={(v) => set("keyBenefits", v)}
              placeholder="e.g. Learn practical counselling techniques"
              addLabel="Add benefit"
            />
          </Card>

          <Card
            title={`Speakers (${form.speakers.length})`}
            icon={Mic}
            hint="Shown as a grid on the event page, in this order."
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {form.speakers.map((s, i) => {
                const update = (patch: Partial<Speaker>) =>
                  set(
                    "speakers",
                    form.speakers.map((x, k) => (k === i ? { ...x, ...patch } : x))
                  );
                return (
                  <div
                    key={i}
                    className="border border-gray-200 rounded-xl bg-white p-3 flex gap-3 items-start"
                  >
                    <SpeakerPhoto
                      value={s.image}
                      name={s.name}
                      onChange={(url) => update({ image: url })}
                    />
                    <div className="flex-1 min-w-0 space-y-2">
                      <input
                        type="text"
                        value={s.name}
                        aria-label={`Speaker ${i + 1} name`}
                        placeholder="Speaker name *"
                        onChange={(e) => update({ name: e.target.value })}
                        className={`${inputClass} py-2 font-semibold`}
                      />
                      <input
                        type="text"
                        value={s.designation}
                        aria-label={`Speaker ${i + 1} designation`}
                        placeholder="Designation (optional)"
                        onChange={(e) => update({ designation: e.target.value })}
                        className={`${inputClass} py-2 text-xs`}
                      />
                    </div>
                    <div className="flex flex-col items-center gap-1 shrink-0">
                      <span className="text-[10px] font-bold text-gray-400">#{i + 1}</span>
                      <RowActions
                        index={i}
                        count={form.speakers.length}
                        horizontal
                        onMove={(from, to) => set("speakers", move(form.speakers, from, to))}
                        onRemove={(idx) =>
                          set(
                            "speakers",
                            form.speakers.filter((_, k) => k !== idx)
                          )
                        }
                      />
                    </div>
                  </div>
                );
              })}
            </div>
            <AddButton
              onClick={() =>
                set("speakers", [...form.speakers, { name: "", designation: "", image: "" }])
              }
            >
              Add speaker
            </AddButton>
          </Card>

          <Card title={`FAQs (${form.faqs.length})`} icon={HelpCircle}>
            {form.faqs.map((f, i) => (
              <div key={i} className="p-4 border border-gray-200 rounded-xl flex gap-3">
                <div className="flex-1 space-y-3">
                  <div>
                    <label className={labelClass}>Question *</label>
                    <input
                      type="text"
                      value={f.question}
                      placeholder="e.g. Will I get a certificate?"
                      onChange={(e) =>
                        set(
                          "faqs",
                          form.faqs.map((x, k) =>
                            k === i ? { ...x, question: e.target.value } : x
                          )
                        )
                      }
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Answer</label>
                    <textarea
                      rows={2}
                      value={f.answer}
                      placeholder="Answer shown when the question is opened"
                      onChange={(e) =>
                        set(
                          "faqs",
                          form.faqs.map((x, k) => (k === i ? { ...x, answer: e.target.value } : x))
                        )
                      }
                      className={`${inputClass} resize-y`}
                    />
                  </div>
                </div>
                <RowActions
                  index={i}
                  count={form.faqs.length}
                  onMove={(from, to) => set("faqs", move(form.faqs, from, to))}
                  onRemove={(idx) =>
                    set(
                      "faqs",
                      form.faqs.filter((_, k) => k !== idx)
                    )
                  }
                />
              </div>
            ))}
            <AddButton onClick={() => set("faqs", [...form.faqs, { question: "", answer: "" }])}>
              Add FAQ
            </AddButton>
          </Card>
        </div>

        {/* Side column */}
        <div className="space-y-6 lg:sticky lg:top-4">
          <Card title="Visibility" icon={Eye}>
            <Toggle
              checked={form.isActive}
              onChange={(v) => set("isActive", v)}
              label="Show on website"
              hint="Off = hidden from the list and its page."
            />
            <Toggle
              checked={form.showOnHome}
              onChange={(v) => set("showOnHome", v)}
              label="Show in home page slider"
              hint="The Events slider on the home page."
            />
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={labelClass}>List position</label>
                <input
                  type="number"
                  min="1"
                  value={form.order}
                  onChange={(e) => set("order", e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>
                  <Home className="w-3 h-3 inline -mt-0.5 mr-1" />
                  Slider position
                </label>
                <input
                  type="number"
                  min="1"
                  value={form.homeOrder}
                  disabled={!form.showOnHome}
                  onChange={(e) => set("homeOrder", e.target.value)}
                  className={inputClass}
                />
              </div>
            </div>
            <p className="text-[11px] text-gray-400">Lower numbers come first.</p>
          </Card>

          <Card title="Registration" icon={Users}>
            <Toggle checked={form.isFree} onChange={(v) => set("isFree", v)} label="Free event" />
            {!form.isFree && (
              <div>
                <label className={labelClass}>Ticket price *</label>
                <div className="relative">
                  <IndianRupee className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="number"
                    min="1"
                    step="1"
                    value={form.price}
                    placeholder="499"
                    onChange={(e) => set("price", e.target.value)}
                    className={`${inputClass} pl-9`}
                  />
                </div>
              </div>
            )}
            <div>
              <label className={labelClass}>Total seats</label>
              <input
                type="number"
                min="1"
                step="1"
                value={form.seats}
                placeholder="e.g. 100"
                onChange={(e) => set("seats", e.target.value.replace(/\D/g, ""))}
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>
                <Link2 className="w-3.5 h-3.5 inline -mt-0.5 mr-1" />
                Registration / payment link
              </label>
              <input
                type="url"
                value={form.paymentLink}
                placeholder="https://..."
                onChange={(e) => set("paymentLink", e.target.value)}
                className={inputClass}
              />
              <p className="text-[11px] text-gray-400 mt-1">
                Where the &quot;Register&quot; button goes.
              </p>
            </div>
          </Card>

          <Card title="Images" icon={ImageIcon}>
            <ImageUploadField
              label="Card image *"
              tooltip="Shown on the /event list and the home slider"
              value={form.thumbnail}
              previewUrl={assetUrl(form.thumbnail)}
              onChange={(url) => set("thumbnail", url)}
            />
            <ImageUploadField
              label="Event page banner"
              tooltip="Large image at the top of the event page"
              value={form.banner}
              previewUrl={assetUrl(form.banner)}
              onChange={(url) => set("banner", url)}
            />
          </Card>
        </div>
      </form>

      {/* Bottom save bar */}
      <div className="flex items-center justify-end gap-2 pt-2">
        <Link
          href="/events"
          className="px-5 py-2.5 border border-gray-200 bg-white text-gray-700 rounded-xl text-xs font-semibold hover:bg-gray-50"
        >
          Cancel
        </Link>
        {saveButton}
      </div>
    </div>
  );
}
