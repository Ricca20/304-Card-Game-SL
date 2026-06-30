# Agent Kickoff Prompt — Sri Lankan 304 Card Game App

> Copy everything below this line into your AI coding agent (e.g. Claude Code) as your first message in this project.

---

I'm building a mobile card game app (Expo + React Native + TypeScript) for a Sri Lankan variant of "304," a regional trick-taking card game. This is a solo undergraduate student project with a ~3 month timeline.

Before you do anything else, **read both of these files in full**:

- `/docs/IMPLEMENTATION_PLAN.md` — the phased build order (Phase 0 through Phase 8), explicit scope, and explicit non-goals
- `/docs/GUIDANCE_REPORT.md` — tech stack rationale, the 304 rules knowledge base (note: several items are marked 🔴 NEEDS VERIFICATION and are genuinely unresolved, not omissions), the RuleConfig schema sketch, folder structure, and conventions for AI agents (Section 8 specifically — follow these)

These two files are the source of truth for this project's scope and architecture. Some important constraints from them, restated here because they're easy to violate by default:

1. **Do not invent answers to the 🔴 NEEDS VERIFICATION rules questions in GUIDANCE_REPORT.md Section 2.** These are genuinely unresolved (deck composition, exact card point values, trump reveal timing, renege penalty mechanics, bid range, scoring formula, etc.). If a task requires one of these specific values, stop and ask me rather than picking a plausible-sounding default. A confidently wrong rule is worse than a visible placeholder or a question back to me.
2. **Follow the phase order in IMPLEMENTATION_PLAN.md.** Specifically: do not write real Phase 1 engine logic (bidding/trump/scoring with actual numbers) until I've given you confirmed answers to the Section 2 questions. Do not start Phase 4 (generic RuleConfig refactor) before Phase 1–3 are validated. Do not build Phase 5 (rule builder UI) before Phase 4 is done.
3. **Engine code must be pure TypeScript with zero React/React Native imports** — see GUIDANCE_REPORT.md Section 6 for the folder structure and Section 8, point 3.
4. **Scope is explicitly single-player vs. AI bots only**, with a fully generic 304-family rule builder as the headline feature. No online multiplayer, no local pass-and-play, no Tier 3+ AI bots, no backend — see IMPLEMENTATION_PLAN.md's "Explicit Non-Goals" section. If anything I ask for later seems to drift into these, flag it rather than just doing it.

### What I want you to do in this first session

Given that the rules data isn't confirmed yet, work in this order:

1. **Confirm you've read both docs** and summarize back to me, briefly, your understanding of the current phase and the specific rules gaps that are still open — I want to verify you've actually absorbed the constraints, not just skimmed them.
2. **Scaffold the Expo project** per the folder structure in GUIDANCE_REPORT.md Section 6: initialize Expo with TypeScript + Expo Router, install the core dependencies listed in Section 1 (Zustand, react-native-svg, AsyncStorage), and set up the `/engine`, `/bots`, `/store`, `/components`, `/docs` folder skeleton.
3. **Move `IMPLEMENTATION_PLAN.md` and `GUIDANCE_REPORT.md` into `/docs`** if they aren't already there.
4. **Write the engine's structural TypeScript types ONLY** — `Card`, `Suit`, `Rank`, `Player`, `Hand`, `Trick`, `Bid`, `RoundState`, `GameState`, and a first-pass `RuleConfig` interface based on the Section 3 sketch in GUIDANCE_REPORT.md. These are structural/shape definitions, not rule logic — they shouldn't require the unresolved numeric values to write correctly. Flag clearly in code comments anywhere a type's shape is itself uncertain pending a rules answer (e.g., if we don't yet know whether trump reveal timing needs to be modeled as an event trigger vs. a simple enum, say so in a comment rather than guessing the final shape).
5. **Stop and give me a consolidated list of every open rules question** you need answered before you can write real Phase 1 logic (deck composition, point values, bid range, trump timing, renege rules, scoring formula, trick rank order, special rules) — pull these from GUIDANCE_REPORT.md Section 2.2 and present them as a clean checklist I can take to people who actually play this game.

Do not proceed past step 5 into real Phase 1 rule implementation until I come back with confirmed answers. That's the correct order per the plan — building real logic on guessed rules is the single biggest risk to this project's architecture, since Phase 4 later generalizes whatever Phase 1 establishes.

---

### A note on working style for the rest of this project (not just this session)

- When you finish a phase or sub-task, tell me clearly what's done, what's tested, and what's still open — don't silently move to the next phase.
- If you ever think a requested change conflicts with `IMPLEMENTATION_PLAN.md` or `GUIDANCE_REPORT.md`, say so explicitly before proceeding, even if I'm the one asking.
- If you update the `RuleConfig` schema, update `GUIDANCE_REPORT.md` Section 3 in the same change so the docs and code don't drift apart.
- When a 🔴 NEEDS VERIFICATION item gets resolved, update it in place in `GUIDANCE_REPORT.md` Section 2 and remove the flag.
