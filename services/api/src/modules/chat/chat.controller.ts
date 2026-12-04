import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { eq, and, desc, asc } from 'drizzle-orm';
import { authMiddleware } from '../auth/auth.middleware.js';
import { db } from '../../db/index.js';
import { conversations, messages, messageCitations } from '../../db/schema.js';
import { AIOrchestratorService } from '../ai/ai-orchestrator.service.js';
import { HybridRetriever } from '../ai/hybrid-retriever.js';
import { SendMessageSchema, CreateConversationSchema, StreamChunk } from '@talk-to-krisna/shared';
import { CreditService } from '../credits/credit.service.js';

const router = Router();
const UuidParamSchema = z.string().uuid();

router.use(authMiddleware);

type TestFault = 'db_timeout' | 'provider_timeout';
function testFaultFromRequest(req: Request, allowed: TestFault[]): { value?: TestFault; error?: string } {
  const requested = req.get('x-test-fault-inject');
  if (!requested) return {};
  if (process.env.NODE_ENV !== 'test' || process.env.TALK_TO_KRISHNA_ENABLE_FAULT_INJECTION !== 'true') {
    return { error: 'TEST_FAULT_INJECTION_DISABLED' };
  }
  if (!['db_timeout', 'provider_timeout'].includes(requested) || !allowed.includes(requested as TestFault)) {
    return { error: 'INVALID_TEST_FAULT_INJECTION' };
  }
  return { value: requested as TestFault };
}

// 0. Direct RAG Retrieval (Evaluation & Benchmark without LLM Generation)
router.post('/retrieve', async (req: Request, res: Response) => {
  const { query, limit = 5 } = req.body;
  if (typeof query !== 'string' || !query.trim() || query.length > 4000 || !Number.isInteger(limit) || limit < 1 || limit > 20) {
    return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'A query up to 4000 characters and a limit from 1 to 20 are required.' } });
  }
  const faultInjection = testFaultFromRequest(req, ['db_timeout']);
  if (faultInjection.error) return res.status(403).json({ error: { code: faultInjection.error, message: 'Test fault injection is unavailable.' } });

  const start = Date.now();
  try {
    const result = await HybridRetriever.retrieve(query, [], [], limit, [], undefined,
      faultInjection.value === 'db_timeout' ? { faultInjection: 'db_timeout' } : undefined);
    return res.status(200).json({
      data: {
        passages: result.passages,
        confidence: result.confidence,
        retrievalLatencyMs: result.retrievalLatencyMs || (Date.now() - start),
        retrievalStatus: result.retrievalStatus,
        retrievalPath: result.retrievalPath,
        hasSufficientEvidence: result.hasSufficientEvidence,
        corpusDoesNotEstablish: result.corpusDoesNotEstablish,
        faultInjection: faultInjection.value === 'db_timeout' ? {
          scenario: 'db_timeout',
          confirmed: result.timings?.databaseTimeout === true && result.retrievalPath === 'database_timeout_fallback',
        } : undefined,
      }
    });
  } catch (err: any) {
    return res.status(500).json({
      error: { code: 'RETRIEVAL_FAILED', message: 'Retrieval failed. Please try again.' }
    });
  }
});

// 1. List User Conversations
router.get('/', async (req: Request, res: Response) => {
  const userId = req.user!.id;
  try {
    const list = await db.query.conversations.findMany({
      where: and(eq(conversations.userId, userId), eq(conversations.isDeleted, false)),
      orderBy: [desc(conversations.updatedAt)],
      limit: 50,
    });

    return res.status(200).json({ data: list });
  } catch (err: any) {
    return res.status(500).json({
      error: { code: 'CONVERSATIONS_FETCH_FAILED', message: 'Could not load conversations. Please try again.' },
    });
  }
});

// 2. Create New Conversation
router.post('/', async (req: Request, res: Response) => {
  const userId = req.user!.id;
  const parseResult = CreateConversationSchema.safeParse(req.body);
  const title = parseResult.success && parseResult.data.title ? parseResult.data.title : 'New Reflection';

  try {
    const [created] = await db
      .insert(conversations)
      .values({
        userId,
        title,
      })
      .returning();

    return res.status(201).json({ data: created });
  } catch (err: any) {
    return res.status(500).json({
      error: { code: 'CONVERSATION_CREATION_FAILED', message: 'Could not create a conversation. Please try again.' },
    });
  }
});

// 3. Get Conversation Details with Messages & Citations
router.get('/:id', async (req: Request, res: Response) => {
  const userId = req.user!.id;
  const conversationId = req.params.id as string;
  if (!UuidParamSchema.safeParse(conversationId).success) {
    return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Invalid conversation ID.' } });
  }

  try {
    const conv = await db.query.conversations.findFirst({
      where: and(
        eq(conversations.id, conversationId),
        eq(conversations.userId, userId),
        eq(conversations.isDeleted, false)
      ),
    });

    if (!conv) {
      return res.status(404).json({
        error: { code: 'NOT_FOUND', message: 'Conversation not found.' },
      });
    }

    const messageRows = await db.query.messages.findMany({
      where: eq(messages.conversationId, conversationId),
      orderBy: [asc(messages.createdAt)],
    });

    // Fetch citations for all assistant messages
    const messageIds = messageRows.map((m) => m.id);
    const citationRows = messageIds.length > 0
      ? await db.query.messageCitations.findMany({
          where: (c, { inArray }) => inArray(c.messageId, messageIds),
        })
      : [];

    const citationsByMessageId = new Map<string, any[]>();
    for (const c of citationRows) {
      const list = citationsByMessageId.get(c.messageId) || [];
      list.push({
        id: c.id,
        evidenceId: c.evidenceId || undefined,
        evidenceSourceType: c.evidenceSourceType || undefined,
        parentChunkId: c.chunkId || undefined,
        source: c.source,
        parva: c.parva,
        chapter: c.chapter,
        section: c.section,
        verseRange: c.verseRange,
        speaker: c.speaker,
        listener: c.listener,
        translation: c.translation,
        originalText: c.originalText,
        sourceReference: c.sourceReference,
        relevanceScore: c.relevanceScore,
        quoteType: c.quoteType,
      });
      citationsByMessageId.set(c.messageId, list);
    }

    const fullMessages = messageRows.map((m) => ({
      id: m.id,
      conversationId: m.conversationId,
      sender: m.sender,
      content: m.content,
      intentCategory: m.intentCategory,
      emotionalState: m.emotionalState,
      reflectionQuestion: m.reflectionQuestion,
      citations: citationsByMessageId.get(m.id) || [],
      createdAt: m.createdAt.toISOString(),
    }));

    return res.status(200).json({
      data: {
        ...conv,
        messages: fullMessages,
      },
    });
  } catch (err: any) {
    return res.status(500).json({
      error: { code: 'CONVERSATION_DETAIL_FAILED', message: 'Could not load this conversation. Please try again.' },
    });
  }
});

// 4. Delete Conversation
router.delete('/:id', async (req: Request, res: Response) => {
  const userId = req.user!.id;
  const conversationId = req.params.id as string;
  if (!UuidParamSchema.safeParse(conversationId).success) {
    return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Invalid conversation ID.' } });
  }

  try {
    await db
      .update(conversations)
      .set({ isDeleted: true, updatedAt: new Date() })
      .where(and(eq(conversations.id, conversationId), eq(conversations.userId, userId)));

    return res.status(200).json({ success: true, message: 'Conversation deleted.' });
  } catch (err: any) {
    return res.status(500).json({
      error: { code: 'CONVERSATION_DELETION_FAILED', message: 'Could not delete this conversation. Please try again.' },
    });
  }
});

// 5. Delete Individual Message (Enforces strict user ownership)
router.delete('/:id/messages/:messageId', async (req: Request, res: Response) => {
  const userId = req.user!.id;
  const conversationId = req.params.id as string;
  const messageId = req.params.messageId as string;
  if (!UuidParamSchema.safeParse(conversationId).success || !UuidParamSchema.safeParse(messageId).success) {
    return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Invalid resource ID.' } });
  }

  try {
    const conv = await db.query.conversations.findFirst({
      where: and(
        eq(conversations.id, conversationId),
        eq(conversations.userId, userId),
        eq(conversations.isDeleted, false)
      ),
    });

    if (!conv) {
      return res.status(404).json({
        error: { code: 'NOT_FOUND', message: 'Conversation not found or unauthorized.' },
      });
    }

    await db
      .delete(messages)
      .where(and(eq(messages.id, messageId), eq(messages.conversationId, conversationId)));

    return res.status(200).json({ success: true, message: 'Message deleted.' });
  } catch (err: any) {
    return res.status(500).json({
      error: { code: 'MESSAGE_DELETION_FAILED', message: 'Could not delete this message. Please try again.' },
    });
  }
});

// 6. Post Message with Real-Time SSE Streaming
router.post('/:id/messages', async (req: Request, res: Response) => {
  const userId = req.user!.id;
  const conversationId = req.params.id as string;
  if (!UuidParamSchema.safeParse(conversationId).success) {
    return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Invalid conversation ID.' } });
  }

  const parseResult = SendMessageSchema.safeParse(req.body);
  if (!parseResult.success) {
    return res.status(400).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: parseResult.error.issues[0]?.message || 'Invalid message content',
      },
    });
  }

  const { content } = parseResult.data;

  // Verify conversation ownership
  const conv = await db.query.conversations.findFirst({
    where: and(
      eq(conversations.id, conversationId),
      eq(conversations.userId, userId),
      eq(conversations.isDeleted, false)
    ),
  });

  if (!conv) {
    return res.status(404).json({
      error: { code: 'NOT_FOUND', message: 'Conversation not found.' },
    });
  }

  const reservation = await CreditService.reserveChatSlot(userId);
  if (!reservation.reserved) {
    return res.status(402).json({ error: {
      code: 'INSUFFICIENT_CREDITS',
      message: 'You need at least 1 credit to send a chat message.',
      requiredCredits: 1,
      remainingCredits: reservation.remainingCredits,
    } });
  }
  let reservationActive = true;

  const requestedFault = testFaultFromRequest(req, ['db_timeout', 'provider_timeout']);
  if (requestedFault.error) {
    reservationActive = false;
    await CreditService.refundChatReservation(userId).catch(() => undefined);
    return res.status(403).json({ error: { code: requestedFault.error, message: 'Test fault injection is unavailable.' } });
  }

  let eventSequence = 0;
  const pendingChunks: StreamChunk[] = [];
  let clientDisconnected = false;
  let persistedAssistantId: string | undefined;
  let sendEvent: (chunk: StreamChunk) => void = () => undefined;

  try {
    // 1. Save user message in PostgreSQL
    await db.insert(messages).values({
      conversationId,
      sender: 'user',
      content,
    });

    // 2. Configure SSE Headers (including reverse proxy buffer prevention)
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders?.();

    res.on('close', () => {
      if (!res.writableEnded) clientDisconnected = true;
    });
    sendEvent = (chunk: StreamChunk) => {
      if (res.destroyed) return;
      res.write(`data: ${JSON.stringify({ ...chunk, eventId: `${conversationId}:${++eventSequence}` })}\n\n`);
      (res as any).flush?.();
    };

    const result = await AIOrchestratorService.execute({
      userId,
      conversationId,
      userMessage: content,
      // Only the authenticated profile can authorize personalization; never trust a
      // caller-supplied name in the message body.
      preferredName: req.user?.preferredName,
      onStreamChunk: (chunk) => pendingChunks.push(chunk),
      faultInjection: requestedFault.value,
    });
    persistedAssistantId = result.message.id;
    const cost = Math.max(1, Math.ceil(result.message.content.length / 1000));
    if (clientDisconnected || res.destroyed) {
      await db.delete(messages).where(eq(messages.id, result.message.id));
      if (reservationActive) {
        reservationActive = false;
        await CreditService.refundChatReservation(userId).catch(() => undefined);
      }
      return;
    }
    const debit = await CreditService.finalizeChatReservation(userId, result.message.id, cost);
    reservationActive = false;
    if (!debit.charged) {
      await db.delete(messages).where(eq(messages.id, result.message.id));
      sendEvent({
        type: 'error',
        error: `This reply needs ${cost} credits.`,
        errorCode: 'INSUFFICIENT_CREDITS',
        requiredCredits: cost,
        remainingCredits: debit.remainingCredits,
      });
      res.end();
      return;
    }
    for (const chunk of pendingChunks) {
      sendEvent(chunk);
    }
    if (process.env.NODE_ENV === 'test' && process.env.TALK_TO_KRISHNA_EVALUATION_TRACE === 'true') {
      sendEvent({
        type: 'evaluation',
        evaluation: {
          auditRecord: result.auditRecord as unknown as Record<string, unknown>,
          provider: result.auditRecord.provider,
          model: result.auditRecord.model,
          requestId: result.requestId,
          totalLatencyMs: result.totalLatencyMs,
          promptTokens: (result.auditRecord as any).promptTokens,
          completionTokens: (result.auditRecord as any).completionTokens,
          cacheHit: (result.auditRecord as any).cacheHit ?? false,
        },
      });
    }
    res.end();
  } catch (err: any) {
    if (reservationActive) {
      reservationActive = false;
      await CreditService.refundChatReservation(userId).catch(() => undefined);
    }
    persistedAssistantId = persistedAssistantId || pendingChunks.find((chunk) => chunk.type === 'complete')?.message?.id;
    if (persistedAssistantId) await db.delete(messages).where(eq(messages.id, persistedAssistantId)).catch(() => undefined);
    // Fail cleanly with 503 / error event if AI provider unavailable
    if (!res.headersSent) {
      return res.status(503).json({
        error: { code: 'SERVICE_UNAVAILABLE', message: 'The response could not be completed at this moment. Please try again.' },
      });
    }
    if (!clientDisconnected && !res.destroyed) {
      sendEvent({
        type: 'error',
        error: 'The response could not be completed at this moment. Please try again.',
        errorCode: err.message?.includes('TIMEOUT') || err.message?.includes('504') ? 'TIMEOUT' : 'SERVICE_UNAVAILABLE',
      });
      res.end();
    }
  }
});

export default router;
