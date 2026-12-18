# FitFlow — collaborative progression review

## Purpose

Complete the first connected loop from routine creation → workout logging → reflection → reviewable next-session adjustment. AI must behave as a transparent partner, not take over the workout. The first review is **local rule-based logic**, not a deployed AI model or expert assessment.

## Entry points and timing

1. **After Finish**, the user can optionally rate difficulty, add a gym and write a reflection. **Save workout and go Home** is the main finish action. **Review now** and **Save and review later** remain optional; neither is mandatory to save the record.
2. **Training history** offers a review link beside a completed session. Dismissing a suggestion persists, so the app does not keep re-presenting it as active.
3. **Before a future workout** using the same saved routine, an optional link can surface the prior deferred review. It does not interrupt active set logging.

## Review structure

- **What the record shows:** exercise-by-exercise completed-set counts, previous logged counts where available, and the user's difficulty check-in. No fabricated charts or personal bests.
- **Considered next step:** a contextual uncertainty label, the observed evidence and the reason a possible adjustment was surfaced—or a clear explanation of why evidence is insufficient.
- **Change preview:** current target reps, editable proposed target reps and a single explicit action to apply the change to the reusable routine. Dismiss and defer are equally available. A confirmed edit does not mutate already scheduled occurrences or historical records.
- **Your perspective:** optional user-written context stays attached to the workout and is not silently interpreted as consent to modify plans.
- **Clear exits:** **Save note & go Home** and **Save note & return to Training** persist the reflection before navigation. The review header's back/close actions also preserve the current reflection draft.

## Conservative proposal rules in the prototype

- At least **two separate actual completed workout records** must show all target sets at or above the current rep target for the **same exercise**, linked to a reusable routine.
- The latest difficulty check-in must be **Easy** or **About right**. A **Hard** check-in prevents an increase suggestion.
- The prototype does not propose an increase if the reflection mentions pain or injury. This is only a cautious stop signal, **not** a medical screening system.
- At most **one +1 target rep** is suggested, with user editing and approval. This numerical rule is a deliberately modest product heuristic; it is **not** asserted to be a clinically validated prescription.
- If no suitable pattern exists, show an honest insufficient-evidence message and encourage context gathering. An exercise from a sample fixture cannot be silently edited; users may create a reusable routine from that completed session instead.
- If a target was changed after the suggestion was created, the acceptance action refuses to overwrite it blindly.

The general design is informed by the **American College of Sports Medicine 2026 Position Stand** on resistance training progression; that research supports individualized progressive training, but does not validate this app's particular two-session/+1-rep heuristic. See [ACSM position stand](https://pubmed.ncbi.nlm.nih.gov/41843416/).

## Data integrity and limitations

- Review status (`deferred`, `dismissed`, `accepted`) is saved with the existing device-only training snapshot. Older local saves still load with an empty review-decision map.
- Approved routine target changes affect only the reusable routine. Previously scheduled workout snapshots, completed session logs and notes remain unchanged.
- A user can update an optional post-workout reflection without applying a programme change.
- No live Cloudflare AI, account sync, injury assessment, or independent exercise-technique verification is part of this milestone.

## Tests and owner review

- `npm run test:progression` covers insufficient history, two-session pattern, missing routine, hard difficulty, pain-language stop, incomplete sets, confirmation validation and snapshot immutability.
- `npm run test:storage` covers persistence and backward compatibility of review decisions.
- Validate on the owner's real browser/device: opening review after finishing, editing the proposed value, dismissing and reopening, deferring, and returning to the appropriate calendar date. Static export/type checks do not replace interaction QA.
