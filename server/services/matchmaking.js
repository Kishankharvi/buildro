/**
 * Matchmaking Service
 * Matches players by trophy range for fair battles.
 */

const User = require('../models/User');

const TROPHY_RANGE = 200;

async function findOpponent(attackerId, attackerTrophies) {
  // Find users within trophy range
  const candidates = await User.find({
    _id: { $ne: attackerId },
    villageId: { $ne: null },
    trophies: {
      $gte: Math.max(0, attackerTrophies - TROPHY_RANGE),
      $lte: attackerTrophies + TROPHY_RANGE
    }
  }).limit(10).lean();

  if (candidates.length === 0) {
    // Widen search if no nearby opponents
    const wider = await User.find({
      _id: { $ne: attackerId },
      villageId: { $ne: null }
    }).sort({ trophies: 1 }).limit(5).lean();
    return wider.length > 0 ? wider[Math.floor(Math.random() * wider.length)] : null;
  }

  // Pick random from candidates
  return candidates[Math.floor(Math.random() * candidates.length)];
}

module.exports = { findOpponent };
