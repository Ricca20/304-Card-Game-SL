import { Card, RoundState, Trick } from '../engine/types';
import { RuleConfig } from '../engine/ruleConfig';
import { getLegalMoves } from '../engine/play';
import { getLegalBidValues } from '../engine/bidding';

/**
 * Returns a random legal card to play.
 */
export function getRandomPlay(
  hand: Card[],
  trick: Trick,
  isTrumpRevealed: boolean,
  trumpSuit: 'Hearts' | 'Spades' | 'Clubs' | 'Diamonds' | undefined,
  config: RuleConfig
): Card {
  const legalMoves = getLegalMoves(hand, trick, isTrumpRevealed, trumpSuit, config);
  
  if (legalMoves.length === 0) {
    throw new Error('No legal moves found for bot');
  }

  const randomIndex = Math.floor(Math.random() * legalMoves.length);
  return legalMoves[randomIndex];
}

/**
 * Returns a random legal bid or 'pass'.
 */
export function getRandomBid(
  playerId: number,
  state: RoundState,
  config: RuleConfig
): number | 'pass' {
  const legalBids = getLegalBidValues(playerId, state.bids, state.players, config);
  
  if (legalBids.length === 0) {
    throw new Error('No legal bids found for bot');
  }

  // To prevent bots from bidding infinitely high, cap random bids.
  // We'll heavily favor passing if it's an option.
  if (legalBids.includes('pass') && Math.random() < 0.8) {
    return 'pass';
  }

  // Filter out crazy high bids for realism in test harness
  const reasonableBids = legalBids.filter(b => b === 'pass' || (typeof b === 'number' && b <= 100));
  
  const choices = reasonableBids.length > 0 ? reasonableBids : legalBids;
  const randomIndex = Math.floor(Math.random() * choices.length);
  
  return choices[randomIndex];
}

/**
 * Returns a random card from hand to reserve as trump.
 */
export function getRandomTrumpReservation(hand: Card[]): number {
  if (hand.length === 0) {
    throw new Error('Hand is empty, cannot reserve trump.');
  }
  return Math.floor(Math.random() * hand.length);
}
