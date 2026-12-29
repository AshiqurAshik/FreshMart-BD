'use client';

import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from 'react';

import {
  X,
  UserRound,
  Mail,
  Phone,
  Save,
  LoaderCircle,
  PencilLine,
  CircleAlert,
} from 'lucide-react';

import type {
  User,
} from '@/lib/super-admin-types';

type UserEditModalProps = {
  user: User;
  users: User[];
  onClose: () => void;
  onSave: (updatedUser: User) => Promise<void>;
};

export default function UserEditModal({
  user,
  users,
  onClose,
  onSave,
}: UserEditModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  const initialPhone = user.phone ?? '';

  const [formData, setFormData] = useState({
    name: user.name,
    email: user.email,
    phone: initialPhone,
  });

  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;

    dialog?.showModal();

    return () => {
      dialog?.close();
    };
  }, []);

  const handleChange = (
    field: keyof typeof formData,
    value: string
  ) => {
    setFormData((previous) => ({
      ...previous,
      [field]: value,
    }));

    setError('');
  };

  const handleSubmit = async (
    event: FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    if (saving) return;

    setError('');

    const name = formData.name.trim();
    const email = formData.email.trim();
    const phone = formData.phone.trim();
    const phoneRequired = initialPhone.trim() !== '';

    // Required field validation
    if (!name || !email || (phoneRequired && !phone)) {
      setError('Please fill in all required fields.');
      return;
    }

    // Name validation
    if (name.length > 100) {
      setError('Name cannot exceed 100 characters.');
      return;
    }

    // Email validation
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (
      !emailPattern.test(email) ||
      email.length > 150
    ) {
      setError('Please enter a valid email address.');
      return;
    }

    // Phone validation (when provided)
    const phonePattern = /^\+?[0-9\s()-]+$/;

    if (
      phone &&
      (!phonePattern.test(phone) ||
        phone.length > 20 ||
        phone.replace(/\D/g, '').length < 7)
    ) {
      setError('Please enter a valid phone number.');
      return;
    }

    // Duplicate email validation
    const emailExists = users.some(
      (item) =>
        item.id !== user.id &&
        item.email.toLowerCase() ===
          email.toLowerCase()
    );

    if (emailExists) {
      setError('This email address is already in use.');
      return;
    }

    try {
      setSaving(true);

      const updatedUser: User = {
        ...user,
        name,
        email,
        phone,
        updated_at: new Date().toISOString(),
      };

      await onSave(updatedUser);
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : 'Unable to update user information.'
      );
    } finally {
      setSaving(false);
    }
  };

  const hasChanges =
    formData.name.trim() !== user.name ||
    formData.email.trim() !== user.email ||
    formData.phone.trim() !== initialPhone;

  const inputStyle =
    'w-full rounded-xl border border-border-subtle bg-page-bg py-3 pl-11 pr-4 text-sm text-text-heading outline-none transition placeholder:text-text-secondary/60 focus:border-brand-teal focus:bg-white focus:ring-2 focus:ring-soft-aqua';

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="edit-user-title"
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
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-soft-aqua text-brand-teal">
            <PencilLine size={21} />
          </div>

          <div>
            <h2
              id="edit-user-title"
              className="text-xl font-black text-text-heading"
            >
              Edit User
            </h2>

            <p className="mt-1 text-xs text-text-secondary">
              Update personal information.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          disabled={saving}
          aria-label="Close edit window"
          className="rounded-xl p-2 text-text-secondary transition hover:bg-page-bg hover:text-error disabled:opacity-50"
        >
          <X size={21} />
        </button>
      </div>

      {/* Edit Form */}
      <form
        onSubmit={handleSubmit}
        className="space-y-5 p-6"
      >
        {/* User Information */}
        <div className="flex items-center gap-3 rounded-2xl bg-page-bg p-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-soft-aqua text-lg font-black text-brand-teal">
            {user.name.charAt(0).toUpperCase()}
          </div>

          <div className="min-w-0">
            <p className="truncate font-bold text-text-heading">
              {user.name}
            </p>

            <p className="mt-1 text-xs capitalize text-text-secondary">
              {user.role.replace('_', ' ')}
            </p>
          </div>
        </div>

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

        {/* Full Name */}
        <div>
          <label
            htmlFor="edit-name"
            className="mb-2 block text-sm font-bold text-text-heading"
          >
            Full Name
            <span className="ml-1 text-error">*</span>
          </label>

          <div className="relative">
            <UserRound
              size={18}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-text-secondary"
            />

            <input
              id="edit-name"
              type="text"
              value={formData.name}
              onChange={(event) =>
                handleChange('name', event.target.value)
              }
              placeholder="Enter full name"
              maxLength={100}
              disabled={saving}
              required
              className={inputStyle}
            />
          </div>
        </div>

        {/* Email Address */}
        <div>
          <label
            htmlFor="edit-email"
            className="mb-2 block text-sm font-bold text-text-heading"
          >
            Email Address
            <span className="ml-1 text-error">*</span>
          </label>

          <div className="relative">
            <Mail
              size={18}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-text-secondary"
            />

            <input
              id="edit-email"
              type="email"
              value={formData.email}
              onChange={(event) =>
                handleChange('email', event.target.value)
              }
              placeholder="Enter email address"
              maxLength={150}
              disabled={saving}
              required
              className={inputStyle}
            />
          </div>
        </div>

        {/* Phone Number */}
        <div>
          <label
            htmlFor="edit-phone"
            className="mb-2 block text-sm font-bold text-text-heading"
          >
            Phone Number
            {initialPhone.trim() !== '' && (
              <span className="ml-1 text-error">*</span>
            )}
          </label>

          <div className="relative">
            <Phone
              size={18}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-text-secondary"
            />

            <input
              id="edit-phone"
              type="tel"
              value={formData.phone}
              onChange={(event) =>
                handleChange('phone', event.target.value)
              }
              placeholder="Enter phone number"
              maxLength={20}
              disabled={saving}
              required={initialPhone.trim() !== ''}
              className={inputStyle}
            />
          </div>
        </div>

        {/* Form Buttons */}
        <div className="flex justify-end gap-3 border-t border-border-subtle pt-5">
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="rounded-xl border border-border-subtle px-5 py-3 text-sm font-bold text-text-secondary transition hover:bg-page-bg disabled:opacity-50"
          >
            Cancel
          </button>

          <button
            type="submit"
            disabled={saving || !hasChanges}
            className="flex items-center justify-center gap-2 rounded-xl bg-brand-teal px-5 py-3 text-sm font-bold text-white transition hover:bg-brand-teal-hover disabled:cursor-not-allowed disabled:opacity-50"
          >
            {saving ? (
              <LoaderCircle
                size={17}
                className="animate-spin"
              />
            ) : (
              <Save size={17} />
            )}

            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </form>
    </dialog>
  );
}