const User = require('../models/User');
const Village = require('../models/Village');

// Building stats per type and level
const BUILDING_STATS = {
  TownHall:         { baseHealth: 1000, healthPerLevel: 500, baseCostGold: 0,    baseCostElixir: 0,    upgradeTime: 60,  size: { w: 4, h: 4 } },
  GoldMine:         { baseHealth: 400,  healthPerLevel: 100, baseCostGold: 100,  baseCostElixir: 0,    upgradeTime: 30,  size: { w: 2, h: 2 }, productionPerMin: 10 },
  ElixirCollector:  { baseHealth: 400,  healthPerLevel: 100, baseCostGold: 0,    baseCostElixir: 100,  upgradeTime: 30,  size: { w: 2, h: 2 }, productionPerMin: 10 },
  Barracks:         { baseHealth: 500,  healthPerLevel: 150, baseCostGold: 150,  baseCostElixir: 50,   upgradeTime: 45,  size: { w: 3, h: 3 } },
  DefenseTower:     { baseHealth: 600,  healthPerLevel: 200, baseCostGold: 200,  baseCostElixir: 100,  upgradeTime: 60,  size: { w: 2, h: 2 }, damage: 20, range: 5 },
  GoldStorage:      { baseHealth: 600,  healthPerLevel: 150, baseCostGold: 100,  baseCostElixir: 0,    upgradeTime: 20,  size: { w: 2, h: 2 }, capacity: 5000 },
  ElixirStorage:    { baseHealth: 600,  healthPerLevel: 150, baseCostGold: 0,    baseCostElixir: 100,  upgradeTime: 20,  size: { w: 2, h: 2 }, capacity: 5000 },
};

const TROOP_COSTS = {
  Barbarian: { gold: 25,  elixir: 0,   trainTime: 10 },
  Archer:    { gold: 0,   elixir: 50,  trainTime: 15 },
  Giant:     { gold: 100, elixir: 100, trainTime: 30 }
};

const GRID_SIZE = 32; // 32x32 grid

function getBuildingUpgradeCost(type, level) {
  const stats = BUILDING_STATS[type];
  if (!stats) return null;
  return {
    gold: Math.floor(stats.baseCostGold * Math.pow(1.8, level - 1)),
    elixir: Math.floor(stats.baseCostElixir * Math.pow(1.8, level - 1)),
    time: Math.floor(stats.upgradeTime * Math.pow(1.5, level - 1))
  };
}

function getBuildingMaxHealth(type, level) {
  const stats = BUILDING_STATS[type];
  return stats.baseHealth + stats.healthPerLevel * (level - 1);
}

// Collect pending resources from mines/collectors
async function collectResources(user, village) {
  const now = new Date();
  const lastCollection = village.lastResourceCollection || village.createdAt;
  const minutesElapsed = (now - lastCollection) / 60000;

  if (minutesElapsed < 0.1) return;

  let goldProduced = 0;
  let elixirProduced = 0;

  for (const building of village.buildings) {
    if (building.type === 'GoldMine') {
      const rate = (BUILDING_STATS.GoldMine.productionPerMin || 10) * building.level;
      goldProduced += rate * minutesElapsed;
    } else if (building.type === 'ElixirCollector') {
      const rate = (BUILDING_STATS.ElixirCollector.productionPerMin || 10) * building.level;
      elixirProduced += rate * minutesElapsed;
    }
  }

  // Cap by storage capacity
  let goldCap = 5000;
  let elixirCap = 5000;
  for (const b of village.buildings) {
    if (b.type === 'GoldStorage') goldCap += (BUILDING_STATS.GoldStorage.capacity || 5000) * b.level;
    if (b.type === 'ElixirStorage') elixirCap += (BUILDING_STATS.ElixirStorage.capacity || 5000) * b.level;
  }

  user.resources.gold = Math.min(Math.floor(user.resources.gold + goldProduced), goldCap);
  user.resources.elixir = Math.min(Math.floor(user.resources.elixir + elixirProduced), elixirCap);
  village.lastResourceCollection = now;

  await user.save();
  await village.save();
}

async function getVillage(req, res) {
  try {
    const user = await User.findById(req.userId);
    if (!user) return res.status(404).json({ error: 'User not found' });

    const village = await Village.findOne({ ownerId: req.userId });
    if (!village) return res.status(404).json({ error: 'Village not found' });

    await collectResources(user, village);

    // Check for finished upgrades
    const now = new Date();
    for (const b of village.buildings) {
      if (b.upgrading && b.upgradeFinishTime && now >= b.upgradeFinishTime) {
        b.level += 1;
        b.maxHealth = getBuildingMaxHealth(b.type, b.level);
        b.health = b.maxHealth;
        b.upgrading = false;
        b.upgradeFinishTime = null;
      }
    }

    // Check for finished troops
    const finishedTroops = village.troopsTraining.filter(t => now >= t.finishTime);
    for (const t of finishedTroops) {
      village.troops[t.type] = (village.troops[t.type] || 0) + 1;
    }
    village.troopsTraining = village.troopsTraining.filter(t => now < t.finishTime);

    await village.save();

    res.json({
      village: {
        buildings: village.buildings,
        troops: village.troops,
        troopsTraining: village.troopsTraining
      },
      resources: user.resources,
      trophies: user.trophies,
      username: user.username
    });
  } catch (err) {
    console.error('getVillage error:', err);
    res.status(500).json({ error: 'Server error' });
  }
}

async function placeBuilding(req, res) {
  try {
    const { type, x, y } = req.body;

    if (!BUILDING_STATS[type]) {
      return res.status(400).json({ error: 'Invalid building type' });
    }

    const stats = BUILDING_STATS[type];
    const user = await User.findById(req.userId);
    const village = await Village.findOne({ ownerId: req.userId });

    // Check cost
    const cost = getBuildingUpgradeCost(type, 1);
    if (user.resources.gold < cost.gold || user.resources.elixir < cost.elixir) {
      return res.status(400).json({ error: 'Insufficient resources' });
    }

    // Validate grid position
    const bx = Math.floor(x);
    const by = Math.floor(y);
    const bw = stats.size.w;
    const bh = stats.size.h;

    if (bx < 0 || by < 0 || bx + bw > GRID_SIZE || by + bh > GRID_SIZE) {
      return res.status(400).json({ error: 'Out of bounds' });
    }

    // Check overlap
    for (const existing of village.buildings) {
      const es = BUILDING_STATS[existing.type]?.size || existing.size || { w: 2, h: 2 };
      if (bx < existing.position.x + es.w &&
          bx + bw > existing.position.x &&
          by < existing.position.y + es.h &&
          by + bh > existing.position.y) {
        return res.status(400).json({ error: 'Overlapping with existing building' });
      }
    }

    const maxHealth = getBuildingMaxHealth(type, 1);
    village.buildings.push({
      type,
      level: 1,
      health: maxHealth,
      maxHealth,
      position: { x: bx, y: by },
      size: stats.size
    });

    user.resources.gold -= cost.gold;
    user.resources.elixir -= cost.elixir;

    await user.save();
    await village.save();

    res.json({ success: true, resources: user.resources, buildings: village.buildings });
  } catch (err) {
    console.error('placeBuilding error:', err);
    res.status(500).json({ error: 'Server error' });
  }
}

async function upgradeBuilding(req, res) {
  try {
    const { buildingId } = req.body;
    const user = await User.findById(req.userId);
    const village = await Village.findOne({ ownerId: req.userId });

    const building = village.buildings.id(buildingId);
    if (!building) return res.status(404).json({ error: 'Building not found' });
    if (building.upgrading) return res.status(400).json({ error: 'Already upgrading' });

    const cost = getBuildingUpgradeCost(building.type, building.level + 1);
    if (!cost) return res.status(400).json({ error: 'Max level' });

    if (user.resources.gold < cost.gold || user.resources.elixir < cost.elixir) {
      return res.status(400).json({ error: 'Insufficient resources' });
    }

    user.resources.gold -= cost.gold;
    user.resources.elixir -= cost.elixir;

    building.upgrading = true;
    building.upgradeFinishTime = new Date(Date.now() + cost.time * 1000);

    await user.save();
    await village.save();

    res.json({ success: true, resources: user.resources, building });
  } catch (err) {
    console.error('upgradeBuilding error:', err);
    res.status(500).json({ error: 'Server error' });
  }
}

async function trainTroops(req, res) {
  try {
    const { troopType, count } = req.body;
    const amount = Math.min(Math.max(Math.floor(count) || 1, 1), 20);

    if (!TROOP_COSTS[troopType]) {
      return res.status(400).json({ error: 'Invalid troop type' });
    }

    const user = await User.findById(req.userId);
    const village = await Village.findOne({ ownerId: req.userId });

    // Need barracks
    const hasBarracks = village.buildings.some(b => b.type === 'Barracks');
    if (!hasBarracks) {
      return res.status(400).json({ error: 'Build Barracks first' });
    }

    const cost = TROOP_COSTS[troopType];
    const totalGold = cost.gold * amount;
    const totalElixir = cost.elixir * amount;

    if (user.resources.gold < totalGold || user.resources.elixir < totalElixir) {
      return res.status(400).json({ error: 'Insufficient resources' });
    }

    user.resources.gold -= totalGold;
    user.resources.elixir -= totalElixir;

    const now = Date.now();
    for (let i = 0; i < amount; i++) {
      village.troopsTraining.push({
        type: troopType,
        finishTime: new Date(now + cost.trainTime * 1000 * (i + 1))
      });
    }

    await user.save();
    await village.save();

    res.json({ success: true, resources: user.resources, troopsTraining: village.troopsTraining });
  } catch (err) {
    console.error('trainTroops error:', err);
    res.status(500).json({ error: 'Server error' });
  }
}

module.exports = {
  getVillage,
  placeBuilding,
  upgradeBuilding,
  trainTroops,
  BUILDING_STATS,
  TROOP_COSTS
};
