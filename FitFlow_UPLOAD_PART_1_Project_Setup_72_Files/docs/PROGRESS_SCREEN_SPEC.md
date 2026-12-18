# FitFlow Progress — first mobile review

## Purpose

Give a clear, balanced understanding of strength, consistency and nutrition without adding misleading scores or distracting AI commentary. The user controls goals and date filters. Screens share the existing Slate & Atlantic design system.

## Navigation and layout

- Bottom tab **Progress** opens a single full-width view, initially **Strength**.
- Tap **Strength**, **Consistency**, or **Nutrition**, or swipe horizontally across the view. One deliberate swipe changes exactly one view, regardless of swipe distance, and vertical scrolling remains available. Explicit tabs support accessibility and desktop review. The page scrolls back to the top on a view change.
- Period presets: 4 weeks, 12 weeks, 6 months. **Custom** accepts two validated dates no more than a year apart and ending no later than today. Changing a period updates all measurements; no placeholder statistics.
- The Progress tab is accessible while a workout remains active, using the normal Resume banner to return.

## Strength and body-weight charts

- Within the existing Strength state, choose **Workouts**, **Exercises**, or **Body weight**. The top-level three-state Progress swipe and date filters stay unchanged.
- **Workouts**: select a saved completed workout/routine. Repeated planned occurrences group by their stable routine ID rather than just their title; otherwise completed workouts with the same title group together. A session only counts when it has valid finished sets. The line graph uses completed weighted-set volume (`weight × reps`, summed across the session), or completed-set count. Unweighted/bodyweight sets contribute to completed sets but not weighted volume. Changes in exercise selection, session length or set count influence this total; it is not an estimate of muscle gains or training quality.
- **Body weight**: manually enter a date and weight in kilograms, including previous dates. Valid values are 10–500 kg and dates cannot be invalid or in the future. A new reading on an existing date updates that date. Historical readings can be edited or removed with explicit confirmation. Date filters affect the chart, but not access to the saved log. The app does not prescribe an ideal weight or interpret normal fluctuations as failure.
- Reusable `ProgressLineChart` draws an honest, data-scaled line with a date axis, numerical bounds and selectable observations. It displays the most recent 28 readings if there are more, states that limit, and provides previous/next observation controls in addition to optional dot taps. No graph appears from a sample workout without genuine logs.

## Individual exercises

- Offer an exercise chooser populated from actually logged completed sets. Exercises with no completed sets cannot appear as measured progression.
- For weighted exercises, compare the highest completed logged weight in each session; for bodyweight logs, compare maximum completed reps. Do not mix weighted and bodyweight sessions into one series.
- Display most recent value, first vs last in the selected period (only if at least two records), and a dated list of genuine logged sessions.
- Draw the per-exercise line graph from the same verified highest-completed-weight or highest-completed-reps measurements as the list; tapping points or using previous/next controls exposes the date and value.
- A manual **weight goal** may be set, edited or removed for a weighted exercise. Validation permits a finite positive target up to 2,000 kg; no AI-generated default. Goals persist with the existing device-local snapshot and do not modify any workout.
- When evidence is absent or insufficient, communicate that plainly, not as a plateau or recommendation.

## Consistency

- Count completed workout records and distinct days with actual completion records. Display the number completed in the preceding equal-length date interval for context.
- When scheduled workouts exist in the period, show how many of those specific occurrences were actually completed. Other completed workouts still count to the overall total.
- Draw only actual weekly or monthly completed-session counts. Zero bars remain zero; chart heights/widths scale to the observed maximum.

## Nutrition

- **Now connected to the existing Food diary** through the same on-device Nutrition snapshot, read afresh whenever Progress gains focus. Progress never modifies logged entries or their historical values.
- The existing top-level three-state carousel and preset/custom range control remain unchanged. Nutrition displays only diary entries dated inside that range, grouping multiple meals by calendar day.
- Show the number of dates containing an entry, total number of food entries, most recent logged day's calories/protein/carbs/fat, and a selectable time-series for **Calories, Protein, Carbs and Fat** using the shared `ProgressLineChart`.
- The average is explicitly **per logged day**, not per calendar day or an estimate of complete intake. Missing dates are absent from the graph and mean, never counted as zero. The chart can show a single actual observation without inventing a trajectory.
- Provide the most recent six logged-day summaries and a **Review food diary** action that opens Nutrition directly on its diary section. Normal navigation to Nutrition still opens Recipes by default.
- Empty ranges, loading and unreadable storage get distinct states. Unreadable data must not be overwritten. No nutrition adherence score, AI insight, target comparison or fake goals are displayed. Recipe and food values remain approximate; daily entries might be incomplete.

## Limitations and review

- This milestone has local calculations and user-entered targets only. There is no deployed Cloudflare AI, personalized diagnosis, or professional exercise assessment.
- Body-weight logs are stored alongside training data in the existing backwards-compatible version-1 device snapshot. Existing guest data remain readable without body-weight entries; user data are not sent to an AI model.
- Check real mobile touch gestures, graph labels and tap targets, text wrapping on narrow screens, workout/exercise choosers, manual body-weight saving and deletion, custom date input, multi-session history, Nutrition logging → Progress focus refresh, empty states and preservation of an active workout. Unit tests and Expo static export do not verify all physical-device details.
