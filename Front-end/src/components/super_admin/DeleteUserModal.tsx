'use client';

import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from 'react';

import {
  X,
  Trash2,
  CircleAlert,
  LoaderCircle,
  UserMinus,
  ShieldCheck,
} from 'lucide-react';

import type {
  User,
} from '@/lib/super-admin-types';

const statusStyles = {
  active: 'bg-success-soft text-success',
  inactive: 'bg-warning-soft text-warning',
  banned: 'bg-error-soft text-error',
};

type DeleteUserModalProps = {
  user: User;
  users: User[];
  currentUserId: string;
  hasOrders: boolean | null;
  onClose: () => void;
  onDelete: (user: User) => Promise<void>;
};

export default function DeleteUserModal({
  user,
  currentUserId,
  hasOrders,
  onClose,
  onDelete,
}: DeleteUserModalProps) {
  const dialogRef =
    useRef<HTMLDialogElement>(null);

  const [confirmed, setConfirmed] =
    useState(false);

  const [deleting, setDeleting] =
    useState(false);

  const [error, setError] = useState('');

  useEffect(() => {
    const dialog = dialogRef.current;

    dialog?.showModal();

    return () => {
      dialog?.close();
    };
  }, []);

  // Protect Super Admin accounts and the current logged-in user
  const isSuperAdmin =
    user.role === 'super_admin';

  const isCurrentUser =
    user.id === currentUserId;

  const isProtected =
    isCurrentUser || isSuperAdmin;

  const handleDelete = async (
    event: FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    if (deleting || isProtected) return;

    if (!confirmed) {
      setError('Please confirm your decision.');
      return;
    }

    try {
      setDeleting(true);
      setError('');

      await onDelete(user);
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : 'Unable to process this request.'
      );
    } finally {
      setDeleting(false);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="delete-modal-title"
      onCancel={(event) => {
        event.preventDefault();

        if (!deleting) {
          onClose();
        }
      }}
      className="fixed inset-0 m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-md overflow-y-auto rounded-3xl border border-border-subtle bg-card-surface p-0 text-text-body shadow-2xl backdrop:bg-black/40 backdrop:backdrop-blur-sm"
    >
      {/* Close Button */}
      <div className="flex justify-end px-5 pt-5">
        <button
          type="button"
          onClick={onClose}
          disabled={deleting}
          aria-label="Close confirmation"
          className="rounded-xl p-2 text-text-secondary transition hover:bg-page-bg hover:text-error disabled:opacity-50"
        >
          <X size={21} />
        </button>
      </div>

      <form
        onSubmit={handleDelete}
        className="space-y-5 px-6 pb-6"
      >
        {/* Confirmation Icon */}
        <div className="flex justify-center">
          <div
            className={`flex h-20 w-20 items-center justify-center rounded-full ${
              isProtected
                ? 'bg-soft-aqua text-brand-teal'
                : hasOrders === true
                  ? 'bg-warning-soft text-warning'
                  : 'bg-error-soft text-error'
            }`}
          >
            {isProtected ? (
              <ShieldCheck size={36} />
            ) : hasOrders === true ? (
              <UserMinus size={36} />
            ) : (
              <Trash2 size={36} />
            )}
          </div>
        </div>

        {/* Confirmation Heading */}
        <div className="text-center">
          <h2
            id="delete-modal-title"
            className="text-2xl font-black tracking-tight text-text-heading"
          >
            {isProtected
              ? 'Protected Account'
              : hasOrders === true
                ? 'Deactivate Account?'
                : hasOrders === null
                  ? 'Delete or Deactivate User?'
                  : 'Delete User?'}
          </h2>

          <p className="mt-3 text-sm leading-6 text-text-secondary">
            {isProtected
              ? 'This account is protected from removal.'
              : hasOrders === true
                ? 'This user has previous orders. Their account will be deactivated to preserve order history.'
                : hasOrders === null
                  ? 'If this user has previous orders in the database, their account will be deactivated to preserve order history. Otherwise, it will be permanently deleted.'
                  : 'Are you sure you want to permanently remove this user account?'}
          </p>
        </div>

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

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border-subtle pt-3">
            <span className="rounded-full bg-soft-aqua px-3 py-1 text-xs font-bold capitalize text-brand-teal">
              {user.role.replace('_', ' ')}
            </span>

            <span
              className={`rounded-full px-3 py-1 text-xs font-bold capitalize ${
                statusStyles[user.account_status]
              }`}
            >
              {user.account_status}
            </span>
          </div>

          {!isProtected && (
            <div className="mt-3 flex items-center justify-between gap-2 border-t border-border-subtle pt-3 text-xs">
              <span className="text-text-secondary">
                Proposed Action
              </span>

              <span
                className={`text-right font-bold ${
                  hasOrders === true ? 'text-warning' : 'text-error'
                }`}
              >
                {hasOrders === true
                  ? 'Deactivate Account'
                  : hasOrders === null
                    ? 'Deactivate if orders exist, else delete'
                    : 'Permanent Delete'}
              </span>
            </div>
          )}
        </div>

        {/* Safety Warning */}
        <div
          role="alert"
          className={`flex items-start gap-3 rounded-xl p-4 text-sm ${
            isProtected || hasOrders === true
              ? 'bg-warning-soft text-warning'
              : 'bg-error-soft text-error'
          }`}
        >
          <CircleAlert
            size={19}
            className="mt-0.5 shrink-0"
          />

          <p className="leading-6">
            {isCurrentUser
              ? 'You cannot delete your own account.'
              : isSuperAdmin
                ? 'Super Admin accounts are protected and cannot be deleted or deactivated.'
                : hasOrders === true
                  ? 'Previous orders will remain available. The account can be reactivated later.'
                  : hasOrders === null
                    ? 'Order history is verified securely on the server before removal. Permanent deletion cannot be undone.'
                    : 'This action is permanent and cannot be undone.'}
          </p>
        </div>

        {/* Confirmation Checkbox */}
        {!isProtected && (
          <label className="flex cursor-pointer items-start gap-3">
            <input
              type="checkbox"
              checked={confirmed}
              disabled={deleting}
              onChange={(event) => {
                setConfirmed(event.target.checked);
                setError('');
              }}
              className="mt-1 h-4 w-4 shrink-0 cursor-pointer accent-brand-teal"
            />

            <span className="text-sm font-medium leading-6 text-text-secondary">
              {hasOrders === true
                ? 'I understand that this account will be deactivated.'
                : hasOrders === null
                  ? 'I understand that this account will be deactivated or permanently deleted based on order history.'
                  : 'I understand that this account will be permanently deleted.'}
            </span>
          </label>
        )}

        {/* Error Message */}
        {error && (
          <p
            role="alert"
            className="text-sm font-semibold text-error"
          >
            {error}
          </p>
        )}

        {/* Confirmation Buttons */}
        <div className="flex flex-wrap justify-end gap-3 border-t border-border-subtle pt-5">
          <button
            type="button"
            disabled={deleting}
            onClick={onClose}
            className="rounded-xl border border-border-subtle px-5 py-3 text-sm font-bold text-text-secondary transition hover:bg-page-bg disabled:opacity-50"
          >
            {isProtected ? 'Close' : 'Cancel'}
          </button>

          {!isProtected && (
            <button
              type="submit"
              disabled={!confirmed || deleting}
              className={`flex items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-bold text-white transition disabled:cursor-not-allowed disabled:opacity-50 ${
                hasOrders === true
                  ? 'bg-warning hover:brightness-90'
                  : 'bg-error hover:bg-error-hover'
              }`}
            >
              {deleting ? (
                <LoaderCircle
                  size={17}
                  className="animate-spin"
                />
              ) : hasOrders === true ? (
                <UserMinus size={17} />
              ) : (
                <Trash2 size={17} />
              )}

              {deleting
                ? 'Processing...'
                : hasOrders === true
                  ? 'Deactivate'
                  : hasOrders === null
                    ? 'Confirm Action'
                    : 'Delete User'}
            </button>
          )}
        </div>
      </form>
    </dialog>
  );
}