/**
 * Buildro - Entity Manager
 * Central registry for all game entities: buildings, troops, projectiles, effects.
 * Uses object pooling for performance.
 */

const EntityManager = (() => {
  let buildings = [];
  let troops = [];
  let projectiles = [];
  let effects = [];

  // Object pools
  const troopPool = [];
  const projectilePool = [];
  const effectPool = [];

  function reset() {
    buildings = [];
    troops = [];
    projectiles = [];
    effects = [];
  }

  // ---- Buildings ----
  function addBuilding(b) {
    const building = {
      id: b._id || b.id || `b_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      type: b.type,
      level: b.level || 1,
      health: b.health,
      maxHealth: b.maxHealth || b.health,
      position: { x: b.position.x, y: b.position.y },
      size: b.size || BuildingTypes[b.type]?.size || { w: 2, h: 2 },
      upgrading: b.upgrading || false,
      upgradeFinishTime: b.upgradeFinishTime ? new Date(b.upgradeFinishTime) : null,
      destroyed: false,

      update(dt) {
        // Check upgrade completion
        if (this.upgrading && this.upgradeFinishTime && Date.now() >= this.upgradeFinishTime.getTime()) {
          this.level++;
          const typeData = BuildingTypes[this.type];
          if (typeData && typeData.levels[this.level]) {
            this.maxHealth = typeData.levels[this.level].health;
            this.health = this.maxHealth;
          }
          this.upgrading = false;
          this.upgradeFinishTime = null;
        }
      },

      render() {
        Renderer.drawBuilding(this);
      },

      takeDamage(amount) {
        this.health = Math.max(0, this.health - amount);
        // Spawn damage number effect
        addEffect({
          type: 'damage',
          x: this.position.x + this.size.w / 2,
          y: this.position.y,
          value: amount,
          progress: 0,
          duration: 0.8
        });
        if (this.health <= 0) {
          this.destroyed = true;
          // Explosion effect
          addEffect({
            type: 'explosion',
            x: this.position.x + this.size.w / 2,
            y: this.position.y + this.size.h / 2,
            radius: Math.max(this.size.w, this.size.h),
            progress: 0,
            duration: 0.6
          });
        }
      },

      getCenterX() { return this.position.x + this.size.w / 2; },
      getCenterY() { return this.position.y + this.size.h / 2; }
    };
    buildings.push(building);
    return building;
  }

  function getBuildings() { return buildings; }
  function getAliveBuildings() { return buildings.filter(b => !b.destroyed); }

  function removeDestroyedBuildings() {
    buildings = buildings.filter(b => !b.destroyed);
  }

  // ---- Troops ----
  function createTroop(type, x, y, level) {
    level = level || 1;
    const typeData = TroopTypes[type];
    if (!typeData) return null;
    const stats = typeData.levels[level] || typeData.levels[1];

    let troop = troopPool.pop();
    if (!troop) {
      troop = {};
    }

    Object.assign(troop, {
      id: `t_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      type,
      level,
      x, y,
      health: stats.health,
      maxHealth: stats.health,
      attackDamage: stats.attackDamage,
      movementSpeed: stats.movementSpeed,
      attackRange: stats.attackRange,
      attackCooldown: stats.attackCooldown,
      targetPreference: typeData.targetPreference,
      isRanged: typeData.isRanged,
      dead: false,
      attackTimer: 0,
      target: null,
      path: [],
      pathIndex: 0,
      state: 'moving', // 'moving', 'attacking', 'dead'

      update(dt) {
        TroopAI.updateTroop(this, dt);
      },

      render() {
        if (!this.dead) Renderer.drawTroop(this);
      },

      takeDamage(amount) {
        this.health = Math.max(0, this.health - amount);
        addEffect({
          type: 'damage',
          x: this.x,
          y: this.y - 0.5,
          value: amount,
          progress: 0,
          duration: 0.6
        });
        if (this.health <= 0) {
          this.dead = true;
          this.state = 'dead';
          addEffect({
            type: 'explosion',
            x: this.x,
            y: this.y,
            radius: 0.5,
            progress: 0,
            duration: 0.4
          });
        }
      }
    });

    troops.push(troop);
    return troop;
  }

  function getTroops() { return troops; }
  function getAliveTroops() { return troops.filter(t => !t.dead); }

  function removeDeadTroops() {
    const dead = troops.filter(t => t.dead);
    troops = troops.filter(t => !t.dead);
    for (const d of dead) {
      troopPool.push(d); // return to pool
    }
  }

  // ---- Projectiles ----
  function addProjectile(p) {
    let proj = projectilePool.pop();
    if (!proj) proj = {};

    Object.assign(proj, {
      x: p.x,
      y: p.y,
      targetX: p.targetX,
      targetY: p.targetY,
      speed: p.speed || 8,
      damage: p.damage || 20,
      target: p.target,
      type: p.type || 'cannonball',
      done: false,

      update(dt) {
        const dx = this.targetX - this.x;
        const dy = this.targetY - this.y;
        const dist = Math.sqrt(dx * dx + dy * dy);

        if (dist < 0.2) {
          // Hit
          if (this.target && !this.target.dead) {
            this.target.takeDamage(this.damage);
          }
          this.done = true;
          return;
        }

        const move = this.speed * dt;
        this.x += (dx / dist) * move;
        this.y += (dy / dist) * move;

        // Update target position if target moved
        if (this.target && !this.target.dead) {
          this.targetX = this.target.x || this.target.getCenterX?.() || this.targetX;
          this.targetY = this.target.y || this.target.getCenterY?.() || this.targetY;
        }
      }
    });

    projectiles.push(proj);
    return proj;
  }

  function getProjectiles() { return projectiles; }

  function removeFinishedProjectiles() {
    const done = projectiles.filter(p => p.done);
    projectiles = projectiles.filter(p => !p.done);
    for (const d of done) projectilePool.push(d);
  }

  // ---- Effects ----
  function addEffect(e) {
    let eff = effectPool.pop();
    if (!eff) eff = {};

    Object.assign(eff, {
      type: e.type,
      x: e.x,
      y: e.y,
      radius: e.radius || 1,
      value: e.value || 0,
      progress: 0,
      duration: e.duration || 1,
      done: false,

      update(dt) {
        this.progress += dt / this.duration;
        if (this.progress >= 1) this.done = true;
      }
    });

    effects.push(eff);
    return eff;
  }

  function getEffects() { return effects; }

  function removeFinishedEffects() {
    const done = effects.filter(e => e.done);
    effects = effects.filter(e => !e.done);
    for (const d of done) effectPool.push(d);
  }

  // ---- Global update & render ----
  function updateAll(dt) {
    for (const b of buildings) if (!b.destroyed) b.update(dt);
    for (const t of troops) if (!t.dead) t.update(dt);
    for (const p of projectiles) if (!p.done) p.update(dt);
    for (const e of effects) if (!e.done) e.update(dt);

    // Cleanup
    removeFinishedProjectiles();
    removeFinishedEffects();
  }

  function renderAll() {
    // Buildings first (bottom layer)
    for (const b of buildings) if (!b.destroyed) b.render();
    // Troops
    for (const t of troops) if (!t.dead) t.render();
    // Projectiles
    Renderer.drawProjectiles(projectiles.filter(p => !p.done));
    // Effects on top
    Renderer.drawEffects(effects.filter(e => !e.done));
  }

  return {
    reset,
    addBuilding, getBuildings, getAliveBuildings, removeDestroyedBuildings,
    createTroop, getTroops, getAliveTroops, removeDeadTroops,
    addProjectile, getProjectiles, removeFinishedProjectiles,
    addEffect, getEffects, removeFinishedEffects,
    updateAll, renderAll
  };
})();
