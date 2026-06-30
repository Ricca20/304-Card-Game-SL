import { createDeck, shuffle, deal } from './engine/deck';
import { PHASE_1_PRESET } from './engine/ruleConfig';
import { GameState, RoundState, Trick, Player, Bid } from './engine/types';
import { isBiddingComplete, getNextBidder, getHighestBid } from './engine/bidding';
import { reserveTrump, revealTrump, shouldRevealTrump } from './engine/trump';
import { resolveTrick, isValidPlay } from './engine/play';
import { evaluateRound, updateMatchScore, isMatchOver, calculateTrickPoints } from './engine/scoring';
import { getRandomBid, getRandomPlay, getRandomTrumpReservation } from './bots/tier1Random';

function runGame() {
  console.log('--- Starting 304 Game Simulation ---');

  let gameState: GameState = {
    roundsPlayed: 0,
    teamScores: { 0: 0, 1: 0 },
    bank: PHASE_1_PRESET.scoring.matchScoring.bankSize
  };

  const players: Player[] = [
    { id: 0, name: 'P0', team: 0 },
    { id: 1, name: 'P1', team: 1 },
    { id: 2, name: 'P2', team: 0 },
    { id: 3, name: 'P3', team: 1 },
  ];

  let nextDealerId = 0;

  while (!isMatchOver(gameState, PHASE_1_PRESET)) {
    console.log(`\n--- Round ${gameState.roundsPlayed + 1} ---`);
    console.log(`Bank: ${gameState.bank}, Scores: T0=${gameState.teamScores[0]}, T1=${gameState.teamScores[1]}`);
    console.log(`Dealer: P${nextDealerId}`);

    let deck = shuffle(createDeck(PHASE_1_PRESET));
    
    // Initial Deal (3 cards)
    const hands = deal(deck, nextDealerId, PHASE_1_PRESET.bidding.initialDealSize);
    
    // First bidder is the player on the dealer's right
    const firstBidderId = (nextDealerId + 1) % 4;
    
    let roundState: RoundState = {
      dealerId: nextDealerId,
      firstBidderId: firstBidderId,
      phase: 'bidding',
      players,
      hands,
      bids: [],
      isTrumpRevealed: false,
      tricks: [],
      pointsWon: { 0: 0, 1: 0 }
    };

    // Bidding Phase
    let currentBidderId = firstBidderId;
    while (!isBiddingComplete(roundState.bids)) {
      const bid = getRandomBid(currentBidderId, roundState, PHASE_1_PRESET);
      roundState.bids.push({ playerId: currentBidderId, value: bid });
      // console.log(`P${currentBidderId} bids ${bid}`);
      currentBidderId = getNextBidder(roundState.bids, roundState.firstBidderId);
    }

    const highestBid = getHighestBid(roundState.bids);
    roundState.highestBid = highestBid;
    console.log(`Winning Bid: ${highestBid?.value} by P${highestBid?.playerId}`);
    
    // Trump Reservation
    const trumpResIndex = getRandomTrumpReservation(roundState.hands[highestBid!.playerId]);
    const res = reserveTrump(roundState.hands[highestBid!.playerId], trumpResIndex);
    roundState.hands[highestBid!.playerId] = res.newHand;
    roundState.trumpCard = res.reservedCard;
    roundState.trumpSuit = res.reservedCard.suit;

    // Remaining Deal
    const updatedHands = deal(deck, nextDealerId, PHASE_1_PRESET.trumpReservation.remainingDealAfterReservation, roundState.hands);
    roundState.hands = updatedHands;

    // Play Phase
    roundState.phase = 'play';
    // Trick lead starts with the player to the right of the dealer (same as first bidder)
    let leadPlayerId = roundState.firstBidderId;

    for (let trickNum = 0; trickNum < 6; trickNum++) {
      let trick: Trick = { leadPlayerId, cards: [] };
      let currentPlayerId = leadPlayerId;

      for (let turn = 0; turn < 4; turn++) {
        const hand = roundState.hands[currentPlayerId];
        const cardToPlay = getRandomPlay(hand, trick, roundState.isTrumpRevealed, roundState.trumpSuit, PHASE_1_PRESET);
        
        // Check for trump reveal
        if (trick.cards.length > 0) {
          const leadCard = trick.cards[0].card;
          if (shouldRevealTrump(cardToPlay, leadCard, roundState.isTrumpRevealed)) {
            roundState = revealTrump(roundState);
            console.log(`>>> TRUMP REVEALED: ${roundState.trumpSuit} <<<`);
          }
        }

        // Play card
        trick.cards.push({ playerId: currentPlayerId, card: cardToPlay });
        
        // Remove from hand
        roundState.hands[currentPlayerId] = roundState.hands[currentPlayerId].filter(
          c => !(c.suit === cardToPlay.suit && c.rank === cardToPlay.rank)
        );

        currentPlayerId = (currentPlayerId + 1) % 4;
      }

      // Resolve trick
      const winnerId = resolveTrick(trick, roundState.isTrumpRevealed, roundState.trumpSuit, PHASE_1_PRESET);
      trick.winnerId = winnerId;
      roundState.tricks.push(trick);
      
      const points = calculateTrickPoints(trick, PHASE_1_PRESET);
      const winnerTeam = players.find(p => p.id === winnerId)!.team;
      roundState.pointsWon[winnerTeam] += points;

      // console.log(`Trick ${trickNum+1} won by P${winnerId} for ${points} points.`);

      leadPlayerId = winnerId; // Winner leads next trick
    }

    console.log(`Round Points: T0=${roundState.pointsWon[0]}, T1=${roundState.pointsWon[1]}`);

    // Scoring
    const bidderTeam = players.find(p => p.id === highestBid!.playerId)!.team;
    const opponentTeam = bidderTeam === 0 ? 1 : 0;
    
    const { bidderSucceeded } = evaluateRound(highestBid!.value as number, roundState.pointsWon[opponentTeam], PHASE_1_PRESET);
    
    const roundWinner = bidderSucceeded ? bidderTeam : opponentTeam;
    console.log(`Bidder ${bidderSucceeded ? 'SUCCEEDED' : 'FAILED'}. Round Winner: T${roundWinner}`);

    gameState = updateMatchScore(gameState, roundWinner, PHASE_1_PRESET);
    gameState.roundsPlayed++;
    nextDealerId = roundState.firstBidderId; // Per Section 2.7
  }

  console.log(`\n--- Match Over! ---`);
  console.log(`Final Scores: T0=${gameState.teamScores[0]}, T1=${gameState.teamScores[1]}`);
}

runGame();
