'use client';

import Link from 'next/link';
import {
  ArrowLeft,
  Bookmark,
  Mic,
  RotateCcw,
  Sparkles,
  UtensilsCrossed,
  Wallet,
} from 'lucide-react';
import AiChatView from '@/components/ai/AiChatView';
import AiPreferencesDrawer from '@/components/ai/AiPreferencesDrawer';
import { useFreshMartAi } from '@/components/ai/FreshMartAiProvider';
import { AI_SUGGESTED_PROMPTS } from '@/lib/ai-types';

const CAPABILITIES = [
  {
    icon: Sparkles,
    title: 'Grocery Concierge',
    desc: 'Catalog-verified product ideas & alternatives.',
  },
  {
    icon: Wallet,
    title: 'Budget Optimizer',
    desc: 'Server-validated BDT totals & cheaper swaps.',
  },
  {
    icon: UtensilsCrossed,
    title: 'Smart Food Pairing',
    desc: 'Curated & contextual complementary items.',
  },
  {
    icon: Mic,
    title: 'Voice Shopping',
    desc: 'Hands-free speech input & spoken replies.',
  },
];

export default function AiAssistantPage() {
  const { sendMessage, clearConversation } = useFreshMartAi();

  return (
    <main className="min-h-screen bg-page-bg py-8 sm:py-10">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <Link
              href="/products"
              className="mb-2 inline-flex items-center gap-1.5 text-xs font-bold text-brand-teal hover:underline"
            >
              <ArrowLeft size={13} /> Back to Market
            </Link>
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-brand-teal text-white shadow-[0_8px_20px_var(--shadow-teal)]">
                <Sparkles size={22} />
              </span>
              <div>
                <h1 className="text-2xl font-black tracking-tight text-text-heading sm:text-3xl">
                  FreshMart AI
                </h1>
                <p className="text-xs font-medium text-text-secondary sm:text-sm">
                  Your Personal Grocery Assistant — powered by live FreshMart BD inventory.
                </p>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={clearConversation}
            className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-border-subtle bg-card-surface px-4 py-2.5 text-xs font-bold text-text-heading shadow-xs transition hover:border-brand-teal hover:text-brand-teal"
          >
            <RotateCcw size={14} /> New Conversation
          </button>
        </div>

        {/* Workspace Grid */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Chat Workspace */}
          <section className="flex h-[min(78vh,740px)] flex-col overflow-hidden rounded-3xl border border-border-subtle bg-page-bg shadow-[0_16px_44px_var(--shadow-brand-md)] lg:col-span-8">
            <div className="flex items-center justify-between border-b border-border-subtle bg-card-surface px-5 py-3.5">
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-brand-aqua" />
                <span className="text-xs font-bold text-text-heading">
                  Live Catalog &amp; Budget Verification Active
                </span>
              </div>
              <Link
                href="/dashboard"
                className="text-[11px] font-semibold text-brand-teal hover:underline"
              >
                Meal Planner &amp; Lists →
              </Link>
            </div>

            <div className="flex min-h-0 flex-1 flex-col">
              <AiChatView />
            </div>
          </section>

          {/* Right Sidebar: Capabilities, Prompts & Personal Memory */}
          <aside className="space-y-5 lg:col-span-4">
            <div className="rounded-2xl border border-border-subtle bg-card-surface p-5 shadow-[0_6px_20px_var(--shadow-brand)]">
              <p className="mb-3 text-xs font-extrabold uppercase tracking-[0.16em] text-brand-teal">
                Capabilities
              </p>
              <div className="space-y-3">
                {CAPABILITIES.map(({ icon: Icon, title, desc }) => (
                  <div key={title} className="flex items-start gap-3">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-soft-aqua/70 text-brand-teal">
                      <Icon size={15} />
                    </span>
                    <div>
                      <p className="text-xs font-bold text-text-heading">{title}</p>
                      <p className="text-[11px] text-text-secondary">{desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-border-subtle bg-card-surface p-5 shadow-[0_6px_20px_var(--shadow-brand)]">
              <p className="mb-3 flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-[0.16em] text-brand-teal">
                <Bookmark size={13} /> Try Asking
              </p>
              <div className="flex flex-col gap-2">
                {AI_SUGGESTED_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => void sendMessage(prompt)}
                    className="cursor-pointer rounded-xl border border-border-subtle bg-page-bg px-3 py-2 text-left text-xs font-semibold text-text-heading transition hover:border-brand-teal hover:bg-soft-aqua/40 hover:text-brand-teal"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>

            <AiPreferencesDrawer />
          </aside>
        </div>
      </div>
    </main>
  );
}
