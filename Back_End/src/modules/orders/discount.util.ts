export type PromoCodeDefinition = {
  code: string;
  discount_percentage: number;
  active: boolean;
  expires_at?: string | null;
};

export const PROMO_CODES: Record<string, PromoCodeDefinition> = {
  ASHIK: {
    code: "ASHIK",
    discount_percentage: 10,
    active: true,
    expires_at: null,
  },
  JIBON: {
    code: "JIBON",
    discount_percentage: 10,
    active: true,
    expires_at: null,
  },
};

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

export function calculateDiscountedUnitPrice(
  originalPrice: number,
  discountPercentage: number,
): number {
  const safePrice = Math.max(0, Number(originalPrice) || 0);
  const pct = clampDiscountPercentage(discountPercentage);
  if (pct === 0) return roundMoney(safePrice);
  if (pct === 100) return 0;
  return roundMoney(safePrice * (1 - pct / 100));
}

export function calculateLinePricing(
  originalPrice: number,
  discountPercentage: number,
  quantity: number,
): {
  original_price: number;
  discount_percentage: number;
  discounted_price: number;
  original_line_total: number;
  discounted_line_total: number;
  line_discount_amount: number;
} {
  const safeQty = Math.max(0, Math.floor(Number(quantity) || 0));
  const safeOriginal = roundMoney(Math.max(0, Number(originalPrice) || 0));
  const pct = clampDiscountPercentage(discountPercentage);
  const discountedPrice = calculateDiscountedUnitPrice(safeOriginal, pct);
  const originalLineTotal = roundMoney(safeOriginal * safeQty);
  const discountedLineTotal = roundMoney(discountedPrice * safeQty);
  const lineDiscountAmount = roundMoney(
    Math.max(0, originalLineTotal - discountedLineTotal),
  );

  return {
    original_price: safeOriginal,
    discount_percentage: pct,
    discounted_price: discountedPrice,
    original_line_total: originalLineTotal,
    discounted_line_total: discountedLineTotal,
    line_discount_amount: lineDiscountAmount,
  };
}

export function normalizePromoCode(raw?: string | null): string {
  if (typeof raw !== "string") return "";
  return raw.trim().toUpperCase();
}

export type PromoValidationResult =
  | {
      valid: true;
      code: string;
      discount_percentage: number;
      eligible_subtotal: number;
      discount_amount: number;
      message: string;
    }
  | {
      valid: false;
      code: string;
      discount_percentage: 0;
      eligible_subtotal: number;
      discount_amount: 0;
      message: string;
    };

export function validatePromoCode(
  rawCode: string | null | undefined,
  eligibleDiscountedSubtotal: number,
  now: Date = new Date(),
): PromoValidationResult {
  const normalized = normalizePromoCode(rawCode);
  const safeSubtotal = roundMoney(
    Math.max(0, Number(eligibleDiscountedSubtotal) || 0),
  );

  if (!normalized) {
    return {
      valid: false,
      code: "",
      discount_percentage: 0,
      eligible_subtotal: safeSubtotal,
      discount_amount: 0,
      message: "Please enter a promo code.",
    };
  }

  const definition = PROMO_CODES[normalized];

  if (!definition || !definition.active) {
    return {
      valid: false,
      code: normalized,
      discount_percentage: 0,
      eligible_subtotal: safeSubtotal,
      discount_amount: 0,
      message: "Invalid promo code. Please check the code and try again.",
    };
  }

  if (definition.expires_at) {
    const expiry = new Date(definition.expires_at);
    if (!Number.isNaN(expiry.getTime()) && now.getTime() > expiry.getTime()) {
      return {
        valid: false,
        code: normalized,
        discount_percentage: 0,
        eligible_subtotal: safeSubtotal,
        discount_amount: 0,
        message: `Promo code ${definition.code} has expired.`,
      };
    }
  }

  const discountAmount = roundMoney(
    safeSubtotal * (definition.discount_percentage / 100),
  );

  return {
    valid: true,
    code: definition.code,
    discount_percentage: definition.discount_percentage,
    eligible_subtotal: safeSubtotal,
    discount_amount: discountAmount,
    message: `Promo code ${definition.code} applied! You get ${definition.discount_percentage}% off.`,
  };
}

export function calculateOrderTotals(
  lines: Array<{
    originalPrice: number;
    discountPercentage: number;
    quantity: number;
  }>,
  deliveryCharge: number,
  rawPromoCode?: string | null,
): {
  original_subtotal: number;
  product_discount_amount: number;
  discounted_subtotal: number;
  promo_code: string | null;
  promo_discount_percentage: number;
  promo_discount_amount: number;
  total_discount_amount: number;
  delivery_charge: number;
  total_amount: number;
  promo_result: PromoValidationResult | null;
} {
  let originalSubtotal = 0;
  let productDiscountAmount = 0;

  for (const line of lines) {
    const pricing = calculateLinePricing(
      line.originalPrice,
      line.discountPercentage,
      line.quantity,
    );
    originalSubtotal = roundMoney(
      originalSubtotal + pricing.original_line_total,
    );
    productDiscountAmount = roundMoney(
      productDiscountAmount + pricing.line_discount_amount,
    );
  }

  const discountedSubtotal = roundMoney(
    Math.max(0, originalSubtotal - productDiscountAmount),
  );

  const normalizedPromo = normalizePromoCode(rawPromoCode);
  let promoResult: PromoValidationResult | null = null;
  let promoCode: string | null = null;
  let promoDiscountPercentage = 0;
  let promoDiscountAmount = 0;

  if (normalizedPromo) {
    promoResult = validatePromoCode(normalizedPromo, discountedSubtotal);
    if (promoResult.valid) {
      promoCode = promoResult.code;
      promoDiscountPercentage = promoResult.discount_percentage;
      promoDiscountAmount = promoResult.discount_amount;
    }
  }

  const totalDiscountAmount = roundMoney(
    productDiscountAmount + promoDiscountAmount,
  );
  const safeDelivery = roundMoney(Math.max(0, Number(deliveryCharge) || 0));
  const totalAmount = roundMoney(
    Math.max(0, discountedSubtotal - promoDiscountAmount + safeDelivery),
  );

  return {
    original_subtotal: originalSubtotal,
    product_discount_amount: productDiscountAmount,
    discounted_subtotal: discountedSubtotal,
    promo_code: promoCode,
    promo_discount_percentage: promoDiscountPercentage,
    promo_discount_amount: promoDiscountAmount,
    total_discount_amount: totalDiscountAmount,
    delivery_charge: safeDelivery,
    total_amount: totalAmount,
    promo_result: promoResult,
  };
}
