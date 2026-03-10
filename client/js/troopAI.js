/**
 * Buildro - Troop AI System
 * Controls troop behavior: target selection, pathfinding, movement, and attacking.
 *
 * AI State Machine:
 *   idle -> selectTarget -> moving -> attacking -> (target dies) -> selectTarget ...
 *
 * Target Selection:
 * - Giant: prioritizes DefenseTower buildings
 * - Barbarian/Archer: attacks nearest building
 * - If preferred target not found, falls back to nearest
 *
 * Movement:
 * - Uses A* pathfinding to navigate around buildings
 * - Recalculates path when target changes or troop gets stuck
 *
 * Attacking:
 * - Melee troops (Barbarian, Giant): move adjacent to target, attack on cooldown
 * - Ranged troops (Archer): stop within attack range, fire projectiles
 */

const TroopAI = (() => {

  const PATH_RECALC_INTERVAL = 1.0; // seconds between path recalculations

  function updateTroop(troop, dt) {
    if (troop.dead) return;

    switch (troop.state) {
      case 'moving':
        handleMoving(troop, dt);
        break;
      case 'attacking':
        handleAttacking(troop, dt);
        break;
      default:
        selectTarget(troop);
        break;
    }
  }

  function selectTarget(troop) {
    const buildings = EntityManager.getAliveBuildings();
    if (buildings.length === 0) {
      troop.state = 'idle';
      return;
    }

    let target = null;

    // Priority targeting for Giants
    if (troop.targetPreference === 'defense') {
      let bestDist = Infinity;
      for (const b of buildings) {
        if (b.type === 'DefenseTower') {
          const dist = distance(troop.x, troop.y, b.getCenterX(), b.getCenterY());
          if (dist < bestDist) {
            bestDist = dist;
            target = b;
          }
        }
      }
    }

    // Fallback: nearest building
    if (!target) {
      let bestDist = Infinity;
      for (const b of buildings) {
        const dist = distance(troop.x, troop.y, b.getCenterX(), b.getCenterY());
        if (dist < bestDist) {
          bestDist = dist;
          target = b;
        }
      }
    }

    if (target) {
      troop.target = target;
      calculatePath(troop);
      troop.state = 'moving';
    }
  }

  function calculatePath(troop) {
    if (!troop.target || troop.target.destroyed) return;

    const path = Pathfinding.findPathToBuilding(
      Math.round(troop.x),
      Math.round(troop.y),
      troop.target,
      troop.attackRange
    );

    troop.path = path;
    troop.pathIndex = 0;
    troop._pathTimer = 0;
  }

  function handleMoving(troop, dt) {
    // Check if target still alive
    if (!troop.target || troop.target.destroyed) {
      selectTarget(troop);
      return;
    }

    // Check if in attack range
    const dist = distance(troop.x, troop.y, troop.target.getCenterX(), troop.target.getCenterY());
    if (dist <= troop.attackRange + 0.5) {
      troop.state = 'attacking';
      troop.attackTimer = 0;
      return;
    }

    // Periodic path recalculation
    troop._pathTimer = (troop._pathTimer || 0) + dt;
    if (troop._pathTimer > PATH_RECALC_INTERVAL || !troop.path || troop.path.length === 0) {
      calculatePath(troop);
    }

    // Follow path
    if (troop.path && troop.pathIndex < troop.path.length) {
      const waypoint = troop.path[troop.pathIndex];
      const dx = waypoint.x - troop.x;
      const dy = waypoint.y - troop.y;
      const waypointDist = Math.sqrt(dx * dx + dy * dy);

      if (waypointDist < 0.2) {
        troop.pathIndex++;
      } else {
        const moveAmount = troop.movementSpeed * dt;
        troop.x += (dx / waypointDist) * moveAmount;
        troop.y += (dy / waypointDist) * moveAmount;
      }
    } else {
      // Path exhausted, recalculate or move directly
      const dx = troop.target.getCenterX() - troop.x;
      const dy = troop.target.getCenterY() - troop.y;
      const directDist = Math.sqrt(dx * dx + dy * dy);
      if (directDist > 0.1) {
        const moveAmount = troop.movementSpeed * dt;
        troop.x += (dx / directDist) * moveAmount;
        troop.y += (dy / directDist) * moveAmount;
      }
    }
  }

  function handleAttacking(troop, dt) {
    // Check if target destroyed
    if (!troop.target || troop.target.destroyed) {
      selectTarget(troop);
      return;
    }

    // Check if still in range
    const dist = distance(troop.x, troop.y, troop.target.getCenterX(), troop.target.getCenterY());
    if (dist > troop.attackRange + 1.5) {
      troop.state = 'moving';
      calculatePath(troop);
      return;
    }

    // Attack on cooldown
    troop.attackTimer += dt;
    if (troop.attackTimer >= troop.attackCooldown) {
      troop.attackTimer = 0;

      if (troop.isRanged) {
        // Fire projectile
        EntityManager.addProjectile({
          x: troop.x,
          y: troop.y,
          targetX: troop.target.getCenterX(),
          targetY: troop.target.getCenterY(),
          speed: 10,
          damage: troop.attackDamage,
          target: troop.target,
          type: 'arrow'
        });
      } else {
        // Melee: direct damage
        troop.target.takeDamage(troop.attackDamage);
      }
    }
  }

  function distance(x1, y1, x2, y2) {
    const dx = x1 - x2;
    const dy = y1 - y2;
    return Math.sqrt(dx * dx + dy * dy);
  }

  return { updateTroop, selectTarget };
})();
