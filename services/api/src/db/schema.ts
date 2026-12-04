import { pgTable, uuid, varchar, text, boolean, timestamp, integer, real, customType } from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';

// Custom pgvector type for Drizzle
export const vector = customType<{ data: number[]; driverData: string }>({
  dataType() {
    return 'vector(768)';
  },
  toDriver(value: number[]): string {
    return JSON.stringify(value);
  },
  fromDriver(value: string): number[] {
    if (typeof value === 'string') {
      return JSON.parse(value);
    }
    return value;
  },
});

export const tsvector = customType<{ data: string }>({
  dataType() {
    return 'tsvector';
  },
});

// Users Table
export const users = pgTable('users', {
  id: uuid('id').defaultRandom().primaryKey(),
  email: varchar('email', { length: 255 }).unique(),
  phone: varchar('phone', { length: 30 }).unique(),
  passwordHash: text('password_hash'),
  googleId: varchar('google_id', { length: 255 }).unique(),
  avatarUrl: text('avatar_url'),
  displayName: varchar('display_name', { length: 100 }),
  preferredName: varchar('preferred_name', { length: 50 }),
  isAnonymous: boolean('is_anonymous').notNull().default(false),
  isVerified: boolean('is_verified').notNull().default(false),
  credits: integer('credits').notNull().default(0),
  creditWalletInitializedAt: timestamp('credit_wallet_initialized_at', { withTimezone: true }),
  tokenVersion: integer('token_version').notNull().default(1),
  lastLoginAt: timestamp('last_login_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

// Guest Device Quota Table (enforces one guest account and 10 trial credits per device)
export const guestDevices = pgTable('guest_devices', {
  deviceIdHash: varchar('device_id_hash', { length: 64 }).primaryKey(),
  userId: uuid('user_id').references(() => users.id, { onDelete: 'set null' }).unique(),
  creditsGranted: integer('credits_granted').notNull().default(10),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

// OTP Verifications Table
export const otpVerifications = pgTable('otp_verifications', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: uuid('user_id').references(() => users.id, { onDelete: 'cascade' }),
  destination: varchar('destination', { length: 255 }).notNull(),
  purpose: varchar('purpose', { length: 50 }).notNull(),
  codeHash: varchar('code_hash', { length: 255 }).notNull(),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  attempts: integer('attempts').notNull().default(0),
  maxAttempts: integer('max_attempts').notNull().default(5),
  verifiedAt: timestamp('verified_at', { withTimezone: true }),
  consumedAt: timestamp('consumed_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

// User Profiles Table
export const userProfiles = pgTable('user_profiles', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }).unique(),
  reflectionDepth: varchar('reflection_depth', { length: 30 }).notNull().default('balanced'),
  mahabharataDensity: varchar('mahabharata_density', { length: 30 }).notNull().default('contextual'),
  themePreference: varchar('theme_preference', { length: 20 }).notNull().default('dark'),
  enableLongTermMemory: boolean('enable_long_term_memory').notNull().default(false),
  preferredLanguage: varchar('preferred_language', { length: 20 }).notNull().default('en'),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

// Conversations Table
export const conversations = pgTable('conversations', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  title: varchar('title', { length: 255 }).notNull().default('New Reflection'),
  summary: text('summary'),
  isDeleted: boolean('is_deleted').notNull().default(false),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

// Messages Table
export const messages = pgTable('messages', {
  id: uuid('id').defaultRandom().primaryKey(),
  conversationId: uuid('conversation_id').notNull().references(() => conversations.id, { onDelete: 'cascade' }),
  sender: varchar('sender', { length: 20 }).notNull(), // 'user' | 'krishna' | 'system'
  content: text('content').notNull(),
  intentCategory: varchar('intent_category', { length: 50 }),
  emotionalState: varchar('emotional_state', { length: 50 }),
  reflectionQuestion: text('reflection_question'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const creditTransactions = pgTable('credit_transactions', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  amount: integer('amount').notNull(),
  transactionType: varchar('transaction_type', { length: 40 }).notNull(),
  description: varchar('description', { length: 255 }).notNull(),
  referenceId: text('reference_id'),
  balanceAfter: integer('balance_after').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const razorpayOrders = pgTable('razorpay_orders', {
  razorpayOrderId: varchar('razorpay_order_id', { length: 100 }).primaryKey(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  productId: varchar('product_id', { length: 100 }).notNull(),
  credits: integer('credits').notNull(),
  amountPaise: integer('amount_paise').notNull(),
  currency: varchar('currency', { length: 10 }).notNull().default('INR'),
  status: varchar('status', { length: 30 }).notNull().default('CREATED'),
  razorpayPaymentId: varchar('razorpay_payment_id', { length: 100 }).unique(),
  paidAt: timestamp('paid_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

// Mahabharata Sources Table
export const mahabharataSources = pgTable('mahabharata_sources', {
  id: uuid('id').defaultRandom().primaryKey(),
  title: varchar('title', { length: 255 }).notNull(),
  volumeParva: varchar('volume_parva', { length: 100 }),
  sourceType: varchar('source_type', { length: 50 }).notNull(), // 'gita', 'episodes', 'pdf_volume'
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

// Mahabharata Chunks Table (with Vector & Full-Text capabilities - Canonical Parent Pages)
export const mahabharataChunks = pgTable('mahabharata_chunks', {
  id: uuid('id').defaultRandom().primaryKey(),
  sourceId: uuid('source_id').references(() => mahabharataSources.id, { onDelete: 'set null' }),
  sourceType: varchar('source_type', { length: 50 }).notNull(),
  parva: varchar('parva', { length: 255 }),
  chapter: varchar('chapter', { length: 255 }),
  section: varchar('section', { length: 255 }),
  verseRange: varchar('verse_range', { length: 100 }),
  speaker: varchar('speaker', { length: 255 }),
  listener: varchar('listener', { length: 255 }),
  characters: text('characters').array(),
  themes: text('themes').array(),
  originalText: text('original_text'),
  translation: text('translation').notNull(),
  contextSummary: text('context_summary'),
  relevanceForGuidance: text('relevance_for_guidance'),
  sourceReference: varchar('source_reference', { length: 255 }).notNull(),
  embedding: vector('embedding'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

// Mahabharata Child Chunks Table (Fine-grained 150-250 token semantic retrieval units)
export const mahabharataChildChunks = pgTable('mahabharata_child_chunks', {
  id: uuid('id').defaultRandom().primaryKey(),
  parentChunkId: uuid('parent_chunk_id').notNull().references(() => mahabharataChunks.id, { onDelete: 'cascade' }),
  sourceId: uuid('source_id').references(() => mahabharataSources.id, { onDelete: 'set null' }),
  sourceType: varchar('source_type', { length: 50 }).notNull().default('pdf_volume'),
  parva: varchar('parva', { length: 255 }),
  pageNumber: integer('page_number').notNull(),
  chunkIndex: integer('chunk_index').notNull(),
  section: varchar('section', { length: 255 }).notNull(),
  sourceReference: varchar('source_reference', { length: 255 }).notNull(),
  characters: text('characters').array(),
  themes: text('themes').array(),
  text: text('text').notNull(),
  searchVector: tsvector('search_vector'),
  embedding: vector('embedding').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

// Bhagavad Gita Verses Table (Strict canonical source separation from model interpretation)
export const gitaVerses = pgTable('gita_verses', {
  id: varchar('id', { length: 50 }).primaryKey(), // e.g. 'BG_2.47'
  chapter: integer('chapter').notNull(),
  verse: integer('verse').notNull(),
  verseOrder: integer('verse_order').notNull(),
  speaker: varchar('speaker', { length: 100 }).notNull(),
  listener: varchar('listener', { length: 100 }).notNull(),
  sanskrit: text('sanskrit'),
  transliteration: text('transliteration'),
  translation: text('translation').notNull(),
  sourceEdition: varchar('source_edition', { length: 255 }).notNull(),
  provenance: varchar('provenance', { length: 255 }).notNull(),
  deepMeaning: text('deep_meaning'),
  krishnaTeaching: text('krishna_teaching'),
  themes: text('themes').array(),
  embedding: vector('embedding'),
  searchVector: tsvector('search_vector'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

// Message Citations Table
export const messageCitations = pgTable('message_citations', {
  id: uuid('id').defaultRandom().primaryKey(),
  messageId: uuid('message_id').notNull().references(() => messages.id, { onDelete: 'cascade' }),
  chunkId: uuid('chunk_id').references(() => mahabharataChunks.id, { onDelete: 'set null' }),
  evidenceId: text('evidence_id'),
  evidenceSourceType: varchar('evidence_source_type', { length: 100 }),
  source: varchar('source', { length: 100 }).notNull(),
  parva: varchar('parva', { length: 100 }),
  chapter: varchar('chapter', { length: 50 }),
  section: varchar('section', { length: 50 }),
  verseRange: varchar('verse_range', { length: 50 }),
  speaker: varchar('speaker', { length: 100 }),
  listener: varchar('listener', { length: 100 }),
  translation: text('translation').notNull(),
  originalText: text('original_text'),
  sourceReference: varchar('source_reference', { length: 100 }).notNull(),
  relevanceScore: real('relevance_score'),
  quoteType: varchar('quote_type', { length: 50 }).notNull().default('inspired_guidance'), // 'direct_quote' | 'paraphrase' | 'inspired_guidance'
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

// User Memories Table (Opt-in user facts)
export const userMemories = pgTable('user_memories', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  factKey: varchar('fact_key', { length: 100 }).notNull(),
  factValue: text('fact_value').notNull(),
  sourceConversationId: uuid('source_conversation_id').references(() => conversations.id, { onDelete: 'set null' }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

// AI Request Telemetry Table (Strictly metadata, never logs private conversation text)
export const aiRequestTelemetry = pgTable('ai_request_telemetry', {
  id: uuid('id').defaultRandom().primaryKey(),
  requestId: varchar('request_id', { length: 100 }).notNull(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  conversationId: uuid('conversation_id').references(() => conversations.id, { onDelete: 'set null' }),
  model: varchar('model', { length: 100 }).notNull(),
  provider: varchar('provider', { length: 50 }).notNull(),
  totalLatencyMs: integer('total_latency_ms').notNull(),
  retrievalLatencyMs: integer('retrieval_latency_ms').notNull().default(0),
  generationLatencyMs: integer('generation_latency_ms').notNull().default(0),
  retrievedChunkCount: integer('retrieved_chunk_count').notNull().default(0),
  promptTokens: integer('prompt_tokens'),
  completionTokens: integer('completion_tokens'),
  citationCount: integer('citation_count').notNull().default(0),
  intentCategory: varchar('intent_category', { length: 50 }),
  emotionalState: varchar('emotional_state', { length: 50 }),
  mahabharataRelevant: boolean('mahabharata_relevant').notNull().default(false),
  hasError: boolean('has_error').notNull().default(false),
  errorCode: varchar('error_code', { length: 50 }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

// Explicit Conversation State Table (Active working memory & dialogue tracking per conversation)
export const conversationStates = pgTable('conversation_states', {
  id: uuid('id').defaultRandom().primaryKey(),
  conversationId: uuid('conversation_id').notNull().references(() => conversations.id, { onDelete: 'cascade' }).unique(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  activeTopic: varchar('active_topic', { length: 255 }),
  activeSubtopic: varchar('active_subtopic', { length: 255 }),
  activeEntities: text('active_entities').array().notNull().default(sql`'{}'`),
  activeStory: text('active_story'),
  unresolvedQuestions: text('unresolved_questions').array().notNull().default(sql`'{}'`),
  discussedQuestions: text('discussed_questions').array().notNull().default(sql`'{}'`),
  establishedFacts: text('established_facts').array().notNull().default(sql`'{}'`),
  philosophicalThemes: text('philosophical_themes').array().notNull().default(sql`'{}'`),
  userIntent: varchar('user_intent', { length: 100 }),
  recentSummary: text('recent_summary').notNull().default(''),
  conversationSummary: text('conversation_summary').notNull().default(''),
  turnCount: integer('turn_count').notNull().default(0),
  lastUserMessage: text('last_user_message'),
  lastAssistantMessage: text('last_assistant_message'),
  riskLevel: varchar('risk_level', { length: 40 }).notNull().default('NONE'),
  riskStateUpdatedAt: timestamp('risk_state_updated_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

// Topic Segments Table (Hierarchical historical chat memory within the same chat)
export const conversationSegments = pgTable('conversation_segments', {
  id: uuid('id').defaultRandom().primaryKey(),
  conversationId: uuid('conversation_id').notNull().references(() => conversations.id, { onDelete: 'cascade' }),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  segmentIndex: integer('segment_index').notNull(),
  topic: varchar('topic', { length: 255 }).notNull(),
  subtopic: varchar('subtopic', { length: 255 }),
  startTurn: integer('start_turn').notNull(),
  endTurn: integer('end_turn').notNull(),
  entities: text('entities').array().notNull().default(sql`'{}'`),
  summary: text('summary').notNull(),
  keyFacts: text('key_facts').array().notNull().default(sql`'{}'`),
  keywords: text('keywords').array().notNull().default(sql`'{}'`),
  searchVector: tsvector('search_vector'),
  embedding: vector('embedding'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});
