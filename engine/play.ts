import { Card, Hand, Trick, Suit } from './types';
import { RuleConfig } from './ruleConfig';

/**
 * Gets all legal cards a player can play from their hand.
 */
export function getLegalMoves(
  hand: Hand,
  trick: Trick,
  isTrumpRevealed: boolean,
  trumpSuit: Suit | undefined,
  config: RuleConfig
): Card[] {
  // If player is the first to play in the trick, any card is legal
  if (trick.cards.length === 0) {
    return [...hand];
  }

  const leadCard = trick.cards[0].card;
  const leadSuit = leadCard.suit;

  // Filter cards that follow the lead suit
  const followingCards = hand.filter(c => c.suit === leadSuit);

  if (followingCards.length > 0) {
    // Must follow suit if possible
    return followingCards;
  }

  // Cannot follow suit. 
  // If trump is revealed, check for mandatory overtrump.
  if (isTrumpRevealed && trumpSuit) {
    const trumpCardsInHand = hand.filter(c => c.suit === trumpSuit);
    if (trumpCardsInHand.length > 0) {
      // Find highest trump played so far in the trick
      let highestTrumpRankIndex = -1;
      for (const trickPlay of trick.cards) {
        if (trickPlay.card.suit === trumpSuit) {
          const rankIndex = config.deck.trickRankOrder.indexOf(trickPlay.card.rank);
          if (rankIndex > highestTrumpRankIndex) {
            highestTrumpRankIndex = rankIndex;
          }
        }
      }

      if (highestTrumpRankIndex !== -1 && config.play.mustOvertrumpIfPossible) {
        // We must overtrump if possible
        const overtrumps = trumpCardsInHand.filter(
          c => config.deck.trickRankOrder.indexOf(c.rank) > highestTrumpRankIndex
        );
        if (overtrumps.length > 0) {
          return overtrumps;
        }
      }

      // If we don't have to overtrump (or can't), we can play any card (including lower trumps)
      // Actually, if we have trump but can't overtrump, are we forced to play the lower trump?
      // Generally, no, we can play any other suit as well.
      // Wait, is there a rule that you MUST play trump if you can't follow suit?
      // "mandatory overtrump: if a trump has already been played... MUST play higher trump". 
      // It doesn't explicitly say you must play trump if no trump was played.
      // We assume you can play any card if you can't follow suit (and don't have an overtrump obligation).
    }
  }

  // If we reach here, either we can't follow suit and have no overtrump obligations,
  // or trump is not revealed yet. We can play any card.
  return [...hand];
}

/**
 * Determines the winner of a trick.
 * Returns the player ID of the winner.
 */
export function resolveTrick(
  trick: Trick,
  isTrumpRevealed: boolean,
  trumpSuit: Suit | undefined,
  config: RuleConfig
): number {
  if (trick.cards.length === 0) {
    throw new Error('Trick is empty');
  }

  const leadCard = trick.cards[0].card;
  let winningCard = leadCard;
  let winningPlayerId = trick.cards[0].playerId;

  for (let i = 1; i < trick.cards.length; i++) {
    const candidateCard = trick.cards[i].card;
    const candidatePlayerId = trick.cards[i].playerId;

    // Is the candidate card a trump?
    const isCandidateTrump = isTrumpRevealed && candidateCard.suit === trumpSuit;
    const isWinningTrump = isTrumpRevealed && winningCard.suit === trumpSuit;

    if (isCandidateTrump && !isWinningTrump) {
      // Trump beats non-trump
      winningCard = candidateCard;
      winningPlayerId = candidatePlayerId;
    } else if (isCandidateTrump && isWinningTrump) {
      // Both are trump, higher rank wins
      const candidateRank = config.deck.trickRankOrder.indexOf(candidateCard.rank);
      const winningRank = config.deck.trickRankOrder.indexOf(winningCard.rank);
      if (candidateRank > winningRank) {
        winningCard = candidateCard;
        winningPlayerId = candidatePlayerId;
      }
    } else if (!isCandidateTrump && !isWinningTrump) {
      // Neither are trump, candidate must match lead suit and be higher rank to win
      if (candidateCard.suit === leadCard.suit) {
        const candidateRank = config.deck.trickRankOrder.indexOf(candidateCard.rank);
        const winningRank = config.deck.trickRankOrder.indexOf(winningCard.rank);
        if (candidateRank > winningRank) {
          winningCard = candidateCard;
          winningPlayerId = candidatePlayerId;
        }
      }
    }
  }

  return winningPlayerId;
}

/**
 * Validates a play and detects if it is a renege (boodi).
 * Returns true if it is a valid play, false if it's a renege.
 */
export function isValidPlay(
  card: Card,
  hand: Hand,
  trick: Trick,
  isTrumpRevealed: boolean,
  trumpSuit: Suit | undefined,
  config: RuleConfig
): boolean {
  const legalMoves = getLegalMoves(hand, trick, isTrumpRevealed, trumpSuit, config);
  return legalMoves.some(c => c.suit === card.suit && c.rank === card.rank);
}
