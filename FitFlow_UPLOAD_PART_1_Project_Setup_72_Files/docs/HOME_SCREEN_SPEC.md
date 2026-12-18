# Home screen specification — review milestone

## Purpose

Answer **“What am I doing in the gym today?”** in seconds, with no AI call required.

## Information hierarchy

1. Compact FitFlow identity and profile entry.
2. Date and Today heading.
3. Selected week day and visible session markers.
4. One dominant dark-slate workout feature: title, duration, exercise preview, expandable details, primary action.
5. Weekly completion count and three-segment ratio.
6. Next planned workout and calendar entry.
7. Universal AI affordance, subordinate to the session.
8. Four stable navigation positions.

## Scroll behaviour

Home is a **vertical, single-column scroll view**, not a fixed-height dashboard.
The featured workout is the first substantive task; weekly consistency and the
next planned session follow below it. Preserve comfortable padding inside the
workout panel and between sections, even if secondary content moves below the
initial viewport. A visible vertical scroll indicator reinforces discoverability.

The bottom navigation and assistant button remain fixed while the main content
scrolls behind them. Leave generous bottom padding so the last item can be read
and tapped without being obscured by fixed controls. The assistant is a
secondary affordance; it must not block the primary workout action or calendar
link. Avoid nested vertical scrolling regions.

## Behaviour in this milestone

| Element | Behaviour |
| --- | --- |
| Weekdays | Changes selected day and the featured session; no other screen needed |
| Exercise preview | Toggles two/all exercises in the same workout panel |
| Up next | Selects Thursday's plan |
| Main workout CTA | Shows honest prototype notice; pre-workout screen is not built yet |
| Vertical content | Scrolls through the workout, weekly summary and next session |
| Calendar / bottom tabs / profile | Show an explicit future-milestone notice |
| AI | Shows the future-milestone notice; no simulated chat or invented advice |
| `/?preview=no-plan` | Shows the guest's no-plan Home state |

The default illustrative week is Mon 23–Sun 29 Nov 2026. Monday is the single completed session; Tuesday and Thursday are planned. Thus “1 / 3 sessions completed” is consistent with the fixture.

## QA / acceptance criteria

- No clipped text or horizontal scrolling at mobile viewport widths 360, 390 and 430 px.
- Primary workout CTA appears before supporting progress content; the screen scrolls vertically on all sizes.
- Tab bar remains stable while content scrolls.
- Last content item can scroll clear of the navigation and AI assistant.
- Empty, planned, completed and rest-day states share one layout language.
- No photos, stock imagery, decorative gradients, futuristic AI theatre or generic motivational copy.
- Interactions are functional within the Home scope or explicitly labelled pending.
- Fonts, tokens and components are sourced from the centralised system.
- Review actual rendered screenshots before approving this milestone and adding further screens.
