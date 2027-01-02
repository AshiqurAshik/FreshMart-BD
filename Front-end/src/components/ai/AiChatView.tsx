'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  ArrowRight,
  BookmarkCheck,
  Check,
  Loader2,
  Mic,
  MicOff,
  Minus,
  Package,
  Plus,
  RefreshCw,
  Send,
  ShoppingBag,
  Sparkles,
  Trash2,
  Volume2,
  VolumeX,
  Wallet,
} from 'lucide-react';
import { useFreshMartAi } from '@/components/ai/FreshMartAiProvider';
import AiMessageMarkdown from '@/components/ai/AiMessageMarkdown';
import CircularDiscountBadge from '@/components/ui/CircularDiscountBadge';
import { formatBDT } from '@/lib/discount';
import {
  AI_SUGGESTED_PROMPTS,
  formatBdt,
  type AiBudgetPlan,
  type AiChatMessage,
} from '@/lib/ai-types';
import { SPRING_SNAPPY } from '@/lib/motion';

type SpeechRecognitionAlternativeLike = {
  transcript: string;
};

type SpeechRecognitionResultLike = {
  readonly isFinal?: boolean;
  readonly length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
};

type SpeechRecognitionEventLike = {
  readonly resultIndex?: number;
  readonly results: ArrayLike<SpeechRecognitionResultLike>;
};

type SpeechRecognitionLike = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: { error?: string }) => void) | null;
  onend: (() => void) | null;
};

function mergeFinalTranscriptChunk(existing: string, incoming: string): string {
  const prev = existing.trim();
  const next = incoming.trim();
  if (!next) return prev;
  if (!prev) return next;

  const prevLower = prev.toLowerCase();
  const nextLower = next.toLowerCase();

  // Android/Chrome sometimes re-emits a cumulative or duplicate final segment
  if (prevLower === nextLower || prevLower.endsWith(nextLower)) {
    return prev;
  }
  if (nextLower.startsWith(prevLower)) {
    return next;
  }

  return `${prev} ${next}`;
}

function joinParts(...parts: string[]): string {
  return parts
    .map((p) => p.trim())
    .filter(Boolean)
    .join(' ');
}

function stripMarkdownForSpeech(markdown: string): string {
  return markdown
    .replace(/```[\s\S]*?```/g, ' code block omitted ')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/(\*\*|__|\*|_|~~)/g, '')
    .replace(/^\s*[-*+]\s+/gm, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function getSpeechRecognitionCtor(): (new () => SpeechRecognitionLike) | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: new () => SpeechRecognitionLike;
    webkitSpeechRecognition?: new () => SpeechRecognitionLike;
  };
  return win.SpeechRecognition || win.webkitSpeechRecognition || null;
}

export default function AiChatView({ compact = false }: { compact?: boolean }) {
  const {
    messages,
    sending,
    sendMessage,
    retryLastMessage,
    confirmCartAction,
    dismissCartAction,
    confirmPreferenceAction,
    dismissPreferenceAction,
    updateBudgetPlan,
    addSingleProduct,
  } = useFreshMartAi();

  const reduced = useReducedMotion();
  const [input, setInput] = useState('');
  const [listening, setListening] = useState(false);
  const [voiceError, setVoiceError] = useState('');
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [recalcMessageId, setRecalcMessageId] = useState<string | null>(null);

  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const lastAssistantRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const prevMessageCountRef = useRef(messages.length);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const restartTimerRef = useRef<number | null>(null);
  const shouldListenRef = useRef(false);
  const sessionIdRef = useRef(0);
  const baseInputRef = useRef('');
  const finalTranscriptRef = useRef('');
  const lastInterimRef = useRef('');
  const processedIndicesRef = useRef<Set<number>>(new Set());
  const fatalErrorRef = useRef(false);
  const restartAttemptsRef = useRef(0);
  const startRecognitionInstanceRef = useRef<(() => void) | null>(null);

  const speechSupported =
    typeof window !== 'undefined' && Boolean(getSpeechRecognitionCtor());
  const ttsSupported =
    typeof window !== 'undefined' && 'speechSynthesis' in window;

  const clearRestartTimer = () => {
    if (restartTimerRef.current !== null) {
      window.clearTimeout(restartTimerRef.current);
      restartTimerRef.current = null;
    }
  };

  const stopRecognitionSession = (abort = false) => {
    shouldListenRef.current = false;
    fatalErrorRef.current = false;
    restartAttemptsRef.current = 0;
    clearRestartTimer();
    sessionIdRef.current += 1;

    const active = recognitionRef.current;
    recognitionRef.current = null;

    if (active) {
      active.onresult = null;
      active.onerror = null;
      active.onend = null;
      try {
        if (abort && typeof active.abort === 'function') {
          active.abort();
        } else {
          active.stop();
        }
      } catch {
        // Ignore already-stopped recognition errors
      }
    }

    lastInterimRef.current = '';
    setListening(false);
  };

  // Auto-resize multiline composer textarea so long typed/voice transcripts always wrap and stay visible
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    const nextHeight = Math.min(el.scrollHeight, 144);
    el.style.height = `${Math.max(nextHeight, 24)}px`;
  }, [input]);

  // Scroll smartly inside the chat viewport only (never yank the outer page):
  // - When a new assistant reply arrives, scroll to the START of that reply so long answers aren't hidden above the fold.
  // - When the user sends a message or AI is thinking, scroll to the bottom.
  useEffect(() => {
    const container = scrollContainerRef.current;
    if (!container) return;

    const behavior: ScrollBehavior = reduced ? 'auto' : 'smooth';
    const count = messages.length;
    const lastMsg = messages[count - 1];
    const isNewMessage = count > prevMessageCountRef.current;
    prevMessageCountRef.current = count;

    if (sending) {
      container.scrollTo({ top: container.scrollHeight, behavior });
      return;
    }

    if (isNewMessage && lastMsg?.role === 'assistant' && lastAssistantRef.current) {
      const targetTop = Math.max(0, lastAssistantRef.current.offsetTop - 12);
      container.scrollTo({ top: targetTop, behavior });
    } else if (isNewMessage && lastMsg?.role === 'user') {
      container.scrollTo({ top: container.scrollHeight, behavior });
    }
  }, [messages, sending, reduced]);

  useEffect(() => {
    return () => {
      shouldListenRef.current = false;
      clearRestartTimer();
      sessionIdRef.current += 1;
      const active = recognitionRef.current;
      recognitionRef.current = null;
      if (active) {
        active.onresult = null;
        active.onerror = null;
        active.onend = null;
        try {
          active.abort();
        } catch {
          // Ignore stop errors
        }
      }
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const handleSubmit = async (event?: FormEvent) => {
    event?.preventDefault();
    if (shouldListenRef.current || listening || recognitionRef.current) {
      stopRecognitionSession(true);
    }
    const trimmed = input.trim();
    if (!trimmed || sending) return;
    baseInputRef.current = '';
    finalTranscriptRef.current = '';
    lastInterimRef.current = '';
    processedIndicesRef.current.clear();
    setInput('');
    setVoiceError('');
    await sendMessage(trimmed);
  };

  const startRecognitionInstance = () => {
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      shouldListenRef.current = false;
      setListening(false);
      setVoiceError(
        'Voice input is not supported in this browser. Please type your message instead.',
      );
      return;
    }

    clearRestartTimer();

    // Detach any lingering instance before starting the next segment
    const previous = recognitionRef.current;
    if (previous) {
      previous.onresult = null;
      previous.onerror = null;
      previous.onend = null;
      try {
        previous.abort();
      } catch {
        // Ignore
      }
      recognitionRef.current = null;
    }

    // Carry any finalized segment into baseInputRef so index reset on restart never duplicates words
    baseInputRef.current = joinParts(
      baseInputRef.current,
      finalTranscriptRef.current,
    );
    finalTranscriptRef.current = '';
    lastInterimRef.current = '';
    processedIndicesRef.current = new Set<number>();

    const mySessionId = ++sessionIdRef.current;

    try {
      const recognition = new Ctor();
      recognition.lang = 'en-US';
      try {
        recognition.continuous = true;
      } catch {
        setVoiceError(
          'Continuous voice listening is not supported in this browser. Please use Chrome or Edge, or type your message.',
        );
      }
      recognition.interimResults = true;
      recognition.maxAlternatives = 1;

      recognition.onresult = (event) => {
        if (mySessionId !== sessionIdRef.current) return;

        // Healthy speech activity resets retry backoff
        restartAttemptsRef.current = 0;
        setVoiceError('');

        const results = event.results;
        const startIndex =
          typeof event.resultIndex === 'number' && event.resultIndex >= 0
            ? event.resultIndex
            : 0;

        let interimChunk = '';

        for (let i = startIndex; i < results.length; i += 1) {
          const res = results[i];
          const transcript = res?.[0]?.transcript?.trim() || '';
          if (!transcript) continue;

          if (res.isFinal) {
            if (processedIndicesRef.current.has(i)) continue;
            processedIndicesRef.current.add(i);
            finalTranscriptRef.current = mergeFinalTranscriptChunk(
              finalTranscriptRef.current,
              transcript,
            );
          } else {
            interimChunk = joinParts(interimChunk, transcript);
          }
        }

        lastInterimRef.current = interimChunk;

        // Compose deterministically from base text + finalized chunks + current interim preview
        const combined = joinParts(
          baseInputRef.current,
          finalTranscriptRef.current,
          interimChunk,
        );
        setInput(combined);
      };

      recognition.onerror = (event) => {
        if (mySessionId !== sessionIdRef.current) return;

        const errCode = event.error || '';

        // Natural pauses emit `no-speech`: stay active and let `onend` restart cleanly
        if (errCode === 'no-speech' && shouldListenRef.current) {
          return;
        }

        if (errCode === 'aborted') {
          if (!shouldListenRef.current) {
            stopRecognitionSession(true);
          }
          return;
        }

        // Fatal errors: do NOT auto-restart
        fatalErrorRef.current = true;
        if (errCode === 'not-allowed' || errCode === 'service-not-allowed') {
          setVoiceError(
            'Microphone permission was denied. Enable mic access in your browser or use text chat.',
          );
        } else if (errCode === 'audio-capture') {
          setVoiceError(
            'No microphone was detected. Check your audio input or type your message.',
          );
        } else if (errCode === 'network') {
          setVoiceError(
            'Voice recognition lost network connectivity. You can continue with text.',
          );
        } else {
          setVoiceError(
            'Voice recognition encountered an issue. You can continue with text.',
          );
        }

        const committed = joinParts(
          baseInputRef.current,
          finalTranscriptRef.current,
          lastInterimRef.current,
        );
        stopRecognitionSession(true);
        setInput(committed);
      };

      recognition.onend = () => {
        if (mySessionId !== sessionIdRef.current) return;

        recognition.onresult = null;
        recognition.onerror = null;
        recognition.onend = null;
        recognitionRef.current = null;

        // Promote finalized + any trailing interim text before deciding to continue or stop
        const committed = joinParts(
          baseInputRef.current,
          finalTranscriptRef.current,
          lastInterimRef.current,
        );
        baseInputRef.current = committed;
        finalTranscriptRef.current = '';
        lastInterimRef.current = '';
        processedIndicesRef.current.clear();
        setInput(committed);

        // Auto-restart safely if user has NOT manually stopped and no fatal error occurred
        if (shouldListenRef.current && !fatalErrorRef.current) {
          if (restartAttemptsRef.current >= 5) {
            shouldListenRef.current = false;
            setListening(false);
            setVoiceError(
              'Continuous listening stopped after repeated interruptions. Click the microphone to resume.',
            );
            return;
          }

          restartAttemptsRef.current += 1;
          clearRestartTimer();
          restartTimerRef.current = window.setTimeout(() => {
            if (shouldListenRef.current && !fatalErrorRef.current) {
              startRecognitionInstanceRef.current?.();
            }
          }, 150);
          return;
        }

        setListening(false);
      };

      recognitionRef.current = recognition;
      setListening(true);
      recognition.start();
    } catch {
      if (shouldListenRef.current && restartAttemptsRef.current < 2) {
        restartAttemptsRef.current += 1;
        clearRestartTimer();
        restartTimerRef.current = window.setTimeout(() => {
          if (shouldListenRef.current) {
            startRecognitionInstanceRef.current?.();
          }
        }, 250);
        return;
      }
      stopRecognitionSession(true);
      setVoiceError('Could not start microphone. Please use text chat.');
    }
  };

  useEffect(() => {
    startRecognitionInstanceRef.current = startRecognitionInstance;
  });

  const toggleVoiceInput = () => {
    setVoiceError('');

    // Second click: manually stop listening and commit everything spoken so far
    if (shouldListenRef.current || listening || recognitionRef.current) {
      const committed = joinParts(
        baseInputRef.current,
        finalTranscriptRef.current,
        lastInterimRef.current,
      );
      stopRecognitionSession(false);
      setInput(committed);
      return;
    }

    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setVoiceError(
        'Voice input is not supported in this browser. Please type your message instead.',
      );
      return;
    }

    // First click: start continuous listening session
    stopRecognitionSession(true);
    shouldListenRef.current = true;
    fatalErrorRef.current = false;
    restartAttemptsRef.current = 0;
    baseInputRef.current = input.trim();
    finalTranscriptRef.current = '';
    lastInterimRef.current = '';
    processedIndicesRef.current = new Set<number>();

    startRecognitionInstance();
  };

  const speakMessage = (msg: AiChatMessage) => {
    if (!ttsSupported || !voiceEnabled) return;
    if (speakingId === msg.id) {
      window.speechSynthesis.cancel();
      setSpeakingId(null);
      return;
    }

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(
      stripMarkdownForSpeech(msg.content),
    );
    utterance.rate = 1;
    utterance.onend = () => setSpeakingId(null);
    utterance.onerror = () => setSpeakingId(null);
    setSpeakingId(msg.id);
    window.speechSynthesis.speak(utterance);
  };

  const recalculateBudget = async (
    messageId: string,
    plan: AiBudgetPlan,
    nextItems: Array<{ product_id: string; quantity: number }>,
  ) => {
    try {
      setRecalcMessageId(messageId);
      const response = await fetch('/api/ai/budget/recalculate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ budget: plan.budget, items: nextItems }),
      });
      if (!response.ok) return;
      const updated = (await response.json()) as AiBudgetPlan;
      updateBudgetPlan(messageId, updated);
    } finally {
      setRecalcMessageId(null);
    }
  };

  return (
    <div className="flex h-full min-h-0 w-full flex-col">
      {/* Messages */}
      <div
        ref={scrollContainerRef}
        className={`relative min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain ${
          compact ? 'px-4 py-4' : 'px-4 py-6 sm:px-6'
        }`}
      >
        {messages.length === 1 && (
          <div className="flex flex-wrap gap-2 pt-1">
            {AI_SUGGESTED_PROMPTS.slice(0, compact ? 3 : 5).map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => void sendMessage(prompt)}
                className="cursor-pointer rounded-full border border-border-subtle bg-soft-aqua/45 px-3 py-1.5 text-left text-xs font-semibold text-brand-teal transition hover:border-brand-teal hover:bg-brand-teal hover:text-white"
              >
                {prompt}
              </button>
            ))}
          </div>
        )}

        <AnimatePresence initial={false}>
          {messages.map((msg, idx) => {
            const isUser = msg.role === 'user';
            const isLatestAssistant = !isUser && idx === messages.length - 1;
            return (
              <motion.div
                key={msg.id}
                ref={isLatestAssistant ? lastAssistantRef : undefined}
                initial={reduced ? false : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={SPRING_SNAPPY}
                className={`flex w-full min-w-0 shrink-0 flex-col ${isUser ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`min-w-0 max-w-[92%] break-words rounded-2xl px-4 py-3 text-sm leading-relaxed [overflow-wrap:anywhere] ${
                    isUser
                      ? 'rounded-br-md bg-brand-teal text-white shadow-[0_6px_16px_var(--shadow-teal)]'
                      : msg.error
                        ? 'rounded-bl-md border border-error-border bg-error-soft text-error'
                        : 'rounded-bl-md border border-border-subtle bg-card-surface text-text-heading shadow-[0_4px_14px_var(--shadow-brand)]'
                  }`}
                >
                  {isUser || msg.error ? (
                    <p className="whitespace-pre-wrap break-words">{msg.content}</p>
                  ) : (
                    <AiMessageMarkdown content={msg.content} />
                  )}

                  {!isUser && !msg.error && ttsSupported && voiceEnabled && (
                    <button
                      type="button"
                      onClick={() => speakMessage(msg)}
                      aria-label={
                        speakingId === msg.id
                          ? 'Stop reading response'
                          : 'Read response aloud'
                      }
                      className="mt-2 inline-flex cursor-pointer items-center gap-1 text-[11px] font-semibold text-brand-teal transition hover:text-brand-teal-hover"
                    >
                      {speakingId === msg.id ? (
                        <>
                          <VolumeX size={13} /> Stop
                        </>
                      ) : (
                        <>
                          <Volume2 size={13} /> Listen
                        </>
                      )}
                    </button>
                  )}

                  {msg.error && (
                    <button
                      type="button"
                      onClick={() => void retryLastMessage()}
                      className="mt-2 inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-error px-3 py-1 text-xs font-bold text-white"
                    >
                      <RefreshCw size={12} />
                      Retry
                    </button>
                  )}
                </div>

                {/* Budget Optimizer Panel */}
                {msg.budgetPlan && (
                  <div className="mt-3 w-full max-w-xl rounded-2xl border border-brand-teal/25 bg-card-surface p-4 shadow-[0_8px_24px_var(--shadow-brand)]">
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle pb-2.5">
                      <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-brand-teal">
                        <Wallet size={14} />
                        Budget Optimizer
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                          msg.budgetPlan.over_budget
                            ? 'bg-error-soft text-error'
                            : 'bg-success-soft text-success'
                        }`}
                      >
                        {msg.budgetPlan.over_budget
                          ? `Over by ${formatBdt(Math.abs(msg.budgetPlan.remaining_budget))}`
                          : `${formatBdt(msg.budgetPlan.remaining_budget)} remaining`}
                      </span>
                    </div>

                    <div className="space-y-2.5">
                      {msg.budgetPlan.items.map((item) => (
                        <div
                          key={item.product.id}
                          className="rounded-xl border border-border-subtle bg-page-bg/70 p-2.5"
                        >
                          <div className="flex items-center gap-2.5">
                            <div className="h-11 w-11 shrink-0 overflow-hidden rounded-lg bg-card-surface ring-1 ring-border-subtle">
                              {item.product.image_url ? (
                                <img
                                  src={item.product.image_url}
                                  alt={item.product.name}
                                  className="h-full w-full object-cover"
                                />
                              ) : (
                                <div className="flex h-full items-center justify-center text-text-secondary">
                                  <Package size={16} />
                                </div>
                              )}
                            </div>

                            <div className="min-w-0 flex-1">
                              <Link
                                href={`/products/${item.product.id}`}
                                className="truncate text-xs font-bold text-text-heading hover:text-brand-teal"
                              >
                                {item.product.name}
                              </Link>
                              <p className="text-[11px] text-text-secondary">
                                {formatBdt(item.product.price)} / {item.product.unit}
                              </p>
                            </div>

                            <div className="flex items-center gap-1 rounded-lg border border-border-subtle bg-card-surface px-1 py-0.5">
                              <button
                                type="button"
                                disabled={recalcMessageId === msg.id}
                                aria-label={`Decrease quantity of ${item.product.name}`}
                                onClick={() => {
                                  const next = msg.budgetPlan!.items
                                    .map((it) =>
                                      it.product.id === item.product.id
                                        ? { product_id: it.product.id, quantity: it.quantity - 1 }
                                        : { product_id: it.product.id, quantity: it.quantity },
                                    )
                                    .filter((it) => it.quantity > 0);
                                  void recalculateBudget(msg.id, msg.budgetPlan!, next);
                                }}
                                className="flex h-6 w-6 cursor-pointer items-center justify-center rounded hover:bg-soft-aqua"
                              >
                                <Minus size={12} />
                              </button>
                              <span className="min-w-5 text-center text-xs font-bold tabular-nums">
                                {item.quantity}
                              </span>
                              <button
                                type="button"
                                disabled={
                                  recalcMessageId === msg.id ||
                                  item.quantity >= item.product.stock
                                }
                                aria-label={`Increase quantity of ${item.product.name}`}
                                onClick={() => {
                                  const next = msg.budgetPlan!.items.map((it) => ({
                                    product_id: it.product.id,
                                    quantity:
                                      it.product.id === item.product.id
                                        ? it.quantity + 1
                                        : it.quantity,
                                  }));
                                  void recalculateBudget(msg.id, msg.budgetPlan!, next);
                                }}
                                className="flex h-6 w-6 cursor-pointer items-center justify-center rounded hover:bg-soft-aqua disabled:opacity-40"
                              >
                                <Plus size={12} />
                              </button>
                            </div>

                            <span className="w-16 text-right text-xs font-black text-text-heading tabular-nums">
                              {formatBdt(item.line_total)}
                            </span>

                            <button
                              type="button"
                              disabled={recalcMessageId === msg.id}
                              aria-label={`Remove ${item.product.name}`}
                              onClick={() => {
                                const next = msg.budgetPlan!.items
                                  .filter((it) => it.product.id !== item.product.id)
                                  .map((it) => ({
                                    product_id: it.product.id,
                                    quantity: it.quantity,
                                  }));
                                void recalculateBudget(msg.id, msg.budgetPlan!, next);
                              }}
                              className="cursor-pointer rounded p-1 text-text-secondary hover:bg-error-soft hover:text-error"
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>

                          {item.cheaper_alternative && (
                            <div className="mt-2 flex items-center justify-between gap-2 rounded-lg bg-soft-aqua/40 px-2.5 py-1.5 text-[11px]">
                              <span className="truncate text-text-heading">
                                Cheaper: <strong>{item.cheaper_alternative.name}</strong> (
                                {formatBdt(item.cheaper_alternative.price)})
                              </span>
                              <button
                                type="button"
                                disabled={recalcMessageId === msg.id}
                                onClick={() => {
                                  const alt = item.cheaper_alternative!;
                                  const next = msg.budgetPlan!.items.map((it) =>
                                    it.product.id === item.product.id
                                      ? { product_id: alt.id, quantity: it.quantity }
                                      : { product_id: it.product.id, quantity: it.quantity },
                                  );
                                  void recalculateBudget(msg.id, msg.budgetPlan!, next);
                                }}
                                className="shrink-0 cursor-pointer font-bold text-brand-teal hover:underline"
                              >
                                Swap
                              </button>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>

                    <div className="mt-3 flex items-center justify-between border-t border-border-subtle pt-3 text-xs">
                      <span className="text-text-secondary">
                        Budget: <strong>{formatBdt(msg.budgetPlan.budget)}</strong>
                      </span>
                      <span className="text-sm font-black text-brand-teal">
                        Total: {formatBdt(msg.budgetPlan.total_spent)}
                      </span>
                    </div>

                    {msg.budgetPlan.items.length > 0 && (
                      <button
                        type="button"
                        onClick={() =>
                          void confirmCartAction(msg.id, {
                            id: `budget-cart-${msg.id}`,
                            estimated_total: msg.budgetPlan!.total_spent,
                            items: msg.budgetPlan!.items.map((it) => ({
                              product: it.product,
                              quantity: it.quantity,
                              line_total: it.line_total,
                            })),
                          })
                        }
                        className="mt-3 flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-brand-teal py-2.5 text-xs font-bold text-white transition hover:bg-brand-teal-hover"
                      >
                        <ShoppingBag size={14} />
                        Confirm &amp; Add Plan to Cart
                      </button>
                    )}
                  </div>
                )}

                {/* Real Product Recommendation Cards */}
                {!msg.budgetPlan && msg.products && msg.products.length > 0 && (
                  <div
                    className={`mt-2.5 grid w-full gap-2.5 ${
                      compact
                        ? 'grid-cols-1'
                        : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
                    }`}
                  >
                    {msg.products.slice(0, compact ? 4 : 6).map((product) => {
                      const discountPct = Number(product.discount_percentage ?? 0);
                      const originalPrice = Number(
                        product.original_price ?? product.price,
                      );
                      const discountedPrice = Number(
                        product.discounted_price ?? product.price,
                      );
                      const savingsAmount = Number(
                        product.savings_amount ??
                          Math.max(0, originalPrice - discountedPrice),
                      );
                      const hasDiscount =
                        discountPct > 0 && originalPrice > discountedPrice;

                      return (
                      <div
                        key={product.id}
                        className="flex items-center gap-3 rounded-2xl border border-border-subtle bg-card-surface p-2.5 pt-3 shadow-[0_4px_14px_var(--shadow-brand)]"
                      >
                        <div className="relative shrink-0">
                          <CircularDiscountBadge
                            discountPercentage={discountPct}
                            size="sm"
                          />
                          <Link
                            href={`/products/${product.id}`}
                            className="block h-14 w-14 overflow-hidden rounded-xl bg-page-bg ring-1 ring-border-subtle"
                          >
                            {product.image_url ? (
                              <img
                                src={product.image_url}
                                alt={product.name}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <div className="flex h-full items-center justify-center text-text-secondary">
                                <Package size={18} />
                              </div>
                            )}
                          </Link>
                        </div>
                        <div className="min-w-0 flex-1">
                          <Link
                            href={`/products/${product.id}`}
                            className="block truncate text-xs font-bold text-text-heading hover:text-brand-teal"
                          >
                            {product.name}
                          </Link>
                          <div className="mt-0.5 flex flex-wrap items-baseline gap-1.5 tabular-nums">
                            <span className="text-xs font-black text-brand-teal">
                              {formatBdt(discountedPrice)}
                            </span>
                            {hasDiscount && (
                              <span className="text-[10px] font-medium text-text-secondary line-through">
                                {formatBdt(originalPrice)}
                              </span>
                            )}
                            <span className="text-[10px] font-normal text-text-secondary">
                              / {product.unit}
                            </span>
                          </div>
                          {hasDiscount && savingsAmount > 0 && (
                            <p className="text-[10px] font-bold text-[#e11d48]">
                              Save ৳{formatBDT(savingsAmount)}
                            </p>
                          )}
                          <p
                            className={`text-[10px] font-semibold ${
                              product.in_stock ? 'text-success' : 'text-error'
                            }`}
                          >
                            {product.in_stock
                              ? `In stock (${product.stock})`
                              : 'Out of stock'}
                          </p>
                        </div>
                        <button
                          type="button"
                          disabled={!product.in_stock}
                          onClick={() => void addSingleProduct(product, 1)}
                          aria-label={`Add ${product.name} to cart`}
                          className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full bg-soft-aqua text-brand-teal transition hover:bg-brand-teal hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          <Plus size={15} />
                        </button>
                      </div>
                      );
                    })}
                  </div>
                )}

                {/* Pending Cart Confirmation Card */}
                {msg.pendingCartAction && (
                  <div className="mt-3 w-full max-w-md rounded-2xl border border-amber-200 bg-amber-50/70 p-4">
                    <p className="text-xs font-extrabold uppercase tracking-wider text-warning">
                      Confirm Add to Cart
                    </p>
                    <ul className="mt-2 space-y-1.5 text-xs text-text-heading">
                      {msg.pendingCartAction.items.map((it) => (
                        <li key={it.product.id} className="flex justify-between gap-2">
                          <span className="truncate">
                            {it.quantity}× {it.product.name}
                          </span>
                          <span className="shrink-0 font-bold tabular-nums">
                            {formatBdt(it.line_total)}
                          </span>
                        </li>
                      ))}
                    </ul>
                    <div className="mt-2.5 flex justify-between border-t border-amber-200/80 pt-2 text-xs font-black text-text-heading">
                      <span>Estimated Total</span>
                      <span>{formatBdt(msg.pendingCartAction.estimated_total)}</span>
                    </div>
                    <div className="mt-3 flex gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          void confirmCartAction(msg.id, msg.pendingCartAction!)
                        }
                        className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-brand-teal py-2 text-xs font-bold text-white transition hover:bg-brand-teal-hover"
                      >
                        <Check size={14} /> Confirm &amp; Add
                      </button>
                      <button
                        type="button"
                        onClick={() => dismissCartAction(msg.id)}
                        className="cursor-pointer rounded-xl border border-border-subtle bg-card-surface px-3 py-2 text-xs font-semibold text-text-secondary hover:text-text-heading"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}

                {msg.cartConfirmed && (
                  <div className="mt-2 inline-flex items-center gap-2 rounded-full bg-success-soft px-3 py-1 text-xs font-bold text-success">
                    <Check size={13} /> Added to cart
                    <Link href="/cart" className="inline-flex items-center gap-0.5 underline">
                      View <ArrowRight size={11} />
                    </Link>
                  </div>
                )}

                {/* Pending Personal Shopping Memory Permission Card */}
                {msg.pendingPreferenceAction && (
                  <div className="mt-3 w-full max-w-md rounded-2xl border border-brand-teal/25 bg-soft-aqua/35 p-4">
                    <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-brand-teal">
                      <BookmarkCheck size={14} />
                      Permission to Remember
                    </div>
                    <p className="mt-1.5 text-xs text-text-heading">
                      Save <strong>&ldquo;{msg.pendingPreferenceAction.value}&rdquo;</strong>{' '}
                      to your <strong>{msg.pendingPreferenceAction.category.replace(/_/g, ' ')}</strong>?
                    </p>
                    <p className="mt-1 text-[11px] text-text-secondary">
                      {msg.pendingPreferenceAction.reason}
                    </p>
                    <div className="mt-3 flex gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          void confirmPreferenceAction(
                            msg.id,
                            msg.pendingPreferenceAction!,
                          )
                        }
                        className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-brand-teal py-2 text-xs font-bold text-white transition hover:bg-brand-teal-hover"
                      >
                        <Check size={14} /> Allow &amp; Save
                      </button>
                      <button
                        type="button"
                        onClick={() => dismissPreferenceAction(msg.id)}
                        className="cursor-pointer rounded-xl border border-border-subtle bg-card-surface px-3 py-2 text-xs font-semibold text-text-secondary"
                      >
                        No thanks
                      </button>
                    </div>
                  </div>
                )}

                {msg.preferenceConfirmed && (
                  <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-soft-aqua px-3 py-1 text-[11px] font-bold text-brand-teal">
                    <BookmarkCheck size={12} /> Saved to your shopping memory
                  </span>
                )}
              </motion.div>
            );
          })}
        </AnimatePresence>

        {sending && (
          <div className="flex w-fit shrink-0 items-center gap-2 rounded-2xl border border-border-subtle bg-card-surface px-4 py-3 text-xs font-semibold text-brand-teal shadow-xs">
            <Sparkles size={14} className="animate-pulse" />
            <span>FreshMart AI is thinking…</span>
            <Loader2 size={14} className="animate-spin" />
          </div>
        )}
      </div>

      {/* Live listening indicator */}
      {listening && (
        <div
          role="status"
          aria-live="polite"
          className="mx-4 mb-2 flex items-center justify-between gap-2 rounded-xl border border-brand-teal/25 bg-soft-aqua/55 px-3 py-1.5 text-xs font-semibold text-brand-teal"
        >
          <span className="inline-flex items-center gap-2">
            <span className="h-2 w-2 animate-pulse rounded-full bg-error" />
            Listening continuously… click mic to stop
          </span>
        </div>
      )}

      {/* Voice status / fallback notice */}
      {voiceError && (
        <div className="mx-4 mb-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-warning">
          {voiceError}
        </div>
      )}

      {/* Composer */}
      <form
        onSubmit={handleSubmit}
        className="shrink-0 border-t border-border-subtle bg-card-surface p-3 sm:p-4"
      >
        <div className="flex items-end gap-2 rounded-2xl border border-border-subtle bg-page-bg px-3 py-2 focus-within:border-brand-teal focus-within:bg-card-surface focus-within:ring-2 focus-within:ring-brand-teal/15">
          <button
            type="button"
            onClick={toggleVoiceInput}
            aria-label={listening ? 'Stop voice recording' : 'Start voice input'}
            title={
              speechSupported
                ? listening
                  ? 'Stop listening'
                  : 'Speak your request'
                : 'Voice input unsupported in this browser'
            }
            className={`mb-0.5 flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl transition ${
              listening
                ? 'animate-pulse bg-error text-white'
                : 'bg-soft-aqua/70 text-brand-teal hover:bg-brand-teal hover:text-white'
            }`}
          >
            {listening ? <MicOff size={16} /> : <Mic size={16} />}
          </button>

          <textarea
            ref={textareaRef}
            rows={1}
            value={input}
            onChange={(e) => {
              if (listening || recognitionRef.current) {
                stopRecognitionSession(true);
              }
              setInput(e.target.value);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                void handleSubmit();
              }
            }}
            placeholder={
              listening
                ? 'Listening… speak now'
                : 'Ask for groceries, budgets, or pairings…'
            }
            maxLength={1500}
            aria-label="Message FreshMart AI"
            className="max-h-36 min-h-[36px] w-full min-w-0 flex-1 resize-none overflow-y-auto whitespace-pre-wrap break-words bg-transparent py-1.5 text-sm leading-5 text-text-heading outline-none placeholder:text-text-secondary/70"
          />

          {ttsSupported && (
            <button
              type="button"
              onClick={() => {
                if (voiceEnabled) window.speechSynthesis.cancel();
                setVoiceEnabled((v) => !v);
              }}
              aria-label={voiceEnabled ? 'Mute voice replies' : 'Enable voice replies'}
              className="mb-0.5 hidden h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl text-text-secondary transition hover:bg-soft-aqua/60 hover:text-brand-teal sm:flex"
            >
              {voiceEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />}
            </button>
          )}

          <button
            type="submit"
            disabled={!input.trim() || sending}
            aria-label="Send message"
            className="mb-0.5 flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl bg-brand-teal text-white shadow-sm transition hover:bg-brand-teal-hover disabled:cursor-not-allowed disabled:opacity-45"
          >
            {sending ? (
              <Loader2 size={16} className="animate-spin" />
            ) : (
              <Send size={16} />
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
