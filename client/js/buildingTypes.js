/**
 * Buildro - Building Type Definitions
 * Complete stats and upgrade costs for every building type.
 */

const BuildingTypes = {
  TownHall: {
    name: 'Town Hall',
    description: 'Heart of your village. Upgrade to unlock new buildings.',
    size: { w: 4, h: 4 },
    maxLevel: 10,
    levels: {
      1:  { health: 1000, costGold: 0,    costElixir: 0,    upgradeTime: 0 },
      2:  { health: 1500, costGold: 1000,  costElixir: 1000, upgradeTime: 120 },
      3:  { health: 2000, costGold: 2500,  costElixir: 2500, upgradeTime: 300 },
      4:  { health: 2800, costGold: 5000,  costElixir: 5000, upgradeTime: 600 },
      5:  { health: 3500, costGold: 10000, costElixir: 10000, upgradeTime: 1200 },
    }
  },
  GoldMine: {
    name: 'Gold Mine',
    description: 'Produces gold over time.',
    size: { w: 2, h: 2 },
    maxLevel: 10,
    productionPerMin: [0, 10, 15, 22, 32, 45, 60, 80, 100, 130, 160],
    levels: {
      1: { health: 400, costGold: 100,  costElixir: 0, upgradeTime: 10 },
      2: { health: 500, costGold: 200,  costElixir: 0, upgradeTime: 30 },
      3: { health: 600, costGold: 400,  costElixir: 0, upgradeTime: 60 },
      4: { health: 750, costGold: 800,  costElixir: 0, upgradeTime: 120 },
      5: { health: 900, costGold: 1500, costElixir: 0, upgradeTime: 240 },
    }
  },
  ElixirCollector: {
    name: 'Elixir Collector',
    description: 'Produces elixir over time.',
    size: { w: 2, h: 2 },
    maxLevel: 10,
    productionPerMin: [0, 10, 15, 22, 32, 45, 60, 80, 100, 130, 160],
    levels: {
      1: { health: 400, costGold: 0, costElixir: 100,  upgradeTime: 10 },
      2: { health: 500, costGold: 0, costElixir: 200,  upgradeTime: 30 },
      3: { health: 600, costGold: 0, costElixir: 400,  upgradeTime: 60 },
      4: { health: 750, costGold: 0, costElixir: 800,  upgradeTime: 120 },
      5: { health: 900, costGold: 0, costElixir: 1500, upgradeTime: 240 },
    }
  },
  Barracks: {
    name: 'Barracks',
    description: 'Train troops for battle.',
    size: { w: 3, h: 3 },
    maxLevel: 5,
    levels: {
      1: { health: 500, costGold: 150, costElixir: 50,  upgradeTime: 30 },
      2: { health: 650, costGold: 300, costElixir: 100, upgradeTime: 60 },
      3: { health: 800, costGold: 600, costElixir: 200, upgradeTime: 120 },
    }
  },
  DefenseTower: {
    name: 'Defense Tower',
    description: 'Shoots at enemy troops.',
    size: { w: 2, h: 2 },
    maxLevel: 10,
    damage: [0, 20, 28, 38, 50, 65, 82, 100, 120, 145, 170],
    range: [0, 5, 5.5, 6, 6.5, 7, 7.5, 8, 8.5, 9, 9.5],
    attackSpeed: 1.0,
    levels: {
      1: { health: 600,  costGold: 200,  costElixir: 100,  upgradeTime: 30 },
      2: { health: 800,  costGold: 400,  costElixir: 200,  upgradeTime: 60 },
      3: { health: 1000, costGold: 800,  costElixir: 400,  upgradeTime: 120 },
      4: { health: 1300, costGold: 1500, costElixir: 750,  upgradeTime: 240 },
      5: { health: 1600, costGold: 3000, costElixir: 1500, upgradeTime: 480 },
    }
  },
  GoldStorage: {
    name: 'Gold Storage',
    description: 'Stores gold. Upgrade for more capacity.',
    size: { w: 2, h: 2 },
    maxLevel: 10,
    capacity: [0, 5000, 10000, 20000, 40000, 80000],
    levels: {
      1: { health: 600,  costGold: 100, costElixir: 0, upgradeTime: 10 },
      2: { health: 750,  costGold: 250, costElixir: 0, upgradeTime: 30 },
      3: { health: 900,  costGold: 500, costElixir: 0, upgradeTime: 60 },
    }
  },
  ElixirStorage: {
    name: 'Elixir Storage',
    description: 'Stores elixir. Upgrade for more capacity.',
    size: { w: 2, h: 2 },
    maxLevel: 10,
    capacity: [0, 5000, 10000, 20000, 40000, 80000],
    levels: {
      1: { health: 600,  costGold: 0, costElixir: 100, upgradeTime: 10 },
      2: { health: 750,  costGold: 0, costElixir: 250, upgradeTime: 30 },
      3: { health: 900,  costGold: 0, costElixir: 500, upgradeTime: 60 },
    }
  }
};
