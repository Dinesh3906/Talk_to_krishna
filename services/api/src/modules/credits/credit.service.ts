import { pool } from '../../db/index.js';

export interface CreditPack {
  id: string;
  credits: number;
  priceInr: number;
  amountPaise: number;
  label: string;
  badge?: string;
}

export const CREDIT_PACKS: Record<string, CreditPack> = {
  krishna_credits_30: { id: 'krishna_credits_30', credits: 30, priceInr: 29, amountPaise: 2900, label: 'Starter Pack' },
  krishna_credits_90: { id: 'krishna_credits_90', credits: 90, priceInr: 79, amountPaise: 7900, label: 'Devotee Pack', badge: 'MOST POPULAR' },
  krishna_credits_250: { id: 'krishna_credits_250', credits: 250, priceInr: 199, amountPaise: 19900, label: 'Abundance Pack', badge: 'BEST VALUE' },
};

export interface Wallet {
  credits: number;
}

export interface DebitResult {
  charged: boolean;
  remainingCredits: number;
}

export interface RazorpayOrderRecord {
  razorpayOrderId: string;
  userId: string;
  productId: string;
  credits: number;
  amountPaise: number;
  currency: string;
  status: string;
  razorpayPaymentId: string | null;
}

export class CreditService {
  static async initWallet(userId: string): Promise<Wallet> {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const wallet = await client.query(
        'SELECT credits, credit_wallet_initialized_at, is_anonymous, is_verified FROM users WHERE id = $1 FOR UPDATE',
        [userId],
      );
      if (!wallet.rowCount) throw new Error('USER_NOT_FOUND');
      let row = wallet.rows[0];
      if (!row.credit_wallet_initialized_at) {
        // Anonymous and unverified identities do not receive the promotional grant.
        // Leave unverified registered wallets uninitialized so OTP verification can
        // grant the one-time bonus on their first authenticated wallet request.
        if (!row.is_anonymous && !row.is_verified) {
          await client.query('COMMIT');
          return { credits: Number(row.credits) };
        }
        const initialCredits = !row.is_anonymous && row.is_verified ? 25 : 0;
        const updated = await client.query(
          `UPDATE users SET credits = $2, credit_wallet_initialized_at = NOW(), updated_at = NOW()
           WHERE id = $1 RETURNING credits`,
          [userId, initialCredits],
        );
        row = updated.rows[0];
        if (initialCredits > 0) {
          await client.query(
            `INSERT INTO credit_transactions (user_id, amount, transaction_type, description, reference_id, balance_after)
             VALUES ($1, $2, 'WELCOME_BONUS', 'Welcome Bonus', 'welcome', $2)
             ON CONFLICT (user_id, transaction_type, reference_id) WHERE reference_id IS NOT NULL DO NOTHING`,
            [userId, initialCredits],
          );
        }
      }
      await client.query('COMMIT');
      return { credits: Number(row.credits) };
    } catch (error) {
      await client.query('ROLLBACK').catch(() => undefined);
      throw error;
    } finally {
      client.release();
    }
  }

  static async getWallet(userId: string): Promise<Wallet> {
    await this.initWallet(userId);
    const result = await pool.query(
      'SELECT credits FROM users WHERE id = $1',
      [userId],
    );
    if (!result.rowCount) throw new Error('USER_NOT_FOUND');
    return { credits: Number(result.rows[0].credits) };
  }

  static async reserveChatSlot(userId: string): Promise<{ reserved: boolean; remainingCredits: number }> {
    await this.initWallet(userId);
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const updated = await client.query(
        'UPDATE users SET credits = credits - 1, updated_at = NOW() WHERE id = $1 AND credits >= 1 RETURNING credits',
        [userId],
      );
      if (!updated.rowCount) {
        const balance = await client.query('SELECT credits FROM users WHERE id = $1', [userId]);
        await client.query('ROLLBACK');
        return { reserved: false, remainingCredits: Number(balance.rows[0]?.credits ?? 0) };
      }
      await client.query('COMMIT');
      return { reserved: true, remainingCredits: Number(updated.rows[0].credits) };
    } catch (error) {
      await client.query('ROLLBACK').catch(() => undefined);
      throw error;
    } finally {
      client.release();
    }
  }

  static async refundChatReservation(userId: string): Promise<void> {
    await pool.query(
      'UPDATE users SET credits = credits + 1, updated_at = NOW() WHERE id = $1',
      [userId],
    );
  }

  static async finalizeChatReservation(userId: string, messageId: string, cost: number): Promise<DebitResult> {
    const totalCost = Math.max(1, Math.trunc(cost));
    const additionalCost = totalCost - 1;
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const previous = await client.query(
        `SELECT balance_after FROM credit_transactions
         WHERE user_id = $1 AND transaction_type = 'CHAT_DEDUCTION' AND reference_id = $2`,
        [userId, messageId],
      );
      if (previous.rowCount) {
        await client.query('COMMIT');
        return { charged: true, remainingCredits: Number(previous.rows[0].balance_after) };
      }

      let remainingCredits: number;
      if (additionalCost > 0) {
        const updated = await client.query(
          'UPDATE users SET credits = credits - $2, updated_at = NOW() WHERE id = $1 AND credits >= $2 RETURNING credits',
          [userId, additionalCost],
        );
        if (!updated.rowCount) {
          const refunded = await client.query(
            'UPDATE users SET credits = credits + 1, updated_at = NOW() WHERE id = $1 RETURNING credits',
            [userId],
          );
          await client.query('COMMIT');
          return { charged: false, remainingCredits: Number(refunded.rows[0]?.credits ?? 0) };
        }
        remainingCredits = Number(updated.rows[0].credits);
      } else {
        const balance = await client.query('SELECT credits FROM users WHERE id = $1', [userId]);
        remainingCredits = Number(balance.rows[0]?.credits ?? 0);
      }

      await client.query(
        `INSERT INTO credit_transactions (user_id, amount, transaction_type, description, reference_id, balance_after)
         VALUES ($1, $2, 'CHAT_DEDUCTION', 'Chat Reply', $3, $4)`,
        [userId, -totalCost, messageId, remainingCredits],
      );
      await client.query('COMMIT');
      return { charged: true, remainingCredits };
    } catch (error) {
      await client.query('ROLLBACK').catch(() => undefined);
      throw error;
    } finally {
      client.release();
    }
  }

  static async chargeChat(userId: string, messageId: string, cost: number): Promise<DebitResult> {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const previous = await client.query(
        `SELECT balance_after FROM credit_transactions
         WHERE user_id = $1 AND transaction_type = 'CHAT_DEDUCTION' AND reference_id = $2`,
        [userId, messageId],
      );
      if (previous.rowCount) {
        await client.query('COMMIT');
        return { charged: true, remainingCredits: Number(previous.rows[0].balance_after) };
      }
      const updated = await client.query(
        'UPDATE users SET credits = credits - $2, updated_at = NOW() WHERE id = $1 AND credits >= $2 RETURNING credits',
        [userId, cost],
      );
      if (!updated.rowCount) {
        const balance = await client.query('SELECT credits FROM users WHERE id = $1', [userId]);
        await client.query('ROLLBACK');
        return { charged: false, remainingCredits: Number(balance.rows[0]?.credits ?? 0) };
      }
      const remainingCredits = Number(updated.rows[0].credits);
      await client.query(
        `INSERT INTO credit_transactions (user_id, amount, transaction_type, description, reference_id, balance_after)
         VALUES ($1, $2, 'CHAT_DEDUCTION', 'Chat Reply', $3, $4)`,
        [userId, -cost, messageId, remainingCredits],
      );
      await client.query('COMMIT');
      return { charged: true, remainingCredits };
    } catch (error) {
      await client.query('ROLLBACK').catch(() => undefined);
      throw error;
    } finally {
      client.release();
    }
  }

  static async createRazorpayOrderRecord(input: {
    razorpayOrderId: string;
    userId: string;
    productId: string;
    credits: number;
    amountPaise: number;
    currency: string;
  }): Promise<void> {
    await pool.query(
      `INSERT INTO razorpay_orders (razorpay_order_id, user_id, product_id, credits, amount_paise, currency, status)
       VALUES ($1, $2, $3, $4, $5, $6, 'CREATED')`,
      [input.razorpayOrderId, input.userId, input.productId, input.credits, input.amountPaise, input.currency],
    );
  }

  static async getRazorpayOrderRecord(razorpayOrderId: string): Promise<RazorpayOrderRecord | null> {
    const found = await pool.query(
      `SELECT razorpay_order_id, user_id, product_id, credits, amount_paise, currency, status, razorpay_payment_id
       FROM razorpay_orders
       WHERE razorpay_order_id = $1`,
      [razorpayOrderId],
    );
    if (!found.rowCount) return null;
    const row = found.rows[0];
    return {
      razorpayOrderId: row.razorpay_order_id,
      userId: row.user_id,
      productId: row.product_id,
      credits: Number(row.credits),
      amountPaise: Number(row.amount_paise),
      currency: row.currency,
      status: row.status,
      razorpayPaymentId: row.razorpay_payment_id ?? null,
    };
  }

  static async applyRazorpayPayment(input: {
    razorpayOrderId: string;
    razorpayPaymentId: string;
    expectedUserId?: string;
  }): Promise<{ credited: boolean; creditsAdded: number; remainingCredits: number; userId: string }> {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const orderResult = await client.query(
        `SELECT razorpay_order_id, user_id, product_id, credits, status, razorpay_payment_id
         FROM razorpay_orders
         WHERE razorpay_order_id = $1
         FOR UPDATE`,
        [input.razorpayOrderId],
      );
      if (!orderResult.rowCount) {
        await client.query('ROLLBACK');
        throw new Error('RAZORPAY_ORDER_NOT_FOUND');
      }
      const order = orderResult.rows[0];
      if (input.expectedUserId && order.user_id !== input.expectedUserId) {
        await client.query('ROLLBACK');
        throw new Error('RAZORPAY_ORDER_ACCOUNT_MISMATCH');
      }

      if (order.status === 'PAID') {
        if (order.razorpay_payment_id && order.razorpay_payment_id !== input.razorpayPaymentId) {
          await client.query('ROLLBACK');
          throw new Error('RAZORPAY_ORDER_ALREADY_PAID');
        }
        const current = await client.query('SELECT credits FROM users WHERE id = $1', [order.user_id]);
        await client.query('COMMIT');
        return {
          credited: false,
          creditsAdded: 0,
          remainingCredits: Number(current.rows[0]?.credits ?? 0),
          userId: order.user_id,
        };
      }

      const duplicatePayment = await client.query(
        'SELECT razorpay_order_id FROM razorpay_orders WHERE razorpay_payment_id = $1',
        [input.razorpayPaymentId],
      );
      if (duplicatePayment.rowCount) {
        await client.query('ROLLBACK');
        throw new Error('RAZORPAY_PAYMENT_ALREADY_USED');
      }

      const creditsToAdd = Number(order.credits);
      await client.query(
        `UPDATE razorpay_orders
         SET status = 'PAID', razorpay_payment_id = $2, paid_at = NOW(), updated_at = NOW()
         WHERE razorpay_order_id = $1`,
        [input.razorpayOrderId, input.razorpayPaymentId],
      );

      const updated = await client.query(
        'UPDATE users SET credits = credits + $2, updated_at = NOW() WHERE id = $1 RETURNING credits',
        [order.user_id, creditsToAdd],
      );
      if (!updated.rowCount) {
        throw new Error('USER_NOT_FOUND');
      }
      const remainingCredits = Number(updated.rows[0].credits);
      const packLabel = CREDIT_PACKS[order.product_id]?.label || order.product_id;

      await client.query(
        `INSERT INTO credit_transactions (user_id, amount, transaction_type, description, reference_id, balance_after)
         VALUES ($1, $2, 'RAZORPAY_PURCHASE', $3, $4, $5)
         ON CONFLICT (user_id, transaction_type, reference_id) WHERE reference_id IS NOT NULL DO NOTHING`,
        [order.user_id, creditsToAdd, packLabel, input.razorpayPaymentId, remainingCredits],
      );

      await client.query('COMMIT');
      return {
        credited: true,
        creditsAdded: creditsToAdd,
        remainingCredits,
        userId: order.user_id,
      };
    } catch (error) {
      await client.query('ROLLBACK').catch(() => undefined);
      throw error;
    } finally {
      client.release();
    }
  }
}
