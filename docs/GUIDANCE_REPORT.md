# Guidance Report — Sri Lankan 304 Card Game App

This file is a reference document for both the human developer and any AI coding agent working on this project. It contains technical architecture decisions, domain knowledge about the 304 card game (including explicitly flagged gaps), and working conventions. Read this alongside `IMPLEMENTATION_PLAN.md`, which contains the phased build order — this file contains the *why* and the *what*, not the schedule.

---

## 1. Tech Stack & Why

| Layer | Choice | Why |
|---|---|---|
| Framework | Expo (React Native), TypeScript, Expo Router | Developer has prior Expo experience; minimizes new-tool learning curve while building a genuinely hard generic engine |
| State management | Zustand | Simple mental model (store = state + actions), appropriate for solo-dev scope; avoid Redux boilerplate |
| Animation | react-native-reanimated + react-native-gesture-handler | Native-thread animation for card flip/deal/drag; added in Phase 7, not needed for core engine work |
| Card graphics | react-native-svg, rendering public-domain SVG card assets | Scalable, small bundle size, easy to recolor/restyle |
| Persistence (v1) | AsyncStorage | Sufficient for local rule-set storage and settings; no backend needed for single-player scope |
| Build/deploy | EAS Build + EAS Submit | Cloud builds remove the need for local Xcode/Android Studio native toolchain management; EAS keeps build images current with Apple's SDK requirements automatically |
| Backend | **None in v1** | Single-player vs. bots only; do not introduce Supabase or any server until online multiplayer is an explicitly approved future phase |

**Explicitly rejected for v1:** Flutter, native Swift/Kotlin, Redux, any ML/TensorFlow-based bot approach, any backend service. Do not reintroduce these without an explicit scope-change conversation — see "Non-Goals" in IMPLEMENTATION_PLAN.md.

---

## 2. 304 Rules Knowledge Base — Phase 1 Preset (CONFIRMED by developer)

**Status: confirmed directly by the developer, based on their own community's variant of 304. This is the Phase 1 hardcoded preset's source of truth.** This variant is meaningfully different from the "standard"/most commonly documented version of 304 found in general references (e.g. pagat.com) — it uses a smaller deck, a different point scale, and a distinct bid-vs-threshold mechanic. AI agents should treat this section as authoritative for THIS preset and should not "correct" it against generic 304 references found elsewhere — regional variation is the entire premise of this app, and this is the developer's confirmed home variant.

This was still derived from a single developer's account, not a multi-player field-research session. Per the project's own principle (IMPLEMENTATION_PLAN.md Phase 3), play-test this with a few other people from the same community before treating it as bulletproof — but it is no longer a guess, and Phase 1 implementation can proceed against it.

### 2.1 Players & Teams
- 4 players, 2 fixed partnerships, partners seated opposite each other.

### 2.2 Deck Composition
- **6 ranks per suit**: J, 9, A, 10, K, Q — **24 cards total** (not the 32-card/7-through-Ace version found in general references). 8 and 7 are not used in this variant.
- 6 cards dealt per player across the full deal.

### 2.3 Card Point Values
| Rank | Points |
|---|---|
| J | 3 |
| 9 | 2 |
| A | 1 |
| 10 | 1 |
| K | 0 |
| Q | 0 |

**Total points in the deck: 28** (confirmed: (3+2+1+1) × 4 suits = 28). This is a smaller-scale point system than the commonly documented 304-point version — the game's name is historical/inherited, not a literal points target in this variant.

### 2.4 Trick Rank Order
- **J > 9 > A > 10 > K > Q**, in every suit (trump and non-trump alike) — same relative order as the point-value table, consistent with the broader 304/Jass family pattern where rank order matches point order.

### 2.5 Deal & Cut
- Team A's player shuffles the deck and hands the shuffled pack to the player on their **left** (a Team B player).
- That Team B player **cuts** the pack (splits it into two without looking at any cards) and returns it.
- The shuffler then deals, distributing **3 cards at a time**, proceeding to their **right** around the table.
- The shuffler deals themselves their 3 cards in the same normal rotation as everyone else — no special exception for the dealer's own cards.
- All 4 players receive exactly 3 cards each (12 cards dealt total) before any bidding occurs.

### 2.6 Bidding
- **First bidding option always goes to the player on the dealer's right** (a Team B player relative to that round's dealer).
- **The first bidder MUST bid** (cannot pass) — they are required to name an opening bid, minimum 60.
- After the first bid, **other players may either pass or raise** — passing is allowed for everyone except the first bidder.
- **Raise increments differ by team**:
  - A player raising **their own team's** previous bid must raise by **+20** (e.g., teammate bid 60 → next raise from same team must be 80, not 70).
  - A player raising the **opposing team's** bid needs only **+10** minimum (e.g., 60 → 70 is valid from the other team).
- **Bidding continues looping** — players can keep re-raising each other (subject to the above increment rules per team) until no one wants to raise further. It is not a single pass-around; it can cycle multiple times.
- Bidding closes once a full round passes with no further raises, and the **highest bid made stands** as that round's bid.
- **Bid range**: starts at 60, normal increments of 10 in general, but see the +20-same-team / +10-other-team rule above for the actual minimum jump per raise. Most rounds average around 80; 110–120 is rare.
- (Not yet separately reconfirmed: what happens if literally everyone declines to raise beyond the forced first bid of 60 — i.e., is 60 itself ever the final bid, or does the structure guarantee at least one raise? Treat as "60 can stand as final bid if no one raises" unless corrected.)

### 2.7 Dealer Rotation (round-to-round)
- **The dealer for the NEXT round is whoever was the first bidder in the PREVIOUS round** — not a simple fixed clockwise rotation independent of bidding.
- Since first-bidder is always the previous dealer's right-hand player, this produces a consistent rotation in practice (effectively clockwise around the table round to round), but the underlying rule is "first bidder becomes next dealer," not "deal passes clockwise" — these happen to produce the same result given the fixed first-bidder rule in 2.6, but the AI agent implementing this should model it as "new dealer = previous round's first bidder," not as an independent seat-rotation counter, since the two could diverge if any other rule here is later revised.

### 2.8 Trump Card Reservation & Remaining Deal
- Once bidding closes, the winning bidder **reserves one card face-down from their current 3-card hand** — this becomes the trump indicator (confirmed: same card/mechanic as the "closed trump, hidden until someone can't follow suit and asks" rule).
- After the trump card is reserved, the **remaining 3 cards per player** are dealt to complete each player's hand (bringing each player to 6 cards total, matching the 24-card/6-per-player deck confirmed in Section 2.2).
- Play begins after this second deal is complete.

### 2.9 Win/Fail Condition (the core scoring mechanic — confirmed, distinctive to this variant)
This is the most important confirmed rule and the heart of the scoring engine. The relationship between bid and the **opponent team's** points-needed-to-deny-the-bid is:

| Bid | Opponent team needs (to make bidder's team FAIL) |
|---|---|
| 60 | 14 |
| 70 | 13 |
| 80 | 12 |
| 90 | 11 |
| 100 | 10 |
| 110 | 9 |
| 120 | 8 |

**Formula**: `opponentThreshold = 20 - (bid / 10)`

**Win condition (framed from the opponent's side, which is how the developer confirmed it)**: if the opponent (non-bidding) team reaches their threshold in card-points won across the round's tricks, the bidding team **fails** the bid. If the opponent team does NOT reach their threshold, the bidding team **succeeds**.

Note: this is evaluated purely as "did the opponent reach their number" — there is no separate, independently-confirmed "bidder's own threshold" check. (28 minus the opponent's threshold incidentally equals what the bidder's team would need, but the confirmed rule is phrased and should be implemented from the opponent-reaches-threshold side, per the developer's own framing.)

### 2.10 Play Rules
- Players must follow the led suit if able.
- **Overtrump is mandatory**: if a trump has already been played to the current trick, and a player cannot follow the led suit but holds a HIGHER trump than what's been played, they are required to play that higher trump (not merely permitted to).

### 2.11 "Boodi" (Renege) Rule
- **Confirmed**: "boodi" is this variant's term for the standard renege penalty — if a player fails to follow suit, or fails to play a higher trump when required (per the mandatory-overtrump rule above), and they were able to do so, this is "boodi."
- **Penalty**: the round is treated as an automatic loss for the offending player's team.
- (Not yet separately reconfirmed: whether the round is scored as a full bank-point loss identical to a normal failed bid, or some distinct lesser/greater penalty — currently assumed identical to a normal round loss; flag if this needs distinguishing.)

### 2.12 Match-Level Scoring (the "bank" system)
- At the start of a full match, there is a shared **bank of 10 points**.
- Each round, the winning team (bidder's team if they succeed, opponent team if bidder fails) draws **1 point** from the bank.
- Once the bank is depleted (all 10 points drawn out), further round wins are taken directly from the *opposing team's* accumulated points instead of the bank.
- **Match ends when one team accumulates all 10 points total** (whether from the bank, the opponent, or a mix of both).

This is a single shared 10-point pool that gets fully distributed between the two teams by the end of the match — not two independent 10-point banks, and not a token-wagering system like the generic documented version. Model this as ONE pool of 10, decremented as it's drawn, with the losing team's points able to be taken once the pool hits zero.

### 2.13 Still Open (lower priority — does not block Phase 1 start, but resolve before Phase 3 validation)
A few small mechanics weren't separately reconfirmed in this round of questions and should be sanity-checked with the developer or playtesters before Phase 3:
- What happens if literally everyone declines to raise beyond the forced first bid of 60 — does 60 stand as final, or is a redeal/other mechanic triggered? Currently assumed: 60 can stand as final bid if no one raises.
- Whether "boodi" penalty is scored identically to a normal failed-bid round loss, or differently
- Whether any special declarations exist in this variant (the generic 304 family sometimes has "Caps"/"doubling"-style high-risk declarations) — not confirmed present or absent in this variant; treat as **absent** for Phase 1 unless/until confirmed otherwise

### 2.14 Why this matters architecturally
Every item above becomes a field in the `RuleConfig` schema (Section 3 below). This preset is now fully usable for Phase 1 hardcoded implementation. The Section 2.13 small gaps should be closed during Phase 3 real-player validation, not before — they're minor enough not to block starting Phase 1.

**Instruction to AI agents:** This section is now CONFIRMED, not a placeholder — implement Phase 1 logic directly against it. Do not substitute values from generic/other-source 304 references (32-card deck, 304-point totals, etc.) — those describe a different regional variant, not this one. Only the Section 2.13 items remain genuinely open; treat everything else here as locked. Pay particular attention to Section 2.7 (dealer rotation tied to previous first-bidder, not independent seat rotation) and Section 2.6 (asymmetric +20 same-team / +10 other-team raise rule) — these are easy to mis-implement as simpler/more conventional rules if not read carefully.

---

## 3. RuleConfig Schema (Updated to Match Confirmed Phase 1 Preset)

This reflects the confirmed rules in Section 2. Still expect refinement during Phase 4 generalization — this schema is shaped around the developer's confirmed home variant, and other regional variants (different deck size, different scoring shape entirely, e.g. token-wagering instead of a shared bank) will need to fit through the same interface, which may reveal further generalization needs.

```typescript
interface RuleConfig {
  id: string;
  name: string;            // e.g. "Home Variant", "My Custom Rules"
  description?: string;

  deck: {
    ranks: Rank[];          // confirmed Phase 1 preset: ['Q','K','10','A','9','J']
    pointValues: Record<Rank, number>;   // confirmed: J=3, 9=2, A=1, 10=1, K=0, Q=0
    trickRankOrder: Rank[]; // confirmed: J > 9 > A > 10 > K > Q, low to high: ['Q','K','10','A','9','J']
  };

  bidding: {
    initialDealSize: number;     // confirmed: 3 (cards dealt before bidding begins)
    minBid: number;               // confirmed: 60
    bidIncrement: number;         // confirmed: 10 (base increment unit)
    sameTeamRaiseIncrement: number;  // confirmed: 20 (must raise own team's bid by this much)
    otherTeamRaiseIncrement: number; // confirmed: 10 (minimum to raise opposing team's bid)
    startingBidder: 'dealerRight'; // confirmed
    firstBidderMustBid: boolean;   // confirmed: true (first bidder cannot pass)
    biddingCloseCondition: 'noFurtherRaises'; // confirmed: loops until nobody raises further, not single pass-around
    // NOT YET CONFIRMED (Section 2.13): outcome if literally no one ever raises beyond the forced 60 minimum
    allPassBehavior: 'bidStandsAtMinimum' | 'TBD'; // currently assumed: 60 stands as final bid
  };

  dealerRotation: {
    type: 'previousRoundFirstBidder'; // confirmed: NOT simple clockwise seat rotation — next dealer is whoever was first bidder last round
  };

  trumpReservation: {
    timing: 'afterBiddingCloses'; // confirmed: bidder reserves 1 card face-down from their 3-card hand once bidding ends
    remainingDealAfterReservation: number; // confirmed: 3 (cards dealt to each player after trump card is reserved, completing 6-card hands)
  };

  trump: {
    revealTiming: 'hiddenUntilAskedOnFollowSuitFailure'; // confirmed
    declaredBy: 'highestBidder';
  };

  play: {
    mustFollowSuit: boolean;        // confirmed: true
    mustOvertrumpIfPossible: boolean; // confirmed: true (mandatory overtrump)
  };

  renege: {
    enabled: boolean;          // confirmed: true ("boodi")
    penaltyType: 'roundForfeit'; // confirmed: automatic round loss for offending team
    // NOT YET CONFIRMED (Section 2.13): whether boodi penalty differs from a normal failed-bid loss
  };

  scoring: {
    // Confirmed formula, NOT a literal function (see note below on serialization):
    // opponentThreshold = 20 - (bid / 10)
    // Bidding team FAILS if opponent team's trick-points >= opponentThreshold
    opponentThresholdFormula: { type: 'twentyMinusBidOverTen' }; // declarative, not a function — see note below
    totalDeckPoints: number;   // confirmed: 28

    matchScoring: {
      type: 'sharedBankPool';  // confirmed: distinct from old genericGameScore placeholder
      bankSize: number;        // confirmed: 10
      pointsPerRoundWin: number; // confirmed: 1
      // once bank reaches 0, round wins are drawn from the opposing team's accumulated points instead
      matchEndCondition: 'oneTeamHoldsEntireBank'; // confirmed: match ends when one team holds all 10
    };
  };

  specialRules?: {
    // Extension point for variant-specific mechanics — none confirmed present in this preset (Section 2.11)
    [ruleName: string]: unknown;
  };
}
```

**Resolved design tension** (previously flagged as open in earlier drafts of this document): the original sketch used a literal `successCondition` function field, which can't be serialized to JSON/AsyncStorage. The confirmed Phase 1 preset's formula is simple enough to express declaratively instead — `opponentThresholdFormula: { type: 'twentyMinusBidOverTen' }` — so Phase 4's generic engine should interpret a small set of named formula types rather than storing raw functions. If future custom rule-sets need formulas this simple type system can't express, that's the trigger to design a more general declarative formula language — don't build that complexity preemptively before it's needed.

**Resolved design tension #2**: the original sketch's `targetGameScore: number` assumed a simple points-race match-end condition. The confirmed preset instead uses a shared depleting bank pool — `matchScoring.type: 'sharedBankPool'` replaces that assumption. Other regional variants might use yet other match-scoring shapes (e.g. the token-wagering model seen in general 304 references); `matchScoring` is deliberately typed as a tagged union root (`type: 'sharedBankPool' | ...`) so Phase 4 can add alternate match-scoring shapes without breaking this one.

---

## 4. Graphics & Assets

### Card faces (public domain, confirmed safe for commercial use)
| Source | License | Format |
|---|---|---|
| `notpeter/Vector-Playing-Cards` (GitHub) | Public domain / WTFPL | SVG + PNG |
| `saulspatz/SVGCards` (GitHub) | Public domain | SVG + PNG, jumbo-index |
| `htdebeer/SVG-cards` (GitHub) | LGPL (commercial use OK with attribution) | SVG |

Use card *faces* from one of these as-is (ranks/suits are universal, no need to redesign). Commission or design a **custom card back and app icon** reflecting Sri Lankan identity — this is the visually distinctive element users will associate with the app, and is cheap to get done by a freelance illustrator if desired.

### What NOT to use
Do not use any copyrighted character art, branded card-game IP, or assets without a clear public-domain/permissive license, even for placeholder/prototype purposes — placeholder assets have a way of surviving into shipped builds.

---

## 5. AI Bot Design Notes

### Tier definitions (for shared vocabulary across this project)
- **Tier 1**: selects uniformly at random among legal moves. Needs only `RuleConfig` + current state to determine legality. Fully generic by construction.
- **Tier 2**: rule-based heuristics (e.g., "if partner is winning the trick and I can't improve it, play my lowest card"). Generic ONLY if heuristics are expressed in terms of `RuleConfig` fields (point values, trick rank order) rather than hardcoded domain assumptions (e.g., "Jack is always high trump" is NOT generic — it assumes a specific `trickRankOrder`).
- **Tier 3**: weighted/scored move evaluation, typically requires domain-tuned heuristics calibrated to a specific rule-set's strategic shape. **Explicitly out of scope for v1** because it conflicts with the generic rule-builder goal — a Tier 3 bot tuned for standard 304 will misplay under user-invented rule variants. Revisit only if a future phase narrows back to fixed presets, or if a genuinely rule-set-agnostic evaluation approach is designed (non-trivial; treat as a research topic, not a quick add).
- **Tier 4**: minimax/Monte Carlo tree search over imperfect information. Not planned for this project at any phase under current scope.

### Practical guidance
When implementing Tier 2 heuristics, before writing each rule, ask: "does this heuristic reference a `RuleConfig` field, or does it assume something about standard 304 that might not hold for a custom rule-set?" If the latter, either generalize it or explicitly gate it to only apply when the relevant `RuleConfig` field matches the standard case.

---

## 6. Suggested Folder Structure

```
/app                    # Expo Router screens
  /game                 # in-game screens (bidding, play, summary)
  /rule-builder          # rule builder UI screens
  /settings
/engine                 # PURE TypeScript, zero React/RN imports
  types.ts              # Card, Player, RuleConfig, GameState, etc.
  deck.ts
  bidding.ts
  trump.ts
  play.ts
  scoring.ts
  validation.ts         # RuleConfig validation logic
  ruleConfig.ts          # RuleConfig type + default/preset configs
/bots
  tier1Random.ts
  tier2Heuristic.ts
/store                  # Zustand stores
/components             # shared UI components (Card, Hand, TrickArea, etc.)
/assets
  /cards                # SVG card face assets (public domain sources)
  /icons
/docs
  IMPLEMENTATION_PLAN.md
  GUIDANCE_REPORT.md
```

**Critical architectural rule:** nothing in `/engine` may import from React, React Native, or any UI library. This is what makes the engine unit-testable in isolation and keeps the generic rule logic honest — if engine code needs a UI concept to function, that's a sign domain logic and presentation logic have leaked together.

---

## 7. Store Submission Notes

- Apple Developer Program: $99/year. Google Play Console: $25 one-time.
- EAS Build handles SDK/Xcode version compliance automatically — no manual Xcode management needed for a standard Expo-managed workflow.
- **Explicitly state "no real-money wagering" in store listing copy.** "304" can be informally associated with gambling contexts; this app has no real-money betting, and the listing should say so plainly to avoid miscategorization during review.
- Privacy policy page required even though v1 has no backend/accounts — required for any data practices disclosure (even local-only storage), per current App Store Connect submission requirements.
- Use TestFlight (iOS) and Play internal testing track (Android) for the Phase 3 real-player validation step — don't skip straight to public submission.

---

## 8. Conventions for AI Coding Agents

1. **This file and IMPLEMENTATION_PLAN.md are the source of truth for scope.** If a request conflicts with either file, say so explicitly rather than silently complying or silently ignoring the request.
2. **Section 2's rules are confirmed for the Phase 1 preset — implement directly against them.** Only the small items listed in Section 2.11 ("Still Open") remain genuinely unresolved; everything else in Section 2 is locked and should not be second-guessed or "corrected" against generic 304 references found online, which describe different regional variants.
3. **Engine code stays pure.** No React/RN imports in `/engine`. If you find yourself wanting to import a UI concept into engine code, stop — that's a sign the task should be split differently.
4. **Every new engine rule needs a test.** Don't add scoring/bidding/trump logic without a corresponding unit test using a manually-verified expected outcome.
5. **RuleConfig changes are schema changes.** If Section 3's schema needs a new field, update this document in the same change, don't let the code and this doc drift apart.
6. **Respect the phase order in IMPLEMENTATION_PLAN.md.** Don't build Phase 5 (rule builder UI) before Phase 4 (generic engine) is actually done and tested — building UI against an engine that doesn't yet support genericity produces UI that has to be rebuilt.
7. **Update this document as gaps get resolved.** When a 🔴 NEEDS VERIFICATION item in Section 2 is confirmed, update it in place with the confirmed rule and remove the flag, so this stays a living reference rather than going stale.
