"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
} from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Loader2,
  Package,
  RefreshCw,
  UploadCloud,
  X,
  XCircle,
} from "lucide-react";
import {
  extractApiErrorMessage,
  isAuthStatus,
  showAuthErrorAlert,
  showErrorAlert,
  showSuccessAlert,
  showWarningAlert,
} from "@/lib/admin-alerts";
import {
  ALLOWED_IMPORT_EXTENSIONS,
  BULK_IMPORT_MAX_FILE_SIZE_BYTES,
  BULK_IMPORT_MAX_ROWS,
  createProductPayloadFromRow,
  formatImportFileSize,
  type BulkImportParseResponse,
  type ParsedImportRow,
} from "@/lib/bulk-product-import";

type BulkProductImportModalProps = {
  open: boolean;
  onClose: () => void;
  onImported: () => Promise<void> | void;
};

type Step = "upload" | "preview" | "importing" | "summary";
type RowFilter = "all" | "valid" | "invalid";

type FailedImportItem = {
  rowNumber: number;
  name: string;
  reason: string;
};

type ImportSummary = {
  imported: number;
  skippedInvalid: number;
  failed: FailedImportItem[];
  abortedDueToAuth: boolean;
};

function hasAllowedExtension(fileName: string): boolean {
  const lower = fileName.toLowerCase();
  return ALLOWED_IMPORT_EXTENSIONS.some((ext) => lower.endsWith(ext));
}

export default function BulkProductImportModal({
  open,
  onClose,
  onImported,
}: BulkProductImportModalProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [step, setStep] = useState<Step>("upload");
  const [isDragging, setIsDragging] = useState(false);
  const [downloadingFormat, setDownloadingFormat] = useState<
    "xlsx" | "csv" | null
  >(null);
  const [parsing, setParsing] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [parseResult, setParseResult] =
    useState<BulkImportParseResponse | null>(null);
  const [rowFilter, setRowFilter] = useState<RowFilter>("all");

  const [importProgress, setImportProgress] = useState({
    current: 0,
    total: 0,
    currentName: "",
  });
  const [summary, setSummary] = useState<ImportSummary | null>(null);

  const isBusy = parsing || step === "importing";

  function resetState() {
    setStep("upload");
    setIsDragging(false);
    setDownloadingFormat(null);
    setParsing(false);
    setSelectedFile(null);
    setParseResult(null);
    setRowFilter("all");
    setImportProgress({ current: 0, total: 0, currentName: "" });
    setSummary(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }

  useEffect(() => {
    if (!open) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !isBusy) {
        onClose();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, isBusy, onClose]);

  const filteredRows = useMemo<ParsedImportRow[]>(() => {
    if (!parseResult) return [];
    if (rowFilter === "valid") {
      return parseResult.rows.filter((row) => row.isValid);
    }
    if (rowFilter === "invalid") {
      return parseResult.rows.filter((row) => !row.isValid);
    }
    return parseResult.rows;
  }, [parseResult, rowFilter]);

  if (!open) return null;

  function handleSafeClose() {
    if (isBusy) return;
    resetState();
    onClose();
  }

  async function downloadTemplate(format: "xlsx" | "csv") {
    if (downloadingFormat || isBusy) return;

    try {
      setDownloadingFormat(format);
      const response = await fetch(
        `/api/admin/products/import/template?format=${format}`,
        { cache: "no-store" },
      );

      if (!response.ok) {
        let message = "Unable to download template.";
        try {
          const data = await response.json();
          message = extractApiErrorMessage(data, message);
        } catch {
          // keep fallback message
        }

        if (isAuthStatus(response.status)) {
          await showAuthErrorAlert(message, response.status);
        } else {
          await showErrorAlert("Download Failed", message);
        }
        return;
      }

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `freshmart-products-template.${format}`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch (error) {
      await showErrorAlert(
        "Download Failed",
        error instanceof Error
          ? error.message
          : "Unable to download template.",
      );
    } finally {
      setDownloadingFormat(null);
    }
  }

  async function uploadAndParseFile(file: File) {
    if (isBusy) return;

    if (!hasAllowedExtension(file.name)) {
      await showWarningAlert(
        "Unsupported File",
        "Please upload an Excel (.xlsx) or CSV (.csv) file.",
      );
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }

    if (file.size === 0) {
      await showWarningAlert("Empty File", "The selected file is empty.");
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }

    if (file.size > BULK_IMPORT_MAX_FILE_SIZE_BYTES) {
      await showWarningAlert(
        "File Too Large",
        `File size must not exceed ${Math.round(
          BULK_IMPORT_MAX_FILE_SIZE_BYTES / (1024 * 1024),
        )} MB.`,
      );
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }

    try {
      setSelectedFile(file);
      setParsing(true);

      const formData = new FormData();
      formData.append("file", file);

      const response = await fetch("/api/admin/products/import/parse", {
        method: "POST",
        body: formData,
      });

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        const message = extractApiErrorMessage(
          data,
          "Failed to parse the uploaded file.",
        );
        if (isAuthStatus(response.status)) {
          await showAuthErrorAlert(message, response.status);
        } else {
          await showErrorAlert("Parse Failed", message);
        }
        setSelectedFile(null);
        return;
      }

      const parsed = data as BulkImportParseResponse;
      setParseResult(parsed);
      setRowFilter(parsed.invalidRows > 0 ? "all" : "valid");
      setStep("preview");
    } catch (error) {
      setSelectedFile(null);
      await showErrorAlert(
        "Upload Failed",
        error instanceof Error
          ? error.message
          : "Network error while parsing file.",
      );
    } finally {
      setParsing(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    void uploadAndParseFile(file);
  }

  function handleDragEnter(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    event.stopPropagation();
    if (!isBusy) setIsDragging(true);
  }

  function handleDragOver(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    event.stopPropagation();
    if (!isBusy && !isDragging) setIsDragging(true);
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
    if (isBusy) return;

    const file = event.dataTransfer.files?.[0];
    if (!file) return;
    void uploadAndParseFile(file);
  }

  async function handleStartImport() {
    if (!parseResult || isBusy) return;

    const validRows = parseResult.rows.filter((row) => row.isValid);
    if (validRows.length === 0) {
      await showWarningAlert(
        "No Valid Products",
        "Fix the validation errors in your file and upload again.",
      );
      return;
    }

    setStep("importing");
    setImportProgress({
      current: 0,
      total: validRows.length,
      currentName: validRows[0].data.name,
    });

    let imported = 0;
    const failed: FailedImportItem[] = [];
    let abortedDueToAuth = false;

    for (let i = 0; i < validRows.length; i++) {
      const row = validRows[i];
      setImportProgress({
        current: i,
        total: validRows.length,
        currentName: row.data.name,
      });

      try {
        const response = await fetch("/api/admin/products", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(createProductPayloadFromRow(row)),
        });

        if (response.ok) {
          imported++;
        } else {
          let message = "Failed to create product.";
          try {
            const payload = await response.json();
            message = extractApiErrorMessage(payload, message);
          } catch {
            // keep fallback message
          }

          failed.push({
            rowNumber: row.rowNumber,
            name: row.data.name,
            reason: message,
          });

          if (isAuthStatus(response.status)) {
            abortedDueToAuth = true;
            await showAuthErrorAlert(message, response.status);
            break;
          }
        }
      } catch (error) {
        failed.push({
          rowNumber: row.rowNumber,
          name: row.data.name,
          reason:
            error instanceof Error ? error.message : "Network request failed.",
        });
      }

      setImportProgress({
        current: i + 1,
        total: validRows.length,
        currentName: row.data.name,
      });
    }

    setSummary({
      imported,
      skippedInvalid: parseResult.invalidRows,
      failed,
      abortedDueToAuth,
    });
    setStep("summary");

    if (imported > 0) {
      await onImported();
    }

    if (!abortedDueToAuth && failed.length === 0 && imported > 0) {
      void showSuccessAlert(
        "Import Complete",
        `Successfully imported ${imported} product${imported === 1 ? "" : "s"}.`,
      );
    }
  }

  const progressPercent =
    importProgress.total > 0
      ? Math.round((importProgress.current / importProgress.total) * 100)
      : 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
      onClick={handleSafeClose}
    >
      <div
        className="flex max-h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl bg-white shadow-xl"
        onClick={(event) => event.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
              <FileSpreadsheet size={20} />
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-900">
                Bulk Import Products
              </h2>
              <p className="mt-0.5 text-sm text-slate-500">
                Upload an Excel (.xlsx) or CSV (.csv) file to add multiple
                products at once.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleSafeClose}
            disabled={isBusy}
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
            aria-label="Close modal"
          >
            <X size={20} />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6">
          {/* STEP 1: Upload */}
          {step === "upload" && (
            <div className="space-y-6">
              {/* Template Download */}
              <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">
                    1. Download a template
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Includes required columns, sample rows, and your store&apos;s
                    current category names.
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => downloadTemplate("xlsx")}
                    disabled={Boolean(downloadingFormat) || isBusy}
                    className="inline-flex items-center gap-2 rounded-xl border border-teal-200 bg-white px-4 py-2 text-xs font-semibold text-teal-700 transition hover:bg-teal-50 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {downloadingFormat === "xlsx" ? (
                      <Loader2 size={15} className="animate-spin" />
                    ) : (
                      <Download size={15} />
                    )}
                    Excel Template (.xlsx)
                  </button>

                  <button
                    type="button"
                    onClick={() => downloadTemplate("csv")}
                    disabled={Boolean(downloadingFormat) || isBusy}
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {downloadingFormat === "csv" ? (
                      <Loader2 size={15} className="animate-spin" />
                    ) : (
                      <Download size={15} />
                    )}
                    CSV Template (.csv)
                  </button>
                </div>
              </div>

              {/* Dropzone */}
              <div>
                <h3 className="mb-2 text-sm font-semibold text-slate-900">
                  2. Upload your filled file
                </h3>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".xlsx,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv"
                  onChange={handleFileChange}
                  disabled={isBusy}
                  className="hidden"
                />

                <div
                  role="button"
                  tabIndex={isBusy ? -1 : 0}
                  onClick={() => !isBusy && fileInputRef.current?.click()}
                  onKeyDown={(event) => {
                    if (
                      (event.key === "Enter" || event.key === " ") &&
                      !isBusy
                    ) {
                      event.preventDefault();
                      fileInputRef.current?.click();
                    }
                  }}
                  onDragEnter={handleDragEnter}
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onDrop={handleDrop}
                  className={`flex flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-12 text-center transition ${isDragging
                    ? "border-teal-600 bg-teal-50/70"
                    : "border-slate-300 bg-slate-50 hover:border-teal-600 hover:bg-teal-50/30"
                    } ${isBusy ? "cursor-not-allowed opacity-80" : "cursor-pointer"}`}
                >
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-50 text-teal-700">
                    {parsing ? (
                      <Loader2 size={28} className="animate-spin" />
                    ) : (
                      <UploadCloud size={28} />
                    )}
                  </div>

                  <p className="mt-4 text-sm font-semibold text-slate-800">
                    {parsing
                      ? `Validating ${selectedFile?.name ?? "file"}...`
                      : isDragging
                        ? "Drop your spreadsheet here"
                        : "Drag & drop your Excel or CSV file here"}
                  </p>

                  <p className="mt-1 text-xs text-slate-500">
                    {parsing ? (
                      "Checking columns, categories, prices, stock, and image URLs."
                    ) : (
                      <>
                        or{" "}
                        <span className="font-semibold text-teal-700 underline">
                          click to browse
                        </span>{" "}
                        from your computer
                      </>
                    )}
                  </p>

                  <p className="mt-3 text-[11px] text-slate-400">
                    Supports .xlsx and .csv · Max{" "}
                    {Math.round(
                      BULK_IMPORT_MAX_FILE_SIZE_BYTES / (1024 * 1024),
                    )}{" "}
                    MB · Up to {BULK_IMPORT_MAX_ROWS} rows per import
                  </p>
                </div>
              </div>

              {/* Column Reference */}
              <div className="rounded-2xl border border-slate-200 p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Expected Columns
                </p>
                <div className="mt-3 flex flex-wrap gap-2 text-xs">
                  {[
                    { key: "name", req: true },
                    { key: "category", req: true },
                    { key: "price", req: true },
                    { key: "stock", req: true },
                    { key: "unit", req: true },
                    { key: "brand", req: false },
                    { key: "image_url", req: false },
                    { key: "description", req: false },
                  ].map((col) => (
                    <span
                      key={col.key}
                      className={`rounded-lg px-2.5 py-1 font-medium ${col.req
                        ? "bg-teal-50 text-teal-800 ring-1 ring-teal-200"
                        : "bg-slate-100 text-slate-600"
                        }`}
                    >
                      {col.key}
                      {col.req ? " *" : ""}
                    </span>
                  ))}
                </div>
                <p className="mt-2.5 text-xs text-slate-500">
                  Required columns are marked with{" "}
                  <span className="font-semibold text-teal-700">*</span>.{" "}
                  <code className="rounded bg-slate-100 px-1 py-0.5 text-[11px]">
                    category
                  </code>{" "}
                  accepts an existing category name or UUID.{" "}
                  <code className="rounded bg-slate-100 px-1 py-0.5 text-[11px]">
                    image_url
                  </code>{" "}
                  must be a valid http(s) URL or{" "}
                  <code className="rounded bg-slate-100 px-1 py-0.5 text-[11px]">
                    /images/products/&lt;file&gt;
                  </code>{" "}
                  path.
                </p>
              </div>
            </div>
          )}

          {/* STEP 2: Preview */}
          {step === "preview" && parseResult && (
            <div className="space-y-5">
              {/* File Info */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
                <div className="flex items-center gap-2.5 text-sm text-slate-700">
                  <FileSpreadsheet size={18} className="text-teal-700" />
                  <span className="font-semibold text-slate-900">
                    {parseResult.fileName}
                  </span>
                  {selectedFile && (
                    <span className="text-xs text-slate-400">
                      ({formatImportFileSize(selectedFile.size)})
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  onClick={resetState}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                >
                  <RefreshCw size={14} />
                  Choose Another File
                </button>
              </div>

              {/* Stats */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="rounded-xl border border-slate-200 bg-white p-4">
                  <p className="text-xs font-medium text-slate-500">
                    Total Rows
                  </p>
                  <p className="mt-1 text-2xl font-bold text-slate-900">
                    {parseResult.totalRows}
                  </p>
                </div>

                <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-4">
                  <p className="text-xs font-medium text-emerald-700">
                    Ready to Import
                  </p>
                  <p className="mt-1 text-2xl font-bold text-emerald-700">
                    {parseResult.validRows}
                  </p>
                </div>

                <div
                  className={`rounded-xl border p-4 ${parseResult.invalidRows > 0
                    ? "border-red-200 bg-red-50/50"
                    : "border-slate-200 bg-white"
                    }`}
                >
                  <p
                    className={`text-xs font-medium ${parseResult.invalidRows > 0
                      ? "text-red-700"
                      : "text-slate-500"
                      }`}
                  >
                    Rows with Errors
                  </p>
                  <p
                    className={`mt-1 text-2xl font-bold ${parseResult.invalidRows > 0
                      ? "text-red-700"
                      : "text-slate-900"
                      }`}
                  >
                    {parseResult.invalidRows}
                  </p>
                </div>
              </div>

              {/* Warnings */}
              {parseResult.warnings.length > 0 && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
                  <div className="flex items-start gap-2.5">
                    <AlertTriangle
                      size={18}
                      className="mt-0.5 shrink-0 text-amber-600"
                    />
                    <div className="space-y-1 text-xs text-amber-900">
                      <p className="font-semibold">Warnings</p>
                      {parseResult.warnings.map((warning, idx) => (
                        <p key={idx}>{warning}</p>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* Filter Tabs */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1">
                  {(
                    [
                      { id: "all", label: `All (${parseResult.totalRows})` },
                      {
                        id: "valid",
                        label: `Valid (${parseResult.validRows})`,
                      },
                      {
                        id: "invalid",
                        label: `Errors (${parseResult.invalidRows})`,
                      },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setRowFilter(tab.id)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${rowFilter === tab.id
                        ? "bg-white text-slate-900 shadow-sm"
                        : "text-slate-500 hover:text-slate-800"
                        }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                {parseResult.invalidRows > 0 && parseResult.validRows > 0 && (
                  <p className="text-xs text-slate-500">
                    Invalid rows will be skipped during import.
                  </p>
                )}
              </div>

              {/* Preview Table */}
              <div className="overflow-hidden rounded-xl border border-slate-200">
                <div className="max-h-80 overflow-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="sticky top-0 bg-slate-50 text-[11px] uppercase text-slate-500">
                      <tr>
                        <th className="px-3 py-3">Row</th>
                        <th className="px-3 py-3">Status</th>
                        <th className="px-3 py-3">Product</th>
                        <th className="px-3 py-3">Category</th>
                        <th className="px-3 py-3">Price</th>
                        <th className="px-3 py-3">Stock</th>
                        <th className="px-3 py-3">Unit</th>
                        <th className="px-3 py-3">Notes / Errors</th>
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-slate-100">
                      {filteredRows.length === 0 ? (
                        <tr>
                          <td
                            colSpan={8}
                            className="px-4 py-10 text-center text-slate-400"
                          >
                            No rows match the selected filter.
                          </td>
                        </tr>
                      ) : (
                        filteredRows.map((row) => (
                          <tr
                            key={row.rowNumber}
                            className={
                              row.isValid ? "bg-white" : "bg-red-50/40"
                            }
                          >
                            <td className="px-3 py-2.5 font-mono text-slate-500">
                              {row.rowNumber}
                            </td>
                            <td className="px-3 py-2.5">
                              {row.isValid ? (
                                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 font-semibold text-emerald-700">
                                  <CheckCircle2 size={12} />
                                  Valid
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2 py-0.5 font-semibold text-red-700">
                                  <XCircle size={12} />
                                  Error
                                </span>
                              )}
                            </td>
                            <td className="px-3 py-2.5">
                              <div className="flex items-center gap-2">
                                {row.data.image_url && row.isValid ? (
                                  <img
                                    src={row.data.image_url}
                                    alt={row.data.name || "Preview"}
                                    className="h-7 w-7 rounded object-cover"
                                  />
                                ) : (
                                  <div className="flex h-7 w-7 items-center justify-center rounded bg-slate-100 text-slate-400">
                                    <Package size={14} />
                                  </div>
                                )}
                                <div className="min-w-0">
                                  <p className="truncate font-semibold text-slate-800">
                                    {row.data.name || "—"}
                                  </p>
                                  {row.data.brand && (
                                    <p className="truncate text-[11px] text-slate-400">
                                      {row.data.brand}
                                    </p>
                                  )}
                                </div>
                              </div>
                            </td>
                            <td className="px-3 py-2.5 text-slate-600">
                              {row.data.category || "—"}
                            </td>
                            <td className="px-3 py-2.5 font-medium text-slate-800">
                              {row.data.price !== null
                                ? `৳${row.data.price.toFixed(2)}`
                                : "—"}
                            </td>
                            <td className="px-3 py-2.5 text-slate-600">
                              {row.data.stock !== null ? row.data.stock : "—"}
                            </td>
                            <td className="px-3 py-2.5 text-slate-600">
                              {row.data.unit || "—"}
                            </td>
                            <td className="max-w-xs px-3 py-2.5">
                              {row.errors.length > 0 ? (
                                <ul className="list-disc space-y-0.5 pl-4 text-red-700">
                                  {row.errors.map((err, idx) => (
                                    <li key={idx}>{err}</li>
                                  ))}
                                </ul>
                              ) : (
                                <span className="text-slate-400">OK</span>
                              )}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* STEP 3: Importing */}
          {step === "importing" && (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-teal-50 text-teal-700">
                <Loader2 size={32} className="animate-spin" />
              </div>

              <h3 className="mt-5 text-lg font-bold text-slate-900">
                Importing products...
              </h3>
              <p className="mt-1 text-sm text-slate-500">
                {importProgress.current} of {importProgress.total} completed
              </p>

              {importProgress.currentName && (
                <p className="mt-1 max-w-md truncate text-xs text-slate-400">
                  Processing: {importProgress.currentName}
                </p>
              )}

              <div className="mt-6 h-2.5 w-full max-w-md overflow-hidden rounded-full bg-slate-200">
                <div
                  className="h-full rounded-full bg-teal-700 transition-all duration-200"
                  style={{ width: `${Math.max(progressPercent, 5)}%` }}
                />
              </div>

              <p className="mt-2 text-xs font-semibold text-teal-700">
                {progressPercent}%
              </p>
              <p className="mt-4 text-xs text-slate-400">
                Please keep this window open until the import finishes.
              </p>
            </div>
          )}

          {/* STEP 4: Summary */}
          {step === "summary" && summary && (
            <div className="space-y-5">
              <div className="flex flex-col items-center rounded-2xl border border-slate-200 bg-slate-50 p-6 text-center">
                <div
                  className={`flex h-14 w-14 items-center justify-center rounded-2xl ${summary.failed.length === 0 && !summary.abortedDueToAuth
                    ? "bg-emerald-100 text-emerald-700"
                    : "bg-amber-100 text-amber-700"
                    }`}
                >
                  {summary.failed.length === 0 && !summary.abortedDueToAuth ? (
                    <CheckCircle2 size={28} />
                  ) : (
                    <AlertTriangle size={28} />
                  )}
                </div>

                <h3 className="mt-3 text-lg font-bold text-slate-900">
                  {summary.abortedDueToAuth
                    ? "Import Stopped"
                    : "Bulk Import Finished"}
                </h3>
                <p className="mt-1 text-sm text-slate-500">
                  {summary.imported > 0
                    ? `${summary.imported} product${summary.imported === 1 ? "" : "s"} added to your catalog.`
                    : "No new products were imported."}
                </p>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-4">
                  <p className="text-xs font-medium text-emerald-700">
                    Imported
                  </p>
                  <p className="mt-1 text-2xl font-bold text-emerald-700">
                    {summary.imported}
                  </p>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-4">
                  <p className="text-xs font-medium text-slate-500">
                    Skipped (Invalid)
                  </p>
                  <p className="mt-1 text-2xl font-bold text-slate-700">
                    {summary.skippedInvalid}
                  </p>
                </div>

                <div
                  className={`rounded-xl border p-4 ${summary.failed.length > 0
                    ? "border-red-200 bg-red-50/50"
                    : "border-slate-200 bg-white"
                    }`}
                >
                  <p
                    className={`text-xs font-medium ${summary.failed.length > 0
                      ? "text-red-700"
                      : "text-slate-500"
                      }`}
                  >
                    Failed on Save
                  </p>
                  <p
                    className={`mt-1 text-2xl font-bold ${summary.failed.length > 0
                      ? "text-red-700"
                      : "text-slate-900"
                      }`}
                  >
                    {summary.failed.length}
                  </p>
                </div>
              </div>

              {summary.failed.length > 0 && (
                <div className="overflow-hidden rounded-xl border border-red-200">
                  <div className="bg-red-50 px-4 py-2.5 text-xs font-semibold text-red-800">
                    Failed Rows
                  </div>
                  <div className="max-h-48 overflow-auto divide-y divide-red-100 bg-white text-xs">
                    {summary.failed.map((item) => (
                      <div
                        key={`${item.rowNumber}-${item.name}`}
                        className="flex items-start justify-between gap-4 px-4 py-2.5"
                      >
                        <span className="font-medium text-slate-800">
                          Row {item.rowNumber}: {item.name}
                        </span>
                        <span className="text-right text-red-700">
                          {item.reason}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-end gap-3 border-t border-slate-100 bg-slate-50/60 px-6 py-4">
          {step === "upload" && (
            <button
              type="button"
              onClick={handleSafeClose}
              disabled={isBusy}
              className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Cancel
            </button>
          )}

          {step === "preview" && parseResult && (
            <>
              <button
                type="button"
                onClick={handleSafeClose}
                className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleStartImport}
                disabled={parseResult.validRows === 0}
                className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <UploadCloud size={17} />
                Import {parseResult.validRows} Valid Product
                {parseResult.validRows === 1 ? "" : "s"}
              </button>
            </>
          )}

          {step === "summary" && (
            <>
              <button
                type="button"
                onClick={resetState}
                className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Import Another File
              </button>
              <button
                type="button"
                onClick={handleSafeClose}
                className="rounded-xl bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-teal-800"
              >
                Done
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
