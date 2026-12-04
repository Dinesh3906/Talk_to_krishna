import React from 'react';
import {
  ActivityIndicator,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle } from 'react-native-svg';
import { ArrowLeft, Clock3, ShieldCheck, X } from 'lucide-react-native';
import { CreditTransaction } from '../store/credit.store';
import { darkTheme } from '../theme/colors';
import { useSanctuaryLayout } from '../theme/responsive';
import { CREDIT_STORE_PACKS, CreditStorePack } from './credit-store.shared';

interface CreditStoreSheetProps {
  visible: boolean;
  onClose: () => void;
  balance: number;
  isGuest?: boolean;
  onSignUpPress?: () => void;
  onSignInPress?: () => void;
  transactions: CreditTransaction[];
  showHistory: boolean;
  onToggleHistory: (next: boolean) => void;
  busyProduct: string | null;
  statusMessage: string | null;
  errorMessage: string | null;
  onPurchase: (productId: string) => void;
}

const GoldSealDot: React.FC<{ size?: number }> = ({ size = 12 }) => (
  <Svg width={size} height={size} viewBox="0 0 12 12">
    <Circle cx="6" cy="6" r="5.2" stroke="#E6C27A" strokeWidth="1.1" fill="rgba(230, 194, 122, 0.14)" />
    <Circle cx="6" cy="6" r="2.2" fill="#F5D692" />
  </Svg>
);

export const CreditStoreSheet: React.FC<CreditStoreSheetProps> = ({
  visible,
  onClose,
  balance,
  isGuest = false,
  onSignUpPress,
  onSignInPress,
  transactions,
  showHistory,
  onToggleHistory,
  busyProduct,
  statusMessage,
  errorMessage,
  onPurchase,
}) => {
  const insets = useSafeAreaInsets();
  const layout = useSanctuaryLayout();
  const guestExhausted = isGuest && balance <= 0;

  const bottomPad = Math.max(insets.bottom, layout.isTablet ? 22 : 18);
  const sheetPadH = layout.isCompact ? 14 : layout.isTablet ? 24 : 18;
  const maxSheetHeight = Math.round(layout.height * (layout.isTablet ? 0.84 : 0.88));

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={[styles.scrim, layout.isTablet && styles.scrimTablet]}>
        <TouchableWithoutFeedback onPress={onClose}>
          <View style={StyleSheet.absoluteFill} />
        </TouchableWithoutFeedback>

        <LinearGradient
          colors={['#121933', '#0B1024', '#070B18']}
          start={{ x: 0, y: 0 }}
          end={{ x: 0, y: 1 }}
          style={[
            styles.sheet,
            {
              maxHeight: maxSheetHeight,
              paddingBottom: bottomPad,
              width: layout.isTablet ? Math.min(layout.width - 48, 520) : '100%',
              borderRadius: layout.isTablet ? 26 : 0,
              borderTopLeftRadius: 26,
              borderTopRightRadius: 26,
            },
          ]}
        >
          {/* Subtle Top Champagne-Gold Hairline */}
          <LinearGradient
            colors={['rgba(230, 194, 122, 0.08)', 'rgba(230, 194, 122, 0.72)', 'rgba(230, 194, 122, 0.08)']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.topGoldAccent}
          />

          {!layout.isTablet && <View style={styles.dragPill} />}

          {/* Header */}
          <View style={[styles.header, { paddingHorizontal: sheetPadH }]}>
            {showHistory ? (
              <TouchableOpacity
                onPress={() => onToggleHistory(false)}
                style={styles.circleIconBtn}
                activeOpacity={0.78}
                accessibilityLabel="Back to credit store"
              >
                <ArrowLeft size={18} color="#F5E6C4" />
              </TouchableOpacity>
            ) : (
              <View style={styles.iconSpacer} />
            )}

            <View style={styles.headerTitleWrap}>
              <Text style={[styles.title, layout.isTablet && { fontSize: 21 }]}>
                {showHistory ? 'Transaction History' : guestExhausted ? 'Guest Credits Over' : 'Credits'}
              </Text>
              <View style={styles.balancePill}>
                <GoldSealDot size={11} />
                <Text style={styles.balanceText}>
                  {balance} {balance === 1 ? 'Credit' : 'Credits'} Available
                </Text>
              </View>
            </View>

            <TouchableOpacity
              onPress={onClose}
              style={styles.circleIconBtn}
              activeOpacity={0.78}
              accessibilityLabel="Close"
            >
              <X size={18} color="rgba(226, 232, 240, 0.75)" />
            </TouchableOpacity>
          </View>

          {showHistory ? (
            <ScrollView
              contentContainerStyle={[styles.historyList, { paddingHorizontal: sheetPadH }]}
              showsVerticalScrollIndicator={false}
            >
              {transactions.length === 0 ? (
                <View style={styles.emptyWrap}>
                  <View style={styles.emptyIconCircle}>
                    <Clock3 size={22} color={darkTheme.primary} />
                  </View>
                  <Text style={styles.emptyTitle}>No transactions yet</Text>
                  <Text style={styles.emptyText}>
                    Your credit purchases and usage activity will appear here.
                  </Text>
                </View>
              ) : (
                transactions.map((item: CreditTransaction) => {
                  const isPositive = item.amount > 0;
                  return (
                    <View key={item.id} style={styles.transactionRow}>
                      <View
                        style={[
                          styles.transactionIcon,
                          isPositive ? styles.txIconPos : styles.txIconNeg,
                        ]}
                      >
                        <Clock3 size={15} color={isPositive ? '#6EE7B7' : '#E6C27A'} />
                      </View>
                      <View style={styles.transactionText}>
                        <Text style={styles.transactionTitle} numberOfLines={1}>
                          {item.description}
                        </Text>
                        <Text style={styles.transactionDate}>
                          {new Date(item.createdAt).toLocaleDateString(undefined, {
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric',
                          })}
                        </Text>
                      </View>
                      <View
                        style={[
                          styles.amountPill,
                          isPositive ? styles.amountPillPos : styles.amountPillNeg,
                        ]}
                      >
                        <Text style={[styles.amount, isPositive ? styles.positive : styles.negative]}>
                          {isPositive ? '+' : ''}
                          {item.amount}
                        </Text>
                      </View>
                    </View>
                  );
                })
              )}
            </ScrollView>
          ) : (
            <ScrollView
              contentContainerStyle={[styles.content, { paddingHorizontal: sheetPadH }]}
              showsVerticalScrollIndicator={false}
            >
              {isGuest && (
                <View style={[styles.guestCard, guestExhausted && styles.guestCardExhausted]}>
                  <Text style={styles.guestCardTitle}>
                    {guestExhausted ? 'Your 10 Free Guest Credits Are Over' : 'Guest Trial • 10 Credits Per Device'}
                  </Text>
                  <Text style={styles.guestCardText}>
                    {guestExhausted
                      ? 'Guest mode allows 10 free credits once per device. Please Sign Up or Sign In to receive 25 welcome credits and continue talking with Krishna.'
                      : 'Guest accounts receive 10 credits once per device and do not refill. Sign Up or Sign In to save your chats and unlock full access.'}
                  </Text>
                  <View style={styles.guestActionsRow}>
                    <TouchableOpacity
                      style={styles.guestPrimaryBtnWrap}
                      onPress={onSignUpPress}
                      activeOpacity={0.85}
                    >
                      <LinearGradient
                        colors={['#F6DC94', '#E6C27A', '#C49240']}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                        style={styles.guestPrimaryBtn}
                      >
                        <Text style={styles.guestPrimaryBtnText}>Sign Up</Text>
                      </LinearGradient>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.guestSecondaryBtn}
                      onPress={onSignInPress}
                      activeOpacity={0.82}
                    >
                      <Text style={styles.guestSecondaryBtnText}>Sign In</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              )}

              {!guestExhausted && (
                <>
                  {/* Clean Editorial Rate Notice */}
                  <View style={styles.rateCard}>
                    <Text style={styles.rateText}>
                      <Text style={styles.rateHighlight}>1 credit = 1,000 characters</Text>
                      {'   •   '}No expiry
                    </Text>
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

                  {/* Tiered Pack Cards with Clean Typographic Credit Tiles */}
                  <View style={styles.packsList}>
                {CREDIT_STORE_PACKS.map((pack: CreditStorePack) => {
                  const isPopular = pack.badge === 'MOST POPULAR';
                  const isBestValue = pack.badge === 'BEST VALUE';
                  const isBusy = busyProduct === pack.id;
                  const disabled = busyProduct !== null;

                  return (
                    <TouchableOpacity
                      key={pack.id}
                      activeOpacity={0.86}
                      disabled={disabled}
                      onPress={() => onPurchase(pack.id)}
                    >
                      <LinearGradient
                        colors={
                          isPopular
                            ? ['rgba(230, 194, 122, 0.78)', 'rgba(184, 134, 59, 0.36)', 'rgba(230, 194, 122, 0.72)']
                            : isBestValue
                              ? ['rgba(230, 194, 122, 0.45)', 'rgba(148, 163, 184, 0.22)', 'rgba(230, 194, 122, 0.4)']
                              : ['rgba(148, 163, 184, 0.24)', 'rgba(51, 65, 85, 0.22)', 'rgba(148, 163, 184, 0.2)']
                        }
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                        style={[styles.packRim, isPopular && styles.popularRimShadow]}
                      >
                        <LinearGradient
                          colors={
                            isPopular
                              ? ['rgba(36, 31, 24, 0.96)', 'rgba(17, 22, 46, 0.98)']
                              : ['rgba(17, 23, 46, 0.96)', 'rgba(10, 14, 30, 0.99)']
                          }
                          start={{ x: 0, y: 0 }}
                          end={{ x: 1, y: 1 }}
                          style={[styles.packCard, { padding: layout.isCompact ? 12 : 14 }]}
                        >
                          {/* Typographic Credit Tile */}
                          <View
                            style={[
                              styles.creditTile,
                              isPopular && styles.creditTilePopular,
                              layout.isCompact && { width: 48, height: 48 },
                            ]}
                          >
                            <Text
                              style={[
                                styles.creditTileNum,
                                isPopular && styles.creditTileNumPopular,
                                layout.isCompact && { fontSize: 16 },
                              ]}
                            >
                              {pack.credits}
                            </Text>
                            <Text style={styles.creditTileUnit}>CREDITS</Text>
                          </View>

                          {/* Pack Details */}
                          <View style={styles.packInfo}>
                            <View style={styles.packNameRow}>
                              <Text style={[styles.packName, layout.isCompact && { fontSize: 14.5 }]}>
                                {pack.name}
                              </Text>
                              {pack.badge && (
                                <View
                                  style={[
                                    styles.badgePill,
                                    isPopular ? styles.badgePopular : styles.badgeBest,
                                  ]}
                                >
                                  <Text
                                    style={[
                                      styles.badgeText,
                                      isPopular ? styles.badgeTextPopular : styles.badgeTextBest,
                                    ]}
                                  >
                                    {pack.badge}
                                  </Text>
                                </View>
                              )}
                            </View>

                            <Text style={styles.packPerCredit}>{pack.perCredit}</Text>
                            <Text style={styles.packTagline} numberOfLines={1}>
                              {pack.tagline}
                            </Text>
                          </View>

                          {/* Right Price CTA */}
                          <LinearGradient
                            colors={
                              disabled && !isBusy
                                ? ['rgba(230, 194, 122, 0.45)', 'rgba(184, 134, 59, 0.45)']
                                : ['#F6DC94', '#E6C27A', '#C49240']
                            }
                            start={{ x: 0, y: 0 }}
                            end={{ x: 1, y: 1 }}
                            style={[
                              styles.buyButton,
                              layout.isCompact && { minWidth: 68, height: 38 },
                            ]}
                          >
                            {isBusy ? (
                              <ActivityIndicator color="#0B0F19" size="small" />
                            ) : (
                              <Text style={styles.buyText}>{pack.price}</Text>
                            )}
                          </LinearGradient>
                        </LinearGradient>
                      </LinearGradient>
                    </TouchableOpacity>
                  );
                })}
                  </View>

                  {/* Trust & History Footer */}
                  <View style={styles.footerWrap}>
                    <View style={styles.secureRow}>
                      <ShieldCheck size={14} color="rgba(148, 163, 184, 0.85)" />
                      <Text style={styles.helperText}>
                        Secured by Razorpay • UPI, Cards & Netbanking
                      </Text>
                    </View>

                    <TouchableOpacity
                      style={styles.historyButton}
                      onPress={() => onToggleHistory(true)}
                      activeOpacity={0.78}
                    >
                      <Clock3 size={14} color="#E6C27A" />
                      <Text style={styles.historyButtonText}>View Transaction History</Text>
                    </TouchableOpacity>
                  </View>
                </>
              )}
            </ScrollView>
          )}
        </LinearGradient>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  scrim: {
    flex: 1,
    backgroundColor: 'rgba(4, 7, 18, 0.78)',
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  scrimTablet: {
    justifyContent: 'center',
    padding: 24,
  },
  sheet: {
    borderColor: 'rgba(230, 194, 122, 0.28)',
    borderWidth: 1,
    overflow: 'hidden',
    position: 'relative',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -8 },
    shadowOpacity: 0.55,
    shadowRadius: 24,
    elevation: 24,
  },
  topGoldAccent: {
    height: 1.5,
    width: '100%',
  },
  dragPill: {
    alignSelf: 'center',
    width: 38,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(230, 194, 122, 0.28)',
    marginTop: 10,
    marginBottom: 2,
  },
  header: {
    paddingTop: 12,
    paddingBottom: 14,
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(230, 194, 122, 0.12)',
  },
  headerTitleWrap: {
    flex: 1,
    alignItems: 'center',
    gap: 6,
  },
  title: {
    color: '#F5E6C4',
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
    fontSize: 19,
    fontWeight: '700',
    letterSpacing: 0.4,
  },
  balancePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 11,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: 'rgba(230, 194, 122, 0.09)',
    borderWidth: 1,
    borderColor: 'rgba(230, 194, 122, 0.28)',
  },
  balanceText: {
    color: '#E6C27A',
    fontSize: 11.5,
    fontWeight: '600',
    letterSpacing: 0.2,
  },
  circleIconBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderWidth: 1,
    borderColor: 'rgba(230, 194, 122, 0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconSpacer: {
    width: 36,
  },
  content: {
    paddingTop: 14,
    paddingBottom: 8,
    gap: 13,
  },
  rateCard: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 9,
    paddingHorizontal: 12,
    borderRadius: 10,
    backgroundColor: 'rgba(15, 23, 46, 0.72)',
    borderWidth: 1,
    borderColor: 'rgba(148, 163, 184, 0.16)',
  },
  rateText: {
    color: 'rgba(203, 213, 225, 0.78)',
    fontSize: 12,
    fontWeight: '500',
  },
  rateHighlight: {
    color: '#F5E6C4',
    fontWeight: '700',
  },
  guestCard: {
    padding: 15,
    borderRadius: 14,
    backgroundColor: 'rgba(20, 28, 56, 0.92)',
    borderWidth: 1,
    borderColor: 'rgba(230, 194, 122, 0.42)',
    gap: 10,
  },
  guestCardExhausted: {
    backgroundColor: 'rgba(38, 28, 22, 0.9)',
    borderColor: 'rgba(246, 217, 146, 0.72)',
  },
  guestCardTitle: {
    color: '#F8E2AF',
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
    fontSize: 16,
    fontWeight: '700',
    textAlign: 'center',
  },
  guestCardText: {
    color: 'rgba(226, 232, 240, 0.86)',
    fontSize: 12.5,
    lineHeight: 18.5,
    textAlign: 'center',
  },
  guestActionsRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 2,
  },
  guestPrimaryBtnWrap: {
    flex: 1,
  },
  guestPrimaryBtn: {
    height: 42,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  guestPrimaryBtnText: {
    color: '#0B0F19',
    fontSize: 14,
    fontWeight: '800',
  },
  guestSecondaryBtn: {
    flex: 1,
    height: 42,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: 'rgba(230, 194, 122, 0.52)',
    backgroundColor: 'rgba(230, 194, 122, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  guestSecondaryBtnText: {
    color: '#F5E6C4',
    fontSize: 14,
    fontWeight: '700',
  },
  successBanner: {
    padding: 11,
    borderRadius: 12,
    backgroundColor: 'rgba(16, 185, 129, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(110, 231, 183, 0.38)',
  },
  successBannerText: {
    color: '#6EE7B7',
    fontSize: 12.5,
    textAlign: 'center',
    fontWeight: '600',
  },
  errorBanner: {
    padding: 11,
    borderRadius: 12,
    backgroundColor: 'rgba(239, 68, 68, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(252, 165, 165, 0.38)',
  },
  errorBannerText: {
    color: '#FCA5A5',
    fontSize: 12.5,
    textAlign: 'center',
  },
  packsList: {
    gap: 11,
  },
  packRim: {
    borderRadius: 16,
    padding: 1.15,
  },
  popularRimShadow: {
    shadowColor: '#E6C27A',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.18,
    shadowRadius: 10,
    elevation: 5,
  },
  packCard: {
    borderRadius: 15,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
  },
  creditTile: {
    width: 52,
    height: 52,
    borderRadius: 12,
    backgroundColor: 'rgba(230, 194, 122, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(230, 194, 122, 0.25)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  creditTilePopular: {
    backgroundColor: 'rgba(230, 194, 122, 0.15)',
    borderColor: 'rgba(230, 194, 122, 0.55)',
  },
  creditTileNum: {
    color: '#F5E6C4',
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
    fontSize: 17.5,
    fontWeight: '700',
    lineHeight: 20,
  },
  creditTileNumPopular: {
    color: '#FDE68A',
  },
  creditTileUnit: {
    color: 'rgba(230, 194, 122, 0.78)',
    fontSize: 7.5,
    fontWeight: '700',
    letterSpacing: 0.7,
    marginTop: 1,
  },
  packInfo: {
    flex: 1,
    gap: 2.5,
  },
  packNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 7,
  },
  packName: {
    color: '#F8FAFC',
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: 0.15,
  },
  badgePill: {
    borderRadius: 5,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderWidth: 1,
  },
  badgePopular: {
    backgroundColor: 'rgba(230, 194, 122, 0.18)',
    borderColor: 'rgba(230, 194, 122, 0.55)',
  },
  badgeBest: {
    backgroundColor: 'rgba(148, 163, 184, 0.14)',
    borderColor: 'rgba(203, 213, 225, 0.35)',
  },
  badgeText: {
    fontSize: 8,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  badgeTextPopular: {
    color: '#F5D692',
  },
  badgeTextBest: {
    color: '#E2E8F0',
  },
  packPerCredit: {
    color: '#E6C27A',
    fontSize: 12,
    fontWeight: '600',
  },
  packTagline: {
    color: 'rgba(148, 163, 184, 0.85)',
    fontSize: 11,
  },
  buyButton: {
    minWidth: 74,
    height: 40,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
  },
  buyText: {
    color: '#0B0F19',
    fontWeight: '800',
    fontSize: 15,
  },
  footerWrap: {
    marginTop: 4,
    gap: 10,
    alignItems: 'center',
  },
  secureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  helperText: {
    textAlign: 'center',
    color: 'rgba(148, 163, 184, 0.82)',
    fontSize: 11,
  },
  historyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: 'rgba(230, 194, 122, 0.25)',
    backgroundColor: 'rgba(230, 194, 122, 0.06)',
  },
  historyButtonText: {
    color: '#E6C27A',
    fontSize: 12.5,
    fontWeight: '600',
  },
  historyList: {
    paddingVertical: 12,
    gap: 8,
  },
  emptyWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
    paddingHorizontal: 24,
    gap: 8,
  },
  emptyIconCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(230, 194, 122, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(230, 194, 122, 0.25)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  emptyTitle: {
    color: '#F5E6C4',
    fontSize: 15,
    fontWeight: '700',
  },
  emptyText: {
    color: 'rgba(148, 163, 184, 0.82)',
    fontSize: 12.5,
    textAlign: 'center',
    lineHeight: 18,
  },
  transactionRow: {
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: 13,
    backgroundColor: 'rgba(15, 22, 46, 0.78)',
    borderWidth: 1,
    borderColor: 'rgba(230, 194, 122, 0.14)',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },
  transactionIcon: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  txIconPos: {
    backgroundColor: 'rgba(16, 185, 129, 0.14)',
  },
  txIconNeg: {
    backgroundColor: 'rgba(230, 194, 122, 0.12)',
  },
  transactionText: {
    flex: 1,
  },
  transactionTitle: {
    color: '#F8FAFC',
    fontSize: 13,
    fontWeight: '600',
  },
  transactionDate: {
    color: 'rgba(148, 163, 184, 0.8)',
    fontSize: 11,
    marginTop: 2,
  },
  amountPill: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 8,
  },
  amountPillPos: {
    backgroundColor: 'rgba(16, 185, 129, 0.14)',
  },
  amountPillNeg: {
    backgroundColor: 'rgba(248, 113, 113, 0.12)',
  },
  amount: {
    fontSize: 13.5,
    fontWeight: '800',
  },
  positive: {
    color: '#6EE7B7',
  },
  negative: {
    color: '#FCA5A5',
  },
});
