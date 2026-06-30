import { describe, it, expect } from '@jest/globals';
import { getLegalMoves, resolveTrick, isValidPlay } from '../play';
import { PHASE_1_PRESET } from '../ruleConfig';
import { Card, Trick } from '../types';

describe('Play Logic', () => {
  const hand: Card[] = [
    { suit: 'Spades', rank: '9' },
    { suit: 'Hearts', rank: 'A' },
    { suit: 'Diamonds', rank: 'K' },
    { suit: 'Spades', rank: 'J' }, // Spades J is highest card in game
  ];

  it('allows any card if leading', () => {
    const trick: Trick = { leadPlayerId: 0, cards: [] };
    const legal = getLegalMoves(hand, trick, false, undefined, PHASE_1_PRESET);
    expect(legal.length).toBe(4);
  });

  it('forces following suit', () => {
    const trick: Trick = {
      leadPlayerId: 1,
      cards: [{ playerId: 1, card: { suit: 'Hearts', rank: '9' } }]
    };
    const legal = getLegalMoves(hand, trick, false, undefined, PHASE_1_PRESET);
    expect(legal.length).toBe(1);
    expect(legal[0]).toEqual({ suit: 'Hearts', rank: 'A' });
  });

  it('forces overtrump if possible when trump is revealed', () => {
    const trick: Trick = {
      leadPlayerId: 1,
      cards: [{ playerId: 1, card: { suit: 'Clubs', rank: 'A' } }, // Lead is Clubs
              { playerId: 2, card: { suit: 'Spades', rank: '9' } }] // P2 plays Spades 9 (Trump)
    };
    // Hand has Spades J (higher) and Spades 9 (same as played, wait hand has Spades 9 too, let's assume they are different cards in a real deck but for logic it's fine)
    // Actually our hand has Spades 9 and Spades J.
    const legal = getLegalMoves(hand, trick, true, 'Spades', PHASE_1_PRESET);
    
    // Cannot follow Clubs. Must overtrump Spades 9.
    // Spades J > Spades 9.
    expect(legal.length).toBe(1);
    expect(legal[0].rank).toBe('J'); // Must play J, cannot play 9 or other cards
  });

  it('resolves tricks correctly', () => {
    const trick: Trick = {
      leadPlayerId: 0,
      cards: [
        { playerId: 0, card: { suit: 'Hearts', rank: 'K' } },
        { playerId: 1, card: { suit: 'Hearts', rank: 'A' } },
        { playerId: 2, card: { suit: 'Hearts', rank: '9' } },
        { playerId: 3, card: { suit: 'Hearts', rank: '10' } },
      ]
    };
    // Highest Heart is 9
    expect(resolveTrick(trick, false, undefined, PHASE_1_PRESET)).toBe(2);

    // If Spades is trump, and P3 plays Spades K instead
    const trickWithTrump: Trick = {
      leadPlayerId: 0,
      cards: [
        { playerId: 0, card: { suit: 'Hearts', rank: 'K' } },
        { playerId: 1, card: { suit: 'Hearts', rank: 'A' } },
        { playerId: 2, card: { suit: 'Hearts', rank: '9' } },
        { playerId: 3, card: { suit: 'Spades', rank: 'K' } },
      ]
    };
    expect(resolveTrick(trickWithTrump, true, 'Spades', PHASE_1_PRESET)).toBe(3);
  });
});
