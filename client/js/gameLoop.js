/**
 * Buildro - Main Game Loop
 * Uses requestAnimationFrame for smooth 60fps rendering.
 * Separates UPDATE (game logic) from RENDER (drawing) for clean architecture.
 *
 * Loop phases:
 * 1. Calculate delta time
 * 2. Process input
 * 3. Update all entities (buildings, troops, projectiles, effects)
 * 4. Update combat system (if battle active)
 * 5. Clear canvas
 * 6. Render grid
 * 7. Render all entities
 * 8. Render UI overlays
 * 9. Request next frame
 */

const GameLoop = (() => {
  let lastTime = 0;
  let running = false;
  let villageData = null;
  let username = '';
  let trophies = 0;

  function start() {
    running = true;
    lastTime = performance.now();
    requestAnimationFrame(loop);
  }

  function stop() {
    running = false;
  }

  function loop(timestamp) {
    if (!running) return;

    const dt = Math.min((timestamp - lastTime) / 1000, 0.05); // Cap at 50ms
    lastTime = timestamp;

    update(dt);
    render();

    requestAnimationFrame(loop);
  }

  // ---- UPDATE ----
  function update(dt) {
    const screen = UISystem.getCurrentScreen();

    if (screen === 'village') {
      // Simulate resource production
      ResourceManager.simulateProduction(EntityManager.getBuildings());

      // Update entities (upgrade timers, etc.)
      EntityManager.updateAll(dt);

      // Update resource display
      const res = ResourceManager.getResources();
      UISystem.updateResourceDisplay(res, trophies, username);
    }

    if (screen === 'battle') {
      // Update battle
      CombatSystem.update(dt);
      EntityManager.updateAll(dt);

      // Check battle end
      if (!CombatSystem.isBattleActive() && CombatSystem.getTotalDeployed() > 0) {
        handleBattleEnd();
      }
    }
  }

  // ---- RENDER ----
  function render() {
    const screen = UISystem.getCurrentScreen();
    if (screen === 'login' || screen === 'battleResult') return;

    Renderer.clear();

    if (screen === 'village') {
      Renderer.drawGrid(UISystem.getPlacementPreview());
      EntityManager.renderAll();
    }

    if (screen === 'battle') {
      Renderer.drawGrid();
      Renderer.drawDeploymentZone();
      EntityManager.renderAll();
      Renderer.drawBattleTimer(CombatSystem.getTimeLeft());
    }
  }

  // ---- Village loading ----
  async function loadVillage() {
    try {
      const data = await Network.getVillage();
      villageData = data;
      username = data.username;
      trophies = data.trophies;

      // Init resources
      ResourceManager.init(data.resources);

      // Clear and load buildings
      EntityManager.reset();
      GridSystem.init();

      for (const b of data.village.buildings) {
        EntityManager.addBuilding(b);
      }

      GridSystem.rebuildFromBuildings(EntityManager.getBuildings());

      // Update UI
      UISystem.updateResourceDisplay(data.resources, data.trophies, data.username);
      UISystem.updateTroopCounts(data.village.troops);

      // Center camera
      const canvas = Renderer.getCanvas();
      const ts = Renderer.getTileSize();
      Renderer.setCamera({
        x: canvas.width / 2 - (GridSystem.COLS * ts) / 2,
        y: canvas.height / 2 - (GridSystem.ROWS * ts) / 2
      });
    } catch (err) {
      console.error('Failed to load village:', err);
      UISystem.showNotification('Failed to load village');
    }
  }

  // ---- Battle end ----
  async function handleBattleEnd() {
    const result = CombatSystem.getBattleResult();
    const bData = UISystem.getBattleData();

    if (bData) {
      try {
        const serverResult = await Network.submitBattleResult({
          defenderId: bData.opponent.id,
          buildingsDestroyed: result.buildingsDestroyed,
          totalBuildings: result.totalBuildings,
          troopsDeployed: result.troopsDeployed,
          duration: result.duration
        });

        Network.emitBattleResult({
          defenderId: bData.opponent.id,
          result: serverResult.result
        });

        UISystem.showBattleResult({
          ...result,
          loot: serverResult.loot,
          trophyChange: serverResult.trophyChange
        });
      } catch (err) {
        UISystem.showBattleResult(result);
      }
    } else {
      UISystem.showBattleResult(result);
    }
  }

  return { start, stop, loadVillage };
})();
