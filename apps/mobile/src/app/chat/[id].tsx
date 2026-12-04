import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  Modal,
  ScrollView,
  Alert,
  Keyboard,
  BackHandler,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as Clipboard from 'expo-clipboard';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useChatStore } from '../../store/chat.store';
import { useAuthStore } from '../../store/auth.store';
import { darkTheme } from '../../theme/colors';
import { useSanctuaryLayout, useAndroidKeyboardOverlap } from '../../theme/responsive';
import { KrishnaAvatar } from '../../components/KrishnaAvatar';
import {
  BookOpen,
  Copy,
  Share2,
  Trash2,
  X,
  AlertTriangle,
} from 'lucide-react-native';
import { Message, Citation } from '@talk-to-krisna/shared';
import { sanitizeConversationalText } from '../../lib/sanitizer';
import { useCreditStore } from '../../store/credit.store';
import { CreditsPill } from '../../components/CreditsPill';
import { CreditStoreModal } from '../../components/CreditStoreModal';
import { SacredCosmicBackground } from '../../components/sanctuary/SacredCosmicBackground';
import { MandalaMenuIcon } from '../../components/sanctuary/SacredIcons';
import {
  AnimatedMessageRow,
  KrishnaThinkingIndicator,
  SanctuaryInputBar,
} from '../../components/sanctuary/SanctuaryComponents';

export default function ChatScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const layout = useSanctuaryLayout();
  const params = useLocalSearchParams<{ id: string; initialPrompt?: string }>();
  const conversationId = params.id as string;
  const initialPrompt = params.initialPrompt;

  const user = useAuthStore((s) => s.user);
  const balance = useCreditStore((s) => s.balance);
  const isWalletLoading = useCreditStore((s) => s.isLoading);
  const initializeWallet = useCreditStore((s) => s.initializeWallet);
  const isStoreOpen = useCreditStore((s) => s.isStoreOpen);
  const openStore = useCreditStore((s) => s.openStore);
  const closeStore = useCreditStore((s) => s.closeStore);
  const {
    activeConversation,
    fetchConversationDetails,
    sendMessageStream,
    isStreaming,
    streamingContent,
    streamingCitations,
    error,
    deleteConversation,
  } = useChatStore();

  const [inputMessage, setInputMessage] = useState('');
  const [selectedCitation, setSelectedCitation] = useState<Citation | null>(null);
  const [quoteCardMessage, setQuoteCardMessage] = useState<Message | null>(null);

  const flatListRef = useRef<FlatList>(null);
  const [rootHeight, setRootHeight] = useState(0);
  const androidKeyboardOverlap = useAndroidKeyboardOverlap(rootHeight);

  useEffect(() => {
    if (conversationId) {
      fetchConversationDetails(conversationId);
    }
  }, [conversationId]);

  useEffect(() => {
    void initializeWallet().catch(() => undefined);
  }, [initializeWallet, user?.id]);

  useEffect(() => {
    if (initialPrompt && activeConversation && activeConversation.messages.length === 0) {
      sendMessageStream(conversationId, initialPrompt, user?.preferredName);
    }
  }, [initialPrompt, activeConversation?.id]);

  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const sub = Keyboard.addListener(showEvent, () => {
      setTimeout(() => {
        flatListRef.current?.scrollToEnd({ animated: true });
      }, 100);
    });
    return () => sub.remove();
  }, []);

  const handleGoBack = () => {
    if (selectedCitation) {
      setSelectedCitation(null);
      return;
    }
    if (quoteCardMessage) {
      setQuoteCardMessage(null);
      return;
    }
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(tabs)/conversations');
    }
  };

  useEffect(() => {
    const onBackPress = () => {
      if (selectedCitation) {
        setSelectedCitation(null);
        return true;
      }
      if (quoteCardMessage) {
        setQuoteCardMessage(null);
        return true;
      }
      if (router.canGoBack()) {
        router.back();
      } else {
        router.replace('/(tabs)/conversations');
      }
      return true;
    };
    const sub = BackHandler.addEventListener('hardwareBackPress', onBackPress);
    return () => sub.remove();
  }, [selectedCitation, quoteCardMessage]);

  const handleSend = () => {
    if (!inputMessage.trim() || isStreaming) return;
    if (user?.isAnonymous && !isWalletLoading && balance <= 0) {
      openStore();
      return;
    }
    const content = inputMessage.trim();
    setInputMessage('');
    sendMessageStream(conversationId, content, user?.preferredName);
  };

  const handleCopy = async (text: string) => {
    await Clipboard.setStringAsync(text);
    Alert.alert('Copied', 'Words copied to clipboard.');
  };

  const handleShare = async (msg: Message) => {
    setQuoteCardMessage(msg);
  };

  const handleDeleteConversation = () => {
    Alert.alert('Delete Reflection', 'Are you sure you wish to delete this entire dialogue?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await deleteConversation(conversationId);
          router.replace('/(tabs)/conversations');
        },
      },
    ]);
  };

  const renderMessageItem = ({ item }: { item: Message }) => {
    const isUser = item.sender === 'user';

    return (
      <AnimatedMessageRow>
        <View style={[styles.messageRow, isUser ? styles.userRow : styles.krishnaRow]}>
          {!isUser && (
            <View style={styles.krishnaAvatar}>
              <KrishnaAvatar size={28} />
            </View>
          )}

          <View style={[styles.bubble, { maxWidth: layout.bubbleMaxWidthPercent }, isUser ? styles.userBubble : styles.krishnaBubble]}>
            <Text style={[styles.messageText, { fontSize: layout.messageFontSize, lineHeight: layout.messageLineHeight }, isUser ? styles.userText : styles.krishnaText]}>
              {isUser ? item.content : sanitizeConversationalText(item.content)}
            </Text>

            {!isUser && item.citations && item.citations.length > 0 && (
              <View style={styles.citationsContainer}>
                <Text style={styles.citationsHeader}>SOURCES ANCHORED IN CORPUS:</Text>
                <View style={styles.citationChipsRow}>
                  {item.citations.map((cit, idx) => (
                    <TouchableOpacity
                      key={idx}
                      style={styles.citationChip}
                      onPress={() => setSelectedCitation(cit)}
                    >
                      <BookOpen color={darkTheme.primary} size={12} />
                      <Text style={styles.citationChipText}>{cit.sourceReference}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            )}

            {!isUser && (
              <View style={styles.bubbleActionBar}>
                <TouchableOpacity style={styles.actionIconButton} onPress={() => handleCopy(item.content)}>
                  <Copy color={darkTheme.textMuted} size={15} />
                </TouchableOpacity>
                <TouchableOpacity style={styles.actionIconButton} onPress={() => handleShare(item)}>
                  <Share2 color={darkTheme.textMuted} size={15} />
                </TouchableOpacity>
              </View>
            )}
          </View>
        </View>
      </AnimatedMessageRow>
    );
  };

  const keyboardOpen = androidKeyboardOverlap > 0;
  const bottomPad = keyboardOpen ? 8 : Math.max(insets.bottom, layout.isTablet ? 14 : 10);
  const bgDockOffset = bottomPad + layout.inputMinHeight + 16 + androidKeyboardOverlap;

  return (
    <View
      style={styles.safeArea}
      onLayout={(e) => setRootHeight(e.nativeEvent.layout.height)}
    >
      <SacredCosmicBackground bottomOffset={bgDockOffset} />

      <LinearGradient
        colors={['rgba(7, 11, 24, 0.88)', 'rgba(11, 16, 33, 0.45)', 'rgba(11, 16, 33, 0)']}
        style={[
          styles.header,
          {
            paddingHorizontal: layout.topBarPaddingH,
            paddingTop: Math.max(insets.top, 8) + 4,
          },
        ]}
      >
        <TouchableOpacity onPress={handleGoBack} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
          <MandalaMenuIcon isBack size={layout.menuIconSize} />
        </TouchableOpacity>
        <View style={styles.headerAvatarContainer}>
          <KrishnaAvatar size={30} />
        </View>
        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle} numberOfLines={1}>
            {activeConversation?.title || 'Dialogue with Krishna'}
          </Text>
          <Text style={styles.headerSubtitle}>Divine Guidance</Text>
        </View>
        <TouchableOpacity style={styles.headerButton} onPress={handleDeleteConversation}>
          <Trash2 color={darkTheme.textMuted} size={18} />
        </TouchableOpacity>
        <CreditsPill />
      </LinearGradient>

      {error && (
        <View style={styles.errorBanner}>
          <AlertTriangle color="#F87171" size={16} />
          <Text style={styles.errorBannerText}>{error}</Text>
        </View>
      )}

      <KeyboardAvoidingView
        style={[styles.chatArea, androidKeyboardOverlap > 0 && { paddingBottom: androidKeyboardOverlap }]}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
      >
        <FlatList
          ref={flatListRef}
          data={activeConversation?.messages || []}
          keyExtractor={(item) => item.id}
          renderItem={renderMessageItem}
          contentContainerStyle={[
            styles.listContainer,
            {
              paddingHorizontal: layout.horizontalPadding,
              width: '100%',
              maxWidth: layout.contentMaxWidth,
              alignSelf: 'center',
            },
          ]}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: true })}
          ListFooterComponent={
            isStreaming ? (
              <AnimatedMessageRow>
                <View style={[styles.messageRow, styles.krishnaRow]}>
                  <View style={styles.krishnaAvatar}>
                    <KrishnaAvatar size={28} />
                  </View>
                  <View style={[styles.bubble, { maxWidth: layout.bubbleMaxWidthPercent }, styles.krishnaBubble]}>
                    {streamingContent ? (
                      <Text style={[styles.messageText, { fontSize: layout.messageFontSize, lineHeight: layout.messageLineHeight }, styles.krishnaText]}>
                        {sanitizeConversationalText(streamingContent)}
                      </Text>
                    ) : (
                      <KrishnaThinkingIndicator />
                    )}
                    {streamingCitations.length > 0 && (
                      <View style={styles.citationsContainer}>
                        <Text style={styles.citationsHeader}>RETRIEVING CANONICAL SOURCES:</Text>
                        <View style={styles.citationChipsRow}>
                          {streamingCitations.map((cit, idx) => (
                            <View key={idx} style={styles.citationChip}>
                              <BookOpen color={darkTheme.primary} size={12} />
                              <Text style={styles.citationChipText}>{cit.sourceReference}</Text>
                            </View>
                          ))}
                        </View>
                      </View>
                    )}
                  </View>
                </View>
              </AnimatedMessageRow>
            ) : null
          }
        />

        <SanctuaryInputBar
          value={inputMessage}
          onChangeText={setInputMessage}
          onSend={handleSend}
          isStreaming={isStreaming}
          keyboardOpen={keyboardOpen}
          placeholder={user?.preferredName ? `Reflect with Krishna, ${user.preferredName}...` : 'Ask Krishna for guidance...'}
        />
      </KeyboardAvoidingView>

      {/* Citation Details Modal */}
      <Modal visible={!!selectedCitation} animationType="fade" transparent>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { maxWidth: layout.modalMaxWidth }]}>
            <View style={styles.modalHeader}>
              <View style={styles.modalHeaderLeft}>
                <BookOpen color={darkTheme.primary} size={20} />
                <Text style={styles.modalTitle}>{selectedCitation?.sourceReference}</Text>
              </View>
              <TouchableOpacity onPress={() => setSelectedCitation(null)}>
                <X color={darkTheme.textMuted} size={20} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalScroll}>
              <View style={styles.quoteTypeBadge}>
                <Text style={styles.quoteTypeBadgeText}>
                  {selectedCitation?.quoteType === 'direct_quote'
                    ? 'VERIFIED DIRECT QUOTE'
                    : selectedCitation?.quoteType === 'paraphrase'
                    ? 'CANONICAL PARAPHRASE'
                    : 'KRISHNA-INSPIRED GUIDANCE'}
                </Text>
              </View>

              {selectedCitation?.speaker && (
                <Text style={styles.metaRow}>
                  <Text style={styles.metaLabel}>Speaker: </Text>
                  {selectedCitation.speaker} | <Text style={styles.metaLabel}>Listener: </Text>
                  {selectedCitation.listener || 'Seeker'}
                </Text>
              )}

              {selectedCitation?.originalText && (
                <View style={styles.sanskritBox}>
                  <Text style={styles.sanskritText}>{selectedCitation.originalText}</Text>
                </View>
              )}

              <Text style={styles.translationLabel}>Authoritative Translation:</Text>
              <Text style={styles.translationText}>"{selectedCitation?.translation}"</Text>

              {selectedCitation?.contextSummary && (
                <View style={styles.contextBox}>
                  <Text style={styles.contextLabel}>Context in Epic:</Text>
                  <Text style={styles.contextText}>{selectedCitation.contextSummary}</Text>
                </View>
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>

      <CreditStoreModal visible={isStoreOpen} onClose={closeStore} />

      {/* Share Quote Card Modal */}
      <Modal visible={!!quoteCardMessage} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={[styles.cardShareContainer, { maxWidth: layout.modalMaxWidth }]}>
            <View style={styles.shareCardHeader}>
              <Text style={styles.shareCardTitle}>Share Sacred Reflection</Text>
              <TouchableOpacity onPress={() => setQuoteCardMessage(null)}>
                <X color={darkTheme.textMuted} size={20} />
              </TouchableOpacity>
            </View>

            <View style={styles.quoteCardVisual}>
              <KrishnaAvatar size={48} style={{ marginBottom: 12 }} />
              <Text style={styles.cardQuoteText} numberOfLines={6}>
                "{quoteCardMessage?.content}"
              </Text>
              <View style={styles.cardFooter}>
                <Text style={styles.cardAuthor}>Talk to Krishna</Text>
                <Text style={styles.cardSource}>Grounded in the Mahabharata</Text>
              </View>
            </View>

            <TouchableOpacity
              style={styles.shareSubmitButton}
              onPress={async () => {
                if (quoteCardMessage) {
                  await Clipboard.setStringAsync(
                    `"${quoteCardMessage.content}"\n\n— Inspired by Lord Krishna & the Mahabharata`
                  );
                  Alert.alert('Reflection Copied', 'Ready to share on your favorite platforms.');
                  setQuoteCardMessage(null);
                }
              }}
            >
              <Share2 color="#0B0F19" size={18} />
              <Text style={styles.shareSubmitText}>Copy & Share Card</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: darkTheme.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 8,
  },
  headerButton: {
    padding: 6,
  },
  headerAvatarContainer: {
    width: 32,
    height: 32,
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(230, 194, 122, 0.6)',
  },
  headerAvatar: {
    width: '100%',
    height: '100%',
  },
  headerCenter: {
    flex: 1,
    marginHorizontal: 4,
  },
  headerTitle: {
    color: darkTheme.primary,
    fontSize: 15,
    fontWeight: '700',
  },
  headerSubtitle: {
    color: 'rgba(226, 232, 240, 0.7)',
    fontSize: 10.5,
    fontStyle: 'italic',
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(239, 68, 68, 0.15)',
    borderColor: darkTheme.danger,
    borderWidth: 1,
    padding: 10,
    marginHorizontal: 16,
    marginTop: 8,
    borderRadius: 8,
  },
  errorBannerText: {
    color: '#FCA5A5',
    fontSize: 13,
    flex: 1,
  },
  chatArea: {
    flex: 1,
  },
  listContainer: {
    padding: 16,
    gap: 16,
  },
  messageRow: {
    flexDirection: 'row',
    marginBottom: 8,
  },
  userRow: {
    justifyContent: 'flex-end',
  },
  krishnaRow: {
    justifyContent: 'flex-start',
    gap: 10,
  },
  krishnaAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: darkTheme.surface,
    borderColor: darkTheme.primary,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
    overflow: 'hidden',
  },
  krishnaAvatarImage: {
    width: '100%',
    height: '100%',
  },
  bubble: {
    maxWidth: '82%',
    borderRadius: 16,
    padding: 14,
  },
  userBubble: {
    backgroundColor: darkTheme.userBubble,
    borderWidth: 1,
    borderColor: 'rgba(148, 163, 184, 0.24)',
    borderBottomRightRadius: 4,
  },
  krishnaBubble: {
    backgroundColor: darkTheme.krishnaBubble,
    borderColor: darkTheme.krishnaBorder,
    borderWidth: 1,
    borderBottomLeftRadius: 4,
  },
  messageText: {
    fontSize: 15,
    lineHeight: 23,
  },
  userText: {
    color: '#F8FAFC',
  },
  krishnaText: {
    color: '#F3EDE0',
  },
  cursorPulse: {
    color: darkTheme.primary,
    fontWeight: '700',
  },
  citationsContainer: {
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: 'rgba(230, 194, 122, 0.22)',
  },
  citationsHeader: {
    fontSize: 10,
    fontWeight: '700',
    color: darkTheme.primary,
    letterSpacing: 1,
    marginBottom: 6,
  },
  citationChipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  citationChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(230, 194, 122, 0.12)',
    borderColor: 'rgba(230, 194, 122, 0.35)',
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  citationChipText: {
    color: darkTheme.primaryLight,
    fontSize: 11,
    fontWeight: '600',
  },
  bubbleActionBar: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 12,
    marginTop: 8,
    paddingTop: 6,
  },
  actionIconButton: {
    padding: 4,
  },
  inputBarOuter: {
    paddingHorizontal: 14,
    paddingTop: 10,
    paddingBottom: 12,
    backgroundColor: 'rgba(8, 12, 26, 0.85)',
    borderTopWidth: 1,
    borderTopColor: 'rgba(230, 194, 122, 0.28)',
    position: 'relative',
  },
  crestAnchor: {
    position: 'absolute',
    top: -7,
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 4,
  },
  inputBar: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 16,
    paddingLeft: 14,
    paddingRight: 10,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: 'rgba(230, 194, 122, 0.45)',
    minHeight: 52,
    gap: 10,
  },
  inputField: {
    flex: 1,
    color: '#F8F1E1',
    fontSize: 14.5,
    maxHeight: 110,
    paddingVertical: 6,
  },
  sendCircle: {
    minWidth: 44,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendColumn: { alignItems: 'center', gap: 2 },
  characterCounter: { color: darkTheme.textMuted, fontSize: 9, fontWeight: '600' },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.78)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: {
    backgroundColor: '#11172E',
    borderColor: darkTheme.primary,
    borderWidth: 1,
    borderRadius: 18,
    padding: 20,
    width: '100%',
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  modalHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  modalTitle: {
    color: darkTheme.primary,
    fontSize: 16,
    fontWeight: '700',
  },
  modalScroll: {
    marginTop: 4,
  },
  quoteTypeBadge: {
    alignSelf: 'flex-start',
    backgroundColor: darkTheme.primaryMuted,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    marginBottom: 12,
  },
  quoteTypeBadgeText: {
    color: darkTheme.primary,
    fontSize: 11,
    fontWeight: '700',
  },
  metaRow: {
    color: darkTheme.textSecondary,
    fontSize: 13,
    marginBottom: 12,
  },
  metaLabel: {
    color: darkTheme.textMuted,
  },
  sanskritBox: {
    backgroundColor: darkTheme.background,
    padding: 12,
    borderRadius: 8,
    marginBottom: 12,
  },
  sanskritText: {
    color: darkTheme.accent,
    fontSize: 13,
    fontStyle: 'italic',
    lineHeight: 20,
  },
  translationLabel: {
    color: darkTheme.textSecondary,
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 4,
  },
  translationText: {
    color: darkTheme.textPrimary,
    fontSize: 14,
    lineHeight: 22,
    marginBottom: 14,
  },
  contextBox: {
    borderTopWidth: 1,
    borderTopColor: darkTheme.surfaceBorder,
    paddingTop: 10,
  },
  contextLabel: {
    color: darkTheme.textMuted,
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 4,
  },
  contextText: {
    color: darkTheme.textSecondary,
    fontSize: 13,
    lineHeight: 20,
  },
  cardShareContainer: {
    backgroundColor: '#11172E',
    borderColor: darkTheme.primary,
    borderWidth: 1,
    borderRadius: 20,
    padding: 24,
    width: '100%',
  },
  shareCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  shareCardTitle: {
    color: darkTheme.primary,
    fontSize: 17,
    fontWeight: '700',
  },
  quoteCardVisual: {
    backgroundColor: '#0B1021',
    borderColor: darkTheme.primary,
    borderWidth: 1.5,
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
    marginBottom: 20,
  },
  cardQuoteText: {
    color: '#F8FAFC',
    fontSize: 15,
    lineHeight: 24,
    textAlign: 'center',
    fontStyle: 'italic',
    marginBottom: 16,
  },
  cardFooter: {
    alignItems: 'center',
  },
  cardAuthor: {
    color: darkTheme.primary,
    fontSize: 13,
    fontWeight: '700',
  },
  cardSource: {
    color: darkTheme.textMuted,
    fontSize: 11,
  },
  shareSubmitButton: {
    backgroundColor: darkTheme.primary,
    paddingVertical: 14,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  shareSubmitText: {
    color: '#0B0F19',
    fontSize: 15,
    fontWeight: '700',
  },
});
