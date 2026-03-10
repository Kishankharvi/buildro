const User = require('../models/User');
const Village = require('../models/Village');
const BattleLog = require('../models/BattleLog');

async function startBattle(req, res) {
  try {
    const attackerId = req.userId;

    // Find a random opponent (not self, with a village)
    const opponents = await User.find({
      _id: { $ne: attackerId },
      villageId: { $ne: null }
    }).limit(20);

    if (opponents.length === 0) {
      return res.status(404).json({ error: 'No opponents available' });
    }

    // Pick random opponent near trophy range
    const attacker = await User.findById(attackerId);
    opponents.sort((a, b) =>
      Math.abs(a.trophies - attacker.trophies) - Math.abs(b.trophies - attacker.trophies)
    );

    const opponent = opponents[0];
    const enemyVillage = await Village.findOne({ ownerId: opponent._id });

    if (!enemyVillage) {
      return res.status(404).json({ error: 'Opponent village not found' });
    }

    // Get attacker's available troops
    const attackerVillage = await Village.findOne({ ownerId: attackerId });

    res.json({
      battleId: `${attackerId}-${opponent._id}-${Date.now()}`,
      opponent: {
        id: opponent._id,
        username: opponent.username,
        trophies: opponent.trophies
      },
      enemyVillage: {
        buildings: enemyVillage.buildings
      },
      availableTroops: attackerVillage.troops
    });
  } catch (err) {
    console.error('startBattle error:', err);
    res.status(500).json({ error: 'Server error' });
  }
}

async function submitBattleResult(req, res) {
  try {
    const {
      defenderId,
      buildingsDestroyed,
      totalBuildings,
      troopsDeployed,
      duration
    } = req.body;

    const attackerId = req.userId;

    // Validate
    if (!defenderId || buildingsDestroyed == null || totalBuildings == null) {
      return res.status(400).json({ error: 'Missing battle result data' });
    }

    const attacker = await User.findById(attackerId);
    const defender = await User.findById(defenderId);
    if (!attacker || !defender) {
      return res.status(404).json({ error: 'User not found' });
    }

    const attackerVillage = await Village.findOne({ ownerId: attackerId });

    // Server-side validation: check troops were available
    if (troopsDeployed) {
      for (const [type, count] of Object.entries(troopsDeployed)) {
        if ((attackerVillage.troops[type] || 0) < count) {
          return res.status(400).json({ error: 'Troop count mismatch — anti-cheat triggered' });
        }
      }
    }

    // Deduct deployed troops
    if (troopsDeployed) {
      for (const [type, count] of Object.entries(troopsDeployed)) {
        attackerVillage.troops[type] = Math.max(0, (attackerVillage.troops[type] || 0) - count);
      }
      await attackerVillage.save();
    }

    // Calculate result
    const destroyRatio = totalBuildings > 0 ? buildingsDestroyed / totalBuildings : 0;

    let stars = 0;
    if (destroyRatio >= 0.5) stars = 1;
    if (destroyRatio >= 0.75) stars = 2;
    if (destroyRatio >= 1.0) stars = 3;

    const result = stars > 0 ? 'win' : 'loss';

    // Loot calculation
    const lootGold = Math.floor(Math.min(defender.resources.gold * 0.2, 200) * destroyRatio);
    const lootElixir = Math.floor(Math.min(defender.resources.elixir * 0.2, 200) * destroyRatio);

    // Trophy change
    const trophyChange = result === 'win' ? Math.floor(10 + stars * 5) : -5;

    // Apply results
    attacker.resources.gold += lootGold;
    attacker.resources.elixir += lootElixir;
    attacker.trophies = Math.max(0, attacker.trophies + trophyChange);

    defender.resources.gold = Math.max(0, defender.resources.gold - lootGold);
    defender.resources.elixir = Math.max(0, defender.resources.elixir - lootElixir);
    defender.trophies = Math.max(0, defender.trophies - (result === 'win' ? 5 : 0));

    await attacker.save();
    await defender.save();

    // Log battle
    const battleLog = new BattleLog({
      attackerId,
      defenderId,
      result,
      starsEarned: stars,
      resourcesLooted: { gold: lootGold, elixir: lootElixir },
      trophyChange,
      buildingsDestroyed: buildingsDestroyed || 0,
      troopsDeployed: troopsDeployed || {},
      duration: duration || 0
    });
    await battleLog.save();

    res.json({
      result,
      stars,
      loot: { gold: lootGold, elixir: lootElixir },
      trophyChange,
      newTrophies: attacker.trophies,
      newResources: attacker.resources
    });
  } catch (err) {
    console.error('submitBattleResult error:', err);
    res.status(500).json({ error: 'Server error' });
  }
}

module.exports = { startBattle, submitBattleResult };
