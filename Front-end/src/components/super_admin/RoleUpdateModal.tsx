'use client';

import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from 'react';

import {
  X,
  ShieldCheck,
  ShoppingBag,
  UserCog,
  UserRound,
  Check,
  CircleAlert,
  LoaderCircle,
  ArrowRight,
} from 'lucide-react';

import type {
  User,
  UserRole,
} from '@/lib/super-admin-types';

type EditableRole = 'customer' | 'admin';

type RoleUpdateModalProps = {
  user: User;
  users: User[];
  currentUserId: string;
  targetRole?: EditableRole;
  onClose: () => void;
  onSave: (updatedUser: User) => Promise<void>;
};

const roleOptions = [
  {
    value: 'customer' as const,
    label: 'Customer',
    description:
      'Browse products, manage cart and place orders.',
    icon: ShoppingBag,
    style: 'bg-success-soft text-success',
  },
  {
    value: 'admin' as const,
    label: 'Admin',
    description:
      'Manage products, categories, stock and orders.',
    icon: UserCog,
    style: 'bg-soft-aqua text-brand-teal',
  },
];

const roleLabels: Record<UserRole, string> = {
  customer: 'Customer',
  admin: 'Admin',
  super_admin: 'Super Admin',
};

const roleStyles: Record<UserRole, string> = {
  customer: 'bg-page-bg text-text-secondary border border-border-subtle',
  admin: 'bg-soft-aqua text-brand-teal',
  super_admin: 'bg-text-heading text-white',
};

const statusStyles = {
  active: 'bg-success-soft text-success',
  inactive: 'bg-warning-soft text-warning',
  banned: 'bg-error-soft text-error',
};

export default function RoleUpdateModal({
  user,
  currentUserId,
  targetRole,
  onClose,
  onSave,
}: RoleUpdateModalProps) {
  const dialogRef =
    useRef<HTMLDialogElement>(null);

  const [selectedRole, setSelectedRole] =
    useState<EditableRole>(
      targetRole ??
        (user.role === 'admin' ? 'admin' : 'customer')
    );

  const [saving, setSaving] = useState(false);

  const [error, setError] = useState('');

  useEffect(() => {
    const dialog = dialogRef.current;

    dialog?.showModal();

    return () => {
      dialog?.close();
    };
  }, []);

  const isSuperAdmin = user.role === 'super_admin';
  const isCurrentUser = user.id === currentUserId;
  const isBanned = user.account_status === 'banned';
  const isBlocked = isSuperAdmin || isCurrentUser || isBanned;

  const isConfirmationMode = Boolean(targetRole);
  const isPromotingToAdmin = selectedRole === 'admin';

  const protectionMessage = isCurrentUser
    ? 'You cannot change your own role.'
    : isSuperAdmin
      ? 'Super Admin accounts are protected and cannot be demoted.'
      : isBanned
        ? 'Banned accounts cannot have their role changed. Unban the user first.'
        : '';

  const handleSubmit = async (
    event: FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    if (saving || isBlocked) return;

    setError('');

    if (selectedRole === user.role) {
      setError('Please select a different role.');
      return;
    }

    try {
      setSaving(true);

      const updatedUser: User = {
        ...user,
        role: selectedRole,
        // Explicitly preserve account_status so role changes never unban or alter status
        account_status: user.account_status,
        updated_at: new Date().toISOString(),
      };

      await onSave(updatedUser);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to update user role.'
      );
    } finally {
      setSaving(false);
    }
  };

  const modalTitle = isConfirmationMode
    ? isPromotingToAdmin
      ? 'Make Admin?'
      : 'Make Customer?'
    : 'Update User Role';

  const confirmLabel = saving
    ? 'Updating...'
    : isConfirmationMode
      ? isPromotingToAdmin
        ? 'Make Admin'
        : 'Make Customer'
      : 'Update Role';

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="role-modal-title"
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
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-soft-aqua text-brand-teal">
            {isConfirmationMode ? (
              isPromotingToAdmin ? (
                <UserCog size={22} />
              ) : (
                <UserRound size={22} />
              )
            ) : (
              <ShieldCheck size={22} />
            )}
          </div>

          <div>
            <h2
              id="role-modal-title"
              className="text-xl font-black text-text-heading"
            >
              {modalTitle}
            </h2>

            <p className="mt-1 text-xs text-text-secondary">
              {isConfirmationMode
                ? 'Please confirm this role change.'
                : 'Manage account permissions.'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          disabled={saving}
          aria-label="Close role window"
          className="rounded-xl p-2 text-text-secondary transition hover:bg-page-bg hover:text-error disabled:opacity-50"
        >
          <X size={21} />
        </button>
      </div>

      <form
        onSubmit={handleSubmit}
        className="space-y-5 p-6"
      >
        {/* Selected User */}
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
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm text-text-secondary">
                {isConfirmationMode ? 'Role Change' : 'Current Role'}
              </span>

              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`rounded-full px-3 py-1 text-xs font-bold ${
                    roleStyles[user.role]
                  }`}
                >
                  {roleLabels[user.role]}
                </span>

                {isConfirmationMode && targetRole && (
                  <>
                    <ArrowRight
                      size={14}
                      className="text-text-secondary"
                    />

                    <span
                      className={`rounded-full px-3 py-1 text-xs font-bold ${
                        roleStyles[targetRole]
                      }`}
                    >
                      {roleLabels[targetRole]}
                    </span>
                  </>
                )}
              </div>
            </div>

            <div className="flex items-center justify-between gap-2">
              <span className="text-sm text-text-secondary">
                Account Status
              </span>

              <span
                className={`rounded-full px-3 py-1 text-xs font-bold capitalize ${
                  statusStyles[user.account_status]
                }`}
              >
                {user.account_status}
              </span>
            </div>
          </div>
        </div>

        {/* Protection Message */}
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

        {/* Confirmation Message or Role Selector */}
        {isConfirmationMode ? (
          !isBlocked && (
            <p className="text-sm leading-6 text-text-secondary">
              {isPromotingToAdmin ? (
                <>
                  Are you sure you want to promote{' '}
                  <span className="font-bold text-text-heading">
                    {user.name}
                  </span>{' '}
                  to{' '}
                  <span className="font-bold text-brand-teal">
                    Admin
                  </span>
                  ? They will be able to manage products, categories,
                  stock, and orders.
                </>
              ) : (
                <>
                  Are you sure you want to change{' '}
                  <span className="font-bold text-text-heading">
                    {user.name}
                  </span>
                  &apos;s role to{' '}
                  <span className="font-bold text-brand-teal">
                    Customer
                  </span>
                  ? They will lose Admin dashboard access and keep
                  standard customer permissions.
                </>
              )}
            </p>
          )
        ) : (
          <fieldset disabled={saving || isBlocked}>
            <legend className="mb-3 text-sm font-bold text-text-heading">
              Select New Role
            </legend>

            <div className="space-y-3">
              {roleOptions.map((role) => {
                const Icon = role.icon;

                const isSelected =
                  selectedRole === role.value;

                return (
                  <label
                    key={role.value}
                    className={`relative flex cursor-pointer items-center gap-3 rounded-2xl border-2 p-4 transition focus-within:ring-2 focus-within:ring-brand-teal ${
                      isSelected
                        ? 'border-brand-teal bg-soft-aqua/30'
                        : 'border-border-subtle hover:border-brand-teal/50'
                    }`}
                  >
                    <input
                      type="radio"
                      name="role"
                      value={role.value}
                      checked={isSelected}
                      onChange={() => {
                        setSelectedRole(role.value);
                        setError('');
                      }}
                      className="sr-only"
                    />

                    <div
                      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${role.style}`}
                    >
                      <Icon size={21} />
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-bold text-text-heading">
                        {role.label}
                      </p>

                      <p className="mt-1 text-xs leading-5 text-text-secondary">
                        {role.description}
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
        )}

        {/* Action Buttons */}
        <div className="flex flex-wrap justify-end gap-3 border-t border-border-subtle pt-5">
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="rounded-xl border border-border-subtle px-5 py-3 text-sm font-bold text-text-secondary transition hover:bg-page-bg disabled:opacity-50"
          >
            {isBlocked ? 'Close' : 'Cancel'}
          </button>

          {!isBlocked && (
            <button
              type="submit"
              disabled={
                saving || selectedRole === user.role
              }
              className="flex items-center justify-center gap-2 rounded-xl bg-brand-teal px-5 py-3 text-sm font-bold text-white transition hover:bg-brand-teal-hover disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving ? (
                <LoaderCircle
                  size={17}
                  className="animate-spin"
                />
              ) : isPromotingToAdmin ? (
                <UserCog size={17} />
              ) : (
                <UserRound size={17} />
              )}

              {confirmLabel}
            </button>
          )}
        </div>
      </form>
    </dialog>
  );
}
