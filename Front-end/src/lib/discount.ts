export const PROMO_STORAGE_KEY = 'freshmart_applied_promo_code';

export function roundMoney(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function clampDiscountPercentage(value: unknown): number {
  const num = Number(value);
  if (!Number.isFinite(num) || num <= 0) return 0;
  if (num >= 100) return 100;
  return roundMoney(num);
}

export function formatDiscountPercent(value: unknown): string {
  const pct = clampDiscountPercentage(value);
  return Number.isInteger(pct) ? String(pct) : String(Number(pct.toFixed(2)));
}

export type ProductDiscountInfo = {
  originalPrice: number;
  discountedPrice: number;
  discountPercentage: number;
  discountAmount: number;
  hasDiscount: boolean;
  badgeLabel: string;
};

export function getProductDiscountInfo(
  price: number | string | null | undefined,
  discountPercentage: number | string | null | undefined,
): ProductDiscountInfo {
  const originalPrice = roundMoney(Math.max(0, Number(price) || 0));
  const pct = clampDiscountPercentage(discountPercentage);

  if (pct <= 0) {
    return {
      originalPrice,
      discountedPrice: originalPrice,
      discountPercentage: 0,
      discountAmount: 0,
      hasDiscount: false,
      badgeLabel: '',
    };
  }

  const discountedPrice =
    pct >= 100 ? 0 : roundMoney(originalPrice * (1 - pct / 100));
  const discountAmount = roundMoney(Math.max(0, originalPrice - discountedPrice));

  return {
    originalPrice,
    discountedPrice,
    discountPercentage: pct,
    discountAmount,
    hasDiscount: true,
    badgeLabel: `${formatDiscountPercent(pct)}% OFF`,
  };
}

export function formatBDT(value: number): string {
  return roundMoney(value).toLocaleString('en-BD', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });
}

export function normalizePromoCode(raw?: string | null): string {
  if (typeof raw !== 'string') return '';
  return raw.trim().toUpperCase();
}

export function getStoredPromoCode(): string {
  if (typeof window === 'undefined') return '';
  try {
    return normalizePromoCode(sessionStorage.getItem(PROMO_STORAGE_KEY));
  } catch {
    return '';
  }
}

export function setStoredPromoCode(code: string): void {
  if (typeof window === 'undefined') return;
  try {
    const normalized = normalizePromoCode(code);
    if (normalized) {
      sessionStorage.setItem(PROMO_STORAGE_KEY, normalized);
    } else {
      sessionStorage.removeItem(PROMO_STORAGE_KEY);
    }
  } catch {
    // Ignore storage quota or privacy-mode failures.
  }
}

export function clearStoredPromoCode(): void {
  if (typeof window === 'undefined') return;
  try {
    sessionStorage.removeItem(PROMO_STORAGE_KEY);
  } catch {
    // Ignore storage failures.
  }
}

export type AppliedPromo = {
  code: string;
  discount_percentage: number;
  eligible_subtotal: number;
  discount_amount: number;
  message: string;
};
