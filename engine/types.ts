// engine/types.ts

// The 4 standard suits
export type Suit = 'Hearts' | 'Diamonds' | 'Clubs' | 'Spades';

// The confirmed Phase 1 ranks: J, 9, A, 10, K, Q
export type Rank = 'J' | '9' | 'A' | '10' | 'K' | 'Q';

export interface Card {
  suit: Suit;
  rank: Rank;
}

export interface Player {
  id: number; // 0, 1, 2, 3
  name: string;
  team: 0 | 1; // Partnerships: players 0 & 2 vs 1 & 3
}

export type Hand = Card[];

export interface Trick {
  leadPlayerId: number;
  cards: { playerId: number; card: Card }[]; // Ordered by play sequence
  winnerId?: number; // Present once the trick is fully resolved
}

export interface Bid {
  playerId: number;
  value: number | 'pass';
}

export type TrumpRevealTiming = 'hiddenUntilAskedOnFollowSuitFailure';

export interface RoundState {
  dealerId: number;
  firstBidderId: number; // Important for next round's dealer rotation
  phase: 'deal1' | 'bidding' | 'trump_reservation' | 'deal2' | 'play' | 'complete';
  players: Player[];
  hands: Record<number, Hand>; // Map of playerId to their current hand
  bids: Bid[];
  highestBid?: Bid;
  
  // Trump state
  trumpCard?: Card; // The reserved card
  trumpSuit?: Suit; // Known to engine, but only revealed to players based on isTrumpRevealed
  isTrumpRevealed: boolean;
  
  // Play state
  tricks: Trick[];
  currentTrick?: Trick;
  
  // Points accumulated in THIS round
  pointsWon: Record<0 | 1, number>; 
}

export interface GameState {
  roundsPlayed: number;
  teamScores: Record<0 | 1, number>; // Accumulated points for each team
  bank: number; // Shared pool of 10 points
  currentRound?: RoundState;
}
