/**
 * Buildro - Troop Type Definitions
 * Stats for all troop types at each level.
 */

const TroopTypes = {
  Barbarian: {
    name: 'Barbarian',
    description: 'Tough melee fighter with moderate damage.',
    trainCost: { gold: 25, elixir: 0 },
    trainTime: 10,
    maxLevel: 5,
    targetPreference: 'any', // attacks nearest building
    isRanged: false,
    levels: {
      1: { health: 100, attackDamage: 15, movementSpeed: 2.0, attackRange: 0.8, attackCooldown: 1.0 },
      2: { health: 130, attackDamage: 20, movementSpeed: 2.0, attackRange: 0.8, attackCooldown: 0.95 },
      3: { health: 170, attackDamage: 26, movementSpeed: 2.2, attackRange: 0.8, attackCooldown: 0.9 },
      4: { health: 220, attackDamage: 34, movementSpeed: 2.2, attackRange: 0.8, attackCooldown: 0.85 },
      5: { health: 280, attackDamage: 44, movementSpeed: 2.4, attackRange: 0.8, attackCooldown: 0.8 },
    }
  },
  Archer: {
    name: 'Archer',
    description: 'Ranged attacker with low health but good range.',
    trainCost: { gold: 0, elixir: 50 },
    trainTime: 15,
    maxLevel: 5,
    targetPreference: 'any',
    isRanged: true,
    levels: {
      1: { health: 60,  attackDamage: 12, movementSpeed: 2.5, attackRange: 4.0, attackCooldown: 1.2 },
      2: { health: 75,  attackDamage: 16, movementSpeed: 2.5, attackRange: 4.2, attackCooldown: 1.1 },
      3: { health: 95,  attackDamage: 22, movementSpeed: 2.7, attackRange: 4.5, attackCooldown: 1.0 },
      4: { health: 120, attackDamage: 28, movementSpeed: 2.7, attackRange: 4.8, attackCooldown: 0.95 },
      5: { health: 150, attackDamage: 36, movementSpeed: 2.9, attackRange: 5.0, attackCooldown: 0.9 },
    }
  },
  Giant: {
    name: 'Giant',
    description: 'Tank unit that targets defenses first.',
    trainCost: { gold: 100, elixir: 100 },
    trainTime: 30,
    maxLevel: 5,
    targetPreference: 'defense', // prioritizes DefenseTower
    isRanged: false,
    levels: {
      1: { health: 400, attackDamage: 10, movementSpeed: 1.2, attackRange: 1.0, attackCooldown: 2.0 },
      2: { health: 520, attackDamage: 14, movementSpeed: 1.2, attackRange: 1.0, attackCooldown: 1.9 },
      3: { health: 680, attackDamage: 18, movementSpeed: 1.3, attackRange: 1.0, attackCooldown: 1.8 },
      4: { health: 880, attackDamage: 24, movementSpeed: 1.3, attackRange: 1.0, attackCooldown: 1.7 },
      5: { health: 1100, attackDamage: 30, movementSpeed: 1.4, attackRange: 1.0, attackCooldown: 1.6 },
    }
  }
};
