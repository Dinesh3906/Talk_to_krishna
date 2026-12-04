import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  FlatList,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Modal,
  ScrollView,
  Share,
  StatusBar,
  Keyboard,
  BackHandler,
} from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { LinearGradient } from 'expo-linear-gradient';
import { useChatStore } from '../store/chat.store';
import { useAuthStore } from '../store/auth.store';
import { darkTheme } from '../theme/colors';
import { ChatDrawer } from '../components/ChatDrawer';
import { DaanPetiModal } from '../components/DaanPetiModal';
import {
  BookOpen,
  Copy,
  Share2,
  X,
} from 'lucide-react-native';
import { Message, Citation } from '@talk-to-krisna/shared';
import { KrishnaAvatar } from '../components/KrishnaAvatar';
import { sanitizeConversationalText } from '../lib/sanitizer';
import { useCreditStore } from '../store/credit.store';
import { CreditsPill } from '../components/CreditsPill';
import { CreditStoreModal } from '../components/CreditStoreModal';
import { SacredCosmicBackground } from '../components/sanctuary/SacredCosmicBackground';
import {
  KrishnaPeacockHalo,
  MandalaMenuIcon,
  OrnateInputCrest,
  OrnatePlusIcon,
  PeacockFluteSendIcon,
  StarterLeftIcon,
  StarterLeftKind,
  StarterWatermarkIcon,
  StarterWatermarkKind,
} from '../components/sanctuary/SacredIcons';

interface StarterPromptConfig {
  title: string;
  prompt: string;
  leftIcon: StarterLeftKind;
  watermark: StarterWatermarkKind;
  gradient: [string, string, string];
}

const STARTER_PROMPTS: StarterPromptConfig[] = [
  {
    title: 'The Battlefield of Mind',
    prompt: "Tell me about Arjuna's dilemma at Kurukshetra and how Krishna guided him.",
    leftIcon: 'bow',
    watermark: 'chariot',
    gradient: ['rgba(58, 38, 28, 0.56)', 'rgba(18, 22, 44, 0.84)', 'rgba(42, 30, 26, 0.62)'],
  },
  {
    title: 'Detachment & Peace',
    prompt: 'How do I let go of grief, past pain, and attachment to outcomes?',
    leftIcon: 'dove',
    watermark: 'lotus',
    gradient: ['rgba(30, 42, 66, 0.58)', 'rgba(14, 20, 40, 0.86)', 'rgba(26, 36, 58, 0.64)'],
  },
  {
    title: 'Right Action & Duty',
    prompt: 'How do I know my true Dharma when every choice feels difficult?',
    leftIcon: 'scales',
    watermark: 'wheel',
    gradient: ['rgba(56, 32, 92, 0.54)', 'rgba(16, 20, 44, 0.86)', 'rgba(42, 26, 72, 0.62)'],
  },
  {
    title: 'Mastering the Senses',
    prompt: 'How can I control anger, restlessness, and mental turbulence?',
    leftIcon: 'flame',
    watermark: 'meditate',
    gradient: ['rgba(68, 42, 24, 0.56)', 'rgba(18, 20, 42, 0.86)', 'rgba(48, 32, 24, 0.62)'],
  },
];

export default function DirectChatScreen() {
  const user = useAuthStore((s) => s.user);
  const initializeWallet = useCreditStore((s) => s.initializeWallet);
  const isStoreOpen = useCreditStore((s) => s.isStoreOpen);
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

  useEffect(() => {
    void initializeWallet().catch(() => undefined);
  }, [initializeWallet]);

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

  return (
    <SafeAreaView style={styles.container}>
      <SacredCosmicBackground />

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
      <View style={styles.topBar}>
        {messages.length > 0 ? (
          <TouchableOpacity
            style={styles.mandalaButton}
            onPress={handleNewChat}
            activeOpacity={0.78}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <MandalaMenuIcon isBack />
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            style={styles.mandalaButton}
            onPress={() => setDrawerOpen(true)}
            activeOpacity={0.78}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <MandalaMenuIcon />
          </TouchableOpacity>
        )}

        <View style={styles.headerTitleContainer}>
          <View style={styles.headerAvatarRing}>
            <KrishnaAvatar size={26} />
          </View>
          <View>
            <Text style={styles.headerTitle}>Talk to Krishna</Text>
            <Text style={styles.headerSub}>
              {messages.length > 0 ? 'Divine Guidance' : 'Divine Sanctuary'}
            </Text>
          </View>
        </View>

        <View style={styles.topRightGroup}>
          <CreditsPill />
          {messages.length > 0 ? (
            <TouchableOpacity
              style={styles.mandalaButton}
              onPress={() => setDrawerOpen(true)}
              activeOpacity={0.78}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <MandalaMenuIcon />
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              style={styles.plusButton}
              onPress={handleNewChat}
              activeOpacity={0.78}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <OrnatePlusIcon />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Main Conversation Canvas */}
      <KeyboardAvoidingView
        style={styles.chatArea}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 10 : 0}
      >
        {messages.length === 0 && !isStreaming ? (
          <ScrollView
            contentContainerStyle={styles.welcomeContainer}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.heroSection}>
              <KrishnaPeacockHalo size={90}>
                <KrishnaAvatar size={90} />
              </KrishnaPeacockHalo>
              <Text style={styles.welcomeTitle}>Welcome, O Seeker</Text>
              <Text style={styles.welcomeSubtitle}>
                Speak freely of your life, dilemmas, and questions. Timeless wisdom from the Mahabharata awaits you.
              </Text>
            </View>

            <View style={styles.startersGrid}>
              {STARTER_PROMPTS.map((starter, index) => (
                <TouchableOpacity
                  key={index}
                  style={styles.starterCardOuter}
                  onPress={() => handleSendMessage(starter.prompt)}
                  activeOpacity={0.84}
                >
                  <LinearGradient
                    colors={starter.gradient}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={styles.starterCard}
                  >
                    <View style={styles.starterWatermark}>
                      <StarterWatermarkIcon kind={starter.watermark} />
                    </View>
                    <View style={styles.starterLeftIconWrap}>
                      <StarterLeftIcon kind={starter.leftIcon} />
                    </View>
                    <View style={styles.starterTextContainer}>
                      <Text style={styles.starterTitle}>{starter.title}</Text>
                      <Text style={styles.starterPrompt} numberOfLines={2}>
                        {starter.prompt}
                      </Text>
                    </View>
                  </LinearGradient>
                </TouchableOpacity>
              ))}
            </View>
          </ScrollView>
        ) : (
          <FlatList
            ref={flatListRef}
            data={messages}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.messagesList}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            renderItem={({ item }) => {
              const isUser = item.sender === 'user';
              return (
                <View style={[styles.messageRow, isUser ? styles.userRow : styles.assistantRow]}>
                  {!isUser && (
                    <View style={styles.krishnaAvatar}>
                      <KrishnaAvatar size={26} />
                    </View>
                  )}

                  <View style={[styles.bubble, isUser ? styles.userBubble : styles.assistantBubble]}>
                    <Text style={[styles.messageText, isUser ? styles.userText : styles.assistantText]}>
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
              );
            }}
            ListFooterComponent={
              isStreaming ? (
                <View style={[styles.messageRow, styles.assistantRow]}>
                  <View style={styles.krishnaAvatar}>
                    <KrishnaAvatar size={26} />
                  </View>
                  <View style={[styles.bubble, styles.assistantBubble]}>
                    <Text style={styles.assistantText}>
                      {streamingContent ? sanitizeConversationalText(streamingContent) : 'Krishna is reflecting...'}
                    </Text>
                    <View style={styles.streamingIndicator}>
                      <ActivityIndicator size="small" color={darkTheme.primary} />
                      <Text style={styles.streamingText}>Contemplating scripture...</Text>
                    </View>
                  </View>
                </View>
              ) : null
            }
          />
        )}

        {error && (
          <View style={styles.errorBanner}>
            <Text style={styles.errorBannerText}>{error}</Text>
          </View>
        )}

        {/* Ornate Gold-Trimmed Bottom Input Container */}
        <View style={styles.inputContainer}>
          <View style={styles.crestAnchor} pointerEvents="none">
            <OrnateInputCrest />
          </View>
          <LinearGradient
            colors={['rgba(18, 25, 52, 0.94)', 'rgba(11, 16, 33, 0.97)']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.inputWrapper}
          >
            <TextInput
              style={styles.textInput}
              placeholder="Ask Krishna for guidance..."
              placeholderTextColor="rgba(203, 213, 225, 0.56)"
              value={inputMessage}
              onChangeText={setInputMessage}
              multiline
              maxLength={500}
              editable={!isStreaming}
            />
            <View style={styles.sendColumn}>
              {inputMessage.length > 0 && (
                <Text style={styles.characterCounter}>{inputMessage.length}/500</Text>
              )}
              <TouchableOpacity
                style={styles.sendButton}
                onPress={() => handleSendMessage()}
                disabled={!inputMessage.trim() || isStreaming}
                activeOpacity={0.8}
                accessibilityLabel="Send message"
              >
                {isStreaming ? (
                  <ActivityIndicator size="small" color={darkTheme.primary} />
                ) : (
                  <PeacockFluteSendIcon disabled={!inputMessage.trim()} />
                )}
              </TouchableOpacity>
            </View>
          </LinearGradient>
        </View>
      </KeyboardAvoidingView>

      {/* Citation Detail Modal */}
      {selectedCitation && (
        <Modal visible transparent animationType="fade" onRequestClose={() => setSelectedCitation(null)}>
          <View style={styles.modalOverlay}>
            <View style={styles.modalCard}>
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
    </SafeAreaView>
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
    paddingTop: Platform.OS === 'android' ? (StatusBar.currentHeight || 32) + 6 : 10,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(230, 194, 122, 0.16)',
    backgroundColor: 'rgba(11, 16, 33, 0.72)',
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
    borderColor: 'rgba(230, 194, 122, 0.65)',
    backgroundColor: 'rgba(230, 194, 122, 0.08)',
  },
  headerTitle: {
    color: darkTheme.primary,
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  headerSub: {
    color: 'rgba(226, 232, 240, 0.72)',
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
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 18,
  },
  heroSection: {
    alignItems: 'center',
    marginBottom: 16,
  },
  welcomeTitle: {
    color: darkTheme.primary,
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
    fontSize: 27,
    fontWeight: '700',
    textAlign: 'center',
    marginTop: 6,
    marginBottom: 6,
    letterSpacing: 0.4,
    textShadowColor: 'rgba(230, 194, 122, 0.35)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 10,
  },
  welcomeSubtitle: {
    color: '#E2E8F0',
    fontSize: 12.5,
    textAlign: 'center',
    lineHeight: 18,
    maxWidth: 325,
  },
  startersGrid: {
    width: '100%',
    gap: 11,
  },
  starterCardOuter: {
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(230, 194, 122, 0.42)',
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 4,
  },
  starterCard: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 13,
    paddingHorizontal: 14,
    gap: 12,
    minHeight: 74,
    position: 'relative',
  },
  starterLeftIconWrap: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  starterTextContainer: {
    flex: 1,
    paddingRight: 40,
  },
  starterTitle: {
    color: '#F8EAD0',
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 3,
    letterSpacing: 0.2,
  },
  starterPrompt: {
    color: 'rgba(226, 232, 240, 0.85)',
    fontSize: 12,
    lineHeight: 16.5,
  },
  starterWatermark: {
    position: 'absolute',
    right: 10,
    bottom: 8,
    opacity: 0.9,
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
