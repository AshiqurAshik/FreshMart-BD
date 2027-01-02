"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useState, type FormEvent } from "react";
import {
  EmailAuthProvider,
  onAuthStateChanged,
  reauthenticateWithCredential,
  sendPasswordResetEmail,
  signOut,
  updatePassword,
  type User as FirebaseUser,
} from "firebase/auth";
import {
  UserRound,
  Mail,
  Phone,
  ShieldCheck,
  KeyRound,
  Settings,
  Save,
  RefreshCw,
  LogOut,
  CalendarDays,
} from "lucide-react";
import { auth } from "@/lib/firebase";
import {
  PASSWORD_VALIDATION_MESSAGE,
  isValidPassword,
} from "@/lib/auth-schema";
import {
  closeAlert,
  confirmLogout,
  extractApiErrorMessage,
  isAuthStatus,
  showAuthErrorAlert,
  showErrorAlert,
  showLoadingAlert,
  showSuccessAlert,
  showWarningAlert,
} from "@/lib/admin-alerts";

type AdminProfile = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  role: string;
  account_status: string;
  created_at: string | null;
  updated_at: string | null;
};

type TabKey = "profile" | "password" | "settings";

function formatRole(role: string) {
  return role
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function getInitials(name?: string) {
  if (!name?.trim()) return "";
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

function formatDate(value: string | null) {
  if (!value) return "—";
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? "—" : parsed.toLocaleString();
}

function AdminProfileContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const paramTab = searchParams.get("tab");
  const activeTab: TabKey =
    paramTab === "password" || paramTab === "settings" ? paramTab : "profile";

  const [profile, setProfile] = useState<AdminProfile | null>(null);
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [loading, setLoading] = useState(true);

  // Editable profile fields
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);

  // Password change fields
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [newPasswordError, setNewPasswordError] = useState("");
  const [confirmPasswordError, setConfirmPasswordError] = useState("");
  const [changingPassword, setChangingPassword] = useState(false);
  const [sendingReset, setSendingReset] = useState(false);

  const [loggingOut, setLoggingOut] = useState(false);

  const loadProfile = useCallback(async () => {
    try {
      setLoading(true);

      const response = await fetch("/api/admin/profile", {
        cache: "no-store",
      });

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        const message = extractApiErrorMessage(
          data,
          "Unable to load profile.",
        );
        setProfile(null);
        if (isAuthStatus(response.status)) {
          await showAuthErrorAlert(message, response.status);
        } else {
          await showErrorAlert("Profile Load Failed", message);
        }
        return;
      }

      if (!data?.user) {
        setProfile(null);
        await showErrorAlert(
          "Profile Unavailable",
          "Profile information is unavailable.",
        );
        return;
      }

      const user: AdminProfile = data.user;
      setProfile(user);
      setName(user.name ?? "");
      setEmail(user.email ?? "");
      setPhone(user.phone ?? "");
    } catch (err) {
      setProfile(null);
      await showErrorAlert(
        "Request Failed",
        err instanceof Error ? err.message : "Unable to load profile.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
    });

    return () => unsubscribe();
  }, []);

  function switchTab(tab: TabKey) {
    router.replace(
      tab === "profile" ? "/admin/profile" : `/admin/profile?tab=${tab}`,
      { scroll: false },
    );
  }

  async function handleSaveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!profile || savingProfile) return;

    const trimmedName = name.trim();
    const trimmedEmail = email.trim();
    const trimmedPhone = phone.trim();

    if (!trimmedName) {
      await showWarningAlert("Validation Error", "Name is required.");
      return;
    }

    if (!trimmedEmail) {
      await showWarningAlert("Validation Error", "Email address is required.");
      return;
    }

    const payload: { name?: string; email?: string; phone?: string } = {};

    if (trimmedName !== profile.name) {
      payload.name = trimmedName;
    }
    if (trimmedEmail !== profile.email) {
      payload.email = trimmedEmail;
    }
    if (trimmedPhone !== (profile.phone ?? "")) {
      if (!trimmedPhone) {
        await showWarningAlert(
          "Validation Error",
          "Phone number cannot be cleared to empty.",
        );
        return;
      }
      payload.phone = trimmedPhone;
    }

    if (Object.keys(payload).length === 0) {
      await showWarningAlert("No Changes", "There are no changes to save.");
      return;
    }

    try {
      setSavingProfile(true);
      showLoadingAlert(
        "Saving Profile...",
        "Please wait while we update your profile.",
      );

      const response = await fetch("/api/admin/profile", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json().catch(() => null);
      closeAlert();

      if (!response.ok) {
        const message = extractApiErrorMessage(
          data,
          "Failed to update profile.",
        );
        if (isAuthStatus(response.status)) {
          await showAuthErrorAlert(message, response.status);
        } else {
          await showErrorAlert("Update Failed", message);
        }
        return;
      }

      const updated: AdminProfile = data.user;
      setProfile(updated);
      setName(updated.name ?? "");
      setEmail(updated.email ?? "");
      setPhone(updated.phone ?? "");

      window.dispatchEvent(
        new CustomEvent("admin-profile-updated", { detail: updated }),
      );

      await showSuccessAlert(
        "Profile Updated",
        data?.message || "Profile updated successfully.",
      );
    } catch (err) {
      closeAlert();
      await showErrorAlert(
        "Request Failed",
        err instanceof Error ? err.message : "Failed to update profile.",
      );
    } finally {
      setSavingProfile(false);
    }
  }

  const providers = firebaseUser?.providerData.map((p) => p.providerId) ?? [];
  const hasPasswordProvider = providers.includes("password");
  const providerLabel =
    providers.length > 0
      ? providers
          .map((id) =>
            id === "google.com"
              ? "Google"
              : id === "password"
                ? "Email & Password"
                : id,
          )
          .join(", ")
      : "Session JWT";

  async function handleChangePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (changingPassword) return;

    if (!firebaseUser || !firebaseUser.email) {
      await showAuthErrorAlert(
        "Please sign in again with email and password to update it.",
      );
      return;
    }

    if (!hasPasswordProvider) {
      await showWarningAlert(
        "External Sign-in Provider",
        "Your password is managed by your external sign-in provider (Google).",
      );
      return;
    }

    if (!currentPassword || !newPassword || !confirmPassword) {
      await showWarningAlert(
        "Validation Error",
        "Please fill in all password fields.",
      );
      return;
    }

    if (!isValidPassword(newPassword)) {
      setNewPasswordError(PASSWORD_VALIDATION_MESSAGE);
      await showWarningAlert(
        "Validation Error",
        PASSWORD_VALIDATION_MESSAGE,
      );
      return;
    }

    if (newPassword !== confirmPassword) {
      setConfirmPasswordError("New passwords do not match.");
      await showWarningAlert(
        "Validation Error",
        "New passwords do not match.",
      );
      return;
    }

    setNewPasswordError("");
    setConfirmPasswordError("");

    try {
      setChangingPassword(true);
      showLoadingAlert("Updating Password...", "Please wait a moment.");

      const credential = EmailAuthProvider.credential(
        firebaseUser.email,
        currentPassword,
      );

      await reauthenticateWithCredential(firebaseUser, credential);
      await updatePassword(firebaseUser, newPassword);

      closeAlert();
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setNewPasswordError("");
      setConfirmPasswordError("");
      await showSuccessAlert(
        "Password Updated",
        "Password updated successfully.",
      );
    } catch (err: unknown) {
      closeAlert();
      const code =
        typeof err === "object" && err !== null && "code" in err
          ? String((err as { code?: unknown }).code)
          : "";

      if (
        code === "auth/wrong-password" ||
        code === "auth/invalid-credential"
      ) {
        await showErrorAlert("Invalid Password", "Current password is incorrect.");
      } else if (code === "auth/weak-password") {
        await showWarningAlert(
          "Weak Password",
          "Please choose a stronger password.",
        );
      } else if (code === "auth/requires-recent-login") {
        await showAuthErrorAlert(
          "Please sign out, sign back in, and try again.",
        );
      } else {
        await showErrorAlert(
          "Password Update Failed",
          "Unable to update password. Please try again.",
        );
      }
    } finally {
      setChangingPassword(false);
    }
  }

  async function handleSendResetEmail() {
    if (!profile?.email || sendingReset) return;

    try {
      setSendingReset(true);
      showLoadingAlert("Sending Reset Email...", "Please wait a moment.");
      await sendPasswordResetEmail(auth, profile.email);
      closeAlert();
      await showSuccessAlert(
        "Reset Email Sent",
        `Password reset email sent to ${profile.email}.`,
      );
    } catch {
      closeAlert();
      await showErrorAlert(
        "Request Failed",
        "Unable to send password reset email.",
      );
    } finally {
      setSendingReset(false);
    }
  }

  async function handleLogout() {
    if (loggingOut) return;

    const confirmed = await confirmLogout();
    if (!confirmed) return;

    try {
      setLoggingOut(true);
      showLoadingAlert("Logging out...", "Please wait a moment.");

      await fetch("/api/auth/logout", {
        method: "POST",
        cache: "no-store",
      }).catch(() => undefined);

      await signOut(auth).catch(() => undefined);

      closeAlert();
      router.replace("/login");
      router.refresh();
    } finally {
      closeAlert();
      setLoggingOut(false);
    }
  }

  const tabs: { key: TabKey; label: string; icon: typeof UserRound }[] = [
    { key: "profile", label: "My Profile", icon: UserRound },
    { key: "password", label: "Change Password", icon: KeyRound },
    { key: "settings", label: "Account Settings", icon: Settings },
  ];

  return (
    <div className="min-h-screen p-5 md:p-8 lg:p-10">
      <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="mb-1 text-sm font-medium text-teal-700">
            FreshMart BD / Admin / Profile
          </p>
          <h1 className="text-2xl font-bold text-slate-900 md:text-3xl">
            Admin Profile
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            View and update your authenticated administrator account.
          </p>
        </div>

        <button
          type="button"
          onClick={loadProfile}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
        >
          <RefreshCw size={17} className={loading ? "animate-spin" : ""} />
          Refresh
        </button>
      </header>

      {loading ? (
        <div className="flex min-h-64 items-center justify-center rounded-2xl border border-slate-200 bg-white">
          <div className="h-9 w-9 animate-spin rounded-full border-4 border-teal-700 border-t-transparent" />
        </div>
      ) : !profile ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center">
          <UserRound size={38} className="mx-auto text-slate-300" />
          <h2 className="mt-4 text-lg font-bold text-slate-800">
            Authentication Required
          </h2>
          <p className="mt-2 text-sm text-slate-500">
            Sign in with an administrator account to view your profile.
          </p>
          <Link
            href="/login"
            className="mt-5 inline-flex items-center rounded-xl bg-teal-700 px-5 py-3 text-sm font-semibold text-white hover:bg-teal-800"
          >
            Sign In
          </Link>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[300px_1fr]">
          {/* Summary Card */}
          <section className="h-fit rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex flex-col items-center text-center">
              <div className="flex h-20 w-20 items-center justify-center rounded-full bg-teal-700 text-2xl font-bold text-white shadow-sm">
                {getInitials(profile.name) || <UserRound size={32} />}
              </div>

              <h2 className="mt-4 text-lg font-bold text-slate-900">
                {profile.name}
              </h2>

              <p className="mt-1 break-all text-sm text-slate-500">
                {profile.email}
              </p>

              <div className="mt-4 flex flex-wrap justify-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-800 ring-1 ring-teal-200">
                  <ShieldCheck size={14} />
                  {formatRole(profile.role)}
                </span>

                <span
                  className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold capitalize ${
                    profile.account_status === "active"
                      ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200"
                      : "bg-amber-50 text-amber-700 ring-1 ring-amber-200"
                  }`}
                >
                  {profile.account_status}
                </span>
              </div>
            </div>

            <div className="mt-6 space-y-2 border-t border-slate-100 pt-5">
              {tabs.map((tab) => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.key;

                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => switchTab(tab.key)}
                    className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-left text-sm font-medium transition ${
                      isActive
                        ? "bg-teal-50 text-teal-800"
                        : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                    }`}
                  >
                    <Icon size={18} />
                    {tab.label}
                  </button>
                );
              })}

              <button
                type="button"
                onClick={handleLogout}
                disabled={loggingOut}
                className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-left text-sm font-semibold text-red-600 transition hover:bg-red-50 disabled:opacity-50"
              >
                <LogOut size={18} />
                {loggingOut ? "Logging out..." : "Logout"}
              </button>
            </div>
          </section>

          {/* Active Tab Panel */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
            {activeTab === "profile" && (
              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  My Profile
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Update your editable administrator account information.
                </p>

                <form
                  onSubmit={handleSaveProfile}
                  className="mt-6 space-y-5"
                >
                  <div className="grid gap-5 sm:grid-cols-2">
                    <div className="sm:col-span-2">
                      <label
                        htmlFor="admin-name"
                        className="mb-2 block text-sm font-medium text-slate-700"
                      >
                        Full Name *
                      </label>
                      <div className="relative">
                        <UserRound
                          size={17}
                          className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                        />
                        <input
                          id="admin-name"
                          required
                          maxLength={100}
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          className="w-full rounded-xl border border-slate-200 py-3 pl-10 pr-4 text-sm text-slate-800 outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
                        />
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="admin-email"
                        className="mb-2 block text-sm font-medium text-slate-700"
                      >
                        Email Address *
                      </label>
                      <div className="relative">
                        <Mail
                          size={17}
                          className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                        />
                        <input
                          id="admin-email"
                          type="email"
                          required
                          maxLength={150}
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          className="w-full rounded-xl border border-slate-200 py-3 pl-10 pr-4 text-sm text-slate-800 outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
                        />
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="admin-phone"
                        className="mb-2 block text-sm font-medium text-slate-700"
                      >
                        Phone Number
                      </label>
                      <div className="relative">
                        <Phone
                          size={17}
                          className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                        />
                        <input
                          id="admin-phone"
                          type="tel"
                          maxLength={20}
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          placeholder="Enter phone number"
                          className="w-full rounded-xl border border-slate-200 py-3 pl-10 pr-4 text-sm text-slate-800 outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="mb-2 block text-sm font-medium text-slate-700">
                        Role
                      </label>
                      <input
                        readOnly
                        value={formatRole(profile.role)}
                        className="w-full cursor-not-allowed rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-medium text-slate-600"
                      />
                    </div>

                    <div>
                      <label className="mb-2 block text-sm font-medium text-slate-700">
                        Account Status
                      </label>
                      <input
                        readOnly
                        value={profile.account_status}
                        className="w-full cursor-not-allowed rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-medium capitalize text-slate-600"
                      />
                    </div>
                  </div>

                  <div className="flex justify-end border-t border-slate-100 pt-5">
                    <button
                      type="submit"
                      disabled={savingProfile}
                      className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-5 py-3 text-sm font-semibold text-white transition hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      <Save size={17} />
                      {savingProfile ? "Saving..." : "Save Changes"}
                    </button>
                  </div>
                </form>
              </div>
            )}

            {activeTab === "password" && (
              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  Change Password
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Manage your password via Firebase Authentication.
                </p>

                {!firebaseUser ? (
                  <div className="mt-6 rounded-xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-800">
                    <p className="font-semibold">
                      No active Firebase session detected.
                    </p>
                    <p className="mt-1">
                      You can still request a password reset email to{" "}
                      <span className="font-semibold">{profile.email}</span>.
                    </p>
                    <button
                      type="button"
                      onClick={handleSendResetEmail}
                      disabled={sendingReset}
                      className="mt-4 rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60"
                    >
                      {sendingReset
                        ? "Sending..."
                        : "Send Password Reset Email"}
                    </button>
                  </div>
                ) : !hasPasswordProvider ? (
                  <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-5 text-sm text-slate-700">
                    <p className="font-semibold text-slate-900">
                      Signed in with {providerLabel}
                    </p>
                    <p className="mt-1 text-slate-600">
                      Your password is managed directly by your sign-in provider
                      and cannot be changed here.
                    </p>
                  </div>
                ) : (
                  <form
                    onSubmit={handleChangePassword}
                    className="mt-6 max-w-lg space-y-5"
                  >
                    <div>
                      <label
                        htmlFor="current-password"
                        className="mb-2 block text-sm font-medium text-slate-700"
                      >
                        Current Password
                      </label>
                      <input
                        id="current-password"
                        type="password"
                        required
                        autoComplete="current-password"
                        value={currentPassword}
                        onChange={(e) => setCurrentPassword(e.target.value)}
                        className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="new-password"
                        className="mb-2 block text-sm font-medium text-slate-700"
                      >
                        New Password
                      </label>
                      <input
                        id="new-password"
                        type="password"
                        required
                        minLength={8}
                        autoComplete="new-password"
                        value={newPassword}
                        onChange={(e) => {
                          const value = e.target.value;
                          setNewPassword(value);
                          setNewPasswordError(
                            value && !isValidPassword(value)
                              ? PASSWORD_VALIDATION_MESSAGE
                              : "",
                          );
                          if (confirmPassword) {
                            setConfirmPasswordError(
                              value !== confirmPassword
                                ? "New passwords do not match."
                                : "",
                            );
                          }
                        }}
                        aria-invalid={Boolean(newPasswordError)}
                        aria-describedby={
                          newPasswordError ? "admin-new-password-error" : undefined
                        }
                        className={`w-full rounded-xl border px-4 py-3 text-sm outline-none focus:ring-2 ${
                          newPasswordError
                            ? "border-red-400 focus:border-red-500 focus:ring-red-100"
                            : "border-slate-200 focus:border-teal-600 focus:ring-teal-100"
                        }`}
                      />
                      {newPasswordError && (
                        <p
                          id="admin-new-password-error"
                          role="alert"
                          className="mt-2 text-xs font-semibold text-red-600"
                        >
                          {newPasswordError}
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="confirm-password"
                        className="mb-2 block text-sm font-medium text-slate-700"
                      >
                        Confirm New Password
                      </label>
                      <input
                        id="confirm-password"
                        type="password"
                        required
                        minLength={8}
                        autoComplete="new-password"
                        value={confirmPassword}
                        onChange={(e) => {
                          const value = e.target.value;
                          setConfirmPassword(value);
                          setConfirmPasswordError(
                            value && newPassword !== value
                              ? "New passwords do not match."
                              : "",
                          );
                        }}
                        aria-invalid={Boolean(confirmPasswordError)}
                        aria-describedby={
                          confirmPasswordError
                            ? "admin-confirm-password-error"
                            : undefined
                        }
                        className={`w-full rounded-xl border px-4 py-3 text-sm outline-none focus:ring-2 ${
                          confirmPasswordError
                            ? "border-red-400 focus:border-red-500 focus:ring-red-100"
                            : "border-slate-200 focus:border-teal-600 focus:ring-teal-100"
                        }`}
                      />
                      {confirmPasswordError && (
                        <p
                          id="admin-confirm-password-error"
                          role="alert"
                          className="mt-2 text-xs font-semibold text-red-600"
                        >
                          {confirmPasswordError}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-5">
                      <button
                        type="button"
                        onClick={handleSendResetEmail}
                        disabled={sendingReset}
                        className="text-sm font-semibold text-teal-700 hover:text-teal-900 disabled:opacity-50"
                      >
                        {sendingReset
                          ? "Sending reset email..."
                          : "Send reset email instead"}
                      </button>

                      <button
                        type="submit"
                        disabled={changingPassword}
                        className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-5 py-3 text-sm font-semibold text-white transition hover:bg-teal-800 disabled:opacity-60"
                      >
                        <KeyRound size={17} />
                        {changingPassword ? "Updating..." : "Update Password"}
                      </button>
                    </div>
                  </form>
                )}
              </div>
            )}

            {activeTab === "settings" && (
              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  Account Settings
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Read-only security and account details from your active
                  session.
                </p>

                <div className="mt-6 grid gap-4 sm:grid-cols-2">
                  <div className="rounded-xl border border-slate-100 bg-slate-50 p-4 sm:col-span-2">
                    <p className="text-xs font-medium text-slate-400">
                      Account ID
                    </p>
                    <p className="mt-1 break-all font-mono text-sm text-slate-800">
                      {profile.id}
                    </p>
                  </div>

                  <div className="rounded-xl border border-slate-100 bg-slate-50 p-4">
                    <p className="text-xs font-medium text-slate-400">Role</p>
                    <p className="mt-1 text-sm font-semibold text-slate-800">
                      {formatRole(profile.role)}
                    </p>
                  </div>

                  <div className="rounded-xl border border-slate-100 bg-slate-50 p-4">
                    <p className="text-xs font-medium text-slate-400">
                      Account Status
                    </p>
                    <p className="mt-1 text-sm font-semibold capitalize text-slate-800">
                      {profile.account_status}
                    </p>
                  </div>

                  <div className="rounded-xl border border-slate-100 bg-slate-50 p-4 sm:col-span-2">
                    <p className="text-xs font-medium text-slate-400">
                      Authentication Provider
                    </p>
                    <p className="mt-1 text-sm font-semibold text-slate-800">
                      {providerLabel}
                    </p>
                  </div>

                  <div className="flex items-start gap-3 rounded-xl border border-slate-100 bg-slate-50 p-4">
                    <CalendarDays
                      size={17}
                      className="mt-0.5 shrink-0 text-teal-700"
                    />
                    <div>
                      <p className="text-xs font-medium text-slate-400">
                        Created At
                      </p>
                      <p className="mt-1 text-sm text-slate-800">
                        {formatDate(profile.created_at)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3 rounded-xl border border-slate-100 bg-slate-50 p-4">
                    <CalendarDays
                      size={17}
                      className="mt-0.5 shrink-0 text-teal-700"
                    />
                    <div>
                      <p className="text-xs font-medium text-slate-400">
                        Last Updated
                      </p>
                      <p className="mt-1 text-sm text-slate-800">
                        {formatDate(profile.updated_at)}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="mt-6 flex flex-wrap justify-between gap-3 border-t border-slate-100 pt-5">
                  <button
                    type="button"
                    onClick={loadProfile}
                    disabled={loading}
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <RefreshCw size={16} />
                    Refresh Account Data
                  </button>

                  <button
                    type="button"
                    onClick={handleLogout}
                    disabled={loggingOut}
                    className="inline-flex items-center gap-2 rounded-xl bg-red-50 px-4 py-2.5 text-sm font-semibold text-red-600 hover:bg-red-100 disabled:opacity-50"
                  >
                    <LogOut size={16} />
                    {loggingOut ? "Logging out..." : "Sign Out"}
                  </button>
                </div>
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}

export default function AdminProfilePage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center p-10">
          <div className="h-9 w-9 animate-spin rounded-full border-4 border-teal-700 border-t-transparent" />
        </div>
      }
    >
      <AdminProfileContent />
    </Suspense>
  );
}
