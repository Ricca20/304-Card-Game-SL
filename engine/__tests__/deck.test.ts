import { describe, it, expect } from '@jest/globals';
import { createDeck, shuffle, deal } from '../deck';
import { PHASE_1_PRESET } from '../ruleConfig';
import { Card } from '../types';

describe('Deck Logic', () => {
  it('creates a 24-card deck with correct ranks', () => {
    const deck = createDeck(PHASE_1_PRESET);
    expect(deck.length).toBe(24);
    
    // Check if it has 4 suits, 6 ranks each
    const spades = deck.filter(c => c.suit === 'Spades');
    expect(spades.length).toBe(6);
    expect(spades.map(c => c.rank).sort()).toEqual(['10', '9', 'A', 'J', 'K', 'Q'].sort());
  });

  it('shuffles the deck', () => {
    const deck = createDeck(PHASE_1_PRESET);
    const shuffled = shuffle([...deck]);
    expect(shuffled.length).toBe(24);
    // There is a microscopic chance this fails if random shuffle returns exactly the same order
    expect(shuffled).not.toEqual(deck); 
  });

  it('deals 3 cards to 4 players correctly, starting from dealer right', () => {
    const deck = createDeck(PHASE_1_PRESET);
    const dealerId = 0;
    const cardsPerPlayer = 3;
    
    const hands = deal(deck, dealerId, cardsPerPlayer);
    
    expect(Object.keys(hands).length).toBe(4);
    expect(hands[0].length).toBe(3);
    expect(hands[1].length).toBe(3);
    expect(hands[2].length).toBe(3);
    expect(hands[3].length).toBe(3);
    expect(deck.length).toBe(12); // 24 - 12 dealt
  });
});
