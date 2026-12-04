import React, { useEffect, useState } from 'react';
import { Alert } from 'react-native';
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

function isUserCancelledError(error: any): boolean {
  const code = error?.code;
  const description = String(error?.description || error?.reason || error?.message || '').toLowerCase();
  return code === 0 || code === 2 || description.includes('cancel');
}

export function CreditStoreModal({ visible, onClose }: CreditStoreModalProps) {
  const router = useRouter();
  const balance = useCreditStore((state) => state.balance);
  const setWallet = useCreditStore((state) => state.setWallet);
  const refreshWallet = useCreditStore((state) => state.refreshWallet);
  const transactions = useCreditStore((state) => state.transactions);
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
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const RazorpayCheckout = require('react-native-razorpay').default;
      if (!RazorpayCheckout || typeof RazorpayCheckout.open !== 'function') {
        throw new Error('Razorpay checkout requires the compiled Android or iOS app build.');
      }

      const order = await apiFetch<CreateRazorpayOrderResponse>('/billing/razorpay/create-order', {
        method: 'POST',
        body: JSON.stringify({ product_id: productId }),
      });

      const checkoutKey = order.key_id || process.env.EXPO_PUBLIC_RAZORPAY_KEY_ID;
      if (!checkoutKey) {
        throw new Error('Razorpay Key ID is not configured.');
      }

      const payment = await RazorpayCheckout.open({
        description: `${order.pack_name} (${order.credits} Credits)`,
        currency: order.currency,
        key: checkoutKey,
        amount: String(order.amount),
        name: 'Talk to Krishna',
        order_id: order.order_id,
        prefill: {
          email: order.prefill?.email || user?.email || undefined,
          name: order.prefill?.name || user?.preferredName || user?.displayName || 'Seeker',
        },
        theme: { color: darkTheme.primary },
      });

      if (!payment?.razorpay_payment_id || !payment?.razorpay_signature) {
        throw new Error('Razorpay did not return payment verification details.');
      }

      const verified = await apiFetch<VerifyRazorpayPaymentResponse>('/billing/razorpay/verify-payment', {
        method: 'POST',
        body: JSON.stringify({
          razorpay_order_id: payment.razorpay_order_id || order.order_id,
          razorpay_payment_id: payment.razorpay_payment_id,
          razorpay_signature: payment.razorpay_signature,
        }),
      });

      setWallet(verified.remaining_credits);
      await refreshTransactions();
      const added = verified.credits_added || order.credits;
      setStatusMessage(`${added} credits added to your wallet.`);
      Alert.alert('Credits added', `${added} credits are ready to use.`);
    } catch (error: any) {
      if (!isUserCancelledError(error)) {
        const message = error instanceof SanctuaryError
          ? error.message
          : (error?.description || error?.message || 'Payment could not be completed.');
        setErrorMessage(message);
        Alert.alert('Payment failed', message);
      }
    } finally {
      setBusyProduct(null);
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
