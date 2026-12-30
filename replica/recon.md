# Replica Recon: Cake (English Learning) → SpeakSlice (Web Platform)

Target app: **Cake - Learn English & Korean** (~4.9 / 5 stars on Apple App Store) — clean-room functional analysis based on public App Store listings, product descriptions, and public user reviews (App Store & Reddit). No source code, copyrighted video/audio, assets, or trademarks copied.

## 1. Screen Inventory

| # | Screen / Route | Original App Equivalent | Core Purpose |
|---|---|---|---|
| 1 | `/home` (Feed / Today) | Home Daily Expressions | Today's featured bite-sized real-world scene, quick drill CTA, category filter pills, streak & daily XP goal |
| 2 | `/path` (Classes) | Structured Classes / Path | Level-organized learning tracks (`A1–A2 Survival`, `B1 Everyday Fluency`, `B2 Work & Tech`, `Idioms & Slang`) with progress bars |
| 3 | `/scene/:sceneId` (Player) | Short Clip Player & Speak Studio | 5-step interactive flow: Watch/Listen Script (synced line highlight, `0.75×`/`1.0×`/`1.15×`, US/UK) → Key Phrases & IPA → Grammar Bite → Shadowing Mic (word-level diff) → Quiz Drills |
| 4 | `/speak` (AI Coach) | Speaking / AI Conversation | Free roleplay conversation coach across real-life scenarios with instant phrasing upgrades & grammar explanations |
| 5 | `/review` (Review & Bank) | Saved Expressions & Quizzes | SM-2 Spaced Repetition flashcards (3 recall modes: Text / Audio-only / Meaning), Saved Phrases, auto Mistake Bank |
| 6 | `/profile` (Progress & Settings) | Profile | Streak/XP analytics, daily goal editor, `US`/`UK` accent toggle, `IPA` & Connected Speech toggle, `VI`/`EN` UI toggle, reset data |

## 2. Core User Loop

```
Pick Today's Scene (or Track Lesson)
  → Listen to Real-Life Dialogue (line-by-line audio, 0.75×/1.0×/1.15×, tap word/phrase to save)
  → Study Key Phrases + IPA + Connected Speech (e.g. "want to" → "wanna")
  → Read Structured Grammar Bite (pattern + contrast + examples)
  → Shadowing Speaking Practice (SpeechRecognition → word-by-word diff + manual fallback)
  → Interactive Drills (Fill-in-the-blank, Natural Choice MCQ, Word Order Builder)
  → Summary (+XP, Streak, Auto-queue SRS, Save Mistakes)
  → Daily SM-2 Review + Free AI Roleplay Coach
```

## 3. Data Model

- `Scene`: id, level (`A1` | `A2` | `B1` | `B2`), category, titleVi, titleEn, durationSec, accent, contextVi, contextEn, lines[], phrases[], grammar[], drills[], xpReward
- `DialogueLine`: id, speaker, role, text, ipa, connectedSpeechNoteVi, connectedSpeechNoteEn, vi, en
- `PhraseItem`: id, text, ipa, meaningVi, meaningEn, nuanceVi, nuanceEn, example, exampleVi, category
- `GrammarBite`: id, pattern, titleVi, titleEn, explanationVi, explanationEn, mistakeContrast, examples[]
- `DrillItem`: id, type (`mcq` | `word_order` | `fill_blank`), promptVi, promptEn, options[], answer, explanationVi, explanationEn
- `UserState`: xp, streak, lastStudyDate, dailyGoalXp, todayXp, completedScenes[], savedPhraseIds[], srsCards, mistakes[], settings (`accent: 'en-US' | 'en-GB'`, `showIpa: boolean`, `showConnectedSpeech: boolean`, `uiLang: 'vi' | 'en'`, `speechRate: number`)
