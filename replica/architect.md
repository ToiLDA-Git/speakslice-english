# Replica Architect & Entrepreneur: SpeakSlice

## Tech Stack
- **Frontend:** React 19 + TypeScript + Vite 6 + Tailwind CSS v4
- **Icons:** `lucide-react`
- **Audio & Shadowing:** Browser Web Speech API (`speechSynthesis` for `en-US` / `en-GB` with `0.75×`, `1.0×`, `1.15×` playback + `SpeechRecognition` for live word-level pronunciation diff with graceful manual fallback)
- **Persistence:** Typed `localStorage` store (zero blocking loads, instant offline-first UX)
- **Hosting:** Cloudflare Workers Static Assets (`wrangler.jsonc` / `cf` compatible static SPA configuration)

## Fixing Real Cake App Pain Points
| # | User Complaint (App Store / Reddit) | SpeakSlice Solution |
|---|---|---|
| 1 | Lacks deep grammar explanation (phrase-only) | Every scene includes a structured **Grammar Bite** with mistake contrast (`Wrong vs Natural`). |
| 2 | Paywall / hearts / ads limit daily practice | 100% free, unlimited replays, unlimited saved phrases, zero ads or hearts. |
| 3 | Relies on romanization/crutches without real phonetics | Toggleable **IPA** (`/ˈkɔː.fi/`) + **Connected Speech** notes (`want to` → `wanna`, linking, flapping). |
| 4 | Generic pronunciation score without detail | **Word-by-word Shadowing Diff** highlighting matched words in mint and missed words in coral. |
| 5 | Repetitive single-mode review | **3 SRS Recall Modes** (`See Text`, `Listen Only`, `Translate from Meaning`) + Mistake Bank + Free Roleplay Coach. |
| 6 | Limited Vietnamese nuance | Full bilingual **`VI` / `EN`** UI and natural Vietnamese meaning/nuance notes. |
