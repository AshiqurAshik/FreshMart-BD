export type AiProduct = {
  id: string;
  name: string;
  brand: string | null;
  description?: string | null;
  image_url: string | null;
  price: number;
  stock: number;
  unit: string;
  in_stock: boolean;
  category: { id: string; name: string } | null;
};

export type AiPairing = {
  pairing_id?: string;
  pairing_category: string;
  reason: string;
  priority?: number;
  product: AiProduct;
};

export type AiBudgetPlanItem = {
  product: AiProduct;
  quantity: number;
  line_total: number;
  reason?: string;
  cheaper_alternative?: AiProduct | null;
};

export type AiBudgetPlan = {
  budget: number;
  total_spent: number;
  remaining_budget: number;
  over_budget: boolean;
  items: AiBudgetPlanItem[];
  unavailable_items: Array<{ product_id: string; name?: string; reason: string }>;
};

export type AiPendingCartAction = {
  id: string;
  items: Array<{
    product: AiProduct;
    quantity: number;
    line_total: number;
  }>;
  estimated_total: number;
  note?: string;
};

export type AiPendingPreferenceAction = {
  id: string;
  category: 'preferred_brands' | 'product_preferences' | 'shopping_habits';
  value: string;
  reason: string;
};

export type AiChatMessage = {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
  products?: AiProduct[];
  pairings?: AiPairing[];
  budgetPlan?: AiBudgetPlan | null;
  pendingCartAction?: AiPendingCartAction | null;
  pendingPreferenceAction?: AiPendingPreferenceAction | null;
  cartConfirmed?: boolean;
  preferenceConfirmed?: boolean;
  error?: boolean;
};

export type AiPreferences = {
  personalization_enabled: boolean;
  preferred_brands: string[];
  product_preferences: string[];
  shopping_habits: string[];
  frequently_purchased: Array<{
    product_id: string;
    name: string;
    count: number;
  }>;
  updated_at: string | null;
};

export const AI_SUGGESTED_PROMPTS = [
  'Plan groceries under ৳2,000 for one week.',
  'What goes well with chicken?',
  'Suggest products for a healthy breakfast.',
  'I have a budget of ৳3,000 for my family.',
  'Help me find fresh vegetables and essentials.',
];

export function formatBdt(value: number | string): string {
  const num = Number(value);
  if (!Number.isFinite(num)) return `৳${value}`;
  return `৳${num.toLocaleString('en-BD', { maximumFractionDigits: 2 })}`;
}
