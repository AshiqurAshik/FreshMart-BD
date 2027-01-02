'use client';

import {
  createContext,
  useCallback,
  useContext,
  useState,
  type ReactNode,
} from 'react';
import { usePathname } from 'next/navigation';
import { addToCart } from '@/lib/cart';
import { notify } from '@/components/ui/ToastProvider';
import { triggerCartBounce } from '@/components/motion/CartFlightProvider';
import type {
  AiBudgetPlan,
  AiChatMessage,
  AiPendingCartAction,
  AiPendingPreferenceAction,
  AiProduct,
} from '@/lib/ai-types';

type AiContextValue = {
  messages: AiChatMessage[];
  sending: boolean;
  open: boolean;
  setOpen: (open: boolean) => void;
  sendMessage: (text: string) => Promise<void>;
  retryLastMessage: () => Promise<void>;
  clearConversation: () => void;
  confirmCartAction: (messageId: string, action: AiPendingCartAction) => Promise<void>;
  dismissCartAction: (messageId: string) => void;
  confirmPreferenceAction: (
    messageId: string,
    action: AiPendingPreferenceAction,
  ) => Promise<void>;
  dismissPreferenceAction: (messageId: string) => void;
  updateBudgetPlan: (messageId: string, plan: AiBudgetPlan) => void;
  addSingleProduct: (product: AiProduct, quantity?: number) => Promise<void>;
};

const AiContext = createContext<AiContextValue | null>(null);

const WELCOME_MESSAGE: AiChatMessage = {
  id: 'welcome',
  role: 'assistant',
  content:
    'Hi! I am FreshMart AI — your personal grocery assistant. Ask me for product recommendations, plan groceries within your budget, explore food pairings, or speak with voice.',
  timestamp: 0,
};

export function FreshMartAiProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [messages, setMessages] = useState<AiChatMessage[]>([WELCOME_MESSAGE]);
  const [sending, setSending] = useState(false);
  const [open, setOpen] = useState(false);
  const [lastUserPrompt, setLastUserPrompt] = useState('');

  const addSingleProduct = useCallback(async (product: AiProduct, quantity = 1) => {
    if (!product.in_stock || product.stock <= 0) {
      notify.error(`${product.name} is currently out of stock.`);
      return;
    }

    const safeQty = Math.min(Math.max(1, Math.floor(quantity)), product.stock);

    try {
      const response = await fetch('/api/carts', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ product_id: product.id, quantity: safeQty }),
      });

      if (response.ok) {
        window.dispatchEvent(new Event('freshmart-cart-updated'));
        triggerCartBounce();
        notify.success(`${product.name} added to your cart.`);
        return;
      }

      const data = await response.json().catch(() => null);
      if (response.status === 401) {
        const effectivePrice = Number(product.discounted_price ?? product.price);
        for (let i = 0; i < safeQty; i += 1) {
          addToCart({
            id: product.id,
            name: product.name,
            category: product.category?.name || product.brand || 'General',
            price: effectivePrice,
            originalPrice: Number(product.original_price ?? effectivePrice),
            discountPercentage: Number(product.discount_percentage ?? 0),
            image: product.image_url || '',
          });
        }
        triggerCartBounce();
        notify.success(`${product.name} added to your guest cart.`);
        return;
      }

      const msg = Array.isArray(data?.message)
        ? data.message.join(' ')
        : data?.message || 'Unable to add item to cart.';
      notify.error(msg);
    } catch {
      notify.error('Network error while adding to cart.');
    }
  }, []);

  const sendMessage = useCallback(
    async (rawText: string) => {
      const text = rawText.trim();
      if (!text || sending) return;

      const userMsg: AiChatMessage = {
        id: `u-${Date.now()}`,
        role: 'user',
        content: text,
        timestamp: Date.now(),
      };

      const history = messages
        .filter((m) => m.id !== 'welcome' && !m.error)
        .slice(-12)
        .map((m) => ({ role: m.role, content: m.content }));

      setLastUserPrompt(text);
      setMessages((prev) => [...prev, userMsg]);
      setSending(true);

      const productMatch = pathname.match(/^\/products\/([0-9a-f-]{36})$/i);

      try {
        const response = await fetch('/api/ai/chat', {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            message: text,
            history,
            context: {
              current_page: pathname,
              current_product_id: productMatch?.[1],
            },
          }),
        });

        const data = await response.json().catch(() => null);

        if (!response.ok) {
          const message = Array.isArray(data?.message)
            ? data.message.join(' ')
            : data?.message || 'FreshMart AI could not respond right now.';
          throw new Error(message);
        }

        const assistantMsg: AiChatMessage = {
          id: `a-${Date.now()}`,
          role: 'assistant',
          content: String(data?.reply || 'Here is what I found for you.'),
          timestamp: Date.now(),
          products: Array.isArray(data?.products) ? data.products : [],
          pairings: Array.isArray(data?.pairings) ? data.pairings : [],
          budgetPlan: data?.budget_plan ?? null,
          pendingCartAction: data?.pending_cart_action ?? null,
          pendingPreferenceAction: data?.pending_preference_action ?? null,
        };

        setMessages((prev) => [...prev, assistantMsg]);
      } catch (err) {
        const errorText =
          err instanceof Error
            ? err.message
            : 'Unable to connect to FreshMart AI.';
        setMessages((prev) => [
          ...prev,
          {
            id: `e-${Date.now()}`,
            role: 'assistant',
            content: errorText,
            timestamp: Date.now(),
            error: true,
          },
        ]);
      } finally {
        setSending(false);
      }
    },
    [messages, pathname, sending],
  );

  const retryLastMessage = useCallback(async () => {
    if (!lastUserPrompt || sending) return;
    await sendMessage(lastUserPrompt);
  }, [lastUserPrompt, sendMessage, sending]);

  const clearConversation = useCallback(() => {
    setMessages([WELCOME_MESSAGE]);
    setLastUserPrompt('');
  }, []);

  const confirmCartAction = useCallback(
    async (messageId: string, action: AiPendingCartAction) => {
      try {
        const response = await fetch('/api/ai/cart/confirm', {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            items: action.items.map((entry) => ({
              product_id: entry.product.id,
              quantity: entry.quantity,
            })),
          }),
        });

        if (response.status === 401) {
          // Guest user: fall back safely to existing guest localStorage cart
          for (const entry of action.items) {
            const effectivePrice = Number(
              entry.product.discounted_price ?? entry.product.price,
            );
            for (let i = 0; i < entry.quantity; i += 1) {
              addToCart({
                id: entry.product.id,
                name: entry.product.name,
                category:
                  entry.product.category?.name ||
                  entry.product.brand ||
                  'General',
                price: effectivePrice,
                originalPrice: Number(
                  entry.product.original_price ?? effectivePrice,
                ),
                discountPercentage: Number(
                  entry.product.discount_percentage ?? 0,
                ),
                image: entry.product.image_url || '',
              });
            }
          }
          triggerCartBounce();
          setMessages((prev) =>
            prev.map((m) =>
              m.id === messageId
                ? { ...m, cartConfirmed: true, pendingCartAction: null }
                : m,
            ),
          );
          notify.success('Items added to your guest cart.');
          return;
        }

        const data = await response.json().catch(() => null);
        if (!response.ok) {
          throw new Error(data?.message || 'Unable to confirm cart items.');
        }

        window.dispatchEvent(new Event('freshmart-cart-updated'));
        triggerCartBounce();

        const addedCount = Array.isArray(data?.added) ? data.added.length : 0;
        const failedCount = Array.isArray(data?.failed) ? data.failed.length : 0;

        setMessages((prev) =>
          prev.map((m) =>
            m.id === messageId
              ? { ...m, cartConfirmed: true, pendingCartAction: null }
              : m,
          ),
        );

        if (failedCount > 0) {
          notify.warning(
            `Added ${addedCount} item(s). ${failedCount} item(s) could not be added due to stock limits.`,
          );
        } else {
          notify.success(`Added ${addedCount} item(s) to your cart.`);
        }
      } catch (err) {
        notify.error(
          err instanceof Error ? err.message : 'Could not add items to cart.',
        );
      }
    },
    [],
  );

  const dismissCartAction = useCallback((messageId: string) => {
    setMessages((prev) =>
      prev.map((m) =>
        m.id === messageId ? { ...m, pendingCartAction: null } : m,
      ),
    );
  }, []);

  const confirmPreferenceAction = useCallback(
    async (messageId: string, action: AiPendingPreferenceAction) => {
      try {
        const response = await fetch('/api/ai/preferences/confirm', {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            category: action.category,
            value: action.value,
            enable_personalization: true,
          }),
        });

        const data = await response.json().catch(() => null);
        if (response.status === 401) {
          notify.warning('Please log in to save personal shopping preferences.');
          return;
        }
        if (!response.ok) {
          throw new Error(data?.message || 'Unable to save preference.');
        }

        if (data?.saved) {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === messageId
                ? { ...m, preferenceConfirmed: true, pendingPreferenceAction: null }
                : m,
            ),
          );
          notify.success(`Saved "${action.value}" to your shopping memory.`);
        } else {
          notify.warning(data?.reason || 'Preference was not saved.');
        }
      } catch (err) {
        notify.error(
          err instanceof Error ? err.message : 'Unable to save preference.',
        );
      }
    },
    [],
  );

  const dismissPreferenceAction = useCallback((messageId: string) => {
    setMessages((prev) =>
      prev.map((m) =>
        m.id === messageId ? { ...m, pendingPreferenceAction: null } : m,
      ),
    );
  }, []);

  const updateBudgetPlan = useCallback((messageId: string, plan: AiBudgetPlan) => {
    setMessages((prev) =>
      prev.map((m) => (m.id === messageId ? { ...m, budgetPlan: plan } : m)),
    );
  }, []);

  return (
    <AiContext.Provider
      value={{
        messages,
        sending,
        open,
        setOpen,
        sendMessage,
        retryLastMessage,
        clearConversation,
        confirmCartAction,
        dismissCartAction,
        confirmPreferenceAction,
        dismissPreferenceAction,
        updateBudgetPlan,
        addSingleProduct,
      }}
    >
      {children}
    </AiContext.Provider>
  );
}

export function useFreshMartAi() {
  const ctx = useContext(AiContext);
  if (!ctx) {
    throw new Error('useFreshMartAi must be used inside FreshMartAiProvider.');
  }
  return ctx;
}
