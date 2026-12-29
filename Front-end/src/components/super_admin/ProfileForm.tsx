'use client';

import {
  useState,
  type FormEvent,
} from 'react';

import {
  UserRound,
  Mail,
  Phone,
  PencilLine,
  Save,
  X,
  CircleAlert,
  LoaderCircle,
  LockKeyhole,
} from 'lucide-react';

import type {
  User,
} from '@/lib/super-admin-types';

type ProfileFormProps = {
  user: User;
  onSave: (payload: {
    name: string;
    email: string;
    phone?: string;
  }) => Promise<void>;
};

type ProfileFormData = {
  name: string;
  email: string;
  phone: string;
};

type FormErrors = Partial<
  Record<keyof ProfileFormData, string>
>;

export default function ProfileForm({
  user,
  onSave,
}: ProfileFormProps) {
  const originalPhone = (user.phone ?? '').trim();
  const hasExistingPhone = originalPhone !== '';

  const [isEditing, setIsEditing] =
    useState(false);

  const [saving, setSaving] =
    useState(false);

  const [errorMessage, setErrorMessage] =
    useState('');

  const [errors, setErrors] =
    useState<FormErrors>({});

  const [formData, setFormData] =
    useState<ProfileFormData>({
      name: user.name ?? '',
      email: user.email ?? '',
      phone: originalPhone,
    });

  // Enable profile editing with actual DB values
  const handleEdit = () => {
    setFormData({
      name: user.name ?? '',
      email: user.email ?? '',
      phone: originalPhone,
    });

    setErrors({});
    setErrorMessage('');
    setIsEditing(true);
  };

  // Update individual form fields
  const handleChange = (
    field: keyof ProfileFormData,
    value: string
  ) => {
    setFormData((previous) => ({
      ...previous,
      [field]: value,
    }));

    setErrors((previous) => ({
      ...previous,
      [field]: '',
    }));

    setErrorMessage('');
  };

  // Cancel editing and restore original database values
  const handleCancel = () => {
    setFormData({
      name: user.name ?? '',
      email: user.email ?? '',
      phone: originalPhone,
    });

    setErrors({});
    setErrorMessage('');
    setIsEditing(false);
  };

  // Validate profile information (backend also enforces uniqueness and DTO rules)
  const validateForm = () => {
    const newErrors: FormErrors = {};

    const name = formData.name.trim();
    const email = formData.email.trim();
    const phone = formData.phone.trim();

    // Full name validation
    if (!name) {
      newErrors.name = 'Full name is required.';
    } else if (name.length < 2) {
      newErrors.name =
        'Name must contain at least 2 characters.';
    } else if (name.length > 100) {
      newErrors.name =
        'Name cannot exceed 100 characters.';
    }

    // Email validation
    const emailPattern =
      /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!email) {
      newErrors.email =
        'Email address is required.';
    } else if (
      !emailPattern.test(email) ||
      email.length > 150
    ) {
      newErrors.email =
        'Please enter a valid email address.';
    }

    // Phone validation (optional when not previously set; validated when entered)
    const phonePattern = /^\+?[0-9\s()-]+$/;

    if (hasExistingPhone && !phone) {
      newErrors.phone =
        'Phone number cannot be empty.';
    } else if (
      phone &&
      (!phonePattern.test(phone) ||
        phone.length > 20 ||
        phone.replace(/\D/g, '').length < 7)
    ) {
      newErrors.phone =
        'Please enter a valid phone number.';
    }

    setErrors(newErrors);

    return Object.keys(newErrors).length === 0;
  };

  // Check whether any editable field has changed
  const hasChanges =
    formData.name.trim() !== (user.name ?? '').trim() ||
    formData.email.trim().toLowerCase() !==
      (user.email ?? '').trim().toLowerCase() ||
    formData.phone.trim() !== originalPhone;

  // Save profile information through backend API
  const handleSubmit = async (
    event: FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    if (saving || !isEditing || !hasChanges) {
      return;
    }

    setErrorMessage('');

    if (!validateForm()) {
      return;
    }

    try {
      setSaving(true);

      const trimmedName = formData.name.trim();
      const trimmedEmail = formData.email.trim();
      const trimmedPhone = formData.phone.trim();

      const payload: {
        name: string;
        email: string;
        phone?: string;
      } = {
        name: trimmedName,
        email: trimmedEmail,
      };

      if (trimmedPhone !== '') {
        payload.phone = trimmedPhone;
      }

      await onSave(payload);

      setIsEditing(false);
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : 'Unable to update profile information.'
      );
    } finally {
      setSaving(false);
    }
  };

  // Common input design
  const getInputStyle = (
    field: keyof ProfileFormData
  ) => {
    return `w-full rounded-xl border py-3.5 pl-11 pr-4 text-sm text-text-heading outline-none transition placeholder:text-text-secondary/60 ${
      !isEditing
        ? 'cursor-default border-transparent bg-page-bg font-semibold'
        : errors[field]
          ? 'border-error bg-error-soft focus:border-error focus:ring-2 focus:ring-error-soft'
          : 'border-border-subtle bg-card-surface focus:border-brand-teal focus:ring-2 focus:ring-soft-aqua'
    }`;
  };

  const showPhoneField = isEditing || hasExistingPhone;

  return (
    <section className="rounded-3xl border border-border-subtle bg-card-surface p-5 shadow-sm sm:p-7">
      {/* Form Heading */}
      <div className="mb-7 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-soft-aqua text-brand-teal">
            <UserRound size={23} />
          </div>

          <div>
            <h2 className="text-xl font-black text-text-heading">
              Personal Information
            </h2>

            <p className="mt-1 text-sm text-text-secondary">
              {isEditing
                ? 'Update your personal information.'
                : 'Your registered account details.'}
            </p>
          </div>
        </div>

        {/* Edit Profile Button */}
        {!isEditing && (
          <button
            type="button"
            onClick={handleEdit}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-soft-aqua px-5 py-3 text-sm font-bold text-brand-teal transition hover:bg-brand-teal hover:text-white"
          >
            <PencilLine size={17} />

            Edit Profile
          </button>
        )}
      </div>

      <form
        onSubmit={handleSubmit}
        noValidate
        className="space-y-6"
      >
        {/* Error Notification */}
        {errorMessage && (
          <div
            role="alert"
            className="flex items-start gap-3 rounded-2xl border border-error-border bg-error-soft p-4 text-error"
          >
            <CircleAlert
              size={19}
              className="mt-0.5 shrink-0"
            />

            <p className="text-sm font-semibold">
              {errorMessage}
            </p>
          </div>
        )}

        {/* Full Name */}
        {(isEditing || Boolean(user.name?.trim())) && (
          <div>
            <label
              htmlFor="profile-name"
              className="mb-2 block text-sm font-bold text-text-heading"
            >
              Full Name

              {isEditing && (
                <span className="ml-1 text-error">*</span>
              )}
            </label>

            <div className="relative">
              <UserRound
                size={19}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-text-secondary"
              />

              <input
                id="profile-name"
                type="text"
                value={isEditing ? formData.name : (user.name ?? '')}
                onChange={(event) =>
                  handleChange(
                    'name',
                    event.target.value
                  )
                }
                placeholder="Enter your full name"
                autoComplete="name"
                maxLength={100}
                readOnly={!isEditing}
                disabled={saving}
                required={isEditing}
                aria-invalid={Boolean(errors.name)}
                aria-describedby={
                  errors.name
                    ? 'profile-name-error'
                    : undefined
                }
                className={getInputStyle('name')}
              />
            </div>

            {errors.name && (
              <p
                id="profile-name-error"
                className="mt-2 flex items-center gap-1.5 text-xs font-semibold text-error"
              >
                <CircleAlert size={14} />

                {errors.name}
              </p>
            )}
          </div>
        )}

        {/* Email Address */}
        {(isEditing || Boolean(user.email?.trim())) && (
          <div>
            <label
              htmlFor="profile-email"
              className="mb-2 block text-sm font-bold text-text-heading"
            >
              Email Address

              {isEditing && (
                <span className="ml-1 text-error">*</span>
              )}
            </label>

            <div className="relative">
              <Mail
                size={19}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-text-secondary"
              />

              <input
                id="profile-email"
                type="email"
                value={isEditing ? formData.email : (user.email ?? '')}
                onChange={(event) =>
                  handleChange(
                    'email',
                    event.target.value
                  )
                }
                placeholder="Enter your email address"
                autoComplete="email"
                maxLength={150}
                readOnly={!isEditing}
                disabled={saving}
                required={isEditing}
                aria-invalid={Boolean(errors.email)}
                aria-describedby={
                  errors.email
                    ? 'profile-email-error'
                    : undefined
                }
                className={getInputStyle('email')}
              />
            </div>

            {errors.email && (
              <p
                id="profile-email-error"
                className="mt-2 flex items-center gap-1.5 text-xs font-semibold text-error"
              >
                <CircleAlert size={14} />

                {errors.email}
              </p>
            )}
          </div>
        )}

        {/* Phone Number — hidden when null/empty in view mode */}
        {showPhoneField && (
          <div>
            <label
              htmlFor="profile-phone"
              className="mb-2 block text-sm font-bold text-text-heading"
            >
              Phone Number

              {isEditing && hasExistingPhone && (
                <span className="ml-1 text-error">*</span>
              )}
            </label>

            <div className="relative">
              <Phone
                size={19}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-text-secondary"
              />

              <input
                id="profile-phone"
                type="tel"
                value={isEditing ? formData.phone : originalPhone}
                onChange={(event) =>
                  handleChange(
                    'phone',
                    event.target.value
                  )
                }
                placeholder="Enter your phone number"
                autoComplete="tel"
                maxLength={20}
                readOnly={!isEditing}
                disabled={saving}
                required={isEditing && hasExistingPhone}
                aria-invalid={Boolean(errors.phone)}
                aria-describedby={
                  errors.phone
                    ? 'profile-phone-error'
                    : undefined
                }
                className={getInputStyle('phone')}
              />
            </div>

            {errors.phone && (
              <p
                id="profile-phone-error"
                className="mt-2 flex items-center gap-1.5 text-xs font-semibold text-error"
              >
                <CircleAlert size={14} />

                {errors.phone}
              </p>
            )}
          </div>
        )}

        {/* Read-only Role & Status Notice */}
        <div className="flex items-start gap-3 rounded-2xl bg-soft-aqua/40 p-4">
          <LockKeyhole
            size={19}
            className="mt-0.5 shrink-0 text-brand-teal"
          />

          <p className="text-sm leading-6 text-text-secondary">
            Your account role and status are protected
            and cannot be changed through profile editing.
          </p>
        </div>

        {/* Form Action Buttons */}
        {isEditing && (
          <div className="flex flex-col-reverse gap-3 border-t border-border-subtle pt-5 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={handleCancel}
              disabled={saving}
              className="flex items-center justify-center gap-2 rounded-xl border border-border-subtle px-6 py-3.5 text-sm font-bold text-text-secondary transition hover:bg-page-bg disabled:cursor-not-allowed disabled:opacity-50"
            >
              <X size={17} />

              Cancel
            </button>

            <button
              type="submit"
              disabled={!hasChanges || saving}
              className="flex items-center justify-center gap-2 rounded-xl bg-brand-teal px-6 py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-brand-teal-hover hover:shadow-md disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving ? (
                <LoaderCircle
                  size={18}
                  className="animate-spin"
                />
              ) : (
                <Save size={18} />
              )}

              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        )}
      </form>
    </section>
  );
}
