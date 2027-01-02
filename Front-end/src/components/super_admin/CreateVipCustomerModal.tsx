'use client';

import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from 'react';

import {
  X,
  UserPlus,
  UserRound,
  Mail,
  Phone,
  LockKeyhole,
  Eye,
  EyeOff,
  Crown,
  Check,
  CircleAlert,
  LoaderCircle,
} from 'lucide-react';
import {
  PASSWORD_VALIDATION_MESSAGE,
  isValidPassword,
} from '@/lib/auth-schema';

type CreateVipFormData = {
  name: string;
  email: string;
  phone: string;
  password: string;
  confirmPassword: string;
};

type FormErrors = Partial<Record<keyof CreateVipFormData, string>>;

type CreateVipCustomerModalProps = {
  onClose: () => void;
  onCreate: (payload: {
    name: string;
    email: string;
    phone: string;
    password: string;
  }) => Promise<void>;
};

const initialForm: CreateVipFormData = {
  name: '',
  email: '',
  phone: '',
  password: '',
  confirmPassword: '',
};

export default function CreateVipCustomerModal({
  onClose,
  onCreate,
}: CreateVipCustomerModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  const [formData, setFormData] = useState<CreateVipFormData>(initialForm);
  const [errors, setErrors] = useState<FormErrors>({});
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState('');

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();

    return () => {
      dialog?.close();
    };
  }, []);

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

  const passwordScore = passwordRequirements.filter(
    (item) => item.valid,
  ).length;

  const passwordStrength = (() => {
    if (!formData.password) {
      return {
        label: 'Enter password',
        textClass: 'text-text-secondary',
        barClass: 'bg-border-subtle',
      };
    }

    if (formData.password.length < 8 || passwordScore <= 2) {
      return {
        label: 'Weak',
        textClass: 'text-error',
        barClass: 'bg-error',
      };
    }

    if (passwordScore < 5) {
      return {
        label: 'Medium',
        textClass: 'text-warning',
        barClass: 'bg-warning',
      };
    }

    return {
      label: 'Strong',
      textClass: 'text-success',
      barClass: 'bg-success',
    };
  })();

  const handleChange = (field: keyof CreateVipFormData, value: string) => {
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
      ...(field === 'password' ? { confirmPassword: '' } : {}),
    }));

    setServerError('');
  };

  const validateForm = (): boolean => {
    const newErrors: FormErrors = {};

    const name = formData.name.trim();
    const email = formData.email.trim().toLowerCase();
    const phone = formData.phone.trim();

    if (!name) {
      newErrors.name = 'Full name is required.';
    } else if (name.length < 2) {
      newErrors.name = 'Name must contain at least 2 characters.';
    } else if (name.length > 100) {
      newErrors.name = 'Name cannot exceed 100 characters.';
    }

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email) {
      newErrors.email = 'Email address is required.';
    } else if (!emailPattern.test(email) || email.length > 150) {
      newErrors.email = 'Please enter a valid email address.';
    }

    const phonePattern = /^(?:\+?88)?01[3-9]\d{8}$/;
    if (!phone) {
      newErrors.phone = 'Phone number is required.';
    } else if (!phonePattern.test(phone)) {
      newErrors.phone = 'Enter a valid Bangladesh mobile number.';
    }

    if (!formData.password) {
      newErrors.password = 'Password is required.';
    } else if (!isValidPassword(formData.password)) {
      newErrors.password = PASSWORD_VALIDATION_MESSAGE;
    }

    if (!formData.confirmPassword) {
      newErrors.confirmPassword = 'Please confirm the password.';
    } else if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match.';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (submitting) return;

    setServerError('');

    if (!validateForm()) {
      return;
    }

    try {
      setSubmitting(true);

      await onCreate({
        name: formData.name.trim(),
        email: formData.email.trim().toLowerCase(),
        phone: formData.phone.trim(),
        password: formData.password,
      });
    } catch (err) {
      setServerError(
        err instanceof Error
          ? err.message
          : 'Unable to create VIP Customer account.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const inputStyle = (field: keyof CreateVipFormData) =>
    `w-full rounded-xl border bg-page-bg py-3 pl-11 pr-4 text-sm text-text-heading outline-none transition placeholder:text-text-secondary/60 focus:bg-white focus:ring-2 ${
      errors[field]
        ? 'border-error focus:border-error focus:ring-error-soft'
        : 'border-border-subtle focus:border-brand-teal focus:ring-soft-aqua'
    }`;

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="create-vip-modal-title"
      onCancel={(event) => {
        event.preventDefault();
        if (!submitting) {
          onClose();
        }
      }}
      className="fixed inset-0 m-auto max-h-[92dvh] w-[calc(100%-2rem)] max-w-lg overflow-y-auto rounded-3xl border border-border-subtle bg-card-surface p-0 text-text-body shadow-2xl backdrop:bg-black/40 backdrop:backdrop-blur-sm"
    >
      {/* Modal Header */}
      <div className="flex items-center justify-between border-b border-border-subtle px-6 py-5">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-soft-aqua text-brand-teal">
            <UserPlus size={22} />
          </div>

          <div>
            <h2
              id="create-vip-modal-title"
              className="text-xl font-black text-text-heading"
            >
              Create VIP Customer
            </h2>

            <p className="mt-1 text-xs text-text-secondary">
              Create a new registered customer with VIP membership.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          disabled={submitting}
          aria-label="Close create VIP modal"
          className="rounded-xl p-2 text-text-secondary transition hover:bg-page-bg hover:text-error disabled:opacity-50"
        >
          <X size={21} />
        </button>
      </div>

      <form onSubmit={handleSubmit} noValidate className="space-y-5 p-6">
        {/* Read-only Default Account Details */}
        <div className="grid grid-cols-3 gap-2 rounded-2xl border border-border-subtle bg-page-bg p-3 text-center">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-text-secondary">
              Assigned Role
            </p>
            <p className="mt-1 inline-flex rounded-full bg-card-surface px-2.5 py-0.5 text-xs font-bold text-text-heading">
              Customer
            </p>
          </div>

          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-text-secondary">
              Membership
            </p>
            <p className="mt-1 inline-flex items-center gap-1 rounded-full bg-warning-soft px-2.5 py-0.5 text-xs font-bold text-warning">
              <Crown size={12} />
              VIP
            </p>
          </div>

          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-text-secondary">
              Status
            </p>
            <p className="mt-1 inline-flex rounded-full bg-success-soft px-2.5 py-0.5 text-xs font-bold text-success">
              Active
            </p>
          </div>
        </div>

        {/* Server Error */}
        {serverError && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-error-border bg-error-soft p-3.5 text-sm text-error"
          >
            <CircleAlert size={18} className="mt-0.5 shrink-0" />
            <span>{serverError}</span>
          </div>
        )}

        {/* Full Name */}
        <div>
          <label
            htmlFor="vip-name"
            className="mb-1.5 block text-sm font-bold text-text-heading"
          >
            Full Name <span className="text-error">*</span>
          </label>

          <div className="relative">
            <UserRound
              size={18}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-text-secondary"
            />
            <input
              id="vip-name"
              type="text"
              value={formData.name}
              onChange={(event) => handleChange('name', event.target.value)}
              placeholder="Enter full name"
              autoComplete="off"
              maxLength={100}
              disabled={submitting}
              required
              className={inputStyle('name')}
            />
          </div>

          {errors.name && (
            <p className="mt-1.5 flex items-center gap-1.5 text-xs font-semibold text-error">
              <CircleAlert size={13} />
              {errors.name}
            </p>
          )}
        </div>

        {/* Email Address */}
        <div>
          <label
            htmlFor="vip-email"
            className="mb-1.5 block text-sm font-bold text-text-heading"
          >
            Email Address <span className="text-error">*</span>
          </label>

          <div className="relative">
            <Mail
              size={18}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-text-secondary"
            />
            <input
              id="vip-email"
              type="email"
              value={formData.email}
              onChange={(event) => handleChange('email', event.target.value)}
              placeholder="customer@example.com"
              autoComplete="off"
              maxLength={150}
              disabled={submitting}
              required
              className={inputStyle('email')}
            />
          </div>

          {errors.email && (
            <p className="mt-1.5 flex items-center gap-1.5 text-xs font-semibold text-error">
              <CircleAlert size={13} />
              {errors.email}
            </p>
          )}
        </div>

        {/* Phone Number */}
        <div>
          <label
            htmlFor="vip-phone"
            className="mb-1.5 block text-sm font-bold text-text-heading"
          >
            Phone Number <span className="text-error">*</span>
          </label>

          <div className="relative">
            <Phone
              size={18}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-text-secondary"
            />
            <input
              id="vip-phone"
              type="tel"
              value={formData.phone}
              onChange={(event) => handleChange('phone', event.target.value)}
              placeholder="01XXXXXXXXX"
              autoComplete="off"
              maxLength={14}
              disabled={submitting}
              required
              className={inputStyle('phone')}
            />
          </div>

          {errors.phone ? (
            <p className="mt-1.5 flex items-center gap-1.5 text-xs font-semibold text-error">
              <CircleAlert size={13} />
              {errors.phone}
            </p>
          ) : (
            <p className="mt-1.5 text-xs text-text-secondary">
              Example: 017XXXXXXXX or +88017XXXXXXXX
            </p>
          )}
        </div>

        {/* Password */}
        <div>
          <label
            htmlFor="vip-password"
            className="mb-1.5 block text-sm font-bold text-text-heading"
          >
            Password <span className="text-error">*</span>
          </label>

          <div className="relative">
            <LockKeyhole
              size={18}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-text-secondary"
            />
            <input
              id="vip-password"
              type={showPassword ? 'text' : 'password'}
              value={formData.password}
              onChange={(event) => handleChange('password', event.target.value)}
              placeholder="Enter password"
              autoComplete="new-password"
              disabled={submitting}
              required
              className={`${inputStyle('password')} pr-11`}
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-text-secondary transition hover:bg-soft-aqua hover:text-brand-teal"
            >
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>

          {errors.password && (
            <p className="mt-1.5 flex items-center gap-1.5 text-xs font-semibold text-error">
              <CircleAlert size={13} />
              {errors.password}
            </p>
          )}

          {/* Strength Indicator */}
          <div className="mt-3">
            <div className="mb-1.5 flex items-center justify-between">
              <span className="text-xs font-semibold text-text-secondary">
                Password Strength
              </span>
              <span className={`text-xs font-bold ${passwordStrength.textClass}`}>
                {passwordStrength.label}
              </span>
            </div>

            <div className="flex gap-1.5">
              {[1, 2, 3, 4, 5].map((step) => (
                <div
                  key={step}
                  className={`h-1.5 flex-1 rounded-full transition-all ${
                    step <= passwordScore
                      ? passwordStrength.barClass
                      : 'bg-border-subtle'
                  }`}
                />
              ))}
            </div>
          </div>

          {/* Checklist */}
          <div className="mt-3 grid grid-cols-1 gap-2 rounded-2xl bg-page-bg p-3 sm:grid-cols-2">
            {passwordRequirements.map((req) => (
              <div
                key={req.label}
                className={`flex items-center gap-2 text-xs font-medium ${
                  req.valid ? 'text-success' : 'text-text-secondary'
                }`}
              >
                <span
                  className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full ${
                    req.valid
                      ? 'bg-success text-white'
                      : 'border border-border-subtle bg-white'
                  }`}
                >
                  {req.valid && <Check size={10} />}
                </span>
                {req.label}
              </div>
            ))}
          </div>
        </div>

        {/* Confirm Password */}
        <div>
          <label
            htmlFor="vip-confirm-password"
            className="mb-1.5 block text-sm font-bold text-text-heading"
          >
            Confirm Password <span className="text-error">*</span>
          </label>

          <div className="relative">
            <LockKeyhole
              size={18}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-text-secondary"
            />
            <input
              id="vip-confirm-password"
              type={showConfirmPassword ? 'text' : 'password'}
              value={formData.confirmPassword}
              onChange={(event) =>
                handleChange('confirmPassword', event.target.value)
              }
              placeholder="Confirm password"
              autoComplete="new-password"
              disabled={submitting}
              required
              className={`${inputStyle('confirmPassword')} pr-11`}
            />
            <button
              type="button"
              onClick={() => setShowConfirmPassword((prev) => !prev)}
              aria-label={
                showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'
              }
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-text-secondary transition hover:bg-soft-aqua hover:text-brand-teal"
            >
              {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>

          {errors.confirmPassword && (
            <p className="mt-1.5 flex items-center gap-1.5 text-xs font-semibold text-error">
              <CircleAlert size={13} />
              {errors.confirmPassword}
            </p>
          )}
        </div>

        {/* Buttons */}
        <div className="flex flex-wrap justify-end gap-3 border-t border-border-subtle pt-5">
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="rounded-xl border border-border-subtle px-5 py-3 text-sm font-bold text-text-secondary transition hover:bg-page-bg disabled:opacity-50"
          >
            Cancel
          </button>

          <button
            type="submit"
            disabled={submitting}
            className="flex items-center justify-center gap-2 rounded-xl bg-brand-teal px-5 py-3 text-sm font-bold text-white transition hover:bg-brand-teal-hover disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? (
              <LoaderCircle size={17} className="animate-spin" />
            ) : (
              <UserPlus size={17} />
            )}

            {submitting ? 'Creating...' : 'Create VIP Customer'}
          </button>
        </div>
      </form>
    </dialog>
  );
}
