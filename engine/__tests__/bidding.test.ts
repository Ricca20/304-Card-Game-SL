import { describe, it, expect } from '@jest/globals';
import { isValidBid, getNextBidder, isBiddingComplete, getHighestBid, getLegalBidValues } from '../bidding';
import { PHASE_1_PRESET } from '../ruleConfig';
import { Player, Bid } from '../types';

const players: Player[] = [
  { id: 0, name: 'P0', team: 0 },
  { id: 1, name: 'P1', team: 1 },
  { id: 2, name: 'P2', team: 0 },
  { id: 3, name: 'P3', team: 1 },
];

describe('Bidding Logic', () => {
  it('forces the first bidder to bid at least minimum', () => {
    const bids: Bid[] = [];
    
    // First bidder cannot pass
    expect(isValidBid('pass', 1, bids, players, PHASE_1_PRESET)).toBe(false);
    
    // First bidder must bid exactly minBid (60)
    expect(isValidBid(50, 1, bids, players, PHASE_1_PRESET)).toBe(false);
    expect(isValidBid(60, 1, bids, players, PHASE_1_PRESET)).toBe(true);
    expect(isValidBid(70, 1, bids, players, PHASE_1_PRESET)).toBe(false); // Only minimum on first bid based on logic? Wait, logic says `=== minBid` for first bidder. Yes, this is correct.
  });

  it('allows others to pass', () => {
    const bids: Bid[] = [{ playerId: 1, value: 60 }];
    expect(isValidBid('pass', 2, bids, players, PHASE_1_PRESET)).toBe(true);
  });

  it('enforces +10 increment for opposing team', () => {
    const bids: Bid[] = [{ playerId: 1, value: 60 }];
    // Player 2 is team 0, Player 1 is team 1. Opposing team.
    expect(isValidBid(65, 2, bids, players, PHASE_1_PRESET)).toBe(false); // Not multiple of 10
    expect(isValidBid(70, 2, bids, players, PHASE_1_PRESET)).toBe(true); // +10 is valid
  });

  it('enforces +20 increment for same team', () => {
    const bids: Bid[] = [{ playerId: 1, value: 60 }];
    // Player 3 is team 1, same as Player 1.
    expect(isValidBid(70, 3, bids, players, PHASE_1_PRESET)).toBe(false); // +10 invalid for same team
    expect(isValidBid(80, 3, bids, players, PHASE_1_PRESET)).toBe(true); // +20 is valid
  });

  it('determines highest bid correctly', () => {
    const bids: Bid[] = [
      { playerId: 1, value: 60 },
      { playerId: 2, value: 'pass' },
      { playerId: 3, value: 80 }
    ];
    expect(getHighestBid(bids)).toEqual({ playerId: 3, value: 80 });
  });

  it('detects when bidding is complete', () => {
    let bids: Bid[] = [
      { playerId: 1, value: 60 },
      { playerId: 2, value: 'pass' },
      { playerId: 3, value: 'pass' },
    ];
    // Not 4 bids yet
    expect(isBiddingComplete(bids)).toBe(false);

    bids.push({ playerId: 0, value: 'pass' });
    // 4 bids, last 3 are passes. Complete.
    expect(isBiddingComplete(bids)).toBe(true);
  });
});
