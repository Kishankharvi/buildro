/**
 * Battle Validator - Server-side anti-cheat validation
 * Validates battle results to prevent client-side tampering.
 */

const { BUILDING_STATS, TROOP_COSTS } = require('../controllers/villageController');

const TROOP_STATS = {
  Barbarian: { health: 100, attackDamage: 15, dps: 15 },
  Archer:    { health: 60,  attackDamage: 12, dps: 12 },
  Giant:     { health: 400, attackDamage: 10, dps: 10 }
};

// Maximum battle duration: 3 minutes
const MAX_BATTLE_DURATION = 180;

function validateBattleResult(troopsDeployed, enemyBuildings, buildingsDestroyed, duration) {
  // Duration check
  if (duration > MAX_BATTLE_DURATION) return false;
  if (duration < 0) return false;

  // Calculate total potential damage from deployed troops
  let totalTroopHP = 0;
  let totalDPS = 0;

  for (const [type, count] of Object.entries(troopsDeployed)) {
    const stats = TROOP_STATS[type];
    if (!stats) return false;
    if (count < 0 || count > 200) return false;
    totalTroopHP += stats.health * count;
    totalDPS += stats.dps * count;
  }

  // Calculate total enemy building HP
  let totalBuildingHP = 0;
  for (const b of enemyBuildings) {
    totalBuildingHP += b.maxHealth || b.health;
  }

  // Rough validation: max damage possible = dps * duration
  const maxPossibleDamage = totalDPS * duration;

  // If they claim more destruction than theoretically possible, reject
  const claimedDestroyRatio = buildingsDestroyed / enemyBuildings.length;
  const theoreticalMaxRatio = Math.min(1, maxPossibleDamage / (totalBuildingHP || 1));

  // Allow some margin (1.5x) for rounding/timing
  if (claimedDestroyRatio > theoreticalMaxRatio * 1.5 + 0.1) {
    return false;
  }

  return true;
}

module.exports = { validateBattleResult };
