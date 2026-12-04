import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Modal, ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { ArrowLeft, Clock3, ShieldCheck, Sparkles, X } from 'lucide-react-native';
import { apiFetch, SanctuaryError } from '../lib/api-client';
import { CreditTransaction, useCreditStore } from '../store/credit.store';
import { useAuthStore } from '../store/auth.store';
import { darkTheme } from '../theme/colors';
import {
  CREDIT_STORE_PACKS,
  CreateRazorpayOrderResponse,
  creditStoreStyles as styles,
  VerifyRazorpayPaymentResponse,
} from './credit-store.shared';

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
  const balance = useCreditStore((state) => state.balance);
  const setWallet = useCreditStore((state) => state.setWallet);
  const refreshWallet = useCreditStore((state) => state.refreshWallet);
  const transactions = useCreditStore((state) => state.transactions);
  const refreshTransactions = useCreditStore((state) => state.refreshTransactions);
  const user = useAuthStore((state) => state.user);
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

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={close}>
      <View style={styles.scrim}>
        <View style={styles.sheet}>
          <View style={styles.header}>
            {showHistory ? (
              <TouchableOpacity onPress={() => setShowHistory(false)} style={styles.iconButton} accessibilityLabel="Back to credit store">
                <ArrowLeft size={20} color={darkTheme.textPrimary} />
              </TouchableOpacity>
            ) : <View style={styles.iconSpacer} />}
            <View style={styles.headerTitleWrap}>
              <Text style={styles.title}>{showHistory ? 'Credit history' : 'Credit store'}</Text>
              <Text style={styles.balance}>{balance} credits available</Text>
            </View>
            <TouchableOpacity onPress={close} style={styles.iconButton} accessibilityLabel="Close">
              <X size={20} color={darkTheme.textMuted} />
            </TouchableOpacity>
          </View>

          {showHistory ? (
            <ScrollView contentContainerStyle={styles.historyList}>
              {transactions.length === 0 ? (
                <Text style={styles.emptyText}>Your credit activity will appear here.</Text>
              ) : transactions.map((item: CreditTransaction) => (
                <View key={item.id} style={styles.transactionRow}>
                  <View style={styles.transactionIcon}><Clock3 size={16} color={darkTheme.primary} /></View>
                  <View style={styles.transactionText}>
                    <Text style={styles.transactionTitle}>{item.description}</Text>
                    <Text style={styles.transactionDate}>{new Date(item.createdAt).toLocaleDateString()}</Text>
                  </View>
                  <Text style={[styles.amount, item.amount > 0 ? styles.positive : styles.negative]}>
                    {item.amount > 0 ? '+' : ''}{item.amount}
                  </Text>
                </View>
              ))}
            </ScrollView>
          ) : (
            <ScrollView contentContainerStyle={styles.content}>
              <View style={styles.rateCard}>
                <Sparkles size={16} color={darkTheme.primary} />
                <Text style={styles.rateText}>1 credit = 1,000 chat characters</Text>
              </View>

              {statusMessage && (
                <View style={styles.successBanner}>
                  <Text style={styles.successBannerText}>{statusMessage}</Text>
                </View>
              )}

              {errorMessage && (
                <View style={styles.errorBanner}>
                  <Text style={styles.errorBannerText}>{errorMessage}</Text>
                </View>
              )}

              {CREDIT_STORE_PACKS.map((pack) => (
                <View key={pack.id} style={[styles.packCard, 'badge' in pack && pack.badge === 'MOST POPULAR' && styles.popularPack]}>
                  <View style={styles.packInfo}>
                    <View style={styles.packNameRow}>
                      <Text style={styles.packName}>{pack.name}</Text>
                      {'badge' in pack && pack.badge && <Text style={styles.badge}>{pack.badge}</Text>}
                    </View>
                    <Text style={styles.packCredits}>{pack.credits} credits</Text>
                  </View>
                  <TouchableOpacity
                    style={[styles.buyButton, busyProduct !== null && styles.buyDisabled]}
                    disabled={busyProduct !== null}
                    onPress={() => void startPurchase(pack.id)}
                  >
                    {busyProduct === pack.id ? (
                      <ActivityIndicator color="#0B0F19" size="small" />
                    ) : (
                      <Text style={styles.buyText}>{pack.price}</Text>
                    )}
                  </TouchableOpacity>
                </View>
              ))}

              <View style={styles.secureRow}>
                <ShieldCheck size={14} color={darkTheme.textMuted} />
                <Text style={styles.helperText}>Secured by Razorpay • UPI, Cards & Netbanking</Text>
              </View>

              <TouchableOpacity style={styles.historyButton} onPress={() => setShowHistory(true)}>
                <Text style={styles.historyButtonText}>View transaction history</Text>
              </TouchableOpacity>
            </ScrollView>
          )}
        </View>
      </View>
    </Modal>
  );
}
