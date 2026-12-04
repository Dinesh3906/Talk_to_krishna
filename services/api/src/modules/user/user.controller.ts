import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { authMiddleware } from '../auth/auth.middleware.js';
import { UpdatePreferencesSchema } from '@talk-to-krisna/shared';
import { db, pool } from '../../db/index.js';
import { users, userProfiles, userMemories } from '../../db/schema.js';
import { eq, and } from 'drizzle-orm';
import { CreditService } from '../credits/credit.service.js';

const router = Router();
const UuidParamSchema = z.string().uuid();

router.use(authMiddleware);

router.post('/init', async (req: Request, res: Response) => {
  try {
    const wallet = await CreditService.initWallet(req.user!.id);
    return res.status(200).json({ data: wallet });
  } catch {
    return res.status(500).json({ error: { code: 'WALLET_INIT_FAILED', message: 'Could not initialize your credit wallet.' } });
  }
});

router.get('/credits', async (req: Request, res: Response) => {
  try {
    const wallet = await CreditService.getWallet(req.user!.id);
    return res.status(200).json({ data: wallet });
  } catch {
    return res.status(500).json({ error: { code: 'WALLET_FETCH_FAILED', message: 'Could not load your credit balance.' } });
  }
});

router.get('/transactions', async (req: Request, res: Response) => {
  const parsedLimit = Number(req.query.limit ?? 50);
  const limit = Number.isInteger(parsedLimit) ? Math.max(1, Math.min(parsedLimit, 100)) : 50;
  try {
    await CreditService.initWallet(req.user!.id);
    const result = await pool.query(
      `SELECT id, amount, transaction_type, description, balance_after, created_at
       FROM credit_transactions WHERE user_id = $1 ORDER BY created_at DESC LIMIT $2`,
      [req.user!.id, limit],
    );
    return res.status(200).json({ data: result.rows.map((row) => ({
      id: row.id,
      amount: Number(row.amount),
      transactionType: row.transaction_type,
      description: row.description,
      balanceAfter: Number(row.balance_after),
      createdAt: new Date(row.created_at).toISOString(),
    })) });
  } catch {
    return res.status(500).json({ error: { code: 'TRANSACTION_HISTORY_FAILED', message: 'Could not load credit history.' } });
  }
});

// Update Preferences & Preferred Name
router.patch('/preferences', async (req: Request, res: Response) => {
  const parseResult = UpdatePreferencesSchema.safeParse(req.body);
  if (!parseResult.success) {
    return res.status(400).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: parseResult.error.issues[0]?.message || 'Invalid input data',
      },
    });
  }

  const userId = req.user!.id;
  const data = parseResult.data;

  try {
    if (data.preferredName) {
      await db.update(users).set({ preferredName: data.preferredName }).where(eq(users.id, userId));
    }

    const [updatedProfile] = await db
      .update(userProfiles)
      .set({
        ...(data.reflectionDepth ? { reflectionDepth: data.reflectionDepth } : {}),
        ...(data.mahabharataDensity ? { mahabharataDensity: data.mahabharataDensity } : {}),
        ...(data.themePreference ? { themePreference: data.themePreference } : {}),
        ...(data.enableLongTermMemory !== undefined ? { enableLongTermMemory: data.enableLongTermMemory } : {}),
        ...(data.preferredLanguage ? { preferredLanguage: data.preferredLanguage } : {}),
        updatedAt: new Date(),
      })
      .where(eq(userProfiles.userId, userId))
      .returning();

    return res.status(200).json({ data: updatedProfile });
  } catch (err: any) {
    return res.status(500).json({
      error: {
        code: 'PREFERENCES_UPDATE_FAILED',
        message: 'Could not update preferences. Please try again.',
      },
    });
  }
});

// Delete Stored Memory Item
router.delete('/memory/:id', async (req: Request, res: Response) => {
  const userId = req.user!.id;
  const memoryId = req.params.id as string;
  if (!UuidParamSchema.safeParse(memoryId).success) {
    return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Invalid memory ID.' } });
  }

  try {
    await db
      .delete(userMemories)
      .where(and(eq(userMemories.id, memoryId), eq(userMemories.userId, userId)));

    return res.status(200).json({ success: true, message: 'Memory removed.' });
  } catch (err: any) {
    return res.status(500).json({
      error: {
        code: 'MEMORY_DELETION_FAILED',
        message: 'Could not remove the stored memory. Please try again.',
      },
    });
  }
});

// Delete Entire Account (Right to be Forgotten)
router.delete('/account', async (req: Request, res: Response) => {
  const userId = req.user!.id;

  try {
    await db.delete(users).where(eq(users.id, userId));
    return res.status(200).json({ success: true, message: 'Account and all associated data permanently deleted.' });
  } catch (err: any) {
    return res.status(500).json({
      error: {
        code: 'ACCOUNT_DELETION_FAILED',
        message: 'Could not delete the account. Please try again.',
      },
    });
  }
});

export default router;
