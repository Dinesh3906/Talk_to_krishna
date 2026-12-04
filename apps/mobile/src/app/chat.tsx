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
  Share,
  StatusBar,
  Keyboard,
  BackHandler,
} from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { LinearGradient } from 'expo-linear-gradient';
import * as SplashScreen from 'expo-splash-screen';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useChatStore } from '../store/chat.store';
import { useAuthStore } from '../store/auth.store';
import { darkTheme } from '../theme/colors';
import { useSanctuaryLayout, useAndroidKeyboardOverlap } from '../theme/responsive';
import { ChatDrawer } from '../components/ChatDrawer';
import { DaanPetiModal } from '../components/DaanPetiModal';
import {
  BookOpen,
  Copy,
  Share2,
  X,
} from 'lucide-react-native';
import { Citation } from '@talk-to-krisna/shared';
import { KrishnaAvatar } from '../components/KrishnaAvatar';
import { sanitizeConversationalText } from '../lib/sanitizer';
import { useCreditStore } from '../store/credit.store';
import { CreditsPill } from '../components/CreditsPill';
import { CreditStoreModal } from '../components/CreditStoreModal';
import { SacredCosmicBackground } from '../components/sanctuary/SacredCosmicBackground';
import {
  KrishnaPeacockHalo,
  MandalaMenuIcon,
} from '../components/sanctuary/SacredIcons';
import {
  AnimatedMessageRow,
  KrishnaThinkingIndicator,
  SACRED_STARTER_PROMPTS,
  SanctuaryInputBar,
  StarterPromptCard,
} from '../components/sanctuary/SanctuaryComponents';

export default function DirectChatScreen() {
  const insets = useSafeAreaInsets();
  const layout = useSanctuaryLayout();
  const user = useAuthStore((s) => s.user);
  const balance = useCreditStore((s) => s.balance);
  const isWalletLoading = useCreditStore((s) => s.isLoading);
  const initializeWallet = useCreditStore((s) => s.initializeWallet);
  const isStoreOpen = useCreditStore((s) => s.isStoreOpen);
  const openStore = useCreditStore((s) => s.openStore);
  const closeStore = useCreditStore((s) => s.closeStore);
  const {
    activeConversation,
    fetchConversations,
    fetchConversationDetails,
    createConversation,
    sendMessageStream,
    isStreaming,
    streamingContent,
    clearActiveConversation,
    error,
  } = useChatStore();

  const [inputMessage, setInputMessage] = useState('');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [daanPetiOpen, setDaanPetiOpen] = useState(false);
  const [selectedCitation, setSelectedCitation] = useState<Citation | null>(null);
  const flatListRef = useRef<FlatList>(null);
  const [rootHeight, setRootHeight] = useState(0);
  const androidKeyboardOverlap = useAndroidKeyboardOverlap(rootHeight);

  useEffect(() => {
    void initializeWallet().catch(() => undefined);
  }, [initializeWallet, user?.id]);

  useEffect(() => {
    fetchConversations();
  }, []);

  useEffect(() => {
    if (activeConversation?.messages && activeConversation.messages.length > 0) {
      setTimeout(() => {
        flatListRef.current?.scrollToEnd({ animated: true });
      }, 100);
    }
  }, [activeConversation?.messages, streamingContent]);

  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const sub = Keyboard.addListener(showEvent, () => {
      setTimeout(() => {
        flatListRef.current?.scrollToEnd({ animated: true });
      }, 100);
    });
    return () => sub.remove();
  }, []);

  useEffect(() => {
    const onBackPress = () => {
      if (drawerOpen) {
        setDrawerOpen(false);
        return true;
      }
      if (daanPetiOpen) {
        setDaanPetiOpen(false);
        return true;
      }
      if (selectedCitation) {
        setSelectedCitation(null);
        return true;
      }
      if (activeConversation?.messages && activeConversation.messages.length > 0) {
        clearActiveConversation();
        return true;
      }
      return false;
    };
    const sub = BackHandler.addEventListener('hardwareBackPress', onBackPress);
    return () => sub.remove();
  }, [drawerOpen, daanPetiOpen, selectedCitation, activeConversation]);

  const handleNewChat = () => {
    clearActiveConversation();
    setInputMessage('');
  };

  const handleSelectConversation = async (id: string) => {
    await fetchConversationDetails(id);
  };

  const handleSendMessage = async (textToSend?: string) => {
    const text = (textToSend || inputMessage).trim();
    if (!text || isStreaming) return;
    if (user?.isAnonymous && !isWalletLoading && balance <= 0) {
      openStore();
      return;
    }

    setInputMessage('');

    let conversationId = activeConversation?.id;
    if (!conversationId) {
      const newConv = await createConversation(text.slice(0, 35));
      conversationId = newConv.id;
    }

    await sendMessageStream(conversationId, text, user?.preferredName);
  };

  const handleCopy = async (text: string) => {
    await Clipboard.setStringAsync(text);
  };

  const handleShare = async (text: string) => {
    try {
      await Share.share({
        message: `Lord Krishna: "${text}"\n\n— via Talk to Krishna`,
      });
    } catch {}
  };

  const messages = (activeConversation?.messages || []).filter((m) => m.content && m.content.trim().length > 0);
  const keyboardOpen = androidKeyboardOverlap > 0;
  const bottomPad = keyboardOpen ? 8 : Math.max(insets.bottom, layout.isTablet ? 14 : 10);
  const bgDockOffset = bottomPad + layout.inputMinHeight + 16 + androidKeyboardOverlap;
  const twoColCardWidth = layout.useTwoColumnStarters
    ? Math.floor((layout.contentMaxWidth - layout.starterGap) / 2)
    : undefined;
  const topBarPadTop = Math.max(insets.top, Platform.OS === 'android' ? (StatusBar.currentHeight || 28) : 8) + 4;

  return (
    <View
      style={styles.container}
      onLayout={(e) => {
        setRootHeight(e.nativeEvent.layout.height);
        SplashScreen.hideAsync().catch(() => {});
      }}
    >
      <SacredCosmicBackground bottomOffset={bgDockOffset} />

      <ChatDrawer
        visible={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        onSelectConversation={handleSelectConversation}
        onNewChat={handleNewChat}
        activeConversationId={activeConversation?.id}
        onOpenDaanPeti={() => {
          setDrawerOpen(false);
          setDaanPetiOpen(true);
        }}
      />

      <DaanPetiModal
        visible={daanPetiOpen}
        onClose={() => setDaanPetiOpen(false)}
      />
      <CreditStoreModal visible={isStoreOpen} onClose={closeStore} />

      {/* Ornate Sanctuary Top Navigation */}
      <LinearGradient
        colors={['rgba(7, 11, 24, 0.88)', 'rgba(11, 16, 33, 0.42)', 'rgba(11, 16, 33, 0)']}
        style={[
          styles.topBar,
          {
            paddingHorizontal: layout.topBarPaddingH,
            paddingTop: topBarPadTop,
            paddingBottom: layout.isCompact ? 6 : 10,
          },
        ]}
      >
        {messages.length > 0 ? (
          <TouchableOpacity
            style={styles.mandalaButton}
            onPress={handleNewChat}
            activeOpacity={0.78}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <MandalaMenuIcon isBack size={layout.menuIconSize} />
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            style={styles.mandalaButton}
            onPress={() => setDrawerOpen(true)}
            activeOpacity={0.78}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <MandalaMenuIcon size={layout.menuIconSize} />
          </TouchableOpacity>
        )}

        <View style={styles.headerTitleContainer}>
          <View style={styles.headerAvatarRing}>
            <KrishnaAvatar size={layout.isTablet ? 32 : 28} />
          </View>
          <View style={{ flexShrink: 1 }}>
            <Text style={[styles.headerTitle, layout.isTablet && { fontSize: 17 }]} numberOfLines={1}>
              Talk to Krishna
            </Text>
            <Text style={[styles.headerSub, layout.isTablet && { fontSize: 11.5 }]} numberOfLines={1}>
              {messages.length > 0 ? 'Divine Guidance' : 'Divine Sanctuary'}
            </Text>
          </View>
        </View>

        <View style={styles.topRightGroup}>
          <CreditsPill />
          {messages.length > 0 && (
            <TouchableOpacity
              style={styles.mandalaButton}
              onPress={() => setDrawerOpen(true)}
              activeOpacity={0.78}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <MandalaMenuIcon size={layout.menuIconSize} />
            </TouchableOpacity>
          )}
        </View>
      </LinearGradient>

      {/* Main Conversation Canvas */}
      <KeyboardAvoidingView
        style={[styles.chatArea, androidKeyboardOverlap > 0 && { paddingBottom: androidKeyboardOverlap }]}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 10 : 0}
      >
        {messages.length === 0 && !isStreaming ? (
          <ScrollView
            contentContainerStyle={[
              styles.welcomeContainer,
              {
                paddingHorizontal: layout.horizontalPadding,
                paddingBottom: layout.isTablet ? 32 : 24,
                flexGrow: 1,
                justifyContent: layout.isTablet ? 'center' : 'flex-start',
              },
            ]}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <View
              style={[
                styles.heroSection,
                { marginBottom: layout.isShortHeight ? 8 : layout.isTablet ? 22 : 12 },
              ]}
            >
              <KrishnaPeacockHalo size={layout.heroSize}>
                <KrishnaAvatar size={layout.heroSize} />
              </KrishnaPeacockHalo>
              <Text style={[styles.welcomeTitle, { fontSize: layout.welcomeTitleSize }]}>
                Welcome, O Seeker
              </Text>
              <Text
                style={[
                  styles.welcomeSubtitle,
                  {
                    fontSize: layout.welcomeSubtitleSize,
                    lineHeight: Math.round(layout.welcomeSubtitleSize * 1.44),
                    maxWidth: layout.welcomeSubtitleMaxWidth,
                  },
                ]}
              >
                Speak freely of your life, dilemmas, and questions. Timeless wisdom from the Mahabharata awaits you.
              </Text>
            </View>

            <View
              style={[
                styles.startersGrid,
                {
                  maxWidth: layout.contentMaxWidth,
                  gap: layout.starterGap,
                  flexDirection: layout.useTwoColumnStarters ? 'row' : 'column',
                  flexWrap: layout.useTwoColumnStarters ? 'wrap' : 'nowrap',
                  justifyContent: layout.useTwoColumnStarters ? 'center' : 'flex-start',
                },
              ]}
            >
              {SACRED_STARTER_PROMPTS.map((starter, index) => (
                <StarterPromptCard
                  key={starter.title}
                  starter={starter}
                  index={index}
                  cardWidth={twoColCardWidth}
                  onPress={() => handleSendMessage(starter.prompt)}
                />
              ))}
            </View>
          </ScrollView>
        ) : (
          <FlatList
            ref={flatListRef}
            data={messages}
            keyExtractor={(item) => item.id}
            contentContainerStyle={[
              styles.messagesList,
              {
                paddingHorizontal: layout.horizontalPadding,
                width: '100%',
                maxWidth: layout.contentMaxWidth,
                alignSelf: 'center',
              },
            ]}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            renderItem={({ item }) => {
              const isUser = item.sender === 'user';
              return (
                <AnimatedMessageRow>
                  <View style={[styles.messageRow, isUser ? styles.userRow : styles.assistantRow]}>
                    {!isUser && (
                      <View style={styles.krishnaAvatar}>
                        <KrishnaAvatar size={28} />
                      </View>
                    )}

                    <View
                      style={[
                        styles.bubble,
                        { maxWidth: layout.bubbleMaxWidthPercent },
                        isUser ? styles.userBubble : styles.assistantBubble,
                      ]}
                    >
                      <Text
                        style={[
                          styles.messageText,
                          {
                            fontSize: layout.messageFontSize,
                            lineHeight: layout.messageLineHeight,
                          },
                          isUser ? styles.userText : styles.assistantText,
                        ]}
                      >
                        {isUser ? item.content : sanitizeConversationalText(item.content)}
                      </Text>

                      {!isUser && item.citations && item.citations.length > 0 && (
                        <View style={styles.citationsContainer}>
                          <Text style={styles.citationsLabel}>Sources:</Text>
                          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                            {item.citations.map((cite: Citation, idx: number) => (
                              <TouchableOpacity
                                key={idx}
                                style={styles.citationBadge}
                                onPress={() => setSelectedCitation(cite)}
                                activeOpacity={0.7}
                              >
                                <BookOpen size={11} color={darkTheme.primary} />
                                <Text style={styles.citationText} numberOfLines={1}>
                                  {cite.sourceReference || cite.parva || 'Mahābhārata'}
                                </Text>
                              </TouchableOpacity>
                            ))}
                          </ScrollView>
                        </View>
                      )}

                      {!isUser && (
                        <View style={styles.bubbleActions}>
                          <TouchableOpacity
                            style={styles.actionButton}
                            onPress={() => handleCopy(item.content)}
                            activeOpacity={0.7}
                          >
                            <Copy size={13} color={darkTheme.textMuted} />
                          </TouchableOpacity>
                          <TouchableOpacity
                            style={styles.actionButton}
                            onPress={() => handleShare(item.content)}
                            activeOpacity={0.7}
                          >
                            <Share2 size={13} color={darkTheme.textMuted} />
                          </TouchableOpacity>
                        </View>
                      )}
                    </View>
                  </View>
                </AnimatedMessageRow>
              );
            }}
            ListFooterComponent={
              isStreaming ? (
                <AnimatedMessageRow>
                  <View style={[styles.messageRow, styles.assistantRow]}>
                    <View style={styles.krishnaAvatar}>
                      <KrishnaAvatar size={28} />
                    </View>
                    <View style={[styles.bubble, { maxWidth: layout.bubbleMaxWidthPercent }, styles.assistantBubble]}>
                      {streamingContent ? (
                        <Text
                          style={[
                            styles.assistantText,
                            { fontSize: layout.messageFontSize, lineHeight: layout.messageLineHeight },
                          ]}
                        >
                          {sanitizeConversationalText(streamingContent)}
                        </Text>
                      ) : (
                        <KrishnaThinkingIndicator />
                      )}
                    </View>
                  </View>
                </AnimatedMessageRow>
              ) : null
            }
          />
        )}

        {error && (
          <View style={styles.errorBanner}>
            <Text style={styles.errorBannerText}>{error}</Text>
          </View>
        )}

        <SanctuaryInputBar
          value={inputMessage}
          onChangeText={setInputMessage}
          onSend={() => handleSendMessage()}
          isStreaming={isStreaming}
          keyboardOpen={keyboardOpen}
        />
      </KeyboardAvoidingView>

      {/* Citation Detail Modal */}
      {selectedCitation && (
        <Modal visible transparent animationType="fade" onRequestClose={() => setSelectedCitation(null)}>
          <View style={styles.modalOverlay}>
            <View style={[styles.modalCard, { maxWidth: layout.modalMaxWidth }]}>
              <View style={styles.modalHeader}>
                <View style={styles.modalTitleRow}>
                  <BookOpen size={16} color={darkTheme.primary} />
                  <Text style={styles.modalTitle}>
                    {selectedCitation.sourceReference || selectedCitation.source || 'Mahābhārata'}
                  </Text>
                </View>
                <TouchableOpacity onPress={() => setSelectedCitation(null)}>
                  <X size={18} color={darkTheme.textSecondary} />
                </TouchableOpacity>
              </View>
              <Text style={styles.modalMeta}>
                {selectedCitation.parva ? `Parva: ${selectedCitation.parva}` : selectedCitation.source}
                {selectedCitation.speaker ? ` • Speaker: ${selectedCitation.speaker}` : ''}
              </Text>
              <ScrollView style={styles.modalScroll}>
                <Text style={styles.modalQuote}>"{selectedCitation.translation}"</Text>
              </ScrollView>
            </View>
          </View>
        </Modal>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0B1021',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingTop: Platform.OS === 'android' ? (StatusBar.currentHeight || 32) + 4 : 8,
    paddingBottom: 10,
  },
  mandalaButton: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  plusButton: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
    marginLeft: 6,
  },
  headerAvatarRing: {
    padding: 1.5,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(230, 194, 122, 0.72)',
    backgroundColor: 'rgba(230, 194, 122, 0.1)',
  },
  headerTitle: {
    color: darkTheme.primary,
    fontSize: 15.5,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  headerSub: {
    color: 'rgba(226, 232, 240, 0.75)',
    fontSize: 10.5,
    fontStyle: 'italic',
  },
  topRightGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  chatArea: {
    flex: 1,
  },
  welcomeContainer: {
    alignItems: 'center',
    paddingHorizontal: 15,
    paddingTop: 2,
    paddingBottom: 20,
  },
  heroSection: {
    alignItems: 'center',
    marginBottom: 14,
  },
  welcomeTitle: {
    color: '#F5D692',
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
    fontSize: 27,
    fontWeight: '700',
    textAlign: 'center',
    marginTop: 2,
    marginBottom: 6,
    letterSpacing: 0.4,
    textShadowColor: 'rgba(230, 194, 122, 0.45)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 12,
  },
  welcomeSubtitle: {
    color: 'rgba(236, 240, 248, 0.88)',
    fontSize: 12.5,
    textAlign: 'center',
    lineHeight: 18,
    maxWidth: 325,
  },
  startersGrid: {
    width: '100%',
    gap: 11,
  },
  messagesList: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 16,
  },
  messageRow: {
    flexDirection: 'row',
    marginBottom: 16,
    alignItems: 'flex-start',
  },
  userRow: {
    justifyContent: 'flex-end',
  },
  assistantRow: {
    justifyContent: 'flex-start',
  },
  krishnaAvatar: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: 'rgba(230, 194, 122, 0.16)',
    borderWidth: 1,
    borderColor: darkTheme.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
    marginTop: 2,
  },
  bubble: {
    maxWidth: '82%',
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  userBubble: {
    backgroundColor: 'rgba(30, 41, 74, 0.92)',
    borderWidth: 1,
    borderColor: 'rgba(148, 163, 184, 0.24)',
    borderBottomRightRadius: 4,
  },
  assistantBubble: {
    backgroundColor: 'rgba(14, 21, 45, 0.88)',
    borderWidth: 1,
    borderColor: 'rgba(230, 194, 122, 0.34)',
    borderBottomLeftRadius: 4,
  },
  messageText: {
    fontSize: 14.5,
    lineHeight: 21,
  },
  userText: {
    color: '#F8FAFC',
  },
  assistantText: {
    color: '#F3EDE0',
  },
  citationsContainer: {
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: 'rgba(230, 194, 122, 0.2)',
  },
  citationsLabel: {
    color: darkTheme.textMuted,
    fontSize: 10,
    fontWeight: '600',
    marginBottom: 4,
    letterSpacing: 0.5,
  },
  citationBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(230, 194, 122, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(230, 194, 122, 0.35)',
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 3,
    marginRight: 6,
    gap: 4,
  },
  citationText: {
    color: darkTheme.primary,
    fontSize: 11,
  },
  bubbleActions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 12,
    marginTop: 8,
    paddingTop: 4,
  },
  actionButton: {
    padding: 2,
  },
  streamingIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 8,
  },
  streamingText: {
    color: darkTheme.primary,
    fontSize: 11,
    fontStyle: 'italic',
  },
  inputContainer: {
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
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 16,
    paddingLeft: 14,
    paddingRight: 10,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: 'rgba(230, 194, 122, 0.45)',
    minHeight: 52,
  },
  textInput: {
    flex: 1,
    color: '#F8F1E1',
    fontSize: 14,
    maxHeight: 110,
    paddingTop: 6,
    paddingBottom: 6,
    marginRight: 8,
  },
  sendColumn: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  characterCounter: {
    color: darkTheme.textMuted,
    fontSize: 9,
    fontWeight: '600',
  },
  sendButton: {
    minWidth: 44,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.76)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  modalCard: {
    backgroundColor: '#11172E',
    width: '100%',
    maxHeight: '75%',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: darkTheme.primary,
    padding: 18,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  modalTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  modalTitle: {
    color: darkTheme.primary,
    fontSize: 15,
    fontWeight: '600',
  },
  modalMeta: {
    color: darkTheme.textMuted,
    fontSize: 12,
    marginBottom: 12,
  },
  modalScroll: {
    maxHeight: 250,
  },
  modalQuote: {
    color: '#E2E8F0',
    fontSize: 13,
    lineHeight: 20,
    fontStyle: 'italic',
  },
  errorBanner: {
    backgroundColor: 'rgba(239, 68, 68, 0.15)',
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: '#EF4444',
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  errorBannerText: {
    color: '#FCA5A5',
    fontSize: 12,
    lineHeight: 16,
    textAlign: 'center',
  },
});
