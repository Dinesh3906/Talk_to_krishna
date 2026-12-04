import { StyleSheet } from 'react-native';

export interface CreditStorePack {
  id: string;
  name: string;
  price: string;
  priceNum: number;
  credits: number;
  tagline: string;
  perCredit: string;
  badge?: 'MOST POPULAR' | 'BEST VALUE';
  savingsLabel?: string;
}

export const CREDIT_STORE_PACKS: readonly CreditStorePack[] = [
  {
    id: 'krishna_credits_30',
    name: 'Starter Pack',
    price: '₹29',
    priceNum: 29,
    credits: 30,
    tagline: '~30,000 characters of guidance',
    perCredit: '₹0.97 / credit',
  },
  {
    id: 'krishna_credits_90',
    name: 'Devotee Pack',
    price: '₹79',
    priceNum: 79,
    credits: 90,
    tagline: '~90,000 characters • Save 9%',
    perCredit: '₹0.88 / credit',
    badge: 'MOST POPULAR',
  },
  {
    id: 'krishna_credits_250',
    name: 'Abundance Pack',
    price: '₹199',
    priceNum: 199,
    credits: 250,
    tagline: '~250,000 characters • Save 18%',
    perCredit: '₹0.80 / credit',
    badge: 'BEST VALUE',
  },
];

export interface CreateRazorpayOrderResponse {
  order_id: string;
  amount: number;
  currency: string;
  key_id: string;
  product_id: string;
  pack_name: string;
  credits: number;
  prefill?: {
    name?: string;
    email?: string;
  };
}

export interface VerifyRazorpayPaymentResponse {
  credits_added: number;
  remaining_credits: number;
  duplicate: boolean;
}

export const creditStoreStyles = StyleSheet.create({});
