/**
 * Buildro - Grid System
 * Manages tile-based village grid with placement validation.
 * Supports drag-and-drop building placement with snap-to-grid.
 */

const GridSystem = (() => {
  const COLS = 32;
  const ROWS = 32;

  // Occupancy grid: 0 = empty, otherwise building id hash
  let grid = [];

  function init() {
    grid = [];
    for (let y = 0; y < ROWS; y++) {
      grid[y] = new Array(COLS).fill(0);
    }
  }

  function getGrid() { return grid; }

  // Mark tiles as occupied by a building
  function occupyTiles(bx, by, bw, bh, id) {
    const hash = hashId(id);
    for (let y = by; y < by + bh && y < ROWS; y++) {
      for (let x = bx; x < bx + bw && x < COLS; x++) {
        if (y >= 0 && x >= 0) grid[y][x] = hash;
      }
    }
  }

  // Free tiles
  function freeTiles(bx, by, bw, bh) {
    for (let y = by; y < by + bh && y < ROWS; y++) {
      for (let x = bx; x < bx + bw && x < COLS; x++) {
        if (y >= 0 && x >= 0) grid[y][x] = 0;
      }
    }
  }

  // Check if area is free
  function canPlace(bx, by, bw, bh) {
    if (bx < 0 || by < 0 || bx + bw > COLS || by + bh > ROWS) return false;
    for (let y = by; y < by + bh; y++) {
      for (let x = bx; x < bx + bw; x++) {
        if (grid[y][x] !== 0) return false;
      }
    }
    return true;
  }

  // Check if tile is walkable (not occupied by a building)
  function isWalkable(x, y) {
    if (x < 0 || y < 0 || x >= COLS || y >= ROWS) return false;
    return grid[y][x] === 0;
  }

  // Simple numeric hash for id
  function hashId(id) {
    if (typeof id === 'number') return id || 1;
    let hash = 0;
    const str = String(id);
    for (let i = 0; i < str.length; i++) {
      hash = ((hash << 5) - hash) + str.charCodeAt(i);
      hash |= 0;
    }
    return hash || 1;
  }

  // Rebuild occupancy grid from buildings list
  function rebuildFromBuildings(buildings) {
    init();
    for (const b of buildings) {
      if (b.destroyed) continue;
      const size = b.size || BuildingTypes[b.type]?.size || { w: 2, h: 2 };
      occupyTiles(b.position.x, b.position.y, size.w, size.h, b.id);
    }
  }

  // Get building at grid position
  function getBuildingAt(gx, gy, buildings) {
    for (const b of buildings) {
      if (b.destroyed) continue;
      const size = b.size || { w: 2, h: 2 };
      if (gx >= b.position.x && gx < b.position.x + size.w &&
          gy >= b.position.y && gy < b.position.y + size.h) {
        return b;
      }
    }
    return null;
  }

  return {
    COLS, ROWS,
    init, getGrid, occupyTiles, freeTiles, canPlace, isWalkable,
    rebuildFromBuildings, getBuildingAt
  };
})();
