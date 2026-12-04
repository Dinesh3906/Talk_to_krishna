# Credit wallet and Razorpay deployment

## 1. Existing Render API and database check

The mobile EAS config (`apps/mobile/eas.json`) and fallback API client (`apps/mobile/src/lib/api-client.ts`) target `https://talk-to-krishna-w4tb.onrender.com/api/v1`.

Before deploying or running migrations:

1. Open the existing `talk-to-krishna-api` web service in Render (do not create a new Blueprint stack, because `render.yaml` declares a `free` Render Postgres database with a 30-day retention window).
2. Inspect `DATABASE_URL` in Render **Environment** settings and confirm its host and database name.

## 2. Guarded production migration (CI workflow)

Production migrations are intentionally blocked from local development shells (`NODE_ENV !== 'production'` or missing `ALLOW_REMOTE_MIGRATIONS=true` / `PRODUCTION_MIGRATION_APPROVAL`). Use `.github/workflows/production-migration.yml`:

1. Ensure the `production` GitHub environment has `PRODUCTION_MIGRATION_DATABASE_URL` set.
2. Run **Actions -> Guarded Production Migration -> Run workflow** with `mode = check` first, then `mode = apply` to apply `0011_credit_wallet_and_razorpay.sql`.
3. API startup (`services/api/src/index.ts`) performs a read-only schema compatibility check and refuses to listen until `0011_credit_wallet_and_razorpay.sql` is applied.

## 3. Render API environment variables

In Render Dashboard -> `talk-to-krishna-api` -> **Environment**, configure:

- `RAZORPAY_KEY_ID` (your Razorpay Key ID)
- `RAZORPAY_KEY_SECRET` (your Razorpay Key Secret — server-side only, never expose in client bundles)
- `RAZORPAY_WEBHOOK_SECRET` (optional, if configuring Razorpay webhooks pointing to `/api/v1/billing/razorpay/webhook`)

## 4. Credit packs and API endpoints

| Product ID | Price | Credits |
| --- | ---: | ---: |
| `krishna_credits_30` | ₹29 | 30 |
| `krishna_credits_90` | ₹79 | 90 |
| `krishna_credits_250` | ₹199 | 250 |

- Welcome bonus: 25 credits on `POST /api/v1/user/init`.
- Chat deduction: `Math.max(1, Math.ceil(reply.length / 1000))` credits per reply.
- Versioned routes under `/api/v1`:
  - `POST /user/init`
  - `GET /user/credits`
  - `GET /user/transactions`
  - `POST /chat/send`
  - `GET /billing/packs`
  - `POST /billing/razorpay/create-order`
  - `POST /billing/razorpay/verify-payment`
  - `POST /billing/razorpay/webhook`
