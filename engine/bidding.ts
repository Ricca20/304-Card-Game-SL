import { Bid, Player } from './types';
import { RuleConfig } from './ruleConfig';

/**
 * Validates whether a proposed bid is legal.
 */
export function isValidBid(
  proposedValue: number | 'pass',
  playerId: number,
  bids: Bid[],
  players: Player[],
  config: RuleConfig
): boolean {
  // First bidder MUST bid the minimum bid. They cannot pass.
  if (bids.length === 0) {
    if (proposedValue === 'pass') {
      return !config.bidding.firstBidderMustBid;
    }
    return proposedValue === config.bidding.minBid;
  }

  if (proposedValue === 'pass') {
    return true; // Anyone other than the first bidder can pass
  }

  // Find the highest bid so far
  const highestBid = getHighestBid(bids);
  if (!highestBid) {
    // If no highest bid (which shouldn't happen after first bidder), it must be >= minBid
    return proposedValue >= config.bidding.minBid;
  }

  // Must strictly increase
  const highestBidValue = highestBid.value as number;
  if (proposedValue <= highestBidValue) {
    return false;
  }

  // Check valid increment based on team
  const proposedPlayer = players.find(p => p.id === playerId);
  const highestBidderPlayer = players.find(p => p.id === highestBid.playerId);

  if (!proposedPlayer || !highestBidderPlayer) {
    throw new Error('Player not found');
  }

  const isSameTeam = proposedPlayer.team === highestBidderPlayer.team;
  const minRequiredIncrease = isSameTeam 
    ? config.bidding.sameTeamRaiseIncrement 
    : config.bidding.otherTeamRaiseIncrement;

  if (proposedValue - (highestBid.value as number) < minRequiredIncrease) {
    return false;
  }

  // Must be a multiple of the base increment
  if (proposedValue % config.bidding.bidIncrement !== 0) {
    return false;
  }

  return true;
}

/**
 * Returns the highest numerical bid from the array of bids.
 */
export function getHighestBid(bids: Bid[]): Bid | undefined {
  let highest: Bid | undefined;
  for (const bid of bids) {
    if (bid.value !== 'pass') {
      if (!highest || bid.value > (highest.value as number)) {
        highest = bid;
      }
    }
  }
  return highest;
}

/**
 * Determines whose turn it is to bid next.
 */
export function getNextBidder(
  bids: Bid[],
  firstBidderId: number
): number {
  if (bids.length === 0) {
    return firstBidderId;
  }
  
  const lastBidderId = bids[bids.length - 1].playerId;
  return (lastBidderId + 1) % 4;
}

/**
 * Determines if the bidding phase is over.
 * Bidding is over when there have been at least 4 bids (so everyone had a chance)
 * AND the last 3 bids were passes.
 */
export function isBiddingComplete(bids: Bid[]): boolean {
  if (bids.length < 4) {
    return false; // Not everyone has had a chance to bid
  }

  // Are the last 3 bids passes?
  const lastThree = bids.slice(-3);
  return lastThree.every(bid => bid.value === 'pass');
}

/**
 * Returns all legal bid values for the given player at this state.
 */
export function getLegalBidValues(
  playerId: number,
  bids: Bid[],
  players: Player[],
  config: RuleConfig,
  maxTheoreticalBid = 200 // Cap to prevent infinite array
): (number | 'pass')[] {
  const legal: (number | 'pass')[] = [];
  
  if (isValidBid('pass', playerId, bids, players, config)) {
    legal.push('pass');
  }

  let startVal = config.bidding.minBid;
  const highestBid = getHighestBid(bids);
  if (highestBid) {
    const p1 = players.find(p => p.id === playerId)!;
    const p2 = players.find(p => p.id === highestBid.playerId)!;
    const minInc = p1.team === p2.team 
      ? config.bidding.sameTeamRaiseIncrement 
      : config.bidding.otherTeamRaiseIncrement;
    
    startVal = (highestBid.value as number) + minInc;
    // ensure it aligns with bidIncrement
    const rem = startVal % config.bidding.bidIncrement;
    if (rem !== 0) {
      startVal += (config.bidding.bidIncrement - rem);
    }
  }

  for (let v = startVal; v <= maxTheoreticalBid; v += config.bidding.bidIncrement) {
    if (isValidBid(v, playerId, bids, players, config)) {
      legal.push(v);
    }
  }

  return legal;
}
