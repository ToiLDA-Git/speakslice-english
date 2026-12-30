# Replica Design System: SpeakSlice

Original visual identity inspired by modern studio podcast players and clean editorial transcript sheets — crisp, focused, zero clutter.

## Color Palette
- `--bg-canvas`: `#F4F6FA` (Studio mist canvas)
- `--surface-card`: `#FFFFFF` (Crisp white surface)
- `--surface-muted`: `#EBF0F7` (Soft slate inset control surface)
- `--ink-primary`: `#0F172A` (Deep slate ink)
- `--ink-secondary`: `#475569` (High-contrast slate copy)
- `--border-subtle`: `#DCE3EE` (Clean hairline divider)
- `--accent-cobalt`: `#2563EB` (Primary action, active playback, mastery)
- `--accent-cobalt-soft`: `#EFF6FF` (Active highlight wash)
- `--accent-mint`: `#059669` (Correct / matched spoken word)
- `--accent-coral`: `#E11D48` (Missed word / streak / error)
- `--accent-amber`: `#D97706` (XP, connected speech tips, saved phrases)

## Typography
- **UI & Headings:** `Be Vietnam Pro` (400, 500, 600, 700, 800) — sharp Vietnamese diacritics and clean geometric proportions for English headlines.
- **IPA Transcriptions:** `JetBrains Mono` (400, 500) — used exclusively for phonetic transcription blocks (`/ˈwɑː.nə/`) so learners distinguish sounds from spelling immediately.

## Layout
- Desktop: Fixed `248px` sidebar + fluid centered content (`max-w-5xl`) + compact top status bar (Streak, XP, Daily Goal, `US`/`UK`, `IPA`, `VI`/`EN`).
- Mobile (`< 768px`): Compact top header + scrollable content + bottom 5-tab navigation.
- Scene Player: Focused studio view with animated playback progress bars, clickable transcript lines, live shadowing diff pills, and persistent footer CTA.

## Design Principles
1. Every English line responds instantaneously to the global `IPA` and `Connected Speech` toggles.
2. Spend visual boldness on the active transcript line and spoken-word accuracy diff; keep surrounding chrome quiet and hairline-bordered.
3. No hearts/lives, no pop-up paywalls, no ads, no dark neon gimmicks.
4. Full keyboard focus rings, responsive down to 375px mobile, `>= 4.5:1` contrast everywhere.
