# FitFlow — Device PIN and profile impact review (web-first prototype)

## Goal and scope

FitFlow remains guest-first and free to use. This iteration adds an **optional four-digit device unlock PIN** to the existing HTTPS web preview, and makes profile settings use an explicit **Save changes → Review impact** journey. Neither feature changes the user's training or nutrition plan automatically.

## Important account boundary

The PIN in this prototype is **not** an online login, verified user identity, end-to-end encryption or cloud backup. It is an optional UI lock **for the current web browser only**. Existing data remain in AsyncStorage and may be accessible to someone with device/browser storage access. Email entry, verification, recovery and cross-device sync are deliberately not implemented without an auth backend. There is no fake “email linked” status or inaccessible password recovery button.

### Device PIN flow

1. Open Profile → Data and backup → Set up device PIN.
2. Enter four numbers and confirm the same four numbers. The UI deliberately avoids using the term “password.”
3. The web app stores a random salt and a PBKDF2-SHA256 derived verifier (210,000 iterations), **not the PIN itself**.
4. On subsequent app loads, show a focused unlock screen before mounting the user's profile, workouts or food diary.
5. After five incorrect attempts, persist a one-minute cooldown. The UI allows manual lock and verified removal from the account section.
6. If Web Crypto or HTTPS support is missing, disable PIN setup and clearly state why. The native builds will need a separate Keychain/SecureStore implementation.

**Recovery limitation:** no PIN recovery flow is available. If users forget their PIN, there is no verified identity recovery yet. Do not roll out as real account security or to broad users until verified email recovery is implemented. Clearing browser data is not a suitable recovery solution as it can also erase unsynced workouts and food logs.

### Future real account system (not included in this iteration)

- Guest-first onboarding with optional email verification (one-time code or passkey).
- After account verification, offer device PIN or iOS biometrics as **local session re-authentication only**, not a remotely checkable four-digit credential.
- Server-verified account sessions, session expiry/revocation, device loss recovery, rate limiting, and protected storage of session tokens.
- Migrate guest data with the user's explicit consent; preserve local data until cloud sync is confirmed.
- Cloudflare Workers + D1 plus external email auth service or appropriate managed auth; evaluate free-tier limits and GDPR/privacy requirements before public rollout.

## Profile changes: save and review

- Personal details, fitness goal, training setup, food/lifestyle, and AI collaboration settings use a dedicated **Save changes** action.
- For core profile fields, the app awaits a successful local storage write before displaying **Changes applied**.
- The review modal enumerates precisely which fields changed, shows before→after values, describes relevance to fitness guidance, and offers an area-specific **Review training plan** or **Review nutrition** navigation action.
- The review is a deterministic rules-based demonstration, explicitly labelled as **not live AI**. When the AI backend is connected, only change descriptions and safe, structured suggestions should be passed to the model. The user must see relevant context and uncertainty.
- Editing goals, equipment, movement restrictions, age, activity, food restrictions or budget never silently edits a workout, recipe or nutrition target. Significant changes require a separate proposed change with **Accept / Edit / Dismiss**.
- A no-change save shows an honest no-change result. Training and nutrition categories appear only for relevant profile changes.
- Existing profile data and saved assistant settings remain backwards-compatible. For AI settings, changes stay in a draft until Save changes is pressed.

## Testing

- `npm run test:pin-profile` checks PIN format, non-plaintext storage, verification, persisted cooldown, invalid record rejection, specific profile diffs and assistant-settings changes.
- `npm run test:profile` checks previously saved profiles, validation and migrations.
- A fully rendered Expo preview must be verified before publishing this iteration; the environment used to assemble this ZIP did not have installable runtime dependencies available.

## Deployment note

These changes are in the source ZIP only. They are **not** deployed to `fitflow.patrykkopec173.workers.dev`, and no Cloudflare AI or email authentication service has been configured by this update.
