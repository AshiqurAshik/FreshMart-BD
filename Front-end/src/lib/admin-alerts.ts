"use client";

import Swal, { type SweetAlertIcon, type SweetAlertOptions } from "sweetalert2";

const BRAND = {
  teal: "#0f766e",
  success: "#059669",
  danger: "#dc2626",
  warning: "#d97706",
  cancel: "#64748b",
};

const baseOptions: Pick<
  SweetAlertOptions,
  "customClass" | "confirmButtonColor" | "cancelButtonColor"
> = {
  confirmButtonColor: BRAND.teal,
  cancelButtonColor: BRAND.cancel,
  customClass: {
    popup: "rounded-2xl border border-slate-200 shadow-xl",
    title: "text-slate-900 font-bold",
    htmlContainer: "text-slate-600 text-sm",
    confirmButton: "rounded-xl font-semibold",
    cancelButton: "rounded-xl font-semibold",
  },
};

export function isAuthStatus(status: number): boolean {
  return status === 401 || status === 403;
}

export function extractApiErrorMessage(
  data: unknown,
  fallback = "Something went wrong.",
): string {
  if (data && typeof data === "object" && "message" in data) {
    const message = (data as { message?: unknown }).message;
    if (Array.isArray(message)) {
      const joined = message
        .filter((item): item is string => typeof item === "string")
        .join(", ");
      if (joined) return joined;
    }
    if (typeof message === "string" && message.trim()) {
      return message;
    }
  }
  return fallback;
}

export function showSuccessAlert(title: string, text?: string) {
  return Swal.fire({
    ...baseOptions,
    icon: "success",
    iconColor: BRAND.success,
    title,
    text,
    confirmButtonColor: BRAND.teal,
    confirmButtonText: "OK",
    timer: 2600,
    timerProgressBar: true,
  });
}

export function showErrorAlert(title: string, text?: string) {
  return Swal.fire({
    ...baseOptions,
    icon: "error",
    iconColor: BRAND.danger,
    title,
    text,
    confirmButtonColor: BRAND.teal,
    confirmButtonText: "OK",
  });
}

export function showAuthErrorAlert(text?: string, status?: number) {
  const isForbidden = status === 403;
  return Swal.fire({
    ...baseOptions,
    icon: "error",
    iconColor: BRAND.danger,
    title: isForbidden ? "Access Denied" : "Authentication Required",
    text:
      text ||
      (isForbidden
        ? "You do not have permission to perform this action."
        : "Your session has expired. Please login again."),
    confirmButtonColor: BRAND.teal,
    confirmButtonText: "OK",
  });
}

export function showWarningAlert(
  title: string,
  text?: string,
  options?: Pick<SweetAlertOptions, "target">,
) {
  return Swal.fire({
    ...baseOptions,
    icon: "warning",
    iconColor: BRAND.warning,
    title,
    text,
    confirmButtonColor: BRAND.teal,
    confirmButtonText: "OK",
    ...options,
  });
}

export type ConfirmActionOptions = {
  title: string;
  text: string;
  confirmButtonText?: string;
  cancelButtonText?: string;
  icon?: SweetAlertIcon;
  danger?: boolean;
};

export async function confirmAction({
  title,
  text,
  confirmButtonText = "Confirm",
  cancelButtonText = "Cancel",
  icon = "question",
  danger = false,
}: ConfirmActionOptions): Promise<boolean> {
  const result = await Swal.fire({
    ...baseOptions,
    icon,
    iconColor: danger
      ? BRAND.danger
      : icon === "warning"
        ? BRAND.warning
        : BRAND.teal,
    title,
    text,
    showCancelButton: true,
    confirmButtonText,
    cancelButtonText,
    confirmButtonColor: danger ? BRAND.danger : BRAND.teal,
    cancelButtonColor: BRAND.cancel,
    reverseButtons: true,
    focusCancel: danger,
  });

  return result.isConfirmed;
}

export function confirmDelete(itemType: string, itemName?: string) {
  const target = itemName?.trim()
    ? `"${itemName.trim()}"`
    : `this ${itemType.toLowerCase()}`;
  return confirmAction({
    title: `Delete ${itemType}?`,
    text: `Are you sure you want to delete ${target}? This action cannot be undone.`,
    confirmButtonText: "Yes, delete",
    cancelButtonText: "Cancel",
    icon: "warning",
    danger: true,
  });
}

export function confirmLogout() {
  return confirmAction({
    title: "Logout?",
    text: "Are you sure you want to sign out of the FreshMart Admin Panel?",
    confirmButtonText: "Yes, logout",
    cancelButtonText: "Stay signed in",
    icon: "warning",
    danger: true,
  });
}

export function showLoadingAlert(title: string, text?: string) {
  return Swal.fire({
    ...baseOptions,
    title,
    text,
    allowOutsideClick: false,
    allowEscapeKey: false,
    showConfirmButton: false,
    didOpen: () => {
      Swal.showLoading();
    },
  });
}

export function closeAlert() {
  Swal.close();
}
