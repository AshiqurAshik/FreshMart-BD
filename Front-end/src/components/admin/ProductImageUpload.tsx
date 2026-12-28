"use client";

import { useEffect, useRef, useState, type DragEvent, type ChangeEvent } from "react";
import { UploadCloud, Trash2, RefreshCw, ImageIcon, Loader2 } from "lucide-react";
import {
  extractApiErrorMessage,
  isAuthStatus,
  showAuthErrorAlert,
  showErrorAlert,
  showSuccessAlert,
  showWarningAlert,
} from "@/lib/admin-alerts";

const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const ALLOWED_EXTENSIONS = /\.(jpe?g|png|webp)$/i;
const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

function isValidHttpsUrl(value: string): boolean {
  if (!value.startsWith("https://")) return false;
  try {
    const parsed = new URL(value);
    return parsed.protocol === "https:" && parsed.hostname.includes(".");
  } catch {
    return false;
  }
}

type ProductImageUploadProps = {
  value: string;
  onChange: (url: string) => void;
  onUploadingChange?: (uploading: boolean) => void;
  disabled?: boolean;
};

function formatFileSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function getFileNameFromUrl(url: string) {
  try {
    const pathname = url.startsWith("/")
      ? url.split("?")[0].split("#")[0]
      : new URL(url).pathname;
    const segment = pathname.split("/").filter(Boolean).pop();
    return segment ? decodeURIComponent(segment) : "Current product image";
  } catch {
    return "Current product image";
  }
}

export default function ProductImageUpload({
  value,
  onChange,
  onUploadingChange,
  disabled = false,
}: ProductImageUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const objectUrlRef = useRef<string | null>(null);

  const [isDragging, setIsDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [previewUrl, setPreviewUrl] = useState<string>(value || "");
  const [fileName, setFileName] = useState<string>("");
  const [fileSize, setFileSize] = useState<number | null>(null);

  function revokeObjectUrl() {
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
  }

  // Keep preview synced with saved/existing product image when not mid-upload
  useEffect(() => {
    if (!uploading) {
      revokeObjectUrl();
      setPreviewUrl(value || "");
      if (value) {
        setFileName((current) => current || getFileNameFromUrl(value));
      } else {
        setFileName("");
        setFileSize(null);
      }
    }
  }, [value, uploading]);

  // Cleanup any temporary object URL on unmount
  useEffect(() => {
    return () => {
      revokeObjectUrl();
    };
  }, []);

  function updateUploadingState(next: boolean) {
    setUploading(next);
    onUploadingChange?.(next);
  }

  function validateFile(file: File): string | null {
    const validMime = ALLOWED_TYPES.has(file.type);
    const validExt = ALLOWED_EXTENSIONS.test(file.name);

    if (!validMime || !validExt) {
      return "Only JPG, JPEG, PNG, and WEBP image files are allowed.";
    }

    if (file.size === 0) {
      return "The selected file is empty.";
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      return "Image size must be 5 MB or smaller.";
    }

    return null;
  }

  function uploadFile(file: File) {
    if (disabled || uploading) return;

    const validationError = validateFile(file);
    if (validationError) {
      void showWarningAlert("Invalid Image", validationError);
      if (inputRef.current) inputRef.current.value = "";
      return;
    }

    const previousUrl = value || "";
    const previousFileName = fileName;
    const previousFileSize = fileSize;

    // Immediate local preview ONLY (never passed to onChange or saved to DB)
    revokeObjectUrl();
    const localPreview = URL.createObjectURL(file);
    objectUrlRef.current = localPreview;
    setPreviewUrl(localPreview);
    setFileName(file.name);
    setFileSize(file.size);
    setProgress(0);
    updateUploadingState(true);

    const formData = new FormData();
    formData.append("file", file);

    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/api/admin/upload");

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) {
        const percent = Math.round((event.loaded / event.total) * 100);
        setProgress(percent);
      }
    };

    xhr.onload = () => {
      updateUploadingState(false);
      if (inputRef.current) inputRef.current.value = "";

      let payload: unknown = null;
      try {
        payload = JSON.parse(xhr.responseText);
      } catch {
        payload = null;
      }

      if (xhr.status >= 200 && xhr.status < 300) {
        const uploadedUrl =
          payload &&
          typeof payload === "object" &&
          "url" in payload &&
          typeof (payload as { url?: unknown }).url === "string"
            ? (payload as { url: string }).url.trim()
            : "";

        if (!isValidHttpsUrl(uploadedUrl)) {
          revokeObjectUrl();
          setPreviewUrl(previousUrl);
          setFileName(previousFileName);
          setFileSize(previousFileSize);
          setProgress(0);
          void showErrorAlert(
            "Upload Failed",
            "ImgBB did not return a valid public HTTPS image URL.",
          );
          return;
        }

        revokeObjectUrl();
        setPreviewUrl(uploadedUrl);
        setFileName(file.name || getFileNameFromUrl(uploadedUrl));
        setFileSize(file.size);
        setProgress(100);
        onChange(uploadedUrl);
        void showSuccessAlert(
          "Image Uploaded",
          "Product image uploaded to ImgBB successfully.",
        );
        return;
      }

      // Restore previous hosted image if upload fails
      revokeObjectUrl();
      setPreviewUrl(previousUrl);
      setFileName(previousFileName);
      setFileSize(previousFileSize);
      setProgress(0);

      const message = extractApiErrorMessage(
        payload,
        "Unable to upload image. Please try again.",
      );

      if (isAuthStatus(xhr.status)) {
        void showAuthErrorAlert(message, xhr.status);
      } else {
        void showErrorAlert("Upload Failed", message);
      }
    };

    xhr.onerror = () => {
      updateUploadingState(false);
      if (inputRef.current) inputRef.current.value = "";
      revokeObjectUrl();
      setPreviewUrl(previousUrl);
      setFileName(previousFileName);
      setFileSize(previousFileSize);
      setProgress(0);
      void showErrorAlert(
        "Upload Failed",
        "Network error occurred while uploading the image.",
      );
    };

    xhr.send(formData);
  }

  function handleDragEnter(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    event.stopPropagation();
    if (!disabled && !uploading) {
      setIsDragging(true);
    }
  }

  function handleDragOver(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    event.stopPropagation();
    if (!disabled && !uploading && !isDragging) {
      setIsDragging(true);
    }
  }

  function handleDragLeave(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    event.stopPropagation();
    if (event.currentTarget.contains(event.relatedTarget as Node)) {
      return;
    }
    setIsDragging(false);
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    event.stopPropagation();
    setIsDragging(false);

    if (disabled || uploading) return;

    const files = event.dataTransfer.files;
    if (!files || files.length === 0) return;

    uploadFile(files[0]);
  }

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    uploadFile(file);
  }

  function openFilePicker() {
    if (disabled || uploading) return;
    inputRef.current?.click();
  }

  function handleRemove() {
    if (disabled || uploading) return;
    revokeObjectUrl();
    setPreviewUrl("");
    setFileName("");
    setFileSize(null);
    setProgress(0);
    if (inputRef.current) inputRef.current.value = "";
    onChange("");
  }

  const isLocked = disabled || uploading;

  return (
    <div>
      <label className="mb-2 block text-sm font-medium text-slate-700">
        Product Image
      </label>

      <input
        ref={inputRef}
        type="file"
        accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
        onChange={handleFileChange}
        disabled={isLocked}
        className="hidden"
      />

      <div
        role="button"
        tabIndex={isLocked ? -1 : 0}
        onClick={openFilePicker}
        onKeyDown={(event) => {
          if ((event.key === "Enter" || event.key === " ") && !isLocked) {
            event.preventDefault();
            openFilePicker();
          }
        }}
        onDragEnter={handleDragEnter}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        aria-label="Upload product image"
        className={`relative overflow-hidden rounded-2xl border-2 border-dashed p-5 transition ${
          isDragging
            ? "border-teal-600 bg-teal-50/70"
            : previewUrl
              ? "border-slate-200 bg-slate-50/60 hover:border-teal-500"
              : "border-slate-300 bg-slate-50 hover:border-teal-600 hover:bg-teal-50/30"
        } ${isLocked ? "cursor-not-allowed opacity-80" : "cursor-pointer"}`}
      >
        {previewUrl ? (
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <div className="relative h-28 w-28 shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-white">
              <img
                src={previewUrl}
                alt={fileName || "Product preview"}
                className="h-full w-full object-cover"
              />
              {uploading && (
                <div className="absolute inset-0 flex items-center justify-center bg-slate-900/50 text-white">
                  <Loader2 size={24} className="animate-spin" />
                </div>
              )}
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-800">
                <ImageIcon size={16} className="shrink-0 text-teal-700" />
                <span className="truncate">
                  {fileName || "Selected image"}
                </span>
              </div>

              <p className="mt-1 text-xs text-slate-500">
                {uploading
                  ? `Uploading image... ${progress}%`
                  : fileSize !== null
                    ? `${formatFileSize(fileSize)} · Ready to save`
                    : "Current product image · Drop or click to replace"}
              </p>

              {uploading && (
                <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-200">
                  <div
                    className="h-full rounded-full bg-teal-700 transition-all duration-150"
                    style={{ width: `${Math.max(progress, 8)}%` }}
                  />
                </div>
              )}

              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={isLocked}
                  onClick={(event) => {
                    event.stopPropagation();
                    openFilePicker();
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-teal-600 hover:text-teal-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <RefreshCw size={14} />
                  Change Image
                </button>

                <button
                  type="button"
                  disabled={isLocked}
                  onClick={(event) => {
                    event.stopPropagation();
                    handleRemove();
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-600 transition hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Trash2 size={14} />
                  Remove
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-4 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
              {uploading ? (
                <Loader2 size={24} className="animate-spin" />
              ) : (
                <UploadCloud size={24} />
              )}
            </div>

            <p className="mt-3 text-sm font-semibold text-slate-800">
              {isDragging
                ? "Drop your image here"
                : "Drag & drop product image here"}
            </p>

            <p className="mt-1 text-xs text-slate-500">
              or{" "}
              <span className="font-semibold text-teal-700 underline">
                click to browse
              </span>{" "}
              from your computer
            </p>

            <p className="mt-2 text-[11px] text-slate-400">
              Supports JPG, JPEG, PNG, WEBP · Max size 5 MB
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
