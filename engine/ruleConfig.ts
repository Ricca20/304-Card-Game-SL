// engine/ruleConfig.ts
import { Rank } from './types';

export interface RuleConfig {
  id: string;
  name: string;
  description?: string;

  deck: {
    ranks: Rank[];
    pointValues: Record<Rank, number>;
    trickRankOrder: Rank[];
  };

  bidding: {
    initialDealSize: number;
    minBid: number;
    bidIncrement: number;
    sameTeamRaiseIncrement: number;
    otherTeamRaiseIncrement: number;
    startingBidder: 'dealerRight';
    firstBidderMustBid: boolean;
    biddingCloseCondition: 'noFurtherRaises';
    allPassBehavior: 'bidStandsAtMinimum';
  };

  dealerRotation: {
    type: 'previousRoundFirstBidder';
  };

  trumpReservation: {
    timing: 'afterBiddingCloses';
    remainingDealAfterReservation: number;
  };

  trump: {
    revealTiming: 'hiddenUntilAskedOnFollowSuitFailure';
    declaredBy: 'highestBidder';
  };

  play: {
    mustFollowSuit: boolean;
    mustOvertrumpIfPossible: boolean;
  };

  renege: {
    enabled: boolean;
    penaltyType: 'roundForfeit';
  };

  scoring: {
    opponentThresholdFormula: { type: 'twentyMinusBidOverTen' };
    totalDeckPoints: number;

    matchScoring: {
      type: 'sharedBankPool';
      bankSize: number;
      pointsPerRoundWin: number;
      matchEndCondition: 'oneTeamHoldsEntireBank';
    };
  };

  specialRules?: {
    [ruleName: string]: unknown;
  };
}

export const PHASE_1_PRESET: RuleConfig = {
  id: 'phase1_preset',
  name: 'Phase 1 Confirmed Preset',
  description: 'The explicitly confirmed Sri Lankan 304 variant',
  deck: {
    ranks: ['Q', 'K', '10', 'A', '9', 'J'],
    pointValues: {
      'J': 3,
      '9': 2,
      'A': 1,
      '10': 1,
      'K': 0,
      'Q': 0,
    },
    trickRankOrder: ['Q', 'K', '10', 'A', '9', 'J'], // Lowest to highest
  },
  bidding: {
    initialDealSize: 3,
    minBid: 60,
    bidIncrement: 10,
    sameTeamRaiseIncrement: 20,
    otherTeamRaiseIncrement: 10,
    startingBidder: 'dealerRight',
    firstBidderMustBid: true,
    biddingCloseCondition: 'noFurtherRaises',
    allPassBehavior: 'bidStandsAtMinimum',
  },
  dealerRotation: {
    type: 'previousRoundFirstBidder',
  },
  trumpReservation: {
    timing: 'afterBiddingCloses',
    remainingDealAfterReservation: 3,
  },
  trump: {
    revealTiming: 'hiddenUntilAskedOnFollowSuitFailure',
    declaredBy: 'highestBidder',
  },
  play: {
    mustFollowSuit: true,
    mustOvertrumpIfPossible: true,
  },
  renege: {
    enabled: true,
    penaltyType: 'roundForfeit',
  },
  scoring: {
    opponentThresholdFormula: { type: 'twentyMinusBidOverTen' },
    totalDeckPoints: 28,
    matchScoring: {
      type: 'sharedBankPool',
      bankSize: 10,
      pointsPerRoundWin: 1,
      matchEndCondition: 'oneTeamHoldsEntireBank',
    },
  },
};
