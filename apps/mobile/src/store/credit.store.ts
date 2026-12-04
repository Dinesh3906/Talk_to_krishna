import { create } from 'zustand';
import { apiFetch } from '../lib/api-client';

export interface CreditTransaction {
  id: string;
  amount: number;
  transactionType: string;
  description: string;
  balanceAfter: number;
  createdAt: string;
}

interface CreditState {
  balance: number;
  isLoading: boolean;
  isStoreOpen: boolean;
  transactions: CreditTransaction[];
  initializeWallet: () => Promise<void>;
  refreshWallet: () => Promise<void>;
  refreshTransactions: () => Promise<void>;
  setWallet: (balance: number) => void;
  openStore: () => void;
  closeStore: () => void;
}

export const useCreditStore = create<CreditState>((set) => ({
  balance: 0,
  isLoading: false,
  isStoreOpen: false,
  transactions: [],

  initializeWallet: async () => {
    set({ isLoading: true });
    try {
      const wallet = await apiFetch<{ credits: number }>('/user/init', { method: 'POST' });
      set({ balance: wallet.credits, isLoading: false });
    } catch (error) {
      set({ isLoading: false });
      throw error;
    }
  },

  refreshWallet: async () => {
    try {
      const wallet = await apiFetch<{ credits: number }>('/user/credits');
      set({ balance: wallet.credits });
    } catch {
      // Keep the last server-confirmed balance while offline.
    }
  },

  refreshTransactions: async () => {
    try {
      const transactions = await apiFetch<CreditTransaction[]>('/user/transactions?limit=50');
      set({ transactions });
    } catch {
      set({ transactions: [] });
    }
  },

  setWallet: (balance) => set({ balance }),
  openStore: () => set({ isStoreOpen: true }),
  closeStore: () => set({ isStoreOpen: false }),
}));
