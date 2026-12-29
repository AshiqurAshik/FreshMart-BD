'use client';

import type { ReactNode } from 'react';

import {
  PencilLine,
  Users,
  Phone,
} from 'lucide-react';

import type {
  User,
} from '@/lib/super-admin-types';

type UserTableProps = {
  users: User[];
  onEdit: (user: User) => void;
  onClearFilters: () => void;
  hasFilters: boolean;
  renderActions?: (user: User) => ReactNode;
};

const roleLabels = {
  customer: 'Customer',
  admin: 'Admin',
  super_admin: 'Super Admin',
};

const roleStyles = {
  customer: 'bg-page-bg text-text-secondary',
  admin: 'bg-soft-aqua text-brand-teal',
  super_admin: 'bg-text-heading text-white',
};

const statusStyles = {
  active: 'bg-success-soft text-success',
  inactive: 'bg-warning-soft text-warning',
  banned: 'bg-error-soft text-error',
};

const statusDots = {
  active: 'bg-success',
  inactive: 'bg-warning',
  banned: 'bg-error',
};

const getInitials = (name: string) => {
  return name
    .trim()
    .split(/\s+/)
    .map((part) => part.charAt(0))
    .slice(0, 2)
    .join('')
    .toUpperCase();
};

export default function UserTable({
  users,
  onEdit,
  onClearFilters,
  hasFilters,
  renderActions,
}: UserTableProps) {
  // Empty state
  if (users.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
        <div className="mb-5 flex h-20 w-20 items-center justify-center rounded-full bg-soft-aqua text-brand-teal">
          <Users size={34} />
        </div>

        <h3 className="text-xl font-black text-text-heading">
          No users found
        </h3>

        <p className="mt-2 max-w-sm text-sm leading-6 text-text-secondary">
          {hasFilters
            ? 'Try a different search keyword or change your filters.'
            : 'There are no registered users to display.'}
        </p>

        {hasFilters && (
          <button
            type="button"
            onClick={onClearFilters}
            className="mt-5 rounded-xl bg-brand-teal px-5 py-3 text-sm font-bold text-white transition hover:bg-brand-teal-hover"
          >
            Clear Filters
          </button>
        )}
      </div>
    );
  }

  const renderEditButton = (user: User) => (
    <button
      type="button"
      onClick={() => onEdit(user)}
      aria-label={`Edit ${user.name}`}
      title="Edit user information"
      className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-soft-aqua px-3.5 py-2.5 text-sm font-bold text-brand-teal transition hover:bg-brand-teal hover:text-white"
    >
      <PencilLine size={16} />

      Edit
    </button>
  );

  const renderRole = (user: User) => (
    <span
      className={`inline-flex whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-bold ${
        roleStyles[user.role]
      }`}
    >
      {roleLabels[user.role]}
    </span>
  );

  const renderStatus = (user: User) => (
    <span
      className={`inline-flex items-center gap-2 whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-bold capitalize ${
        statusStyles[user.account_status]
      }`}
    >
      <span
        className={`h-2 w-2 rounded-full ${
          statusDots[user.account_status]
        }`}
      />

      {user.account_status}
    </span>
  );

  return (
    <>
      {/* Desktop User Table */}
      <div className="hidden overflow-x-auto lg:block">
        <table className="w-full min-w-[780px] text-left">
          <thead className="bg-page-bg">
            <tr>
              <th
                scope="col"
                className="px-6 py-4 text-xs font-bold uppercase tracking-wide text-text-secondary"
              >
                User Information
              </th>

              <th
                scope="col"
                className="px-4 py-4 text-xs font-bold uppercase tracking-wide text-text-secondary"
              >
                Phone Number
              </th>

              <th
                scope="col"
                className="px-4 py-4 text-xs font-bold uppercase tracking-wide text-text-secondary"
              >
                Role
              </th>

              <th
                scope="col"
                className="px-4 py-4 text-xs font-bold uppercase tracking-wide text-text-secondary"
              >
                Status
              </th>

              <th
                scope="col"
                className="px-6 py-4 text-right text-xs font-bold uppercase tracking-wide text-text-secondary"
              >
                Actions
              </th>
            </tr>
          </thead>

          <tbody>
            {users.map((user) => (
              <tr
                key={user.id}
                className="border-b border-border-subtle transition-colors last:border-0 hover:bg-page-bg"
              >
                {/* User Name and Email */}
                <td className="px-6 py-5">
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-soft-aqua text-sm font-black text-brand-teal">
                      {getInitials(user.name)}
                    </div>

                    <div className="min-w-0">
                      <p className="break-words text-sm font-bold text-text-heading">
                        {user.name}
                      </p>

                      <p className="mt-1 break-all text-xs text-text-secondary">
                        {user.email}
                      </p>
                    </div>
                  </div>
                </td>

                {/* Phone Number */}
                <td className="whitespace-nowrap px-4 py-5">
                  <p className="text-sm font-medium text-text-secondary">
                    {user.phone?.trim() ? user.phone : 'Not provided'}
                  </p>
                </td>

                {/* User Role */}
                <td className="px-4 py-5">
                  {renderRole(user)}
                </td>

                {/* Account Status */}
                <td className="px-4 py-5">
                  {renderStatus(user)}
                </td>

                {/* Action Buttons */}
                <td className="whitespace-nowrap px-6 py-5">
                  <div className="flex items-center justify-end gap-2">
                    {renderEditButton(user)}

                    {renderActions?.(user)}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile User Cards */}
      <div className="space-y-4 px-4 pb-5 lg:hidden">
        {users.map((user) => (
          <article
            key={user.id}
            className="rounded-2xl border border-border-subtle bg-card-surface p-4 shadow-sm"
          >
            <div className="flex items-start gap-3">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-soft-aqua font-black text-brand-teal">
                {getInitials(user.name)}
              </div>

              <div className="min-w-0 flex-1">
                <h3 className="break-words font-bold text-text-heading">
                  {user.name}
                </h3>

                <p className="mt-1 break-all text-sm text-text-secondary">
                  {user.email}
                </p>
              </div>
            </div>

            <div className="mt-4 flex items-center gap-2 text-sm text-text-secondary">
              <Phone size={16} />

              <span>{user.phone?.trim() ? user.phone : 'Not provided'}</span>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-2">
              {renderRole(user)}

              {renderStatus(user)}
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-end gap-2 border-t border-border-subtle pt-4">
              {renderEditButton(user)}

              {renderActions?.(user)}
            </div>
          </article>
        ))}
      </div>
    </>
  );
}