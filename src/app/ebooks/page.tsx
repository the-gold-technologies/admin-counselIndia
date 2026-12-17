"use client";

import React, { useState, useEffect, useCallback, useMemo, useRef } from "react";
import {
  Library,
  Search,
  Plus,
  Edit2,
  Trash2,
  X,
  Loader2,
  Check,
  AlertCircle,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  CloudUpload,
} from "lucide-react";
import { ImageUploadField } from "@/components/ui/ImageUploadField";
import { CustomSelect } from "@/components/ui/CustomSelect";

import { toast } from "@/components/ui/Toaster";
import { isManagedMediaUrl } from "@/lib/mediaUrl";
export interface EbookItem {
  id: string;
  name: string;
  slug: string;
  image: string;
  downloadUrl: string;
  category?: string | null;
  order: number;
  isActive: boolean;
}

interface FormData {
  id?: string;
  name: string;
  image: string;
  downloadUrl: string;
  category: string;
  order: number;
  isActive: boolean;
}

const emptyForm: FormData = {
  name: "",
  image: "",
  downloadUrl: "",
  category: "",
  order: 1,
  isActive: true,
};

const WEBSITE_URL = (process.env.NEXT_PUBLIC_WEBSITE_URL || "").replace(/\/+$/, "");

/** Covers and PDFs of the existing e-books live on the website (/ebook/...), uploads are full URLs. */
function assetUrl(value?: string | null): string {
  if (!value) return "";
  return value.startsWith("/") && !value.startsWith("//") ? `${WEBSITE_URL}${value}` : value;
}

const inputClass =
  "w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#09A64A]/30 focus:border-[#09A64A]";

/** PDF picker: upload a file (stored like every other admin upload) or paste a link. */
function PdfField({ value, onChange }: { value: string; onChange: (url: string) => void }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const upload = async (file: File) => {
    setError(null);
    if (!/\.pdf$/i.test(file.name) && file.type !== "application/pdf") {
      setError("Please choose a PDF file.");
      return;
    }
    setUploading(true);
    try {
      const body = new FormData();
      body.append("file", file);
      body.append("folder", "counselindia/ebooks");
      if (isManagedMediaUrl(value)) body.append("oldUrl", value);
      const res = await fetch("/api/upload", { method: "POST", body });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.success || !json.url) {
        throw new Error(json.error || "Upload failed");
      }
      onChange(json.url);
    } catch (err: any) {
      setError(`PDF upload failed: ${err?.message || "please try again"}.`);
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  return (
    <div className="flex flex-col gap-2">
      <label className="text-xs font-bold text-gray-700 uppercase tracking-wider block">
        Ebook PDF *
      </label>
      <input
        ref={inputRef}
        type="file"
        accept="application/pdf,.pdf"
        className="hidden"
        onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])}
      />
      {value && (
        <div className="flex items-center gap-3 p-3 border border-gray-200 rounded-xl bg-white">
          <div className="w-9 h-9 rounded-lg bg-red-50 text-red-600 flex items-center justify-center shrink-0">
            <FileText className="w-4 h-4" />
          </div>
          <span className="text-xs font-semibold text-gray-800 truncate flex-1" title={value}>
            {decodeURIComponent(value.split("/").pop() || value)}
          </span>
          <a
            href={assetUrl(value)}
            target="_blank"
            rel="noreferrer"
            title="Open PDF"
            className="p-1.5 text-gray-500 hover:text-[#09A64A] hover:bg-emerald-50 rounded-lg"
          >
            <ExternalLink className="w-4 h-4" />
          </a>
        </div>
      )}
      <div className="flex gap-2">
        <button
          type="button"
          disabled={uploading}
          onClick={() => inputRef.current?.click()}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-gray-100 hover:bg-[#09A64A] hover:text-white text-gray-700 text-xs font-bold transition-colors disabled:opacity-60 cursor-pointer shrink-0"
        >
          {uploading ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <CloudUpload className="w-3.5 h-3.5" />
          )}
          {uploading ? "Uploading..." : value ? "Replace PDF" : "Upload PDF"}
        </button>
        <input
          type="text"
          placeholder="or paste PDF link (https://... or /ebook/...pdf)"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className={inputClass}
        />
      </div>
      {error && <span className="text-[11px] text-rose-500 font-medium">{error}</span>}
    </div>
  );
}

export default function EbooksPage() {
  const [ebooks, setEbooks] = useState<EbookItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const [modalOpen, setModalOpen] = useState(false);
  const [formData, setFormData] = useState<FormData>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<EbookItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const fetchEbooks = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const res = await fetch("/api/ebooks");
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || "Failed to load ebooks");
      setEbooks(json.data);
    } catch (err: any) {
      setLoadError(err?.message || "Failed to load ebooks");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchEbooks();
  }, [fetchEbooks]);

  const counts = useMemo(
    () => ({
      all: ebooks.length,
      active: ebooks.filter((e) => e.isActive).length,
      inactive: ebooks.filter((e) => !e.isActive).length,
    }),
    [ebooks]
  );

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    return ebooks.filter((e) => {
      const matchStatus =
        statusFilter === "all" ||
        (statusFilter === "active" && e.isActive) ||
        (statusFilter === "inactive" && !e.isActive);
      const matchSearch =
        !q ||
        e.name.toLowerCase().includes(q) ||
        (e.category || "").toLowerCase().includes(q) ||
        e.slug.includes(q);
      return matchStatus && matchSearch;
    });
  }, [ebooks, search, statusFilter]);

  const openAddModal = () => {
    setFormError(null);
    const nextOrder = ebooks.reduce((m, e) => Math.max(m, e.order), 0) + 1;
    setFormData({ ...emptyForm, order: nextOrder });
    setModalOpen(true);
  };

  const openEditModal = (item: EbookItem) => {
    setFormError(null);
    setFormData({
      id: item.id,
      name: item.name,
      image: item.image,
      downloadUrl: item.downloadUrl,
      category: item.category || "",
      order: item.order,
      isActive: item.isActive,
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) return setFormError("Ebook name is required.");
    if (!formData.image.trim()) return setFormError("Please upload a cover image.");
    if (!formData.downloadUrl.trim()) return setFormError("Please upload the ebook PDF.");

    setSaving(true);
    setFormError(null);
    try {
      const { id, ...payload } = formData;
      const res = await fetch(id ? `/api/ebooks/${id}` : "/api/ebooks", {
        method: id ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.success) throw new Error(json.error || "Failed to save ebook");
      setModalOpen(false);
      fetchEbooks();
    } catch (err: any) {
      setFormError(err?.message || "Failed to save ebook");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/ebooks/${deleteTarget.id}`, { method: "DELETE" });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.success) throw new Error(json.error || "Failed to delete ebook");
      setDeleteTarget(null);
      fetchEbooks();
    } catch (err: any) {
      toast.error(err?.message || "Failed to delete ebook");
    } finally {
      setDeleting(false);
    }
  };

  const toggleStatus = async (item: EbookItem) => {
    try {
      const res = await fetch(`/api/ebooks/${item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !item.isActive }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.success) throw new Error(json.error || "Failed to update status");
      fetchEbooks();
    } catch (err: any) {
      toast.error(err?.message || "Failed to update status");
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
      onClick={() => setStatusFilter(key)}
      className={`p-4 rounded-xl text-left border transition-all cursor-pointer ${
        statusFilter === key ? active : "bg-white border-gray-200 hover:border-gray-300"
      }`}
    >
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-gray-500 uppercase tracking-wider">{label}</span>
        <Icon className={`w-4 h-4 ${statusFilter === key ? "text-[#09A64A]" : "text-gray-400"}`} />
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
          <h1 className="text-2xl font-black text-gray-900 tracking-tight">Ebooks</h1>
          <p className="text-xs text-gray-500 mt-0.5">
            Free e-books shown on the website&apos;s /ebook page. Visitors download the PDF after
            filling the lead form.
          </p>
        </div>
        <button
          onClick={openAddModal}
          className="px-5 py-2.5 rounded-xl bg-[#09A64A] hover:bg-[#089341] text-white font-bold text-xs shadow-md shadow-[#09A64A]/20 transition-all cursor-pointer flex items-center gap-2"
        >
          <Plus className="w-4 h-4" />
          <span>Add Ebook</span>
        </button>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-3 gap-3">
        {statCard(
          "all",
          "Total Ebooks",
          counts.all,
          Library,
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
              placeholder="Search ebook by name or category..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#09A64A]/30 focus:border-[#09A64A]"
            />
          </div>
          <CustomSelect
            value={statusFilter}
            onChange={(val) => setStatusFilter(val)}
            className="w-full sm:w-44"
            ariaLabel="Filter by Status"
            options={[
              { value: "all", label: "All Status" },
              { value: "active", label: "Live Only" },
              { value: "inactive", label: "Hidden Only" },
            ]}
          />
        </div>
        <div className="text-xs text-gray-500 shrink-0 self-end md:self-center">
          Showing <span className="font-semibold text-gray-700">{filtered.length}</span> ebook
          {filtered.length === 1 ? "" : "s"}
        </div>
      </div>

      {/* Grid */}
      {loading ? (
        <div className="bg-white rounded-xl border border-gray-200 p-12 text-center">
          <Loader2 className="w-8 h-8 text-[#09A64A] animate-spin mx-auto mb-3" />
          <p className="text-sm text-gray-500">Loading ebooks...</p>
        </div>
      ) : loadError ? (
        <div className="bg-white rounded-xl border border-red-200 p-8 text-center">
          <AlertCircle className="w-8 h-8 text-red-500 mx-auto mb-2" />
          <p className="text-sm text-red-600">{loadError}</p>
          <button
            onClick={fetchEbooks}
            className="mt-3 text-sm font-semibold text-[#09A64A] hover:underline cursor-pointer"
          >
            Try again
          </button>
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-xl border border-dashed border-gray-300 p-12 text-center">
          <Library className="w-12 h-12 text-gray-300 mx-auto mb-3" />
          <h3 className="text-base font-semibold text-gray-900">No ebooks found</h3>
          <p className="text-sm text-gray-500 mt-1">
            {search ? "No ebook matches your search." : "No ebooks added yet."}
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
              <div>
                <div className="relative aspect-[4/3] bg-gray-100 overflow-hidden">
                  <img
                    src={assetUrl(item.image)}
                    alt={item.name}
                    loading="lazy"
                    className="w-full h-full object-cover"
                  />
                  {item.category && (
                    <span className="absolute top-2 left-2 bg-[#09A64A] text-white text-[10px] font-semibold px-2 py-0.5 rounded shadow">
                      {item.category}
                    </span>
                  )}
                  {!item.isActive && (
                    <span className="absolute top-2 right-2 bg-gray-800/80 text-white text-[10px] font-semibold px-2 py-0.5 rounded">
                      Hidden
                    </span>
                  )}
                </div>
                <div className="p-4">
                  <div className="text-xs text-gray-400 mb-1">Order #{item.order}</div>
                  <h3 className="font-semibold text-gray-900 text-sm line-clamp-2 leading-snug">
                    {item.name}
                  </h3>
                </div>
              </div>

              <div className="px-4 py-3 bg-gray-50/70 border-t border-gray-100 flex items-center justify-between text-xs">
                <button
                  type="button"
                  onClick={() => toggleStatus(item)}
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
                  <a
                    href={assetUrl(item.downloadUrl)}
                    target="_blank"
                    rel="noreferrer"
                    title="Open PDF"
                    className="p-1.5 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                  >
                    <FileText className="w-4 h-4" />
                  </a>
                  <button
                    type="button"
                    onClick={() => openEditModal(item)}
                    title="Edit"
                    className="p-1.5 text-gray-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors cursor-pointer"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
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

      {/* Add / Edit modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl border border-gray-100 relative max-h-[90vh] overflow-y-auto">
            <button
              onClick={() => setModalOpen(false)}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 p-1 rounded-lg cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            <h2 className="text-xl font-bold text-gray-900 mb-1">
              {formData.id ? "Edit Ebook" : "Add Ebook"}
            </h2>
            <p className="text-xs text-gray-500 mb-5">
              Upload the cover and the PDF. It shows on the website&apos;s /ebook page while active.
            </p>

            {formError && (
              <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg flex items-start gap-2 text-red-700 text-xs">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Ebook Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Understanding Anxiety"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className={inputClass}
                />
              </div>

              <ImageUploadField
                label="Cover Image *"
                value={formData.image}
                previewUrl={assetUrl(formData.image)}
                onChange={(url) => setFormData({ ...formData, image: url })}
              />

              <PdfField
                value={formData.downloadUrl}
                onChange={(url) => setFormData({ ...formData, downloadUrl: url })}
              />

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Category (optional)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Mental Health"
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Display Order
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={formData.order}
                    onChange={(e) =>
                      setFormData({ ...formData, order: parseInt(e.target.value, 10) || 1 })
                    }
                    className={inputClass}
                  />
                </div>
              </div>

              <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-gray-700 pt-1">
                <input
                  type="checkbox"
                  checked={formData.isActive}
                  onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                  className="w-4 h-4 rounded text-[#09A64A] focus:ring-[#09A64A] border-gray-300 cursor-pointer"
                />
                <span>Show on website</span>
              </label>

              <div className="pt-4 flex items-center justify-end gap-2 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 border border-gray-200 text-gray-700 rounded-lg text-xs font-semibold hover:bg-gray-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#09A64A] hover:bg-[#07883b] text-white rounded-lg text-xs font-semibold transition-colors disabled:opacity-50 cursor-pointer"
                >
                  {saving ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" /> Saving...
                    </>
                  ) : (
                    <>
                      <Check className="w-3.5 h-3.5" /> Save Ebook
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete confirm */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-xl border border-gray-100">
            <div className="w-10 h-10 rounded-full bg-red-100 text-red-600 flex items-center justify-center mb-3">
              <Trash2 className="w-5 h-5" />
            </div>
            <h3 className="text-base font-bold text-gray-900">Delete Ebook?</h3>
            <p className="text-xs text-gray-500 mt-1">
              <strong className="text-gray-800">{deleteTarget.name}</strong> will be removed from
              the website. To only take it off the website, use Hidden instead.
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
