'use client';

import { useEffect, useRef } from 'react';

import {
  X,
  Ban,
  UserCheck,
  CalendarClock,
  ShieldAlert,
  FileText,
  UserRound,
} from 'lucide-react';

import type { User, UserRole } from '@/lib/super-admin-types';

type BanDetailsModalProps = {
  user: User;
  onClose: () => void;
  onUnban: (user: User) => void;
};

const roleLabels: Record<UserRole, string> = {
  customer: 'Customer',
  admin: 'Admin',
  super_admin: 'Super Admin',
};

function formatBanDate(dateValue?: string | null): string {
  if (!dateValue) return 'Not recorded';

  const parsed = new Date(dateValue);
  if (Number.isNaN(parsed.getTime())) {
    return 'Not recorded';
  }

  return parsed.toLocaleString('en-GB', {
    timeZone: 'Asia/Dhaka',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
}

export default function BanDetailsModal({
  user,
  onClose,
  onUnban,
}: BanDetailsModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();

    return () => {
      dialog?.close();
    };
  }, []);

  const bannedByDisplay =
    user.banned_by_name?.trim() ||
    user.banned_by?.trim() ||
    'Not recorded';

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="ban-details-modal-title"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      className="fixed inset-0 m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-lg overflow-y-auto rounded-3xl border border-border-subtle bg-card-surface p-0 text-text-body shadow-2xl backdrop:bg-black/40 backdrop:backdrop-blur-sm"
    >
      {/* Modal Header */}
      <div className="flex items-center justify-between border-b border-border-subtle px-6 py-5">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-error-soft text-error">
            <Ban size={22} />
          </div>

          <div>
            <h2
              id="ban-details-modal-title"
              className="text-xl font-black text-text-heading"
            >
              Ban Details
            </h2>

            <p className="mt-1 text-xs text-text-secondary">
              Administrative suspension record.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close ban details"
          className="rounded-xl p-2 text-text-secondary transition hover:bg-page-bg hover:text-error"
        >
          <X size={21} />
        </button>
      </div>

      <div className="space-y-5 p-6">
        {/* User Summary */}
        <div className="rounded-2xl bg-page-bg p-4">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-soft-aqua text-lg font-black text-brand-teal">
              {user.name.charAt(0).toUpperCase()}
            </div>

            <div className="min-w-0 flex-1">
              <p className="break-words font-bold text-text-heading">
                {user.name}
              </p>

              <p className="mt-1 break-all text-xs text-text-secondary">
                {user.email}
              </p>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border-subtle pt-3">
            <span className="rounded-full bg-soft-aqua px-3 py-1 text-xs font-bold text-brand-teal">
              {roleLabels[user.role]}
            </span>

            <span className="inline-flex items-center gap-1.5 rounded-full bg-error-soft px-3 py-1 text-xs font-bold text-error">
              <span className="h-2 w-2 rounded-full bg-error" />
              Banned
            </span>
          </div>
        </div>

        {/* Ban Record Details */}
        <div className="space-y-4">
          <div className="rounded-2xl border border-error-border bg-error-soft/60 p-4">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-error">
              <ShieldAlert size={15} className="shrink-0" />
              Ban Reason
            </div>

            <p className="mt-2 text-sm font-bold text-text-heading">
              {user.ban_reason?.trim() || 'Not recorded'}
            </p>
          </div>

          <div className="rounded-2xl border border-border-subtle bg-page-bg p-4">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-text-secondary">
              <FileText size={15} className="shrink-0 text-brand-teal" />
              Additional Details
            </div>

            <p className="mt-2 whitespace-pre-line break-words text-sm leading-6 text-text-heading">
              {user.ban_details?.trim() || 'No additional details provided.'}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-2xl border border-border-subtle bg-page-bg p-4">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-text-secondary">
                <UserRound size={14} className="shrink-0 text-brand-teal" />
                Banned By
              </div>

              <p className="mt-2 break-words text-sm font-bold text-text-heading">
                {bannedByDisplay}
              </p>
            </div>

            <div className="rounded-2xl border border-border-subtle bg-page-bg p-4">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-text-secondary">
                <CalendarClock size={14} className="shrink-0 text-brand-teal" />
                Banned On
              </div>

              <p className="mt-2 text-sm font-bold text-text-heading">
                {formatBanDate(user.banned_at)}
              </p>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap justify-end gap-3 border-t border-border-subtle pt-5">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-border-subtle px-5 py-3 text-sm font-bold text-text-secondary transition hover:bg-page-bg"
          >
            Close
          </button>

          <button
            type="button"
            onClick={() => onUnban(user)}
            className="flex items-center justify-center gap-2 rounded-xl bg-success px-5 py-3 text-sm font-bold text-white transition hover:brightness-90"
          >
            <UserCheck size={17} />
            Unban User
          </button>
        </div>
      </div>
    </dialog>
  );
}
