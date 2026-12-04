CREATE TABLE IF NOT EXISTS guest_devices (
  device_id_hash VARCHAR(64) PRIMARY KEY,
  user_id UUID UNIQUE REFERENCES users(id) ON DELETE SET NULL,
  credits_granted INTEGER NOT NULL DEFAULT 10 CHECK (credits_granted >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
