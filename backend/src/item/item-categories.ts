export const ALLOWED_ITEM_CATEGORIES = [
  'food',
  'clothes',
  'medicaments',
  'electronics',
  'furniture',
  'books',
  'sports_equipment',
  'other',
] as const;

export type AllowedItemCategory = (typeof ALLOWED_ITEM_CATEGORIES)[number];

export const CANONICAL_CATEGORY_REGEX = /^[a-z0-9]+(?:_[a-z0-9]+)*$/;

export function normalizeItemCategory(value: unknown): string {
  return String(value ?? '')
    .trim()
    .replace(/\s+/g, '_')
    .toLowerCase();
}
