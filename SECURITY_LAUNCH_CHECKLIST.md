# Security launch assessment

**Assessment date:** 2026-12-04  
**Decision:** **NO-GO for a public Play Store release from this checkout.**  
This review reduces concrete risks; no test can certify an app as 100% secure.

## Work completed

- Access tokens now expire after 30 days, expiration and token version are enforced, and logout revokes account sessions.
- Email signup remains unverified until OTP confirmation; Google sign-in requires a configured audience and a verified email claim. Unsafe client-side registration and token-decoding fallbacks were removed.
- New anonymous or unverified accounts no longer receive the 25-credit welcome grant. Native auth tokens use SecureStore, web tokens remain in memory, and Android backup is disabled.
- Production API startup now refuses database roles with elevated role attributes, public schema creation rights, ownership of public data objects, or destructive table grants.
- Added focused regression coverage for auth, OTP, credit grants, Razorpay verification, and database-role checks.

## Verification results

| Check | Result |
|---|---|
| Focused security tests | **53 passed** across 7 files |
| API TypeScript build | Passed |
| API production dependency audit | 0 vulnerabilities |
| Mobile TypeScript check | Passed |
| Expo web export | Passed |
| Android debug assemble | Passed; APK was not installed on the connected phone |
| `git diff --check` | Passed |
| Full API suite | **Not green:** 1 retrieval assertion failed intermittently; 2 ingestion suites need PDF fixtures absent from this workspace. Previous run: 1,205 passed, 24 skipped. |
| Mobile dependency audit | **Not clear:** 19 findings (17 moderate, 2 high, 0 critical) in the Expo 53 build toolchain |

## Release blockers

### 1. Android digital-credit billing

Android currently opens Razorpay directly for credit packs. The selected India user-choice path (Google Play Billing plus Razorpay) is not implemented or tested. Google’s India program requires Play Console enrollment, PCI DSS certification, the user-choice billing APIs, and reporting authorized external transactions within 24 hours. See [India alternative billing requirements](https://support.google.com/googleplay/android-developer/answer/13306652?hl=en-en) and [Google’s user-choice integration guide](https://developer.android.com/google/play/billing/alternative/alternative-billing-with-user-choice-in-app?hl=en).

### 2. Production database runtime role

Read-only inspection found that the currently configured production database role has ownership/elevated privileges rejected by the new startup guard. Production API startup will fail until a separate least-privilege runtime role is configured. No production role or data was changed during this review.

### 3. Mobile build dependencies

`npm audit` still reports high findings through Expo 53’s nested PostCSS and tar packages, plus moderate findings in the Expo toolchain. Attempts to override the nested versions did not change the lockfile, so those overrides were removed. A compatible Expo SDK migration and fresh audit are still needed.

### 4. Legacy anonymous balances

The code prevents new anonymous welcome grants, but previously initialized anonymous wallets may still hold legacy credits. They were not changed in the live database. Review and reconcile these balances from the transaction ledger before release.

## Not verified

- No real Play test purchase, Razorpay staging purchase/refund, Google external-transaction report, or Play Console enrollment was performed.
- No production database writes, migrations, payment actions, or app installation on the connected phone were performed.
- No independent penetration test or full runtime scan of the deployed API, database configuration, or release-signed APK/AAB was performed.

**Release gate:** resolve the four blockers above, run the app through an internal Play test track, test purchase/replay/refund cases against test credentials, and rerun the complete suite and dependency audit before public release.
