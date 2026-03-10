/**
 * Buildro - Main Entry Point
 * Initializes all systems and handles global input events.
 */

(function () {
  'use strict';

  // ---- Input State ----
  let isDragging = false;
  let dragStartX = 0;
  let dragStartY = 0;
  let cameraStartX = 0;
  let cameraStartY = 0;

  window.addEventListener('DOMContentLoaded', () => {
    const canvas = document.getElementById('game-canvas');

    // Initialize systems
    Renderer.init(canvas);
    GridSystem.init();
    UISystem.init();

    // Check for existing session
    if (Network.getToken()) {
      UISystem.showScreen('village');
      Network.connectSocket();
      GameLoop.loadVillage();
    } else {
      UISystem.showScreen('login');
    }

    // Start game loop
    GameLoop.start();

    // ---- Mouse Input ----
    canvas.addEventListener('mousedown', (e) => {
      const screen = UISystem.getCurrentScreen();

      if (screen === 'village') {
        if (UISystem.isPlacementMode()) {
          // Place building
          const grid = Renderer.screenToGrid(e.offsetX, e.offsetY);
          UISystem.confirmPlacement(grid.x, grid.y);
          return;
        }

        // Check if clicked on building
        const grid = Renderer.screenToGrid(e.offsetX, e.offsetY);
        const building = GridSystem.getBuildingAt(grid.x, grid.y, EntityManager.getBuildings());
        if (building) {
          UISystem.showBuildingInfo(building);
          return;
        } else {
          UISystem.hideBuildingInfo();
        }

        // Start camera drag
        isDragging = true;
        dragStartX = e.clientX;
        dragStartY = e.clientY;
        const cam = Renderer.getCamera();
        cameraStartX = cam.x;
        cameraStartY = cam.y;
      }

      if (screen === 'battle') {
        const troopType = UISystem.getSelectedTroopForDeploy();
        if (!troopType) return;

        const grid = Renderer.screenToGrid(e.offsetX, e.offsetY);

        // Must deploy on edges
        const isEdge = grid.x <= 0 || grid.y <= 0 ||
                        grid.x >= GridSystem.COLS - 1 || grid.y >= GridSystem.ROWS - 1;
        if (!isEdge) {
          UISystem.showNotification('Deploy troops on map edges!');
          return;
        }

        if (UISystem.consumeDeployTroop(troopType)) {
          CombatSystem.deployTroop(troopType, grid.x, grid.y);
        }
      }
    });

    canvas.addEventListener('mousemove', (e) => {
      if (isDragging) {
        const dx = e.clientX - dragStartX;
        const dy = e.clientY - dragStartY;
        Renderer.setCamera({
          x: cameraStartX + dx,
          y: cameraStartY + dy
        });
      }

      // Placement preview
      if (UISystem.isPlacementMode()) {
        const grid = Renderer.screenToGrid(e.offsetX, e.offsetY);
        UISystem.updatePlacementPreview(grid.x, grid.y);
      }
    });

    canvas.addEventListener('mouseup', () => {
      isDragging = false;
    });

    canvas.addEventListener('mouseleave', () => {
      isDragging = false;
    });

    // Zoom with mouse wheel
    canvas.addEventListener('wheel', (e) => {
      e.preventDefault();
      const cam = Renderer.getCamera();
      const zoomFactor = e.deltaY > 0 ? 0.9 : 1.1;
      const newZoom = Math.max(0.3, Math.min(3, cam.zoom * zoomFactor));

      // Zoom toward mouse position
      const mx = e.offsetX;
      const my = e.offsetY;
      const scale = newZoom / cam.zoom;

      Renderer.setCamera({
        x: mx - (mx - cam.x) * scale,
        y: my - (my - cam.y) * scale,
        zoom: newZoom
      });
    });

    // ---- Touch Input (Mobile) ----
    let touchStartDist = 0;
    let touchStartZoom = 1;

    canvas.addEventListener('touchstart', (e) => {
      e.preventDefault();
      if (e.touches.length === 1) {
        const touch = e.touches[0];
        const rect = canvas.getBoundingClientRect();
        const offsetX = touch.clientX - rect.left;
        const offsetY = touch.clientY - rect.top;

        const screen = UISystem.getCurrentScreen();

        if (screen === 'battle') {
          const troopType = UISystem.getSelectedTroopForDeploy();
          if (troopType) {
            const grid = Renderer.screenToGrid(offsetX, offsetY);
            const isEdge = grid.x <= 0 || grid.y <= 0 ||
                            grid.x >= GridSystem.COLS - 1 || grid.y >= GridSystem.ROWS - 1;
            if (isEdge && UISystem.consumeDeployTroop(troopType)) {
              CombatSystem.deployTroop(troopType, grid.x, grid.y);
              return;
            }
          }
        }

        if (screen === 'village' && UISystem.isPlacementMode()) {
          const grid = Renderer.screenToGrid(offsetX, offsetY);
          UISystem.confirmPlacement(grid.x, grid.y);
          return;
        }

        isDragging = true;
        dragStartX = touch.clientX;
        dragStartY = touch.clientY;
        const cam = Renderer.getCamera();
        cameraStartX = cam.x;
        cameraStartY = cam.y;
      } else if (e.touches.length === 2) {
        isDragging = false;
        const dx = e.touches[0].clientX - e.touches[1].clientX;
        const dy = e.touches[0].clientY - e.touches[1].clientY;
        touchStartDist = Math.sqrt(dx * dx + dy * dy);
        touchStartZoom = Renderer.getCamera().zoom;
      }
    }, { passive: false });

    canvas.addEventListener('touchmove', (e) => {
      e.preventDefault();
      if (e.touches.length === 1 && isDragging) {
        const touch = e.touches[0];
        const dx = touch.clientX - dragStartX;
        const dy = touch.clientY - dragStartY;
        Renderer.setCamera({
          x: cameraStartX + dx,
          y: cameraStartY + dy
        });
      } else if (e.touches.length === 2) {
        const dx = e.touches[0].clientX - e.touches[1].clientX;
        const dy = e.touches[0].clientY - e.touches[1].clientY;
        const dist = Math.sqrt(dx * dx + dy * dy);
        const scale = dist / touchStartDist;
        const newZoom = Math.max(0.3, Math.min(3, touchStartZoom * scale));
        Renderer.setCamera({ zoom: newZoom });
      }
    }, { passive: false });

    canvas.addEventListener('touchend', () => {
      isDragging = false;
    });

    // Keyboard shortcuts
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        UISystem.cancelPlacement();
        UISystem.hideBuildingInfo();
      }
    });
  });
})();
