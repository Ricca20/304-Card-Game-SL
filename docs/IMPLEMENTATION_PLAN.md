# Implementation Plan — Sri Lankan 304 Card Game App

**Project type:** Solo undergraduate student project
**Timeline:** ~3 months (one semester)
**Scope of v1:** Single-player vs. AI bots, with a fully generic, user-configurable rule builder for 304-family trick-taking variants
**Out of scope for v1:** Online multiplayer, local pass-and-play, Tier 3 AI bots (see GUIDANCE_REPORT.md for tier definitions)

> **Note to AI coding agents reading this file:** This plan reflects deliberate scope decisions made by the developer after weighing tradeoffs. Do not silently expand scope (e.g., don't add multiplayer "while you're at it") and do not silently simplify the rule builder into a fixed dropdown — that tradeoff was explicitly rejected. If a requested task seems to conflict with this plan, flag the conflict rather than resolving it unilaterally.

---

## 0. Guiding Principles (read this before writing any code)

1. **Engine before UI.** The rules engine must work correctly via automated tests *before* any screen is built around it. A pretty UI on a broken engine is worse than no UI.
2. **One known-good preset before the builder.** Build and validate ONE hardcoded rule-set (a standard 304 variant) end-to-end first. This gives you a playable game early and a "ground truth" to test the generic engine against later — if the generic engine can't reproduce this exact preset's behavior, the generic engine is wrong.
3. **Generic engine, not generic game.** The rule builder is scoped to *304-family trick-taking variants only* (per project decision). Do not generalize further into "any card game" — that is explicitly out of scope and would balloon the architecture.
4. **Tier 1/2 bots only.** Bots must work against ANY validly-configured rule-set, including ones the developer didn't anticipate. This is only tractable at Tier 1 (random legal move) / Tier 2 (heuristic). Do not attempt Tier 3 weighted-scoring bots in v1 — they require domain assumptions that conflict with a generic rule-set (see GUIDANCE_REPORT.md, Section 5).
5. **Validate against real players.** Rules knowledge is partial going in (see GUIDANCE_REPORT.md, Section 2 for known gaps). Plan explicit checkpoints to validate against people who actually play 304 in Sri Lanka — don't wait until the end to discover the engine encodes wrong rules.

---

## Phase 0 — Setup & Rules Research (Week 1)

**Goal:** Environment ready, and enough rules clarity to start designing data structures.

- [ ] Install/verify: Node.js, Expo CLI, EAS CLI, VS Code (or preferred editor)
- [ ] Initialize Expo project with TypeScript template, Expo Router
- [ ] Set up git repo, `.gitignore`, basic folder structure (see GUIDANCE_REPORT.md, Section 6)
- [ ] Install core deps: `zustand`, `react-native-svg`, `@react-native-async-storage/async-storage`
- [ ] **Rules research sprint**: interview/message at least 2–3 people who play 304 regularly (ideally from different regions, since regional variation is the whole premise). Specifically resolve the open questions flagged in GUIDANCE_REPORT.md Section 2.
- [ ] Write down the ONE preset rule-set you'll build first (your own most-familiar variant), in plain language, fully unambiguous (no "usually" or "it depends")

**Exit criteria:** You can describe your chosen preset rule-set's bidding, trump, play, and scoring rules to someone else without saying "I think" once.

---

## Phase 1 — Core Rules Engine, Hardcoded Preset (Weeks 2–4)

**Goal:** A fully working, headless (no UI) game engine for ONE rule-set, provably correct via tests.

- [ ] Define core TypeScript types: `Card`, `Suit`, `Rank`, `Player`, `Hand`, `Trick`, `Bid`, `RoundState`, `GameState`
- [ ] Implement deck creation & shuffle
- [ ] Implement dealing logic
- [ ] Implement bidding phase logic (turn order, valid bid ranges, pass handling)
- [ ] Implement trump selection/reveal logic
- [ ] Implement "follow suit" / valid move legality logic
- [ ] Implement trick resolution (who wins a trick)
- [ ] Implement round scoring
- [ ] Implement game-end conditions
- [ ] Implement renege/"boodi" detection and penalty (pending rules research confirmation)
- [ ] Write unit tests for EVERY rule above using known hand/trick scenarios with manually-verified expected outcomes
- [ ] Build a simple CLI or console-log test harness that plays a full game using Tier 1 (random legal move) bots for all 4 seats, with no UI, to confirm the full game loop runs start-to-finish without crashing or stalling

**Exit criteria:** A full 4-player game can be simulated programmatically, with correct scoring, and zero unhandled edge cases across at least 20 simulated full games.

---

## Phase 2 — Minimal Playable UI (Weeks 5–6)

**Goal:** A human can actually play a full round against 3 Tier 1 bots, using the hardcoded preset rule-set, on a real device/simulator.

- [ ] Set up Zustand store wrapping the engine's game state
- [ ] Build screens: Home → New Game → Bidding screen → Play screen → Round Summary → Game Over
- [ ] Render hand as a simple row of cards (plain SVG card faces from a free public-domain asset pack — see GUIDANCE_REPORT.md Section 4)
- [ ] Implement tap-to-select-and-play card interaction (no animations yet — function first)
- [ ] Implement bidding UI (numeric input or stepper, pass button)
- [ ] Display trump suit, current trick, scores clearly
- [ ] Persist nothing yet beyond current game state (no save/resume needed for this phase)

**Exit criteria:** You personally play 5+ full games against bots on a real device without the app crashing, and the scores match what you'd calculate by hand.

---

## Phase 3 — Validate Engine Correctness With Real Players (Week 7)

**Goal:** Confirm BEFORE building the generic rule system that your one hardcoded preset is actually, factually correct 304 play — not just internally consistent.

- [ ] Have 2–3 real 304 players play the app (in person if possible) and explicitly ask them to flag anything that "feels wrong" about bidding, trump, scoring, or renege handling
- [ ] Log every discrepancy as a rules question, resolve each one, and update the engine
- [ ] **Do not proceed to Phase 4 until this is done** — building a generic system on top of an unvalidated preset means every bug gets multiplied across every future rule combination

**Exit criteria:** Real players confirm the preset plays correctly, with no remaining "that's not how we play it" feedback.

---

## Phase 4 — Generalize the Engine (Weeks 8–10)

**Goal:** Refactor the validated hardcoded engine into a generic, configuration-driven engine for the 304 family, WITHOUT changing its behavior for the original preset.

This is the architecturally hardest phase. Sequence matters:

- [ ] Identify every hardcoded rule decision point in the Phase 1 engine (bid range, trump reveal timing, scoring formula, special card behavior, renege penalty, etc.) and list them explicitly
- [ ] Design a `RuleConfig` data structure (TypeScript interface) that can express each of those decision points as configurable data — see GUIDANCE_REPORT.md Section 3 for a starting schema
- [ ] Refactor engine functions to read from `RuleConfig` instead of hardcoded constants, ONE decision point at a time
- [ ] After EACH refactor step, re-run the full Phase 1 test suite against the original preset (now expressed as a `RuleConfig` object) to confirm behavior hasn't changed
- [ ] Add validation logic that rejects nonsensical `RuleConfig` combinations (e.g., a bid range where minimum > maximum, a scoring formula that divides by zero) — fail loudly and early, not mid-game
- [ ] Write tests for at least 2–3 deliberately different `RuleConfig` variations (can be invented/hypothetical at this stage) to confirm the engine genuinely behaves differently per config, not just accepts the config and ignores it

**Exit criteria:** The same engine, given different `RuleConfig` objects, produces correctly different game behavior, and the original preset still passes all Phase 1 tests unchanged.

---

## Phase 5 — Rule Builder UI (Weeks 11–13)

**Goal:** A real in-app visual editor (forms, dropdowns, conditional fields) for constructing a `RuleConfig`, not a raw JSON editor.

- [ ] Design the editor's information architecture: likely a multi-step or sectioned form (Bidding rules → Trump rules → Play rules → Scoring rules → Special rules)
- [ ] Build each section as its own component, writing into a draft `RuleConfig` object in Zustand state
- [ ] Add inline validation feedback (reuse the validation logic from Phase 4 — do not duplicate it)
- [ ] Add a "preview/test this rule-set" flow: let the user immediately start a game with the config they just built, to confirm it behaves as expected
- [ ] Add save/load for named custom rule-sets (AsyncStorage is sufficient for v1 — no backend needed)
- [ ] Ship 2–3 additional preset `RuleConfig`s (in addition to your Phase 1 preset) representing other known regional variants, as starting points users can clone/modify rather than building from scratch

**Exit criteria:** A non-technical user can create a new custom rule-set entirely through the UI, save it, and play a game using it, without ever seeing raw JSON.

---

## Phase 6 — Bots Against Arbitrary Rule-Sets (concurrent with Phase 5, Weeks 11–13)

**Goal:** Confirm Tier 1/2 bots remain functional and non-broken across arbitrary valid `RuleConfig`s.

- [ ] Confirm Tier 1 (random legal move) bots work against ANY valid `RuleConfig` — this should already be true if Phase 4 was done correctly, since Tier 1 only needs "what are my legal moves," not domain heuristics
- [ ] Build Tier 2 heuristic bot logic using ONLY information available from the `RuleConfig` + current game state (e.g., "play lowest card that still wins the trick" generalizes; "always trump with the Jack if available" does not, since "Jack is high trump" may not hold in every config)
- [ ] Explicitly test Tier 2 bots against at least 3 different `RuleConfig`s and confirm they don't crash or make illegal moves, even if play quality varies
- [ ] Document, in GUIDANCE_REPORT.md, which Tier 2 heuristics are 304-standard-only assumptions vs. genuinely rule-set-agnostic — this matters for future Tier 3 work

**Exit criteria:** Bots complete full games without crashing or making illegal moves under every rule-set the builder can produce, including unusual/edge-case configs.

---

## Phase 7 — Polish, Graphics, Animation (Week 13, ongoing alongside other phases as time allows)

- [ ] Swap plain SVG cards for refined visuals (custom card back, app icon — see GUIDANCE_REPORT.md Section 4)
- [ ] Add `react-native-reanimated` + `gesture-handler` for deal/flip/play animations
- [ ] Polish bidding/scoring screens visually
- [ ] App icon, splash screen, store screenshots

**Exit criteria:** App feels presentable enough for TestFlight/Play internal testing distribution.

---

## Phase 8 — Store Preparation (final 1–2 weeks, can overlap polish)

- [ ] Apple Developer Program enrollment (budget 24–48 hrs for approval)
- [ ] Google Play Console account setup
- [ ] Privacy policy page (simple static page is sufficient — required even for offline apps with any persisted data)
- [ ] Store listing copy explicitly stating "no real-money wagering" (see GUIDANCE_REPORT.md Section 7)
- [ ] `eas build` for both platforms, internal testing distribution
- [ ] TestFlight + Play internal track distribution to a few real testers
- [ ] Submit for review on both stores

**Exit criteria:** App is live, or in final review, on both stores.

---

## Explicit Non-Goals for v1 (do not implement unless plan is revised)

- Online/networked multiplayer
- Local pass-and-play multiplayer
- Tier 3 (weighted scoring) or Tier 4 (minimax/Monte Carlo) bots
- Generic support for card games outside the 304 family
- User accounts, cloud sync, or any backend service
- Monetization, ads, or in-app purchases

If a future session or AI agent is asked to add any of the above, treat it as a scope change requiring explicit confirmation from the developer, not an assumed next step.
