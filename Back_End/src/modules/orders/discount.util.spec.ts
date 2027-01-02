import {
  calculateDiscountedUnitPrice,
  calculateLinePricing,
  calculateOrderTotals,
  validatePromoCode,
} from "./discount.util";

describe("discount.util", () => {
  it("handles product without discount (0%)", () => {
    const pricing = calculateLinePricing(1000, 0, 2);
    expect(pricing.original_price).toBe(1000);
    expect(pricing.discount_percentage).toBe(0);
    expect(pricing.discounted_price).toBe(1000);
    expect(pricing.original_line_total).toBe(2000);
    expect(pricing.discounted_line_total).toBe(2000);
    expect(pricing.line_discount_amount).toBe(0);
  });

  it("handles 10%, 20%, 50%, and 100% product discounts accurately", () => {
    expect(calculateDiscountedUnitPrice(1000, 10)).toBe(900);
    expect(calculateDiscountedUnitPrice(1000, 20)).toBe(800);
    expect(calculateDiscountedUnitPrice(1000, 50)).toBe(500);
    expect(calculateDiscountedUnitPrice(1000, 100)).toBe(0);
  });

  it("clamps out-of-range percentages safely", () => {
    expect(calculateDiscountedUnitPrice(500, -15)).toBe(500);
    expect(calculateDiscountedUnitPrice(500, 150)).toBe(0);
  });

  it("validates ASHIK and JIBON case-insensitively with whitespace trimming", () => {
    const ashik = validatePromoCode("  ashik  ", 800);
    expect(ashik.valid).toBe(true);
    expect(ashik.code).toBe("ASHIK");
    expect(ashik.discount_percentage).toBe(10);
    expect(ashik.discount_amount).toBe(80);

    const jibon = validatePromoCode("JiBoN", 1500);
    expect(jibon.valid).toBe(true);
    expect(jibon.code).toBe("JIBON");
    expect(jibon.discount_percentage).toBe(10);
    expect(jibon.discount_amount).toBe(150);
  });

  it("rejects invalid and empty promo codes", () => {
    const invalid = validatePromoCode("SAVE99", 1000);
    expect(invalid.valid).toBe(false);
    expect(invalid.discount_amount).toBe(0);

    const empty = validatePromoCode("   ", 1000);
    expect(empty.valid).toBe(false);
  });

  it("applies product discounts first and promo discount to discounted subtotal without double discounting", () => {
    const totals = calculateOrderTotals(
      [
        { originalPrice: 1000, discountPercentage: 20, quantity: 1 }, // 800 (saved 200)
        { originalPrice: 500, discountPercentage: 50, quantity: 2 }, // 500 (saved 500)
      ],
      60,
      " ashik ",
    );

    expect(totals.original_subtotal).toBe(2000);
    expect(totals.product_discount_amount).toBe(700);
    expect(totals.discounted_subtotal).toBe(1300);
    expect(totals.promo_code).toBe("ASHIK");
    expect(totals.promo_discount_amount).toBe(130); // 10% of 1300, NOT 2000
    expect(totals.total_discount_amount).toBe(830);
    expect(totals.delivery_charge).toBe(60);
    expect(totals.total_amount).toBe(1230); // 1300 - 130 + 60
  });

  it("handles 100% product discount combined with promo code cleanly", () => {
    const totals = calculateOrderTotals(
      [{ originalPrice: 400, discountPercentage: 100, quantity: 1 }],
      60,
      "JIBON",
    );

    expect(totals.original_subtotal).toBe(400);
    expect(totals.product_discount_amount).toBe(400);
    expect(totals.discounted_subtotal).toBe(0);
    expect(totals.promo_discount_amount).toBe(0);
    expect(totals.total_amount).toBe(60);
  });

  it("computes totals accurately with no promo code", () => {
    const totals = calculateOrderTotals(
      [{ originalPrice: 300, discountPercentage: 10, quantity: 2 }],
      120,
      null,
    );

    expect(totals.original_subtotal).toBe(600);
    expect(totals.product_discount_amount).toBe(60);
    expect(totals.discounted_subtotal).toBe(540);
    expect(totals.promo_code).toBeNull();
    expect(totals.promo_discount_amount).toBe(0);
    expect(totals.total_discount_amount).toBe(60);
    expect(totals.total_amount).toBe(660);
  });
});
