import { StyleSheet } from 'react-native';
import { darkTheme } from '../theme/colors';

export const CREDIT_STORE_PACKS = [
  { id: 'krishna_credits_30', name: 'Starter Pack', price: '₹29', credits: 30 },
  { id: 'krishna_credits_90', name: 'Devotee Pack', price: '₹79', credits: 90, badge: 'MOST POPULAR' },
  { id: 'krishna_credits_250', name: 'Abundance Pack', price: '₹199', credits: 250, badge: 'BEST VALUE' },
] as const;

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

export const creditStoreStyles = StyleSheet.create({
  scrim: { flex: 1, backgroundColor: 'rgba(0,0,0,0.72)', justifyContent: 'flex-end' },
  sheet: { maxHeight: '88%', minHeight: '55%', backgroundColor: darkTheme.surface, borderTopLeftRadius: 24, borderTopRightRadius: 24, borderColor: darkTheme.surfaceBorder, borderWidth: 1, paddingBottom: 24 },
  header: { minHeight: 76, paddingHorizontal: 18, flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1, borderBottomColor: darkTheme.surfaceBorder },
  headerTitleWrap: { flex: 1, alignItems: 'center' },
  title: { color: darkTheme.textPrimary, fontSize: 18, fontWeight: '700' },
  balance: { color: darkTheme.primary, fontSize: 12, marginTop: 3 },
  iconButton: { padding: 8 },
  iconSpacer: { width: 36 },
  content: { padding: 18, gap: 12 },
  rateCard: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderRadius: 12, backgroundColor: 'rgba(212,175,55,0.08)', borderWidth: 1, borderColor: 'rgba(212,175,55,0.18)' },
  rateText: { color: darkTheme.textSecondary, fontSize: 12, lineHeight: 18 },
  successBanner: { padding: 10, borderRadius: 10, backgroundColor: 'rgba(125,211,165,0.12)', borderWidth: 1, borderColor: 'rgba(125,211,165,0.35)' },
  successBannerText: { color: '#7DD3A5', fontSize: 12, textAlign: 'center', fontWeight: '600' },
  errorBanner: { padding: 10, borderRadius: 10, backgroundColor: 'rgba(248,113,113,0.12)', borderWidth: 1, borderColor: 'rgba(248,113,113,0.35)' },
  errorBannerText: { color: '#FCA5A5', fontSize: 12, textAlign: 'center' },
  packCard: { minHeight: 76, borderRadius: 14, borderWidth: 1, borderColor: darkTheme.surfaceBorder, backgroundColor: darkTheme.background, padding: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  popularPack: { borderColor: darkTheme.primary, backgroundColor: 'rgba(212,175,55,0.06)' },
  packInfo: { flex: 1, gap: 5 },
  packNameRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 7 },
  packName: { color: darkTheme.textPrimary, fontSize: 14, fontWeight: '700' },
  badge: { color: darkTheme.background, backgroundColor: darkTheme.primary, overflow: 'hidden', borderRadius: 5, fontSize: 8, fontWeight: '800', paddingHorizontal: 5, paddingVertical: 3 },
  packCredits: { color: darkTheme.textMuted, fontSize: 12 },
  buyButton: { minWidth: 74, height: 40, borderRadius: 10, backgroundColor: darkTheme.primary, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12 },
  buyDisabled: { opacity: 0.48 },
  buyText: { color: '#0B0F19', fontWeight: '800', fontSize: 14 },
  secureRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: 2 },
  helperText: { textAlign: 'center', color: darkTheme.textMuted, fontSize: 11 },
  historyButton: { padding: 12, alignItems: 'center' },
  historyButtonText: { color: darkTheme.primary, fontSize: 13, fontWeight: '700' },
  historyList: { paddingHorizontal: 18, paddingVertical: 10 },
  emptyText: { color: darkTheme.textMuted, textAlign: 'center', padding: 24 },
  transactionRow: { minHeight: 62, flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1, borderBottomColor: darkTheme.surfaceBorder, gap: 10 },
  transactionIcon: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(212,175,55,0.1)' },
  transactionText: { flex: 1 },
  transactionTitle: { color: darkTheme.textPrimary, fontSize: 13, fontWeight: '600' },
  transactionDate: { color: darkTheme.textMuted, fontSize: 11, marginTop: 3 },
  amount: { fontSize: 14, fontWeight: '800' },
  positive: { color: '#7DD3A5' },
  negative: { color: '#FCA5A5' },
});
