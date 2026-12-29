'use client';

import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from 'react';

import {
  X,
  UserCheck,
  UserMinus,
  Ban,
  Check,
  CircleAlert,
  LoaderCircle,
  ArrowRight,
  ChevronDown,
} from 'lucide-react';

import {
  BAN_REASONS,
  type AccountStatus,
  type BanReason,
  type BanStatusPayload,
  type User,
  type UserRole,
} from '@/lib/super-admin-types';

type StatusUpdateModalProps = {
  user: User;
  users: User[];
  currentUserId: string;
  targetStatus?: AccountStatus;
  onClose: () => void;
  onSave: (
    updatedUser: User,
    banPayload?: BanStatusPayload,
  ) => Promise<void>;
};

const MAX_BAN_DETAILS_LENGTH = 500;

const statusOptions = [
  {
    value: 'active' as const,
    label: 'Active',
    description:
      'Allow the user to access authorized features.',
    icon: UserCheck,
    style: 'bg-success-soft text-success',
  },
  {
    value: 'inactive' as const,
    label: 'Inactive',
    description:
      'Temporarily disable account access.',
    icon: UserMinus,
    style: 'bg-warning-soft text-warning',
  },
  {
    value: 'banned' as const,
    label: 'Banned',
    description:
      'Restrict account access until unbanned.',
    icon: Ban,
    style: 'bg-error-soft text-error',
  },
];

const statusStyles: Record<AccountStatus, string> = {
  active: 'bg-success-soft text-success',
  inactive: 'bg-warning-soft text-warning',
  banned: 'bg-error-soft text-error',
};

const roleLabels: Record<UserRole, string> = {
  customer: 'Customer',
  admin: 'Admin',
  super_admin: 'Super Admin',
};

export default function StatusUpdateModal({
  user,
  currentUserId,
  targetStatus,
  onClose,
  onSave,
}: StatusUpdateModalProps) {
  const dialogRef =
    useRef<HTMLDialogElement>(null);

  const [selectedStatus, setSelectedStatus] =
    useState<AccountStatus>(
      targetStatus ?? user.account_status
    );

  const [banReason, setBanReason] = useState<BanReason | ''>('');
  const [banDetails, setBanDetails] = useState('');
  const [reasonTouched, setReasonTouched] = useState(false);
  const [detailsTouched, setDetailsTouched] = useState(false);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const dialog = dialogRef.current;

    dialog?.showModal();

    return () => {
      dialog?.close();
    };
  }, []);

  const resetBanFields = () => {
    setBanReason('');
    setBanDetails('');
    setReasonTouched(false);
    setDetailsTouched(false);
  };

  const handleClose = () => {
    if (saving) return;
    resetBanFields();
    setError('');
    onClose();
  };

  const isSuperAdmin = user.role === 'super_admin';
  const isCurrentUser = user.id === currentUserId;
  const isBlocked = isSuperAdmin || isCurrentUser;

  const isConfirmationMode = Boolean(targetStatus);
  const isUnbanning =
    user.account_status === 'banned' &&
    selectedStatus === 'active';
  const isBanning = selectedStatus === 'banned';
  const isDeactivating = selectedStatus === 'inactive';

  const trimmedDetails = banDetails.trim();
  const isDetailsRequired = isBanning && banReason === 'Other';

  const reasonError =
    isBanning && !banReason
      ? 'Please select a ban reason.'
      : '';

  const detailsError =
    isBanning && banDetails.length > MAX_BAN_DETAILS_LENGTH
      ? `Additional details cannot exceed ${MAX_BAN_DETAILS_LENGTH} characters.`
      : isDetailsRequired && trimmedDetails.length === 0
        ? 'Additional details are required when Other is selected.'
        : '';

  const isBanFormValid = !isBanning || (!reasonError && !detailsError);

  const protectionMessage = isCurrentUser
    ? 'You cannot change your own account status.'
    : isSuperAdmin
      ? 'Super Admin accounts are protected and cannot be banned or deactivated.'
      : '';

  const theme = isBanning
    ? {
        iconBg: 'bg-error-soft text-error',
        alertBg: 'bg-error-soft text-error',
        buttonBg: 'bg-error hover:bg-error-hover',
        Icon: Ban,
      }
    : isDeactivating
      ? {
          iconBg: 'bg-warning-soft text-warning',
          alertBg: 'bg-warning-soft text-warning',
          buttonBg: 'bg-warning hover:brightness-90',
          Icon: UserMinus,
        }
      : {
          iconBg: 'bg-success-soft text-success',
          alertBg: 'bg-success-soft text-success',
          buttonBg: 'bg-success hover:brightness-90',
          Icon: UserCheck,
        };

  const modalTitle = isConfirmationMode
    ? isBanning
      ? 'Ban User?'
      : isDeactivating
        ? 'Deactivate Account?'
        : isUnbanning
          ? 'Unban User?'
          : 'Activate Account?'
    : 'Account Status';

  const modalSubtitle = isConfirmationMode
    ? isBanning
      ? 'This will immediately restrict account access.'
      : isDeactivating
        ? 'This account will be temporarily disabled.'
        : isUnbanning
          ? 'Restore access for this banned account.'
          : 'Restore access for this inactive account.'
    : 'Control user account access.';

  const confirmLabel = saving
    ? 'Updating...'
    : isBanning
      ? 'Ban User'
      : isDeactivating
        ? 'Deactivate Account'
        : isUnbanning
          ? 'Unban User'
          : 'Activate Account';

  const handleSubmit = async (
    event: FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    if (saving || isBlocked) return;

    setError('');

    if (selectedStatus === user.account_status) {
      setError('Please select a different status.');
      return;
    }

    if (isBanning) {
      setReasonTouched(true);
      setDetailsTouched(true);

      if (reasonError || detailsError) {
        return;
      }
    }

    try {
      setSaving(true);

      const updatedUser: User = {
        ...user,
        account_status: selectedStatus,
        updated_at: new Date().toISOString(),
      };

      const banPayload: BanStatusPayload | undefined = isBanning
        ? {
            ban_reason: banReason as BanReason,
            ...(trimmedDetails.length > 0
              ? { ban_details: trimmedDetails }
              : {}),
          }
        : undefined;

      await onSave(updatedUser, banPayload);
      resetBanFields();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to update account status.'
      );
    } finally {
      setSaving(false);
    }
  };

  const HeaderIcon = isConfirmationMode ? theme.Icon : UserCheck;

  const banFieldsBlock = isBanning && !isBlocked && (
    <div className="space-y-4">
      {/* Ban Reason Dropdown */}
      <div>
        <label
          htmlFor="ban-reason-select"
          className="mb-2 block text-sm font-bold text-text-heading"
        >
          Ban Reason
          <span className="ml-1 text-error">*</span>
        </label>

        <div className="relative">
          <select
            id="ban-reason-select"
            value={banReason}
            disabled={saving}
            required
            aria-invalid={Boolean(reasonTouched && reasonError)}
            aria-describedby={
              reasonTouched && reasonError
                ? 'ban-reason-error'
                : undefined
            }
            onChange={(event) => {
              setBanReason(event.target.value as BanReason | '');
              setReasonTouched(true);
              setError('');
            }}
            onBlur={() => setReasonTouched(true)}
            className={`w-full cursor-pointer appearance-none rounded-xl border bg-page-bg py-3 pl-4 pr-10 text-sm font-semibold text-text-heading outline-none transition focus:bg-white focus:ring-2 ${
              reasonTouched && reasonError
                ? 'border-error focus:border-error focus:ring-error-soft'
                : 'border-border-subtle focus:border-brand-teal focus:ring-soft-aqua'
            }`}
          >
            <option value="">Select a ban reason...</option>
            {BAN_REASONS.map((reason) => (
              <option key={reason} value={reason}>
                {reason}
              </option>
            ))}
          </select>

          <ChevronDown
            size={18}
            className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-text-secondary"
          />
        </div>

        {reasonTouched && reasonError && (
          <p
            id="ban-reason-error"
            role="alert"
            className="mt-1.5 flex items-center gap-1.5 text-xs font-semibold text-error"
          >
            <CircleAlert size={14} className="shrink-0" />
            {reasonError}
          </p>
        )}
      </div>

      {/* Additional Details Textarea */}
      <div>
        <div className="mb-2 flex items-center justify-between gap-2">
          <label
            htmlFor="ban-details-textarea"
            className="text-sm font-bold text-text-heading"
          >
            Additional Details
            {isDetailsRequired ? (
              <span className="ml-1 text-error">*</span>
            ) : (
              <span className="ml-1.5 text-xs font-medium text-text-secondary">
                (Optional)
              </span>
            )}
          </label>

          <span
            aria-live="polite"
            className={`text-xs font-semibold ${
              banDetails.length >= MAX_BAN_DETAILS_LENGTH
                ? 'text-error'
                : 'text-text-secondary'
            }`}
          >
            {banDetails.length} / {MAX_BAN_DETAILS_LENGTH}
          </span>
        </div>

        <textarea
          id="ban-details-textarea"
          rows={3}
          value={banDetails}
          disabled={saving}
          maxLength={MAX_BAN_DETAILS_LENGTH}
          required={isDetailsRequired}
          placeholder="Explain why this account is being banned..."
          aria-invalid={Boolean(detailsTouched && detailsError)}
          aria-describedby={
            detailsTouched && detailsError
              ? 'ban-details-error'
              : undefined
          }
          onChange={(event) => {
            setBanDetails(event.target.value);
            setDetailsTouched(true);
            setError('');
          }}
          onBlur={() => setDetailsTouched(true)}
          className={`w-full resize-none rounded-xl border bg-page-bg px-4 py-3 text-sm leading-6 text-text-heading outline-none transition placeholder:text-text-secondary/60 focus:bg-white focus:ring-2 ${
            detailsTouched && detailsError
              ? 'border-error focus:border-error focus:ring-error-soft'
              : 'border-border-subtle focus:border-brand-teal focus:ring-soft-aqua'
          }`}
        />

        {detailsTouched && detailsError && (
          <p
            id="ban-details-error"
            role="alert"
            className="mt-1.5 flex items-center gap-1.5 text-xs font-semibold text-error"
          >
            <CircleAlert size={14} className="shrink-0" />
            {detailsError}
          </p>
        )}
      </div>
    </div>
  );

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="status-modal-title"
      onCancel={(event) => {
        event.preventDefault();
        handleClose();
      }}
      className="fixed inset-0 m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-lg overflow-y-auto rounded-3xl border border-border-subtle bg-card-surface p-0 text-text-body shadow-2xl backdrop:bg-black/40 backdrop:backdrop-blur-sm"
    >
      {/* Modal Header */}
      <div className="flex items-center justify-between border-b border-border-subtle px-6 py-5">
        <div className="flex items-center gap-3">
          <div
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${
              isConfirmationMode
                ? theme.iconBg
                : 'bg-soft-aqua text-brand-teal'
            }`}
          >
            <HeaderIcon size={22} />
          </div>

          <div>
            <h2
              id="status-modal-title"
              className={`text-xl font-black ${
                isConfirmationMode && isBanning
                  ? 'text-error'
                  : 'text-text-heading'
              }`}
            >
              {modalTitle}
            </h2>

            <p className="mt-1 text-xs text-text-secondary">
              {modalSubtitle}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleClose}
          disabled={saving}
          aria-label="Close status window"
          className="rounded-xl p-2 text-text-secondary transition hover:bg-page-bg hover:text-error disabled:opacity-50"
        >
          <X size={21} />
        </button>
      </div>

      <form
        onSubmit={handleSubmit}
        noValidate
        className="space-y-5 p-6"
      >
        {/* User Information */}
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

          <div className="mt-4 space-y-3 border-t border-border-subtle pt-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm text-text-secondary">
                Current Role
              </span>

              <span className="rounded-full bg-soft-aqua px-3 py-1 text-xs font-bold text-brand-teal">
                {roleLabels[user.role]}
              </span>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm text-text-secondary">
                {isConfirmationMode ? 'Status Change' : 'Current Status'}
              </span>

              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`rounded-full px-3 py-1 text-xs font-bold capitalize ${
                    statusStyles[user.account_status]
                  }`}
                >
                  {user.account_status}
                </span>

                {isConfirmationMode && targetStatus && (
                  <>
                    <ArrowRight
                      size={14}
                      className="text-text-secondary"
                    />

                    <span
                      className={`rounded-full px-3 py-1 text-xs font-bold capitalize ${
                        statusStyles[targetStatus]
                      }`}
                    >
                      {targetStatus}
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Account Protection */}
        {isBlocked && (
          <div
            role="alert"
            className="flex items-start gap-3 rounded-xl bg-warning-soft p-4 text-sm text-warning"
          >
            <CircleAlert
              size={19}
              className="mt-0.5 shrink-0"
            />

            <p>{protectionMessage}</p>
          </div>
        )}

        {/* Error Message */}
        {error && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl border border-error-border bg-error-soft p-4 text-sm text-error"
          >
            <CircleAlert
              size={18}
              className="mt-0.5 shrink-0"
            />

            <span>{error}</span>
          </div>
        )}

        {/* Confirmation Message or Status Selection */}
        {isConfirmationMode ? (
          !isBlocked && (
            <>
              <p className="text-sm leading-6 text-text-secondary">
                {isBanning ? (
                  <>
                    Are you sure you want to ban{' '}
                    <span className="font-bold text-text-heading">
                      {user.name}
                    </span>
                    ? They will lose access to FreshMart BD until a
                    Super Admin unbans their account.
                  </>
                ) : isDeactivating ? (
                  <>
                    Are you sure you want to deactivate{' '}
                    <span className="font-bold text-text-heading">
                      {user.name}
                    </span>
                    &apos;s account? They will temporarily lose access
                    and can be reactivated later.
                  </>
                ) : isUnbanning ? (
                  <>
                    Are you sure you want to unban{' '}
                    <span className="font-bold text-text-heading">
                      {user.name}
                    </span>
                    ? Their account status will be changed back to{' '}
                    <span className="font-bold text-success">
                      Active
                    </span>{' '}
                    and the current ban record will be cleared.
                  </>
                ) : (
                  <>
                    Are you sure you want to activate{' '}
                    <span className="font-bold text-text-heading">
                      {user.name}
                    </span>
                    &apos;s account? They will regain access to
                    authorized features.
                  </>
                )}
              </p>

              {/* Ban Reason & Details (before red warning message) */}
              {banFieldsBlock}

              {(isBanning || isDeactivating) && (
                <div
                  role="alert"
                  className={`flex items-start gap-3 rounded-xl p-4 text-sm ${theme.alertBg}`}
                >
                  <CircleAlert
                    size={19}
                    className="mt-0.5 shrink-0"
                  />

                  <p>
                    {isBanning
                      ? 'This account will remain restricted until a Super Admin restores access. Role changes are disabled while banned.'
                      : 'Previous order history and profile data will be safely preserved.'}
                  </p>
                </div>
              )}
            </>
          )
        ) : (
          <>
            <fieldset disabled={saving || isBlocked}>
              <legend className="mb-3 text-sm font-bold text-text-heading">
                Select Account Status
              </legend>

              <div className="space-y-3">
                {statusOptions.map((status) => {
                  const Icon = status.icon;

                  const isSelected =
                    selectedStatus === status.value;

                  return (
                    <label
                      key={status.value}
                      className={`relative flex cursor-pointer items-center gap-3 rounded-2xl border-2 p-4 transition focus-within:ring-2 focus-within:ring-brand-teal ${
                        isSelected
                          ? 'border-brand-teal bg-soft-aqua/30'
                          : 'border-border-subtle hover:border-brand-teal/50'
                      }`}
                    >
                      <input
                        type="radio"
                        name="account-status"
                        value={status.value}
                        checked={isSelected}
                        onChange={() => {
                          setSelectedStatus(status.value);
                          if (status.value !== 'banned') {
                            resetBanFields();
                          }
                          setError('');
                        }}
                        className="sr-only"
                      />

                      <div
                        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${status.style}`}
                      >
                        <Icon size={21} />
                      </div>

                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-bold text-text-heading">
                          {status.label}
                        </p>

                        <p className="mt-1 text-xs leading-5 text-text-secondary">
                          {status.description}
                        </p>
                      </div>

                      <div
                        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                          isSelected
                            ? 'border-brand-teal bg-brand-teal text-white'
                            : 'border-border-subtle'
                        }`}
                      >
                        {isSelected && <Check size={13} />}
                      </div>
                    </label>
                  );
                })}
              </div>
            </fieldset>

            {/* Ban Reason & Details (before red warning message) */}
            {banFieldsBlock}

            {selectedStatus !== user.account_status &&
              selectedStatus !== 'active' && (
                <div
                  className={`flex items-start gap-3 rounded-xl p-4 text-sm ${
                    selectedStatus === 'banned'
                      ? 'bg-error-soft text-error'
                      : 'bg-warning-soft text-warning'
                  }`}
                >
                  <CircleAlert
                    size={19}
                    className="mt-0.5 shrink-0"
                  />

                  <p>
                    {selectedStatus === 'banned'
                      ? 'This account will remain restricted until a Super Admin restores access.'
                      : 'This account will temporarily lose access to protected features.'}
                  </p>
                </div>
              )}
          </>
        )}

        {/* Action Buttons */}
        <div className="flex flex-wrap justify-end gap-3 border-t border-border-subtle pt-5">
          <button
            type="button"
            onClick={handleClose}
            disabled={saving}
            className="rounded-xl border border-border-subtle px-5 py-3 text-sm font-bold text-text-secondary transition hover:bg-page-bg disabled:opacity-50"
          >
            {isBlocked ? 'Close' : 'Cancel'}
          </button>

          {!isBlocked && (
            <button
              type="submit"
              disabled={
                saving ||
                selectedStatus === user.account_status ||
                !isBanFormValid
              }
              className={`flex items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-bold text-white transition disabled:cursor-not-allowed disabled:opacity-50 ${theme.buttonBg}`}
            >
              {saving ? (
                <LoaderCircle
                  size={17}
                  className="animate-spin"
                />
              ) : (
                <theme.Icon size={17} />
              )}

              {confirmLabel}
            </button>
          )}
        </div>
      </form>
    </dialog>
  );
}
