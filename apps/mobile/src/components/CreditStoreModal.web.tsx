import React, { useEffect, useState } from 'react';
import { useRouter } from 'expo-router';
import { apiFetch, SanctuaryError } from '../lib/api-client';
import { useCreditStore } from '../store/credit.store';
import { useAuthStore } from '../store/auth.store';
import { darkTheme } from '../theme/colors';
import {
  CreateRazorpayOrderResponse,
  VerifyRazorpayPaymentResponse,
} from './credit-store.shared';
import { CreditStoreSheet } from './CreditStoreSheet';

interface CreditStoreModalProps {
  visible: boolean;
  onClose: () => void;
}

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => {
      open: () => void;
      on: (event: string, handler: (response: any) => void) => void;
    };
  }
}

let razorpayScriptPromise: Promise<void> | null = null;

function loadRazorpayCheckoutScript(): Promise<void> {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return Promise.reject(new Error('Razorpay web checkout is unavailable in this environment.'));
  }
  if (window.Razorpay) {
    return Promise.resolve();
  }
  if (razorpayScriptPromise) {
    return razorpayScriptPromise;
  }

  razorpayScriptPromise = new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>('script[src="https://checkout.razorpay.com/v1/checkout.js"]');
    if (existing) {
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener('error', () => {
        razorpayScriptPromise = null;
        reject(new Error('Could not load Razorpay checkout script.'));
      }, { once: true });
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => {
      razorpayScriptPromise = null;
      reject(new Error('Could not load Razorpay checkout. Check your connection and try again.'));
    };
    document.head.appendChild(script);
  });

  return razorpayScriptPromise;
}

export function CreditStoreModal({ visible, onClose }: CreditStoreModalProps) {
  const router = useRouter();
  const balance = useCreditStore((state) => state.balance);
  const setWallet = useCreditStore((state) => state.setWallet);
  const transactions = useCreditStore((state) => state.transactions);
  const refreshWallet = useCreditStore((state) => state.refreshWallet);
  const refreshTransactions = useCreditStore((state) => state.refreshTransactions);
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);
  const [showHistory, setShowHistory] = useState(false);
  const [busyProduct, setBusyProduct] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (visible) {
      setShowHistory(false);
      setStatusMessage(null);
      setErrorMessage(null);
      void refreshWallet();
    }
  }, [visible, refreshWallet]);

  useEffect(() => {
    if (showHistory) void refreshTransactions();
  }, [showHistory, refreshTransactions]);

  const startPurchase = async (productId: string) => {
    if (busyProduct) return;
    setBusyProduct(productId);
    setStatusMessage(null);
    setErrorMessage(null);

    try {
      await loadRazorpayCheckoutScript();
      if (!window.Razorpay) {
        throw new Error('Razorpay checkout did not initialize.');
      }

      const order = await apiFetch<CreateRazorpayOrderResponse>('/billing/razorpay/create-order', {
        method: 'POST',
        body: JSON.stringify({ product_id: productId }),
      });

      const checkoutKey = order.key_id || process.env.EXPO_PUBLIC_RAZORPAY_KEY_ID;
      if (!checkoutKey) {
        throw new Error('Razorpay Key ID is not configured.');
      }

      const rzp = new window.Razorpay({
        key: checkoutKey,
        amount: order.amount,
        currency: order.currency,
        name: 'Talk to Krishna',
        description: `${order.pack_name} (${order.credits} Credits)`,
        order_id: order.order_id,
        prefill: {
          name: order.prefill?.name || user?.preferredName || user?.displayName || 'Seeker',
          email: order.prefill?.email || user?.email || undefined,
        },
        theme: { color: darkTheme.primary },
        modal: {
          ondismiss: () => {
            setBusyProduct(null);
          },
        },
        handler: async (response: {
          razorpay_order_id?: string;
          razorpay_payment_id?: string;
          razorpay_signature?: string;
        }) => {
          try {
            if (!response.razorpay_payment_id || !response.razorpay_signature) {
              throw new Error('Razorpay did not return payment verification details.');
            }
            const verified = await apiFetch<VerifyRazorpayPaymentResponse>('/billing/razorpay/verify-payment', {
              method: 'POST',
              body: JSON.stringify({
                razorpay_order_id: response.razorpay_order_id || order.order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
              }),
            });
            setWallet(verified.remaining_credits);
            await refreshTransactions();
            const added = verified.credits_added || order.credits;
            setStatusMessage(`${added} credits added to your wallet.`);
          } catch (verifyError: any) {
            setErrorMessage(verifyError instanceof SanctuaryError
              ? verifyError.message
              : (verifyError?.message || 'Payment verification failed.'));
          } finally {
            setBusyProduct(null);
          }
        },
      });

      rzp.on('payment.failed', (failed: any) => {
        setBusyProduct(null);
        setErrorMessage(failed?.error?.description || 'Payment failed. Please try again.');
      });

      rzp.open();
    } catch (error: any) {
      setBusyProduct(null);
      setErrorMessage(error instanceof SanctuaryError
        ? error.message
        : (error?.message || 'Could not start Razorpay checkout.'));
    }
  };

  const close = () => {
    setBusyProduct(null);
    onClose();
  };

  const navigateToAuth = (mode: 'signup' | 'login') => {
    close();
    logout();
    router.replace({ pathname: '/(auth)/login', params: { mode } });
  };

  return (
    <CreditStoreSheet
      visible={visible}
      onClose={close}
      balance={balance}
      isGuest={Boolean(user?.isAnonymous)}
      onSignUpPress={() => navigateToAuth('signup')}
      onSignInPress={() => navigateToAuth('login')}
      transactions={transactions}
      showHistory={showHistory}
      onToggleHistory={setShowHistory}
      busyProduct={busyProduct}
      statusMessage={statusMessage}
      errorMessage={errorMessage}
      onPurchase={(productId) => void startPurchase(productId)}
    />
  );
}
