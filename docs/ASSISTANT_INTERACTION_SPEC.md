# FitFlow — universal assistant interaction (review increment)

Status: implemented as a working, owner-reviewable **offline guided-interaction prototype**, not a connected generative AI service.

## Role in the product

FitFlow treats assistance as a collaborative partner that responds to an explicit user action. It does not interrupt active sets, impose plans, invent progress or silently change a goal. The AI button is a quiet, persistent entry point on Home, Training, Nutrition and Progress. Active workout logging keeps the workout as the priority; the existing tabs and Resume path stay available. Nothing in the pre-existing training, diary, recipe or progress UI is redesigned by this increment.

## Interaction structure

- Opening AI presents a bottom sheet with a clear **Expand** control for a near full-screen conversation, **Close** and familiar mobile scrolling. Dismissal does not discard conversation history.
- **Training / Nutrition / Progress / General** are separate topic conversations whose saved histories share one opted-in fitness context. Opening from an existing tab sets the relevant topic by default, while the user can switch freely.
- The empty state offers a short set of context-relevant, usable prompts. Users may enter a free-form question up to 500 characters and send it explicitly. No unsolicited chat messages or interruptions are generated.
- A compact context disclosure shows the current primary goal (when set), completed workout count, last dated weight reading and logged food entry count. The assistant does not present illustrative example workouts as the user's accomplishments.
- Assistant replies display a contextual evidence/uncertainty label. **Why this answer?** expands the basis for the reply without forcing extensive text into the main conversation. The user can dismiss the explanation.
- When a response needs an action, it links back to existing app UI: **Open Training**, **Open food diary**, or **Review logged workout**. Actual routine change proposals, where supported by genuine log evidence, remain within the existing review screen with explicit user approval. The assistant cannot apply a change directly.

## Adaptive AI interaction / identity propagation

- Treat domain experience as distinct: **Training experience** and **Nutrition experience** can each be **Not set, New, Regular, or Experienced**. One field does not imply the other.
- Keep **Explanation depth** separate (**Simple, Balanced, Detailed**) and user-adjustable at any time. A highly experienced lifter can still request short, plain-language answers; a beginner can request detail.
- Beginners receive clearer foundational explanations and straightforward options. Experienced users can receive programming or meal-composition terminology in a measured way. No expertise level waives safety limits.
- **Use my saved fitness context** defaults on, can be disabled instantly, and affects replies. When off, saved profile details, weight, workout titles, logs and meal amounts cannot enter new guided response text or rationale. The app does not infer an expertise level from a person's ability or demographics. Previously stored messages remain visible until deleted or local storage is cleared; the toggle does not retroactively redact them.
- The local response receives only nonempty profile details and a single last logged body-weight reading, plus saved meal-level targets/dietary filter and honest partial food log totals. Training advice can refer to user-selected goals, availability and equipment. Nutrition conversations can consider age, height, latest weight, dietary restrictions, activity, preferences and budget when relevant—but do not infer individual calorie needs or medical suitability. Under-18 users are not given restriction targets.
- Adaptive presentation should increase understanding and independence; it should never disguise a weak recommendation or manipulate a user into following advice.

## Honest working boundaries

- The current message responder is **deterministic local guidance** for supported themes (workout planning, protein/meals, recorded progress, plateau investigation and safe handling of possible injury). Unsupported free-form questions receive an explicit limited-capability response, not invented AI text.
- This release **does not** contact Cloudflare AI or another model. The sheet labels itself as an offline guided preview. Actual generative reasoning, a server-side identity/context policy, tool schemas, evaluation and monitoring will be separate implementation and review stages.
- Saved conversations and preferences use device-local AsyncStorage `@fitflow/assistant/v1` and a versioned validated record; a corrupt record produces a visible warning and is not overwritten. Messages are limited to 150 recent records across topics. There is no account sync or encryption; users should not enter medical or other sensitive information that they would not wish saved in local browser/app storage.
- Health or injury language takes precedence over workout tips. Model uncertainty must be expressed, and the prototype is not a substitute for qualified fitness or medical professionals.
- The answer generator is read-only. **No routine, workout, nutrition preference, body-weight entry or diary record can be modified** by sending a message. An explicit action navigates to existing screens where reversible or significant changes are independently controlled.

## QA and acceptance criteria

1. AI entry points open the sheet without replacing or interrupting the active screen; Close and Expand both work on narrow mobile screens.
2. Topics maintain separate history after navigation and reload. Sending typed and starter questions yields visibly different content.
3. Training/Nutrition experience and explanation depth produce distinct controlled phrasing; disabling context removes personal log values from new responses.
4. Responses show reason and contextual uncertainty; unsupported and health-related questions do not masquerade as high-confidence AI coaching.
5. Actual records appear only when saved, and every action button navigates to the advertised existing screen. No chat action changes a routine silently.
6. Unreadable saves are not overwritten; no AI endpoint or secret is embedded in the client bundle.
7. Keyboard, small-phone sheet height, text scaling, accessibility targets and screen-reader navigation require owner physical-device review in addition to automated and browser checks.

## Later implementation — not part of this increment

Cloudflare AI Worker connection with authenticated user-scoped context, consent/audit rules, structured tool outputs, domain-specific uncertainty handling, prompt-injection defenses, professional-grounded advice, safe change previews and model evaluation across new/experienced fitness personas. The agreed assistant interaction design remains the product contract while backend inference is introduced gradually.
