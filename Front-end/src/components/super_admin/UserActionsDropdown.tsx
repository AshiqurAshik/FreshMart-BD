'use client';

import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
} from 'react';
import { createPortal } from 'react-dom';

import {
  MoreVertical,
  UserCog,
  UserRound,
  UserCheck,
  UserMinus,
  Ban,
  Trash2,
  Eye,
  type LucideIcon,
} from 'lucide-react';

import type { User } from '@/lib/super-admin-types';

type UserActionsDropdownProps = {
  user: User;
  isCurrentUser: boolean;
  onMakeAdmin: (user: User) => void;
  onMakeCustomer: (user: User) => void;
  onBan: (user: User) => void;
  onUnban: (user: User) => void;
  onViewBanDetails: (user: User) => void;
  onActivate: (user: User) => void;
  onDeactivate: (user: User) => void;
  onDelete: (user: User) => void;
};

type MenuActionItem = {
  id: string;
  label: string;
  icon: LucideIcon;
  className: string;
  dividerBefore?: boolean;
  onSelect: () => void;
};

type MenuPosition = {
  top?: number;
  bottom?: number;
  left: number;
};

const MENU_WIDTH = 208;
const VIEWPORT_PADDING = 8;
const MENU_OFFSET = 8;

export default function UserActionsDropdown({
  user,
  isCurrentUser,
  onMakeAdmin,
  onMakeCustomer,
  onBan,
  onUnban,
  onViewBanDetails,
  onActivate,
  onDeactivate,
  onDelete,
}: UserActionsDropdownProps) {
  const menuId = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const pendingFocusRef = useRef<'first' | 'last' | null>(null);

  const [isOpen, setIsOpen] = useState(false);
  const [position, setPosition] = useState<MenuPosition | null>(null);

  const isSuperAdmin = user.role === 'super_admin';
  const isProtected = isSuperAdmin || isCurrentUser;

  const actions: MenuActionItem[] = (() => {
    if (isProtected) return [];

    if (user.account_status === 'banned') {
      return [
        {
          id: 'view-ban-details',
          label: 'View Ban Details',
          icon: Eye,
          className: 'text-brand-teal hover:bg-soft-aqua focus-visible:bg-soft-aqua',
          onSelect: () => onViewBanDetails(user),
        },
        {
          id: 'unban',
          label: 'Unban User',
          icon: UserCheck,
          className: 'text-success hover:bg-success-soft focus-visible:bg-success-soft',
          onSelect: () => onUnban(user),
        },
        {
          id: 'delete',
          label: 'Delete User',
          icon: Trash2,
          dividerBefore: true,
          className: 'text-error hover:bg-error-soft focus-visible:bg-error-soft',
          onSelect: () => onDelete(user),
        },
      ];
    }

    if (user.account_status === 'inactive') {
      return [
        {
          id: 'activate',
          label: 'Activate Account',
          icon: UserCheck,
          className: 'text-success hover:bg-success-soft focus-visible:bg-success-soft',
          onSelect: () => onActivate(user),
        },
        {
          id: 'ban',
          label: 'Ban User',
          icon: Ban,
          dividerBefore: true,
          className: 'text-error hover:bg-error-soft focus-visible:bg-error-soft',
          onSelect: () => onBan(user),
        },
        {
          id: 'delete',
          label: 'Delete User',
          icon: Trash2,
          className: 'text-error hover:bg-error-soft focus-visible:bg-error-soft',
          onSelect: () => onDelete(user),
        },
      ];
    }

    const roleAction: MenuActionItem[] =
      user.role === 'customer'
        ? [
            {
              id: 'make-admin',
              label: 'Make Admin',
              icon: UserCog,
              className: 'text-brand-teal hover:bg-soft-aqua focus-visible:bg-soft-aqua',
              onSelect: () => onMakeAdmin(user),
            },
          ]
        : [
            {
              id: 'make-customer',
              label: 'Make Customer',
              icon: UserRound,
              className: 'text-brand-teal hover:bg-soft-aqua focus-visible:bg-soft-aqua',
              onSelect: () => onMakeCustomer(user),
            },
          ];

    return [
      ...roleAction,
      {
        id: 'deactivate',
        label: 'Deactivate Account',
        icon: UserMinus,
        dividerBefore: true,
        className: 'text-warning hover:bg-warning-soft focus-visible:bg-warning-soft',
        onSelect: () => onDeactivate(user),
      },
      {
        id: 'ban',
        label: 'Ban User',
        icon: Ban,
        className: 'text-error hover:bg-error-soft focus-visible:bg-error-soft',
        onSelect: () => onBan(user),
      },
      {
        id: 'delete',
        label: 'Delete User',
        icon: Trash2,
        className: 'text-error hover:bg-error-soft focus-visible:bg-error-soft',
        onSelect: () => onDelete(user),
      },
    ];
  })();

  const computePosition = useCallback((): MenuPosition | null => {
    const trigger = triggerRef.current;
    if (!trigger) return null;

    const rect = trigger.getBoundingClientRect();
    const estimatedHeight = actions.length * 42 + 24;
    const spaceBelow = window.innerHeight - rect.bottom;
    const spaceAbove = rect.top;
    const openUpward = spaceBelow < estimatedHeight && spaceAbove > spaceBelow;

    const maxLeft = window.innerWidth - MENU_WIDTH - VIEWPORT_PADDING;
    const preferredLeft = rect.right - MENU_WIDTH;
    const left = Math.min(Math.max(preferredLeft, VIEWPORT_PADDING), Math.max(VIEWPORT_PADDING, maxLeft));

    if (openUpward) {
      return {
        bottom: window.innerHeight - rect.top + MENU_OFFSET,
        left,
      };
    }

    return {
      top: rect.bottom + MENU_OFFSET,
      left,
    };
  }, [actions.length]);

  const closeMenu = useCallback((returnFocus = false) => {
    setIsOpen(false);
    setPosition(null);
    pendingFocusRef.current = null;
    if (returnFocus) {
      triggerRef.current?.focus();
    }
  }, []);

  const openMenu = useCallback(
    (focusTarget: 'first' | 'last' | null = null) => {
      if (isProtected || actions.length === 0) return;
      const nextPosition = computePosition();
      if (!nextPosition) return;
      pendingFocusRef.current = focusTarget;
      setPosition(nextPosition);
      setIsOpen(true);
    },
    [actions.length, computePosition, isProtected]
  );

  // Move focus into the menu when opened via keyboard
  useEffect(() => {
    if (!isOpen) return;
    const target = pendingFocusRef.current;
    if (!target) return;

    const frame = window.requestAnimationFrame(() => {
      const items = itemRefs.current.filter(
        (el): el is HTMLButtonElement => el !== null
      );
      if (items.length === 0) return;
      if (target === 'first') {
        items[0].focus();
      } else {
        items[items.length - 1].focus();
      }
      pendingFocusRef.current = null;
    });

    return () => window.cancelAnimationFrame(frame);
  }, [isOpen]);

  // Close on outside click, Escape, scroll, or resize
  useEffect(() => {
    if (!isOpen) return;

    const handlePointerDown = (event: MouseEvent) => {
      const target = event.target as Node;
      if (
        triggerRef.current?.contains(target) ||
        menuRef.current?.contains(target)
      ) {
        return;
      }
      closeMenu(false);
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeMenu(true);
      }
    };

    const handleScroll = (event: Event) => {
      if (menuRef.current && event.target instanceof Node && menuRef.current.contains(event.target)) {
        return;
      }
      closeMenu(false);
    };

    const handleResize = () => {
      closeMenu(false);
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    window.addEventListener('scroll', handleScroll, true);
    window.addEventListener('resize', handleResize);

    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('scroll', handleScroll, true);
      window.removeEventListener('resize', handleResize);
    };
  }, [isOpen, closeMenu]);

  const handleTriggerKeyDown = (event: ReactKeyboardEvent<HTMLButtonElement>) => {
    if (isProtected) return;

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (!isOpen) {
        openMenu('first');
      } else {
        itemRefs.current[0]?.focus();
      }
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      if (!isOpen) {
        openMenu('last');
      } else {
        itemRefs.current[actions.length - 1]?.focus();
      }
    } else if (event.key === 'Escape' && isOpen) {
      event.preventDefault();
      closeMenu(true);
    }
  };

  const handleMenuKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    const items = itemRefs.current.filter(
      (el): el is HTMLButtonElement => el !== null
    );
    if (items.length === 0) return;

    const currentIndex = items.indexOf(document.activeElement as HTMLButtonElement);

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      const nextIndex = currentIndex < 0 ? 0 : (currentIndex + 1) % items.length;
      items[nextIndex].focus();
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      const prevIndex =
        currentIndex < 0
          ? items.length - 1
          : (currentIndex - 1 + items.length) % items.length;
      items[prevIndex].focus();
    } else if (event.key === 'Home') {
      event.preventDefault();
      items[0].focus();
    } else if (event.key === 'End') {
      event.preventDefault();
      items[items.length - 1].focus();
    } else if (event.key === 'Tab') {
      closeMenu(false);
    }
  };

  if (isProtected) {
    const reason = isCurrentUser
      ? 'You cannot perform restricted actions on your own account'
      : 'Super Admin accounts are protected';

    return (
      <button
        type="button"
        disabled
        aria-label={reason}
        title={reason}
        className="flex h-10 w-10 shrink-0 cursor-not-allowed items-center justify-center rounded-xl border border-border-subtle bg-page-bg text-text-secondary/40"
      >
        <MoreVertical size={18} />
      </button>
    );
  }

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        aria-label={`More actions for ${user.name}`}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        aria-controls={isOpen ? menuId : undefined}
        title="More actions"
        onClick={() => (isOpen ? closeMenu(false) : openMenu(null))}
        onKeyDown={handleTriggerKeyDown}
        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-teal ${
          isOpen
            ? 'border-brand-teal bg-soft-aqua text-brand-teal'
            : 'border-border-subtle bg-card-surface text-text-secondary hover:border-brand-teal/40 hover:bg-page-bg hover:text-text-heading'
        }`}
      >
        <MoreVertical size={18} />
      </button>

      {isOpen &&
        position &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={menuRef}
            id={menuId}
            role="menu"
            aria-label={`Actions for ${user.name}`}
            onKeyDown={handleMenuKeyDown}
            style={{
              top: position.top,
              bottom: position.bottom,
              left: position.left,
              width: `${MENU_WIDTH}px`,
            }}
            className="fixed z-50 max-w-[calc(100vw-1rem)] rounded-2xl border border-border-subtle bg-card-surface p-1.5 shadow-xl"
          >
            {actions.map((action, index) => {
              const Icon = action.icon;

              return (
                <div key={action.id}>
                  {action.dividerBefore && (
                    <div
                      role="separator"
                      className="my-1.5 border-t border-border-subtle"
                    />
                  )}

                  <button
                    ref={(el) => {
                      itemRefs.current[index] = el;
                    }}
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      closeMenu(false);
                      action.onSelect();
                    }}
                    className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-semibold outline-none transition-colors duration-150 ${action.className}`}
                  >
                    <Icon size={17} className="shrink-0" />
                    <span className="truncate">{action.label}</span>
                  </button>
                </div>
              );
            })}
          </div>,
          document.body
        )}
    </>
  );
}
