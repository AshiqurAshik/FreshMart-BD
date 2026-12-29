'use client';

import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from 'react';

import {
  X,
  Crown,
  UserRound,
  ArrowRight,
  CircleAlert,
  LoaderCircle,
} from 'lucide-react';

import type { VipCustomer } from '@/lib/super-admin-types';
import { formatCurrency } from '@/lib/super-admin-analytics-data';

type VipConfirmModalProps = {
  customer: VipCustomer;
  targetIsVip: boolean;
  onClose: () => void;
  onConfirm: (customer: VipCustomer, targetIsVip: boolean) => Promise<void>;
};

const statusStyles = {
  active: 'bg-success-soft text-success',
  inactive: 'bg-warning-soft text-warning',
  banned: 'bg-error-soft text-error',
};

export default function VipConfirmModal({
  customer,
  targetIsVip,
  onClose,
  onConfirm,
}: VipConfirmModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();

    return () => {
      dialog?.close();
    };
  }, []);

  const isEligible = !targetIsVip || customer.account_status === 'active';

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (saving || !isEligible) return;

    try {
      setSaving(true);
      setError('');
      await onConfirm(customer, targetIsVip);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to update VIP membership.',
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="vip-modal-title"
      onCancel={(event) => {
        event.preventDefault();
        if (!saving) {
          onClose();
        }
      }}
      className="fixed inset-0 m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-lg overflow-y-auto rounded-3xl border border-border-subtle bg-card-surface p-0 text-text-body shadow-2xl backdrop:bg-black/40 backdrop:backdrop-blur-sm"
    >
      {/* Modal Header */}
      <div className="flex items-center justify-between border-b border-border-subtle px-6 py-5">
        <div className="flex items-center gap-3">
          <div
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${
              targetIsVip
                ? 'bg-warning-soft text-warning'
                : 'bg-error-soft text-error'
            }`}
          >
            {targetIsVip ? <Crown size={22} /> : <UserRound size={22} />}
          </div>

          <div>
            <h2
              id="vip-modal-title"
              className="text-xl font-black text-text-heading"
            >
              {targetIsVip ? 'Make VIP Customer?' : 'Remove VIP Membership?'}
            </h2>

            <p className="mt-1 text-xs text-text-secondary">
              Please confirm this membership change.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          disabled={saving}
          aria-label="Close VIP confirmation"
          className="rounded-xl p-2 text-text-secondary transition hover:bg-page-bg hover:text-error disabled:opacity-50"
        >
          <X size={21} />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5 p-6">
        {/* Customer Summary */}
        <div className="rounded-2xl bg-page-bg p-4">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-soft-aqua text-lg font-black text-brand-teal">
              {customer.name.charAt(0).toUpperCase()}
            </div>

            <div className="min-w-0 flex-1">
              <p className="break-words font-bold text-text-heading">
                {customer.name}
              </p>

              <p className="mt-1 break-all text-xs text-text-secondary">
                {customer.email}
              </p>
            </div>
          </div>

          <div className="mt-4 space-y-3 border-t border-border-subtle pt-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm text-text-secondary">Membership</span>

              <div className="flex items-center gap-2">
                {customer.is_vip ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-warning-soft px-3 py-1 text-xs font-bold text-warning">
                    <Crown size={13} />
                    VIP
                  </span>
                ) : (
                  <span className="rounded-full border border-border-subtle bg-card-surface px-3 py-1 text-xs font-bold text-text-secondary">
                    Regular
                  </span>
                )}

                <ArrowRight size={14} className="text-text-secondary" />

                {targetIsVip ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-warning-soft px-3 py-1 text-xs font-bold text-warning">
                    <Crown size={13} />
                    VIP
                  </span>
                ) : (
                  <span className="rounded-full border border-border-subtle bg-card-surface px-3 py-1 text-xs font-bold text-text-secondary">
                    Regular
                  </span>
                )}
              </div>
            </div>

            <div className="flex items-center justify-between gap-2">
              <span className="text-sm text-text-secondary">Account Status</span>

              <span
                className={`rounded-full px-3 py-1 text-xs font-bold capitalize ${
                  statusStyles[customer.account_status]
                }`}
              >
                {customer.account_status}
              </span>
            </div>

            <div className="flex items-center justify-between gap-2">
              <span className="text-sm text-text-secondary">
                Orders / Spent
              </span>

              <span className="text-xs font-bold text-text-heading">
                {customer.total_orders.toLocaleString('en-BD')} orders ·{' '}
                {formatCurrency(customer.total_spent)}
              </span>
            </div>
          </div>
        </div>

        {/* Eligibility warning */}
        {!isEligible && (
          <div
            role="alert"
            className="flex items-start gap-3 rounded-xl bg-warning-soft p-4 text-sm text-warning"
          >
            <CircleAlert size={19} className="mt-0.5 shrink-0" />
            <p>
              {customer.account_status === 'banned'
                ? 'Banned customers cannot receive VIP membership.'
                : 'Inactive customers cannot receive VIP membership.'}
            </p>
          </div>
        )}

        {/* Confirmation Message */}
        {isEligible && (
          <p className="text-sm leading-6 text-text-secondary">
            {targetIsVip ? (
              <>
                Are you sure you want to assign{' '}
                <span className="font-bold text-warning">VIP membership</span>{' '}
                to{' '}
                <span className="font-bold text-text-heading">
                  {customer.name}
                </span>
                ? Their authentication role will remain{' '}
                <span className="font-bold text-text-heading">Customer</span>.
              </>
            ) : (
              <>
                Are you sure you want to remove VIP membership from{' '}
                <span className="font-bold text-text-heading">
                  {customer.name}
                </span>
                ? They will return to{' '}
                <span className="font-bold text-text-heading">Regular</span>{' '}
                customer membership.
              </>
            )}
          </p>
        )}

        {/* Error Message */}
        {error && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl border border-error-border bg-error-soft p-4 text-sm text-error"
          >
            <CircleAlert size={18} className="mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex flex-wrap justify-end gap-3 border-t border-border-subtle pt-5">
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="rounded-xl border border-border-subtle px-5 py-3 text-sm font-bold text-text-secondary transition hover:bg-page-bg disabled:opacity-50"
          >
            {isEligible ? 'Cancel' : 'Close'}
          </button>

          {isEligible && (
            <button
              type="submit"
              disabled={saving}
              className={`flex items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-bold text-white transition disabled:cursor-not-allowed disabled:opacity-50 ${
                targetIsVip
                  ? 'bg-brand-teal hover:bg-brand-teal-hover'
                  : 'bg-error hover:bg-error-hover'
              }`}
            >
              {saving ? (
                <LoaderCircle size={17} className="animate-spin" />
              ) : targetIsVip ? (
                <Crown size={17} />
              ) : (
                <UserRound size={17} />
              )}

              {saving
                ? 'Updating...'
                : targetIsVip
                  ? 'Make VIP'
                  : 'Remove VIP'}
            </button>
          )}
        </div>
      </form>
    </dialog>
  );
}
