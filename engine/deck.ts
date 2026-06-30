import { Card, Suit } from './types';
import { RuleConfig } from './ruleConfig';

const SUITS: Suit[] = ['Spades', 'Hearts', 'Clubs', 'Diamonds'];

/**
 * Creates a new deck based on the provided RuleConfig.
 */
export function createDeck(config: RuleConfig): Card[] {
  const deck: Card[] = [];
  for (const suit of SUITS) {
    for (const rank of config.deck.ranks) {
      deck.push({ suit, rank });
    }
  }
  return deck;
}

/**
 * Shuffles the deck in place using the Fisher-Yates algorithm.
 */
export function shuffle(deck: Card[]): Card[] {
  const shuffled = [...deck];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

/**
 * Deals a specific number of cards to 4 players.
 * Deal proceeds to the "right" (playerIndex + 1 % 4), starting with dealer's right.
 * 
 * @param deck The deck of cards to deal from. It will be mutated (cards removed).
 * @param dealerId The player ID of the dealer (0-3).
 * @param cardsPerPlayer The number of cards to deal to each player.
 * @param existingHands Optional existing hands to append the dealt cards to.
 * @returns The hands for players 0-3.
 */
export function deal(
  deck: Card[],
  dealerId: number,
  cardsPerPlayer: number,
  existingHands?: Record<number, Card[]>
): Record<number, Card[]> {
  const hands: Record<number, Card[]> = existingHands 
    ? { 0: [...existingHands[0]], 1: [...existingHands[1]], 2: [...existingHands[2]], 3: [...existingHands[3]] }
    : { 0: [], 1: [], 2: [], 3: [] };

  // Deal proceeds to the "right", starting with the player on the dealer's right.
  let currentPlayer = (dealerId + 1) % 4;

  for (let i = 0; i < 4; i++) {
    // Deal `cardsPerPlayer` at a time to the current player (as confirmed in 2.5)
    for (let j = 0; j < cardsPerPlayer; j++) {
      if (deck.length === 0) {
        throw new Error('Not enough cards in the deck to complete the deal.');
      }
      // Draw from top (end of array)
      const card = deck.pop()!;
      hands[currentPlayer].push(card);
    }
    // Move to next player on the right
    currentPlayer = (currentPlayer + 1) % 4;
  }

  return hands;
}
