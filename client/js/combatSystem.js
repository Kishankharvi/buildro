/**
 * Buildro - Combat System
 * Manages battle state, defense tower AI, and battle result calculation.
 *
 * Defense Tower AI:
 * - Each tower tracks its own attack cooldown
 * - Selects nearest alive troop within range
 * - Fires projectile toward target
 *
 * Battle Flow:
 * 1. Player starts battle → enemy village loaded
 * 2. Player deploys troops on map edges
 * 3. Troops AI + Defense tower AI run simultaneously
 * 4. Battle ends when all buildings destroyed OR all troops dead OR timer expires
 * 5. Stars calculated, results submitted to server
 */

const CombatSystem = (() => {
  let battleActive = false;
  let battleTimer = 180; // 3 minutes max
  let totalEnemyBuildings = 0;
  let destroyedCount = 0;
  let troopsDeployed = { Barbarian: 0, Archer: 0, Giant: 0 };
  let battleStartTime = 0;

  // Defense tower state
  let towerStates = new Map();

  function startBattle(enemyBuildings) {
    battleActive = true;
    battleTimer = 180;
    totalEnemyBuildings = enemyBuildings.length;
    destroyedCount = 0;
    troopsDeployed = { Barbarian: 0, Archer: 0, Giant: 0 };
    battleStartTime = Date.now();
    towerStates.clear();

    EntityManager.reset();
    GridSystem.init();

    // Load enemy buildings
    for (const b of enemyBuildings) {
      EntityManager.addBuilding(b);
    }

    // Rebuild grid
    GridSystem.rebuildFromBuildings(EntityManager.getBuildings());

    // Initialize tower states
    for (const b of EntityManager.getBuildings()) {
      if (b.type === 'DefenseTower') {
        towerStates.set(b.id, { attackTimer: 0 });
      }
    }
  }

  function endBattle() {
    battleActive = false;
    const result = getBattleResult();
    return result;
  }

  function isBattleActive() { return battleActive; }
  function getTimeLeft() { return battleTimer; }

  // Deploy troop at position (must be on map edge)
  function deployTroop(type, x, y) {
    if (!battleActive) return null;

    // Validate edge deployment
    const isEdge = x <= 0 || y <= 0 || x >= GridSystem.COLS - 1 || y >= GridSystem.ROWS - 1;
    if (!isEdge) return null;

    // Clamp to walkable position
    const spawnX = Math.max(0, Math.min(GridSystem.COLS - 1, x));
    const spawnY = Math.max(0, Math.min(GridSystem.ROWS - 1, y));

    const troop = EntityManager.createTroop(type, spawnX, spawnY, 1);
    if (troop) {
      troopsDeployed[type] = (troopsDeployed[type] || 0) + 1;
    }
    return troop;
  }

  function update(dt) {
    if (!battleActive) return;

    // Update battle timer
    battleTimer -= dt;
    if (battleTimer <= 0) {
      battleTimer = 0;
      endBattle();
      return;
    }

    // Update defense towers
    updateDefenseTowers(dt);

    // Count destroyed buildings
    const alive = EntityManager.getAliveBuildings();
    destroyedCount = totalEnemyBuildings - alive.length;

    // Check end conditions
    if (alive.length === 0) {
      // All buildings destroyed — victory
      endBattle();
      return;
    }

    const aliveTroops = EntityManager.getAliveTroops();
    if (aliveTroops.length === 0 && getTotalDeployed() > 0) {
      // All troops eliminated
      endBattle();
      return;
    }
  }

  function updateDefenseTowers(dt) {
    const towers = EntityManager.getAliveBuildings().filter(b => b.type === 'DefenseTower');
    const troops = EntityManager.getAliveTroops();

    if (troops.length === 0) return;

    for (const tower of towers) {
      let state = towerStates.get(tower.id);
      if (!state) {
        state = { attackTimer: 0 };
        towerStates.set(tower.id, state);
      }

      state.attackTimer += dt;

      const towerData = BuildingTypes.DefenseTower;
      const attackSpeed = towerData.attackSpeed || 1.0;
      const range = (towerData.range && towerData.range[tower.level]) || 5;
      const damage = (towerData.damage && towerData.damage[tower.level]) || 20;

      if (state.attackTimer >= attackSpeed) {
        // Find nearest troop in range
        let bestTarget = null;
        let bestDist = Infinity;

        const tcx = tower.getCenterX();
        const tcy = tower.getCenterY();

        for (const troop of troops) {
          const dist = Math.sqrt(
            (troop.x - tcx) ** 2 + (troop.y - tcy) ** 2
          );
          if (dist <= range && dist < bestDist) {
            bestDist = dist;
            bestTarget = troop;
          }
        }

        if (bestTarget) {
          state.attackTimer = 0;

          // Fire projectile
          EntityManager.addProjectile({
            x: tcx,
            y: tcy,
            targetX: bestTarget.x,
            targetY: bestTarget.y,
            speed: 8,
            damage: damage,
            target: bestTarget,
            type: 'cannonball'
          });
        }
      }
    }
  }

  function getTotalDeployed() {
    return Object.values(troopsDeployed).reduce((a, b) => a + b, 0);
  }

  function getBattleResult() {
    const destroyRatio = totalEnemyBuildings > 0 ? destroyedCount / totalEnemyBuildings : 0;
    let stars = 0;
    if (destroyRatio >= 0.5) stars = 1;
    if (destroyRatio >= 0.75) stars = 2;
    if (destroyRatio >= 1.0) stars = 3;

    const duration = Math.floor((Date.now() - battleStartTime) / 1000);

    return {
      result: stars > 0 ? 'win' : 'loss',
      stars,
      destroyRatio: Math.floor(destroyRatio * 100),
      buildingsDestroyed: destroyedCount,
      totalBuildings: totalEnemyBuildings,
      troopsDeployed,
      duration
    };
  }

  return {
    startBattle, endBattle, isBattleActive, getTimeLeft,
    deployTroop, update, getBattleResult, getTotalDeployed
  };
})();
