'use client';

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
} from 'react';
import {
  ImageIcon,
  Loader2,
  RefreshCw,
  Trash2,
  UploadCloud,
} from 'lucide-react';

const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const ALLOWED_EXTENSIONS = /\.(jpe?g|png|webp)$/i;
export const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

type ImageUploadFieldProps = {
  label: string;
  helperText?: string;
  /** Currently saved public image URL from PostgreSQL (if any) */
  existingUrl?: string | null;
  /** Newly selected local file awaiting submission */
  file: File | null;
  /** True when the admin explicitly removed the existing saved image */
  removed?: boolean;
  /** Called when a valid file is selected (or cleared with null) */
  onFileChange: (file: File | null) => void;
  /** Called when the admin removes an existing saved image */
  onRemoveExisting?: () => void;
  /** Called when upload/save is in progress */
  uploading?: boolean;
  /** Disables interaction */
  disabled?: boolean;
  /** Compact variant for narrow sidebars like Categories */
  compact?: boolean;
};

function formatFileSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function getFileNameFromUrl(url: string) {
  try {
    const pathname = url.startsWith('/')
      ? url.split('?')[0].split('#')[0]
      : new URL(url).pathname;
    const segment = pathname.split('/').filter(Boolean).pop();
    return segment ? decodeURIComponent(segment) : 'Current image';
  } catch {
    return 'Current image';
  }
}

export default function ImageUploadField({
  label,
  helperText,
  existingUrl,
  file,
  removed = false,
  onFileChange,
  onRemoveExisting,
  uploading = false,
  disabled = false,
  compact = false,
}: ImageUploadFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState<string>('');

  const localPreviewUrl = useMemo(() => {
    if (!file) return '';
    return URL.createObjectURL(file);
  }, [file]);

  useEffect(() => {
    return () => {
      if (localPreviewUrl) {
        URL.revokeObjectURL(localPreviewUrl);
      }
    };
  }, [localPreviewUrl]);

  const savedUrl = !removed && existingUrl ? existingUrl.trim() : '';
  const previewUrl = localPreviewUrl || savedUrl;
  const isLocked = disabled || uploading;

  function validateFile(candidate: File): string | null {
    const validMime = ALLOWED_MIME_TYPES.has(candidate.type);
    const validExt = ALLOWED_EXTENSIONS.test(candidate.name);

    if (!validMime || !validExt) {
      return 'Invalid file type. Only JPG, JPEG, PNG, and WebP images are allowed.';
    }

    if (candidate.size === 0) {
      return 'The selected file is empty.';
    }

    if (candidate.size > MAX_IMAGE_SIZE_BYTES) {
      return 'Image size must not exceed 5 MB.';
    }

    return null;
  }

  function handleSelectedFile(candidate: File | undefined) {
    if (!candidate || isLocked) return;

    const validationError = validateFile(candidate);
    if (validationError) {
      setError(validationError);
      if (inputRef.current) inputRef.current.value = '';
      return;
    }

    setError('');
    onFileChange(candidate);
    if (inputRef.current) inputRef.current.value = '';
  }

  function handleFileInputChange(event: ChangeEvent<HTMLInputElement>) {
    handleSelectedFile(event.target.files?.[0]);
  }

  function handleDragEnter(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    event.stopPropagation();
    if (!isLocked) setIsDragging(true);
  }

  function handleDragOver(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    event.stopPropagation();
    if (!isLocked && !isDragging) setIsDragging(true);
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
    if (isLocked) return;
    handleSelectedFile(event.dataTransfer.files?.[0]);
  }

  function openFilePicker() {
    if (isLocked) return;
    inputRef.current?.click();
  }

  function handleRemove() {
    if (isLocked) return;
    setError('');
    if (inputRef.current) inputRef.current.value = '';

    if (file) {
      onFileChange(null);
      return;
    }

    if (savedUrl && onRemoveExisting) {
      onRemoveExisting();
    }
  }

  return (
    <div>
      <div className="mb-2 flex items-center justify-between gap-2">
        <label className="block text-sm font-medium text-slate-700">
          {label}
        </label>
        {helperText && (
          <span className="text-[11px] text-slate-400">{helperText}</span>
        )}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
        onChange={handleFileInputChange}
        disabled={isLocked}
        className="hidden"
      />

      <div
        role="button"
        tabIndex={isLocked ? -1 : 0}
        onClick={openFilePicker}
        onKeyDown={(event) => {
          if ((event.key === 'Enter' || event.key === ' ') && !isLocked) {
            event.preventDefault();
            openFilePicker();
          }
        }}
        onDragEnter={handleDragEnter}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        aria-label={label}
        className={`relative overflow-hidden rounded-2xl border-2 border-dashed transition ${
          compact ? 'p-3.5' : 'p-4'
        } ${
          error
            ? 'border-red-300 bg-red-50/40'
            : isDragging
              ? 'border-teal-600 bg-teal-50/70'
              : previewUrl
                ? 'border-slate-200 bg-slate-50/60 hover:border-teal-500'
                : 'border-slate-300 bg-slate-50 hover:border-teal-600 hover:bg-teal-50/30'
        } ${isLocked ? 'cursor-not-allowed opacity-80' : 'cursor-pointer'}`}
      >
        {previewUrl ? (
          <div
            className={`flex gap-3.5 ${
              compact
                ? 'flex-col items-start'
                : 'flex-col sm:flex-row sm:items-center'
            }`}
          >
            <div
              className={`relative shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-white ${
                compact ? 'h-24 w-24' : 'h-24 w-24'
              }`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={previewUrl}
                alt={file?.name || label}
                className="h-full w-full object-cover"
              />
              {uploading && (
                <div className="absolute inset-0 flex items-center justify-center bg-slate-900/50 text-white">
                  <Loader2 size={22} className="animate-spin" />
                </div>
              )}
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-800">
                <ImageIcon size={15} className="shrink-0 text-teal-700" />
                <span className="truncate">
                  {file ? file.name : getFileNameFromUrl(savedUrl)}
                </span>
              </div>

              <p className="mt-1 text-xs text-slate-500">
                {uploading
                  ? file
                    ? 'Uploading image to ImgBB...'
                    : 'Saving...'
                  : file
                    ? `${formatFileSize(file.size)} · Ready to upload on submit`
                    : 'Saved image · Click or drop to replace'}
              </p>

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
                  <RefreshCw size={13} />
                  Replace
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
                  <Trash2 size={13} />
                  {file && savedUrl ? 'Undo Replace' : 'Remove'}
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div
            className={`flex flex-col items-center justify-center text-center ${
              compact ? 'py-3' : 'py-4'
            }`}
          >
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
              {uploading ? (
                <Loader2 size={22} className="animate-spin" />
              ) : (
                <UploadCloud size={22} />
              )}
            </div>

            <p className="mt-2.5 text-sm font-semibold text-slate-800">
              {isDragging ? 'Drop image here' : 'Click or drag & drop image'}
            </p>

            <p className="mt-1 text-[11px] text-slate-400">
              JPG, JPEG, PNG, WebP · Max 5 MB
            </p>
          </div>
        )}
      </div>

      {error && (
        <p role="alert" className="mt-1.5 text-xs font-medium text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}
