"use client";

import React, { useRef, useState, useEffect } from "react";
import {
  Bold,
  Italic,
  Underline,
  List,
  ListOrdered,
  Quote,
  Heading2,
  Heading3,
  Link as LinkIcon,
  Eraser,
  Eye,
  Code,
  ImagePlus,
  Undo2,
  Redo2,
  Pilcrow,
  Loader2,
} from "lucide-react";

import { toast } from "@/components/ui/Toaster";
interface CmsEditorProps {
  label?: string;
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
  containerClassName?: string;
  /** Show an "Insert image" button that uploads to Cloudinary and places the image inline. */
  allowImages?: boolean;
  /** Taller writing area for long-form content (e.g. blog posts). */
  tall?: boolean;
}

export const CmsEditor: React.FC<CmsEditorProps> = ({
  label,
  value,
  onChange,
  placeholder = "Write content here...",
  containerClassName = "",
  allowImages = false,
  tall = false,
}) => {
  const editorRef = useRef<HTMLDivElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const savedRangeRef = useRef<Range | null>(null);
  const [viewMode, setViewMode] = useState<"visual" | "code">("visual");
  const [imageUploading, setImageUploading] = useState(false);

  // Keep visual content editable div in sync with external value
  useEffect(() => {
    if (editorRef.current && viewMode === "visual") {
      if (editorRef.current.innerHTML !== (value || "")) {
        editorRef.current.innerHTML = value || "";
      }
    }
  }, [value, viewMode]);

  const handleInput = () => {
    if (editorRef.current) {
      onChange(editorRef.current.innerHTML);
    }
  };

  const executeCommand = (command: string, arg: string | undefined = undefined) => {
    if (viewMode === "code") return;
    if (editorRef.current) {
      editorRef.current.focus();
    }
    document.execCommand(command, false, arg);
    handleInput();
  };

  const handleCreateLink = () => {
    if (viewMode === "code") return;
    const url = prompt("Enter URL:", "https://");
    if (url) {
      executeCommand("createLink", url);
    }
  };

  // Remember the cursor position before the file picker steals focus
  const handleImageButton = () => {
    if (viewMode === "code" || imageUploading) return;
    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0 && editorRef.current?.contains(sel.anchorNode)) {
      savedRangeRef.current = sel.getRangeAt(0).cloneRange();
    } else {
      savedRangeRef.current = null;
    }
    imageInputRef.current?.click();
  };

  const handleImageFile = async (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Please choose an image file.");
      return;
    }
    setImageUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("folder", "counselindia/blog");
      const res = await fetch("/api/upload", { method: "POST", body: formData });
      const json = await res.json();
      if (!json.success || !json.url) throw new Error(json.error || "Upload failed");

      const editor = editorRef.current;
      if (!editor) return;
      editor.focus();
      const sel = window.getSelection();
      if (sel) {
        sel.removeAllRanges();
        if (savedRangeRef.current) {
          sel.addRange(savedRangeRef.current);
        } else {
          // No saved cursor: append at the end
          const range = document.createRange();
          range.selectNodeContents(editor);
          range.collapse(false);
          sel.addRange(range);
        }
      }
      const alt = file.name.replace(/\.[^.]+$/, "").replace(/"/g, "");
      document.execCommand(
        "insertHTML",
        false,
        `<img src="${json.url}" alt="${alt}" style="max-width:100%;height:auto;" />`
      );
      handleInput();
    } catch (err: any) {
      toast.error(err?.message || "Image upload failed");
    } finally {
      setImageUploading(false);
      if (imageInputRef.current) imageInputRef.current.value = "";
    }
  };

  const handleClearFormat = () => {
    if (viewMode === "code") return;
    executeCommand("removeFormat");
    executeCommand("formatBlock", "<p>");
  };

  return (
    <div className={`flex flex-col gap-2 ${containerClassName}`}>
      {label && (
        <div className="flex items-center justify-between">
          <label className="text-xs font-bold text-gray-700 uppercase tracking-wider">
            {label}
          </label>
          <span className="text-[11px] text-[#09A64A] font-semibold bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-100">
            Rich Text Editor
          </span>
        </div>
      )}

      <div className="border border-gray-200 rounded-2xl overflow-hidden bg-white shadow-2xs focus-within:border-[#09A64A] focus-within:ring-2 focus-within:ring-[#09A64A]/10 transition-all">
        {/* Formatting Toolbar */}
        <div className="flex items-center justify-between px-3 py-2 bg-gray-50/90 border-b border-gray-100 gap-2 flex-wrap text-gray-600">
          <div className="flex items-center gap-1 flex-wrap">
            {tall && (
              <>
                <button
                  type="button"
                  onClick={() => executeCommand("undo")}
                  className="p-1.5 rounded-lg hover:bg-gray-200/70 text-gray-700 transition-colors cursor-pointer"
                  title="Undo"
                >
                  <Undo2 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => executeCommand("redo")}
                  className="p-1.5 rounded-lg hover:bg-gray-200/70 text-gray-700 transition-colors cursor-pointer"
                  title="Redo"
                >
                  <Redo2 className="w-3.5 h-3.5" />
                </button>
                <div className="h-4 w-px bg-gray-200 mx-1" />
                <button
                  type="button"
                  onClick={() => executeCommand("formatBlock", "<p>")}
                  className="p-1.5 rounded-lg hover:bg-gray-200/70 text-gray-700 transition-colors cursor-pointer"
                  title="Normal paragraph"
                >
                  <Pilcrow className="w-3.5 h-3.5" />
                </button>
              </>
            )}

            {/* Bold */}
            <button
              type="button"
              onClick={() => executeCommand("bold")}
              className="p-1.5 rounded-lg hover:bg-gray-200/70 text-gray-700 transition-colors cursor-pointer"
              title="Bold"
            >
              <Bold className="w-3.5 h-3.5" />
            </button>

            {/* Italic */}
            <button
              type="button"
              onClick={() => executeCommand("italic")}
              className="p-1.5 rounded-lg hover:bg-gray-200/70 text-gray-700 transition-colors cursor-pointer"
              title="Italic"
            >
              <Italic className="w-3.5 h-3.5" />
            </button>

            {/* Underline */}
            <button
              type="button"
              onClick={() => executeCommand("underline")}
              className="p-1.5 rounded-lg hover:bg-gray-200/70 text-gray-700 transition-colors cursor-pointer"
              title="Underline"
            >
              <Underline className="w-3.5 h-3.5" />
            </button>

            <div className="h-4 w-px bg-gray-200 mx-1" />

            {/* Heading 2 */}
            <button
              type="button"
              onClick={() => executeCommand("formatBlock", "<h2>")}
              className="p-1.5 rounded-lg hover:bg-gray-200/70 text-gray-700 transition-colors font-bold text-xs cursor-pointer"
              title="Heading 2"
            >
              <Heading2 className="w-3.5 h-3.5" />
            </button>

            {/* Heading 3 */}
            <button
              type="button"
              onClick={() => executeCommand("formatBlock", "<h3>")}
              className="p-1.5 rounded-lg hover:bg-gray-200/70 text-gray-700 transition-colors font-bold text-xs cursor-pointer"
              title="Heading 3"
            >
              <Heading3 className="w-3.5 h-3.5" />
            </button>

            <div className="h-4 w-px bg-gray-200 mx-1" />

            {/* Bullet List */}
            <button
              type="button"
              onClick={() => executeCommand("insertUnorderedList")}
              className="p-1.5 rounded-lg hover:bg-gray-200/70 text-gray-700 transition-colors cursor-pointer"
              title="Bullet List"
            >
              <List className="w-3.5 h-3.5" />
            </button>

            {/* Numbered List */}
            <button
              type="button"
              onClick={() => executeCommand("insertOrderedList")}
              className="p-1.5 rounded-lg hover:bg-gray-200/70 text-gray-700 transition-colors cursor-pointer"
              title="Numbered List"
            >
              <ListOrdered className="w-3.5 h-3.5" />
            </button>

            {/* Blockquote */}
            <button
              type="button"
              onClick={() => executeCommand("formatBlock", "<blockquote>")}
              className="p-1.5 rounded-lg hover:bg-gray-200/70 text-gray-700 transition-colors cursor-pointer"
              title="Quote"
            >
              <Quote className="w-3.5 h-3.5" />
            </button>

            {/* Link */}
            <button
              type="button"
              onClick={handleCreateLink}
              className="p-1.5 rounded-lg hover:bg-gray-200/70 text-gray-700 transition-colors cursor-pointer"
              title="Insert Link"
            >
              <LinkIcon className="w-3.5 h-3.5" />
            </button>

            {allowImages && (
              <>
                <button
                  type="button"
                  onClick={handleImageButton}
                  disabled={imageUploading}
                  className="p-1.5 rounded-lg hover:bg-gray-200/70 text-gray-700 transition-colors cursor-pointer disabled:opacity-50"
                  title="Insert Image"
                >
                  {imageUploading ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <ImagePlus className="w-3.5 h-3.5" />
                  )}
                </button>
                <input
                  ref={imageInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => handleImageFile(e.target.files?.[0])}
                />
              </>
            )}

            {/* Clear Format */}
            <button
              type="button"
              onClick={handleClearFormat}
              className="p-1.5 rounded-lg hover:bg-rose-50 text-rose-500 transition-colors cursor-pointer"
              title="Clear Formatting"
            >
              <Eraser className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Mode Switch (Visual / Code) */}
          <div className="flex items-center gap-1 border border-gray-200 rounded-xl p-0.5 bg-white shrink-0">
            <button
              type="button"
              onClick={() => setViewMode("visual")}
              className={`px-2.5 py-1 text-[11px] font-bold rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer ${
                viewMode === "visual"
                  ? "bg-[#09A64A] text-white shadow-2xs"
                  : "text-gray-500 hover:text-gray-900"
              }`}
            >
              <Eye className="w-3 h-3" />
              <span>Visual</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode("code")}
              className={`px-2.5 py-1 text-[11px] font-bold rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer ${
                viewMode === "code"
                  ? "bg-[#09A64A] text-white shadow-2xs"
                  : "text-gray-500 hover:text-gray-900"
              }`}
            >
              <Code className="w-3 h-3" />
              <span>HTML</span>
            </button>
          </div>
        </div>

        {/* Content Body */}
        {viewMode === "visual" ? (
          <div
            ref={editorRef}
            contentEditable
            onInput={handleInput}
            onBlur={handleInput}
            className={`p-5 ${tall ? "min-h-[420px] max-h-[70vh] text-[15px]" : "min-h-[160px] max-h-[360px]"} overflow-y-auto text-sm text-gray-800 leading-relaxed focus:outline-none prose prose-sm max-w-none [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_h2]:text-base [&_h2]:font-bold [&_h2]:my-2 [&_h3]:text-sm [&_h3]:font-bold [&_h3]:my-1.5 [&_blockquote]:border-l-4 [&_blockquote]:border-[#09A64A] [&_blockquote]:pl-3 [&_blockquote]:italic [&_a]:text-blue-600 [&_a]:underline [&_img]:rounded-lg [&_img]:my-3`}
            data-placeholder={placeholder}
          />
        ) : (
          <textarea
            value={value || ""}
            onChange={(e) => onChange(e.target.value)}
            rows={tall ? 20 : 7}
            placeholder="<p>Enter HTML code here...</p>"
            className="w-full p-4 font-mono text-xs text-gray-800 bg-gray-50/60 focus:outline-none resize-y min-h-[160px]"
          />
        )}
      </div>
    </div>
  );
};
