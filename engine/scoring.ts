import { Trick, GameState } from './types';
import { RuleConfig } from './ruleConfig';

/**
 * Calculates the total points in a single trick.
 */
export function calculateTrickPoints(trick: Trick, config: RuleConfig): number {
  return trick.cards.reduce(
    (sum, play) => sum + config.deck.pointValues[play.card.rank],
    0
  );
}

/**
 * Evaluates whether the bidding team succeeded.
 * Based on: opponentThreshold = 20 - (bid / 10)
 * Bid fails if opponent points >= threshold.
 */
export function evaluateRound(
  bid: number,
  opponentTeamPoints: number,
  config: RuleConfig // currently relies on formula 20-(bid/10) as in phase 1 preset
): { bidderSucceeded: boolean } {
  // In Phase 4, we will read `config.scoring.opponentThresholdFormula.type` to pick the formula.
  // For Phase 1 preset, we strictly use twentyMinusBidOverTen.
  if (config.scoring.opponentThresholdFormula.type !== 'twentyMinusBidOverTen') {
    throw new Error('Unsupported scoring formula type for Phase 1');
  }

  const opponentThreshold = 20 - (bid / 10);
  return {
    bidderSucceeded: opponentTeamPoints < opponentThreshold
  };
}

/**
 * Updates the game state score based on the winning team.
 * Models the shared bank pool.
 */
export function updateMatchScore(
  gameState: GameState,
  roundWinnerTeam: 0 | 1,
  config: RuleConfig
): GameState {
  if (config.scoring.matchScoring.type !== 'sharedBankPool') {
    throw new Error('Unsupported match scoring type for Phase 1');
  }

  const newState: GameState = {
    ...gameState,
    teamScores: { ...gameState.teamScores }
  };

  const pointsToDraw = config.scoring.matchScoring.pointsPerRoundWin;

  if (newState.bank >= pointsToDraw) {
    // Draw from the bank
    newState.bank -= pointsToDraw;
    newState.teamScores[roundWinnerTeam] += pointsToDraw;
  } else {
    // Bank is depleted, draw from opponent
    const opponentTeam = roundWinnerTeam === 0 ? 1 : 0;
    if (newState.teamScores[opponentTeam] >= pointsToDraw) {
      newState.teamScores[opponentTeam] -= pointsToDraw;
      newState.teamScores[roundWinnerTeam] += pointsToDraw;
    } else {
      // Edge case: Opponent has 0 points, but bank is empty.
      // This means the roundWinnerTeam already has all 10 points and match is over.
      // Do nothing.
    }
  }

  return newState;
}

/**
 * Checks if the match has ended.
 */
export function isMatchOver(gameState: GameState, config: RuleConfig): boolean {
  const targetScore = config.scoring.matchScoring.bankSize;
  return gameState.teamScores[0] === targetScore || gameState.teamScores[1] === targetScore;
}
