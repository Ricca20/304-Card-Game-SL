import { describe, it, expect } from '@jest/globals';
import { calculateTrickPoints, evaluateRound, updateMatchScore, isMatchOver } from '../scoring';
import { PHASE_1_PRESET } from '../ruleConfig';
import { Trick, GameState } from '../types';

describe('Scoring Logic', () => {
  it('calculates points in a trick correctly', () => {
    const trick: Trick = {
      leadPlayerId: 0,
      cards: [
        { playerId: 0, card: { suit: 'Hearts', rank: 'J' } }, // 3
        { playerId: 1, card: { suit: 'Hearts', rank: '9' } }, // 2
        { playerId: 2, card: { suit: 'Hearts', rank: 'K' } }, // 0
        { playerId: 3, card: { suit: 'Hearts', rank: 'A' } }, // 1
      ]
    };
    
    // 3 + 2 + 0 + 1 = 6
    expect(calculateTrickPoints(trick, PHASE_1_PRESET)).toBe(6);
  });

  it('evaluates success based on opponent threshold', () => {
    // bid 60 -> threshold 20 - 6 = 14
    expect(evaluateRound(60, 13, PHASE_1_PRESET).bidderSucceeded).toBe(true);
    expect(evaluateRound(60, 14, PHASE_1_PRESET).bidderSucceeded).toBe(false); // Fail if >= 14
    
    // bid 100 -> threshold 20 - 10 = 10
    expect(evaluateRound(100, 9, PHASE_1_PRESET).bidderSucceeded).toBe(true);
    expect(evaluateRound(100, 10, PHASE_1_PRESET).bidderSucceeded).toBe(false);
  });

  it('updates match score from bank', () => {
    const gameState: GameState = {
      roundsPlayed: 0,
      bank: 10,
      teamScores: { 0: 0, 1: 0 }
    };

    // Team 0 wins
    const s1 = updateMatchScore(gameState, 0, PHASE_1_PRESET);
    expect(s1.bank).toBe(9);
    expect(s1.teamScores[0]).toBe(1);
    expect(s1.teamScores[1]).toBe(0);
    expect(isMatchOver(s1, PHASE_1_PRESET)).toBe(false);
  });

  it('updates match score from opponent when bank is depleted', () => {
    const gameState: GameState = {
      roundsPlayed: 10,
      bank: 0,
      teamScores: { 0: 3, 1: 7 }
    };

    // Team 0 wins
    const s1 = updateMatchScore(gameState, 0, PHASE_1_PRESET);
    expect(s1.bank).toBe(0);
    expect(s1.teamScores[0]).toBe(4);
    expect(s1.teamScores[1]).toBe(6);
  });

  it('ends match when a team hits 10', () => {
    const gameState: GameState = {
      roundsPlayed: 20,
      bank: 0,
      teamScores: { 0: 10, 1: 0 }
    };
    expect(isMatchOver(gameState, PHASE_1_PRESET)).toBe(true);
  });
});
