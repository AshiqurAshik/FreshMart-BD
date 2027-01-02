'use client';

import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from 'react';

import {
  UserRound,
  Mail,
  Phone,
  LockKeyhole,
  Eye,
  EyeOff,
  ShieldCheck,
  UserPlus,
  RotateCcw,
  CircleCheck,
  CircleAlert,
  Check,
  X,
  LoaderCircle,
  KeyRound,
} from 'lucide-react';
import {
  PASSWORD_VALIDATION_MESSAGE,
  isValidPassword,
} from '@/lib/auth-schema';

type AdminFormData = {
  name: string;
  email: string;
  phone: string;
  password: string;
  confirmPassword: string;
};

type FormErrors = Partial<
  Record<keyof AdminFormData, string>
>;

const initialForm: AdminFormData = {
  name: '',
  email: '',
  phone: '',
  password: '',
  confirmPassword: '',
};

// Temporary email records for frontend validation
// Replace with backend email verification in Part 6

const existingEmails = [
  'rahim@example.com',
  'nusrat@example.com',
  'arif@example.com',
  'sadia@example.com',
  'hasan@example.com',
  'rifat@example.com',
  'tanvir@example.com',
  'farhana@example.com',
  'imran@example.com',
  'ayesha@example.com',
  'mehedi@example.com',
  'sabbir@example.com',
  'mim@example.com',
  'rakib@example.com',
  'jannatul@example.com',
];

export default function CreateAdminForm() {
  const dialogRef =
    useRef<HTMLDialogElement>(null);

  const [formData, setFormData] =
    useState<AdminFormData>(initialForm);

  const [errors, setErrors] =
    useState<FormErrors>({});

  const [showPassword, setShowPassword] =
    useState(false);

  const [
    showConfirmPassword,
    setShowConfirmPassword,
  ] = useState(false);

  const [showConfirmation, setShowConfirmation] =
    useState(false);

  const [creating, setCreating] =
    useState(false);

  const [successMessage, setSuccessMessage] =
    useState('');

  const [errorMessage, setErrorMessage] =
    useState('');

  const [createdEmails, setCreatedEmails] =
    useState<string[]>([]);

  // Open and close confirmation modal
  useEffect(() => {
    const dialog = dialogRef.current;

    if (showConfirmation) {
      dialog?.showModal();
    } else {
      dialog?.close();
    }

    return () => {
      dialog?.close();
    };
  }, [showConfirmation]);

  // Update form fields
  const handleChange = (
    field: keyof AdminFormData,
    value: string
  ) => {
    setFormData((previous) => ({
      ...previous,
      [field]: value,
    }));

    setErrors((previous) => ({
      ...previous,
      [field]:
        field === 'password' && value && !isValidPassword(value)
          ? PASSWORD_VALIDATION_MESSAGE
          : '',
      ...(field === 'password'
        ? { confirmPassword: '' }
        : {}),
    }));

    setSuccessMessage('');
    setErrorMessage('');
  };

  // Password validation requirements
  const passwordRequirements = [
    {
      label: 'At least 8 characters',
      valid: formData.password.length >= 8,
    },
    {
      label: 'One uppercase letter',
      valid: /[A-Z]/.test(formData.password),
    },
    {
      label: 'One lowercase letter',
      valid: /[a-z]/.test(formData.password),
    },
    {
      label: 'One number',
      valid: /\d/.test(formData.password),
    },
    {
      label: 'One special character',
      valid: /[\W_]/.test(formData.password),
    },
  ];

  // Password strength calculation
  const passwordScore =
    passwordRequirements.filter(
      (requirement) => requirement.valid
    ).length;

  const getPasswordStrength = () => {
    if (!formData.password) {
      return {
        label: 'Enter password',
        color: 'text-text-secondary',
        background: 'bg-border-subtle',
      };
    }

    if (
      formData.password.length < 8 ||
      passwordScore <= 2
    ) {
      return {
        label: 'Weak',
        color: 'text-error',
        background: 'bg-error',
      };
    }

    if (passwordScore < 5) {
      return {
        label: 'Medium',
        color: 'text-warning',
        background: 'bg-warning',
      };
    }

    return {
      label: 'Requirements met',
      color: 'text-success',
      background: 'bg-success',
    };
  };

  const passwordStrength =
    getPasswordStrength();

  // Validate all form fields
  const validateForm = () => {
    const newErrors: FormErrors = {};

    const name = formData.name.trim();

    const email =
      formData.email.trim().toLowerCase();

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
    } else if (
      existingEmails.includes(email) ||
      createdEmails.includes(email)
    ) {
      newErrors.email =
        'This email address is already registered.';
    }

    // Bangladesh mobile number validation
    const phonePattern =
      /^(?:\+?88)?01[3-9]\d{8}$/;

    if (!phone) {
      newErrors.phone =
        'Phone number is required.';
    } else if (!phonePattern.test(phone)) {
      newErrors.phone =
        'Enter a valid Bangladesh mobile number.';
    }

    // Password validation
    if (!formData.password) {
      newErrors.password =
        'Password is required.';
    } else if (!isValidPassword(formData.password)) {
      newErrors.password = PASSWORD_VALIDATION_MESSAGE;
    }

    // Confirm password validation
    if (!formData.confirmPassword) {
      newErrors.confirmPassword =
        'Please confirm your password.';
    } else if (
      formData.password !==
      formData.confirmPassword
    ) {
      newErrors.confirmPassword =
        'Passwords do not match.';
    }

    setErrors(newErrors);

    return Object.keys(newErrors).length === 0;
  };

  // Reset form
  const handleReset = () => {
    setFormData(initialForm);
    setErrors({});
    setShowPassword(false);
    setShowConfirmPassword(false);
    setErrorMessage('');
    setSuccessMessage('');
    setShowConfirmation(false);
  };

  // Open confirmation modal
  const handleSubmit = (
    event: FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    if (creating) return;

    setSuccessMessage('');
    setErrorMessage('');

    if (!validateForm()) {
      return;
    }

    setShowConfirmation(true);
  };

  // Temporary frontend account creation
  // Replace with protected API request in Part 6

  const handleCreateAdmin = async () => {
    if (creating) return;

    try {
      setCreating(true);
      setErrorMessage('');

      if (!validateForm()) {
        setShowConfirmation(false);
        return;
      }

      const name = formData.name.trim();

      const email =
        formData.email.trim().toLowerCase();

      // Store only the temporary email for duplicate checks
      // Do not store passwords in browser storage

      setCreatedEmails((previous) => [
        ...previous,
        email,
      ]);

      setShowConfirmation(false);

      setFormData(initialForm);
      setErrors({});

      setShowPassword(false);
      setShowConfirmPassword(false);

      setSuccessMessage(
        `${name}'s Admin account passed validation successfully. Account creation is currently in frontend preview mode.`
      );
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : 'Unable to create Admin account.'
      );

      setShowConfirmation(false);
    } finally {
      setCreating(false);
    }
  };

  // Check whether form contains any values
  const hasFormData = Object.values(
    formData
  ).some((value) => value !== '');

  // Common input design
  const getInputStyle = (
    field: keyof AdminFormData
  ) => {
    return `w-full rounded-xl border bg-page-bg py-3.5 pl-11 pr-4 text-sm text-text-heading outline-none transition placeholder:text-text-secondary/60 focus:bg-white focus:ring-2 ${
      errors[field]
        ? 'border-error focus:border-error focus:ring-error-soft'
        : 'border-border-subtle focus:border-brand-teal focus:ring-soft-aqua'
    }`;
  };

  return (
    <>
      <form
        onSubmit={handleSubmit}
        noValidate
        className="space-y-6"
      >
        {/* Success Notification */}
        {successMessage && (
          <div
            role="status"
            className="flex items-start justify-between gap-3 rounded-2xl border border-success/20 bg-success-soft p-5"
          >
            <div className="flex items-start gap-3">
              <CircleCheck
                size={22}
                className="mt-0.5 shrink-0 text-success"
              />

              <div>
                <h3 className="font-bold text-success">
                  Validation Successful
                </h3>

                <p className="mt-1 text-sm leading-6 text-success">
                  {successMessage}
                </p>
              </div>
            </div>

            <button
              type="button"
              aria-label="Dismiss success message"
              onClick={() => setSuccessMessage('')}
              className="rounded-lg p-1 text-success transition hover:bg-white"
            >
              <X size={18} />
            </button>
          </div>
        )}

        {/* Error Notification */}
        {errorMessage && (
          <div
            role="alert"
            className="flex items-start gap-3 rounded-2xl border border-error-border bg-error-soft p-5 text-error"
          >
            <CircleAlert
              size={20}
              className="shrink-0"
            />

            <p className="text-sm font-semibold">
              {errorMessage}
            </p>
          </div>
        )}

        {/* Personal Information */}
        <section className="rounded-3xl border border-border-subtle bg-card-surface p-5 shadow-sm sm:p-7">
          <div className="mb-6 flex items-center gap-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-soft-aqua text-brand-teal">
              <UserRound size={23} />
            </div>

            <div>
              <h2 className="text-xl font-black text-text-heading">
                Personal Information
              </h2>

              <p className="mt-1 text-sm text-text-secondary">
                Enter the new administrator&apos;s details.
              </p>
            </div>
          </div>

          <div className="space-y-5">
            {/* Full Name */}
            <div>
              <label
                htmlFor="admin-name"
                className="mb-2 block text-sm font-bold text-text-heading"
              >
                Full Name
                <span className="ml-1 text-error">
                  *
                </span>
              </label>

              <div className="relative">
                <UserRound
                  size={19}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-text-secondary"
                />

                <input
                  id="admin-name"
                  type="text"
                  value={formData.name}
                  onChange={(event) =>
                    handleChange(
                      'name',
                      event.target.value
                    )
                  }
                  placeholder="Enter full name"
                  autoComplete="off"
                  maxLength={100}
                  required
                  aria-invalid={Boolean(errors.name)}
                  aria-describedby={
                    errors.name
                      ? 'admin-name-error'
                      : undefined
                  }
                  className={getInputStyle('name')}
                />
              </div>

              {errors.name && (
                <p
                  id="admin-name-error"
                  className="mt-2 flex items-center gap-1.5 text-xs font-semibold text-error"
                >
                  <CircleAlert size={14} />

                  {errors.name}
                </p>
              )}
            </div>

            {/* Email Address */}
            <div>
              <label
                htmlFor="admin-email"
                className="mb-2 block text-sm font-bold text-text-heading"
              >
                Email Address
                <span className="ml-1 text-error">
                  *
                </span>
              </label>

              <div className="relative">
                <Mail
                  size={19}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-text-secondary"
                />

                <input
                  id="admin-email"
                  type="email"
                  value={formData.email}
                  onChange={(event) =>
                    handleChange(
                      'email',
                      event.target.value
                    )
                  }
                  placeholder="admin@example.com"
                  autoComplete="off"
                  maxLength={150}
                  required
                  aria-invalid={Boolean(errors.email)}
                  aria-describedby={
                    errors.email
                      ? 'admin-email-error'
                      : undefined
                  }
                  className={getInputStyle('email')}
                />
              </div>

              {errors.email && (
                <p
                  id="admin-email-error"
                  className="mt-2 flex items-center gap-1.5 text-xs font-semibold text-error"
                >
                  <CircleAlert size={14} />

                  {errors.email}
                </p>
              )}
            </div>

            {/* Phone Number */}
            <div>
              <label
                htmlFor="admin-phone"
                className="mb-2 block text-sm font-bold text-text-heading"
              >
                Phone Number
                <span className="ml-1 text-error">
                  *
                </span>
              </label>

              <div className="relative">
                <Phone
                  size={19}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-text-secondary"
                />

                <input
                  id="admin-phone"
                  type="tel"
                  value={formData.phone}
                  onChange={(event) =>
                    handleChange(
                      'phone',
                      event.target.value
                    )
                  }
                  placeholder="01XXXXXXXXX"
                  autoComplete="off"
                  maxLength={14}
                  required
                  aria-invalid={Boolean(errors.phone)}
                  aria-describedby="admin-phone-help"
                  className={getInputStyle('phone')}
                />
              </div>

              {errors.phone ? (
                <p
                  id="admin-phone-help"
                  className="mt-2 flex items-center gap-1.5 text-xs font-semibold text-error"
                >
                  <CircleAlert size={14} />

                  {errors.phone}
                </p>
              ) : (
                <p
                  id="admin-phone-help"
                  className="mt-2 text-xs text-text-secondary"
                >
                  Example: 017XXXXXXXX or +88017XXXXXXXX
                </p>
              )}
            </div>
          </div>
        </section>

        {/* Account Security */}
        <section className="rounded-3xl border border-border-subtle bg-card-surface p-5 shadow-sm sm:p-7">
          <div className="mb-6 flex items-center gap-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-soft-aqua text-brand-teal">
              <KeyRound size={23} />
            </div>

            <div>
              <h2 className="text-xl font-black text-text-heading">
                Account Security
              </h2>

              <p className="mt-1 text-sm text-text-secondary">
                Set a secure password for this account.
              </p>
            </div>
          </div>

          <div className="space-y-5">
            {/* Password */}
            <div>
              <label
                htmlFor="admin-password"
                className="mb-2 block text-sm font-bold text-text-heading"
              >
                Password
                <span className="ml-1 text-error">
                  *
                </span>
              </label>

              <div className="relative">
                <LockKeyhole
                  size={19}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-text-secondary"
                />

                <input
                  id="admin-password"
                  type={
                    showPassword
                      ? 'text'
                      : 'password'
                  }
                  value={formData.password}
                  onChange={(event) =>
                    handleChange(
                      'password',
                      event.target.value
                    )
                  }
                  placeholder="Enter password"
                  autoComplete="new-password"
                  required
                  aria-invalid={Boolean(errors.password)}
                  aria-describedby="password-requirements"
                  className={`${getInputStyle(
                    'password'
                  )} pr-12`}
                />

                <button
                  type="button"
                  onClick={() =>
                    setShowPassword((previous) => !previous)
                  }
                  aria-label={
                    showPassword
                      ? 'Hide password'
                      : 'Show password'
                  }
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-text-secondary transition hover:bg-soft-aqua hover:text-brand-teal"
                >
                  {showPassword ? (
                    <EyeOff size={19} />
                  ) : (
                    <Eye size={19} />
                  )}
                </button>
              </div>

              {errors.password && (
                <p className="mt-2 flex items-center gap-1.5 text-xs font-semibold text-error">
                  <CircleAlert size={14} />

                  {errors.password}
                </p>
              )}

              {/* Password Strength */}
              <div className="mt-4">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-text-secondary">
                    Password Strength
                  </p>

                  <span
                    aria-live="polite"
                    className={`text-xs font-bold ${passwordStrength.color}`}
                  >
                    {passwordStrength.label}
                  </span>
                </div>

                <div className="flex gap-1.5">
                  {[1, 2, 3, 4, 5].map((item) => (
                    <div
                      key={item}
                      className={`h-2 flex-1 rounded-full transition-all duration-300 ${
                        item <= passwordScore
                          ? passwordStrength.background
                          : 'bg-border-subtle'
                      }`}
                    />
                  ))}
                </div>
              </div>
            </div>

            {/* Password Requirements */}
            <div
              id="password-requirements"
              className="rounded-2xl bg-page-bg p-4"
            >
              <p className="mb-3 text-sm font-bold text-text-heading">
                Password Requirements
              </p>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {passwordRequirements.map(
                  (requirement) => (
                    <div
                      key={requirement.label}
                      className={`flex items-center gap-2 text-xs font-medium transition ${
                        requirement.valid
                          ? 'text-success'
                          : 'text-text-secondary'
                      }`}
                    >
                      <div
                        className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full ${
                          requirement.valid
                            ? 'bg-success text-white'
                            : 'border border-border-subtle bg-white'
                        }`}
                      >
                        {requirement.valid && (
                          <Check size={11} />
                        )}
                      </div>

                      {requirement.label}
                    </div>
                  )
                )}
              </div>
            </div>

            {/* Confirm Password */}
            <div>
              <label
                htmlFor="admin-confirm-password"
                className="mb-2 block text-sm font-bold text-text-heading"
              >
                Confirm Password
                <span className="ml-1 text-error">
                  *
                </span>
              </label>

              <div className="relative">
                <LockKeyhole
                  size={19}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-text-secondary"
                />

                <input
                  id="admin-confirm-password"
                  type={
                    showConfirmPassword
                      ? 'text'
                      : 'password'
                  }
                  value={formData.confirmPassword}
                  onChange={(event) =>
                    handleChange(
                      'confirmPassword',
                      event.target.value
                    )
                  }
                  placeholder="Re-enter password"
                  autoComplete="new-password"
                  required
                  aria-invalid={Boolean(
                    errors.confirmPassword
                  )}
                  className={`${getInputStyle(
                    'confirmPassword'
                  )} pr-12`}
                />

                <button
                  type="button"
                  onClick={() =>
                    setShowConfirmPassword(
                      (previous) => !previous
                    )
                  }
                  aria-label={
                    showConfirmPassword
                      ? 'Hide confirm password'
                      : 'Show confirm password'
                  }
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-text-secondary transition hover:bg-soft-aqua hover:text-brand-teal"
                >
                  {showConfirmPassword ? (
                    <EyeOff size={19} />
                  ) : (
                    <Eye size={19} />
                  )}
                </button>
              </div>

              {errors.confirmPassword ? (
                <p className="mt-2 flex items-center gap-1.5 text-xs font-semibold text-error">
                  <CircleAlert size={14} />

                  {errors.confirmPassword}
                </p>
              ) : (
                formData.confirmPassword && (
                  <p
                    className={`mt-2 flex items-center gap-1.5 text-xs font-semibold ${
                      formData.password ===
                      formData.confirmPassword
                        ? 'text-success'
                        : 'text-error'
                    }`}
                  >
                    {formData.password ===
                    formData.confirmPassword ? (
                      <>
                        <CircleCheck size={14} />
                        Passwords match
                      </>
                    ) : (
                      <>
                        <CircleAlert size={14} />
                        Passwords do not match
                      </>
                    )}
                  </p>
                )
              )}
            </div>
          </div>
        </section>

        {/* Form Action Buttons */}
        <section className="flex flex-col-reverse gap-3 rounded-3xl border border-border-subtle bg-card-surface p-5 shadow-sm sm:flex-row sm:items-center sm:justify-end">
          <button
            type="button"
            onClick={handleReset}
            disabled={!hasFormData || creating}
            className="flex items-center justify-center gap-2 rounded-xl border border-border-subtle px-6 py-3.5 text-sm font-bold text-text-secondary transition hover:bg-page-bg disabled:cursor-not-allowed disabled:opacity-50"
          >
            <RotateCcw size={17} />

            Reset Form
          </button>

          <button
            type="submit"
            disabled={creating}
            className="flex items-center justify-center gap-2 rounded-xl bg-brand-teal px-6 py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-brand-teal-hover hover:shadow-md disabled:cursor-not-allowed disabled:opacity-50"
          >
            <UserPlus size={18} />

            Create Admin
          </button>
        </section>
      </form>

      {/* Confirmation Modal */}
      <dialog
        ref={dialogRef}
        aria-labelledby="create-admin-title"
        onCancel={(event) => {
          event.preventDefault();

          if (!creating) {
            setShowConfirmation(false);
          }
        }}
        className="fixed inset-0 m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-md overflow-y-auto rounded-3xl border border-border-subtle bg-card-surface p-0 text-text-body shadow-2xl backdrop:bg-black/40 backdrop:backdrop-blur-sm"
      >
        {/* Close Button */}
        <div className="flex justify-end px-5 pt-5">
          <button
            type="button"
            disabled={creating}
            aria-label="Close confirmation"
            onClick={() =>
              setShowConfirmation(false)
            }
            className="rounded-xl p-2 text-text-secondary transition hover:bg-page-bg hover:text-error"
          >
            <X size={21} />
          </button>
        </div>

        <div className="space-y-5 px-6 pb-6">
          {/* Confirmation Icon */}
          <div className="flex justify-center">
            <div className="flex h-20 w-20 items-center justify-center rounded-full bg-soft-aqua text-brand-teal">
              <ShieldCheck size={36} />
            </div>
          </div>

          {/* Confirmation Heading */}
          <div className="text-center">
            <h2
              id="create-admin-title"
              className="text-2xl font-black tracking-tight text-text-heading"
            >
              Create Admin Account?
            </h2>

            <p className="mt-3 text-sm leading-6 text-text-secondary">
              Review the administrator&apos;s information
              before confirming.
            </p>
          </div>

          {/* Account Summary */}
          <div className="space-y-4 rounded-2xl bg-page-bg p-5">
            <div className="flex items-start justify-between gap-4">
              <span className="text-sm text-text-secondary">
                Name
              </span>

              <span className="min-w-0 break-words text-right text-sm font-bold text-text-heading">
                {formData.name.trim()}
              </span>
            </div>

            <div className="flex items-start justify-between gap-4">
              <span className="text-sm text-text-secondary">
                Email
              </span>

              <span className="min-w-0 break-all text-right text-sm font-bold text-text-heading">
                {formData.email.trim()}
              </span>
            </div>

            <div className="flex items-start justify-between gap-4">
              <span className="text-sm text-text-secondary">
                Phone
              </span>

              <span className="text-right text-sm font-bold text-text-heading">
                {formData.phone.trim()}
              </span>
            </div>

            <div className="flex items-center justify-between border-t border-border-subtle pt-4">
              <span className="text-sm text-text-secondary">
                Assigned Role
              </span>

              <span className="rounded-full bg-soft-aqua px-3 py-1 text-xs font-bold text-brand-teal">
                Admin
              </span>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-sm text-text-secondary">
                Account Status
              </span>

              <span className="rounded-full bg-success-soft px-3 py-1 text-xs font-bold text-success">
                Active
              </span>
            </div>
          </div>

          {/* Permission Warning */}
          <div className="flex items-start gap-3 rounded-xl bg-warning-soft p-4 text-sm text-warning">
            <CircleAlert
              size={19}
              className="mt-0.5 shrink-0"
            />

            <p className="leading-6">
              Admin accounts can manage store products,
              categories, inventory and customer orders.
            </p>
          </div>

          {/* Confirmation Buttons */}
          <div className="flex flex-wrap justify-end gap-3 border-t border-border-subtle pt-5">
            <button
              type="button"
              disabled={creating}
              onClick={() =>
                setShowConfirmation(false)
              }
              className="rounded-xl border border-border-subtle px-5 py-3 text-sm font-bold text-text-secondary transition hover:bg-page-bg disabled:opacity-50"
            >
              Cancel
            </button>

            <button
              type="button"
              disabled={creating}
              onClick={handleCreateAdmin}
              className="flex items-center justify-center gap-2 rounded-xl bg-brand-teal px-5 py-3 text-sm font-bold text-white transition hover:bg-brand-teal-hover disabled:cursor-not-allowed disabled:opacity-50"
            >
              {creating ? (
                <LoaderCircle
                  size={17}
                  className="animate-spin"
                />
              ) : (
                <UserPlus size={17} />
              )}

              {creating
                ? 'Creating...'
                : 'Confirm Creation'}
            </button>
          </div>
        </div>
      </dialog>
    </>
  );
}