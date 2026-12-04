ALTER TABLE users
  ADD COLUMN credits INTEGER NOT NULL DEFAULT 0 CHECK (credits >= 0),
  ADD COLUMN credit_wallet_initialized_at TIMESTAMPTZ;

CREATE TABLE credit_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  amount INTEGER NOT NULL CHECK (amount <> 0),
  transaction_type VARCHAR(40) NOT NULL CHECK (transaction_type IN ('WELCOME_BONUS', 'CHAT_DEDUCTION', 'RAZORPAY_PURCHASE')),
  description VARCHAR(255) NOT NULL,
  reference_id TEXT,
  balance_after INTEGER NOT NULL CHECK (balance_after >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX credit_transactions_idempotency_idx
  ON credit_transactions(user_id, transaction_type, reference_id)
  WHERE reference_id IS NOT NULL;
CREATE INDEX credit_transactions_user_created_idx
  ON credit_transactions(user_id, created_at DESC);

CREATE TABLE razorpay_orders (
  razorpay_order_id VARCHAR(100) PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  product_id VARCHAR(100) NOT NULL,
  credits INTEGER NOT NULL CHECK (credits > 0),
  amount_paise INTEGER NOT NULL CHECK (amount_paise > 0),
  currency VARCHAR(10) NOT NULL DEFAULT 'INR',
  status VARCHAR(30) NOT NULL DEFAULT 'CREATED' CHECK (status IN ('CREATED', 'PAID', 'FAILED')),
  razorpay_payment_id VARCHAR(100) UNIQUE,
  paid_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX razorpay_orders_user_created_idx
  ON razorpay_orders(user_id, created_at DESC);
