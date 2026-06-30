import { Card, Hand, RoundState } from './types';

/**
 * Validates if the player is allowed to reserve a card as trump.
 * 
 * @param hand The highest bidder's hand (should be 3 cards).
 * @param cardIndex The index of the card in the hand to reserve.
 */
export function reserveTrump(hand: Hand, cardIndex: number): { newHand: Hand, reservedCard: Card } {
  if (hand.length === 0) {
    throw new Error('Hand is empty, cannot reserve trump.');
  }
  if (cardIndex < 0 || cardIndex >= hand.length) {
    throw new Error('Invalid card index for trump reservation.');
  }

  const reservedCard = hand[cardIndex];
  const newHand = [...hand];
  newHand.splice(cardIndex, 1);

  return { newHand, reservedCard };
}

/**
 * Reveals the trump card. Updates the round state.
 * 
 * @param state The current round state.
 */
export function revealTrump(state: RoundState): RoundState {
  if (state.isTrumpRevealed) {
    throw new Error('Trump is already revealed.');
  }
  if (!state.trumpCard) {
    throw new Error('No trump card was reserved.');
  }

  // The highest bidder is the one who reserved the trump card.
  // Their hand gets the trump card back now that it's revealed.
  if (!state.highestBid) {
    throw new Error('Cannot reveal trump without a highest bid.');
  }

  const highestBidderId = state.highestBid.playerId;
  
  const newState = { ...state };
  newState.isTrumpRevealed = true;
  newState.trumpSuit = state.trumpCard.suit;
  
  // Return the card to their hand
  newState.hands = {
    ...state.hands,
    [highestBidderId]: [...state.hands[highestBidderId], state.trumpCard]
  };

  return newState;
}

/**
 * Checks if trump SHOULD be revealed based on the rule configuration and current trick attempt.
 * "hiddenUntilAskedOnFollowSuitFailure": a player tries to play a non-following suit when trump is not revealed.
 */
export function shouldRevealTrump(
  attemptedCard: Card,
  leadCard: Card,
  isTrumpRevealed: boolean
): boolean {
  if (isTrumpRevealed) {
    return false;
  }
  
  // If they are failing to follow suit, they ask for trump.
  // Note: this assumes the player had no choice, or chose to ask. 
  // In the real engine flow, a player failing to follow suit when trump is hidden MUST trigger reveal.
  return attemptedCard.suit !== leadCard.suit;
}
