import { describe, it, expect } from '@jest/globals';
import { reserveTrump, revealTrump, shouldRevealTrump } from '../trump';
import { Card, RoundState } from '../types';

describe('Trump Logic', () => {
  it('reserves a trump card and removes it from hand', () => {
    const hand: Card[] = [
      { suit: 'Hearts', rank: 'J' },
      { suit: 'Spades', rank: '9' },
      { suit: 'Diamonds', rank: 'A' },
    ];
    
    const { newHand, reservedCard } = reserveTrump(hand, 1);
    
    expect(reservedCard).toEqual({ suit: 'Spades', rank: '9' });
    expect(newHand.length).toBe(2);
    expect(newHand).toEqual([
      { suit: 'Hearts', rank: 'J' },
      { suit: 'Diamonds', rank: 'A' },
    ]);
  });

  it('reveals trump and returns card to highest bidder', () => {
    const state: RoundState = {
      dealerId: 0,
      firstBidderId: 1,
      phase: 'play',
      players: [
        { id: 0, name: 'P0', team: 0 },
        { id: 1, name: 'P1', team: 1 },
      ],
      hands: {
        1: [{ suit: 'Hearts', rank: 'J' }]
      },
      bids: [],
      highestBid: { playerId: 1, value: 60 },
      trumpCard: { suit: 'Spades', rank: '9' },
      isTrumpRevealed: false,
      tricks: [],
      pointsWon: { 0: 0, 1: 0 }
    };

    const newState = revealTrump(state);
    
    expect(newState.isTrumpRevealed).toBe(true);
    expect(newState.trumpSuit).toBe('Spades');
    expect(newState.hands[1].length).toBe(2); // Got card back
    expect(newState.hands[1]).toContainEqual({ suit: 'Spades', rank: '9' });
  });

  it('detects when trump should be revealed', () => {
    const leadCard: Card = { suit: 'Hearts', rank: 'J' };
    const attemptedCardMatch: Card = { suit: 'Hearts', rank: '9' };
    const attemptedCardMismatch: Card = { suit: 'Spades', rank: 'A' };

    // Trump already revealed
    expect(shouldRevealTrump(attemptedCardMismatch, leadCard, true)).toBe(false);

    // Follows suit
    expect(shouldRevealTrump(attemptedCardMatch, leadCard, false)).toBe(false);

    // Fails to follow suit while trump is hidden
    expect(shouldRevealTrump(attemptedCardMismatch, leadCard, false)).toBe(true);
  });
});
