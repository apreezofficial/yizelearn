import type {Money} from './api';
export type Category = string;
export type Course = {id: string; title: string; instructor: string; instructorId?: string; rating: number; reviews: number; price: number; was?: number; priceMoney: Money; listPriceMoney?: Money; hours: number; level: string; category: Category; topic: string; tone: 0 | 1 | 2 | 3 | 4; tag?: 'Bestseller' | 'New'; thumbnailUrl?: string; subtitle?: string | null};
export function formatMoney(money: Money): string {
  return new Intl.NumberFormat('en', {style: 'currency', currency: money.currency}).format(money.amountMinor / 100);
}
