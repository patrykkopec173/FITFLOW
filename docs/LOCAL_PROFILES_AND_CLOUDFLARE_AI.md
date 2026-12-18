# FitFlow — Local profiles and Cloudflare AI

## What this update does

- Profiles have a **name**, an individual 4-digit PIN and a randomly generated local ID. After selecting a profile and unlocking it, FitFlow reads **only that profile's** workout plans, completed workouts, saved exercises, food diary, body-weight records, profile settings and AI chat history. Changing profiles remounts all application state providers.
- Existing Guest history retains its original storage keys. Existing single-device PIN users are migrated to an **Original profile**, with their data preserved. New profiles begin with empty histories.
- Profile editing still uses **Save changes → change-review popup**. It explains potential implications, but does not silently alter workouts or meal plans.
- The assistant now makes a real network call to the same-origin Cloudflare Worker `/api/assistant`, uses the Gemma 4 26B model, preserves topic-specific history, and reports unavailable API connections instead of silently recycling predefined replies.
- Users explicitly control whether saved fitness information is shared with Cloudflare AI. **Off by default** for existing and new users; the user's typed question and recent messages go to Cloudflare if they press Send.

## Important limits

- **Not cloud accounts:** A local profile and PIN work only in the same browser and device storage. PINs do not encrypt stored data and are not sufficient for online account authentication or recovery. A PIN is a convenience lock, not a way to securely separate untrusted people sharing a device. Don't treat this feature as safe storage for medical or highly sensitive data. Removing site data, switching browsers, or clearing web storage can erase profiles and training history.
- **No account email linking or automatic backup:** These require authenticated sign-in and protected server-side records (for example, Cloudflare D1 plus an identity service). Do not advertise PIN as cloud sign-in.
- **Dynamic answers, not live internet search:** Workers AI generates original answers to questions, but is not connected to live web search and cannot guarantee up-to-date factual information.
- **Cloudflare account needed:** This source has not been deployed automatically. The live site shows its old rule-based version until you upload and deploy the update. The Worker endpoint is publicly reachable and rate-limited per visitor IP as a prototype; that is *not* full abuse protection, and an owner on the free tier must monitor actual requests.
- **No automatic plan changes:** AI may discuss suggestions, but it does not edit the database or modify workouts automatically.

## Cloudflare/GitHub deployment for a clean, flat-root repository

This **complete-source ZIP** places `src/`, `package.json`, `worker/` and `wrangler.jsonc` directly at the GitHub repository root. See `START_HERE_CLEAN_UPLOAD.md` for a step-by-step replacement procedure without deleting the connected repository.

- Cloudflare Root directory: `/`
- Build command: `npm ci && npx expo export --platform web`
- Deploy command: `npx wrangler deploy --config wrangler.jsonc`
- Keep the connected `main` branch.
- After deploy, check `/api/assistant/health` and test a real chat message. A successful health response only verifies the binding, not that AI inference is successful.

### Future: Secure cloud user accounts

- Introduce verified email or Apple/Google sign-in through supported auth backend; manage a server session rather than treating PIN as an account password.
- Store each person's D1 records under a server-verified user ID, enforce ownership on every request, encrypt data as appropriate, plan backups/migrations, and allow export/deletion.
- Use PIN only to unlock a trusted local session; require re-verification on a new device or after sign-out.
- Add stronger anti-abuse limits for the public AI API and a daily allocation guard for free-tier operation.

## Validation

- Run `node scripts/test_local_profiles_live_ai.cjs` for namespaces, PIN mismatch, explicit consent, AI mock responses, unavailable service, cross-origin rejection and rate limit.
- Run existing `node scripts/test_pin_and_profile_review.cjs`, `node scripts/test_assistant_conversation.cjs`, `node scripts/test_training_storage.cjs`, and other existing focused tests.
- A real Cloudflare deployment and a mobile visual review are still required; isolated unit tests are not a substitute.
