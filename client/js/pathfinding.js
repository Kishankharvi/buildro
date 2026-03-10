/**
 * Buildro - A* Pathfinding Algorithm
 *
 * HOW IT WORKS:
 * A* is a best-first search algorithm that finds the shortest path between two points.
 * It uses a heuristic (estimated distance to goal) plus the actual distance traveled
 * to prioritize which nodes to explore. This makes it much faster than BFS while still
 * guaranteeing the optimal path.
 *
 * Components:
 * - Open set: nodes to evaluate (priority queue by f-score)
 * - Closed set: already evaluated nodes
 * - g-score: actual cost from start to current node
 * - h-score: heuristic estimate from current to goal (Euclidean distance)
 * - f-score: g + h (total estimated cost)
 *
 * The algorithm explores the node with lowest f-score first, expanding neighbors
 * and updating paths when a shorter route is found. It terminates when the goal
 * is reached or no path exists.
 */

const Pathfinding = (() => {

  // Binary heap for efficient priority queue
  class MinHeap {
    constructor() { this.data = []; }

    push(node) {
      this.data.push(node);
      this._bubbleUp(this.data.length - 1);
    }

    pop() {
      const min = this.data[0];
      const last = this.data.pop();
      if (this.data.length > 0) {
        this.data[0] = last;
        this._sinkDown(0);
      }
      return min;
    }

    get size() { return this.data.length; }

    _bubbleUp(i) {
      while (i > 0) {
        const parent = (i - 1) >> 1;
        if (this.data[i].f < this.data[parent].f) {
          [this.data[i], this.data[parent]] = [this.data[parent], this.data[i]];
          i = parent;
        } else break;
      }
    }

    _sinkDown(i) {
      const len = this.data.length;
      while (true) {
        let smallest = i;
        const left = 2 * i + 1;
        const right = 2 * i + 2;
        if (left < len && this.data[left].f < this.data[smallest].f) smallest = left;
        if (right < len && this.data[right].f < this.data[smallest].f) smallest = right;
        if (smallest !== i) {
          [this.data[i], this.data[smallest]] = [this.data[smallest], this.data[i]];
          i = smallest;
        } else break;
      }
    }
  }

  // 8-directional neighbors (including diagonals)
  const DIRS = [
    { x: 0, y: -1, cost: 1 },    // up
    { x: 1, y: 0, cost: 1 },     // right
    { x: 0, y: 1, cost: 1 },     // down
    { x: -1, y: 0, cost: 1 },    // left
    { x: 1, y: -1, cost: 1.414 }, // up-right
    { x: 1, y: 1, cost: 1.414 },  // down-right
    { x: -1, y: 1, cost: 1.414 }, // down-left
    { x: -1, y: -1, cost: 1.414 } // up-left
  ];

  // Euclidean distance heuristic
  function heuristic(ax, ay, bx, by) {
    const dx = ax - bx;
    const dy = ay - by;
    return Math.sqrt(dx * dx + dy * dy);
  }

  /**
   * Find path from (sx, sy) to (gx, gy) using A*.
   * @param {number} sx - Start X (grid coords)
   * @param {number} sy - Start Y (grid coords)
   * @param {number} gx - Goal X (grid coords)
   * @param {number} gy - Goal Y (grid coords)
   * @param {number} maxIterations - Safety limit to prevent infinite loops
   * @returns {Array} Array of {x, y} waypoints, or empty array if no path
   */
  function findPath(sx, sy, gx, gy, maxIterations = 1000) {
    sx = Math.round(sx);
    sy = Math.round(sy);
    gx = Math.round(gx);
    gy = Math.round(gy);

    const cols = GridSystem.COLS;
    const rows = GridSystem.ROWS;

    // If goal is inside a building, find nearest walkable tile to goal
    if (!GridSystem.isWalkable(gx, gy)) {
      const nearest = findNearestWalkable(gx, gy);
      if (nearest) {
        gx = nearest.x;
        gy = nearest.y;
      } else {
        return [];
      }
    }

    if (sx === gx && sy === gy) return [{ x: gx, y: gy }];

    const openSet = new MinHeap();
    const closedSet = new Set();
    const gScores = new Map();
    const cameFrom = new Map();

    const startKey = `${sx},${sy}`;
    gScores.set(startKey, 0);

    openSet.push({
      x: sx, y: sy,
      g: 0,
      f: heuristic(sx, sy, gx, gy)
    });

    let iterations = 0;

    while (openSet.size > 0 && iterations < maxIterations) {
      iterations++;

      const current = openSet.pop();
      const cx = current.x;
      const cy = current.y;
      const currentKey = `${cx},${cy}`;

      // Goal reached
      if (cx === gx && cy === gy) {
        return reconstructPath(cameFrom, currentKey);
      }

      if (closedSet.has(currentKey)) continue;
      closedSet.add(currentKey);

      // Explore neighbors
      for (const dir of DIRS) {
        const nx = cx + dir.x;
        const ny = cy + dir.y;

        if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
        if (!GridSystem.isWalkable(nx, ny)) continue;

        const neighborKey = `${nx},${ny}`;
        if (closedSet.has(neighborKey)) continue;

        // For diagonal moves, ensure both adjacent cells are walkable (no corner cutting)
        if (dir.x !== 0 && dir.y !== 0) {
          if (!GridSystem.isWalkable(cx + dir.x, cy) || !GridSystem.isWalkable(cx, cy + dir.y)) {
            continue;
          }
        }

        const tentativeG = (gScores.get(currentKey) || 0) + dir.cost;

        if (tentativeG < (gScores.get(neighborKey) ?? Infinity)) {
          gScores.set(neighborKey, tentativeG);
          cameFrom.set(neighborKey, currentKey);

          openSet.push({
            x: nx, y: ny,
            g: tentativeG,
            f: tentativeG + heuristic(nx, ny, gx, gy)
          });
        }
      }
    }

    // No path found — try to get as close as possible
    return findPartialPath(cameFrom, gScores, gx, gy);
  }

  function reconstructPath(cameFrom, endKey) {
    const path = [];
    let key = endKey;
    while (key) {
      const [x, y] = key.split(',').map(Number);
      path.unshift({ x, y });
      key = cameFrom.get(key);
    }
    return path;
  }

  function findPartialPath(cameFrom, gScores, gx, gy) {
    // Find the explored node closest to goal
    let bestKey = null;
    let bestDist = Infinity;

    for (const [key] of gScores) {
      const [x, y] = key.split(',').map(Number);
      const dist = heuristic(x, y, gx, gy);
      if (dist < bestDist) {
        bestDist = dist;
        bestKey = key;
      }
    }

    if (bestKey) {
      return reconstructPath(cameFrom, bestKey);
    }
    return [];
  }

  function findNearestWalkable(x, y) {
    // Spiral search outward
    for (let r = 1; r < 10; r++) {
      for (let dx = -r; dx <= r; dx++) {
        for (let dy = -r; dy <= r; dy++) {
          if (Math.abs(dx) !== r && Math.abs(dy) !== r) continue; // Only check perimeter
          const nx = x + dx;
          const ny = y + dy;
          if (GridSystem.isWalkable(nx, ny)) {
            return { x: nx, y: ny };
          }
        }
      }
    }
    return null;
  }

  /**
   * Find path to the nearest tile adjacent to a building.
   * Used by troops to navigate to attack range of a building.
   */
  function findPathToBuilding(sx, sy, building, attackRange) {
    const bcx = building.position.x + building.size.w / 2;
    const bcy = building.position.y + building.size.h / 2;

    // Find nearest edge tile of the building within attack range
    const candidates = [];
    const range = Math.ceil(attackRange);

    for (let dx = -range; dx <= building.size.w + range; dx++) {
      for (let dy = -range; dy <= building.size.h + range; dy++) {
        const tx = Math.round(building.position.x + dx);
        const ty = Math.round(building.position.y + dy);

        if (!GridSystem.isWalkable(tx, ty)) continue;

        const dist = heuristic(tx, ty, bcx, bcy);
        if (dist <= attackRange + 1) {
          candidates.push({ x: tx, y: ty, dist: heuristic(sx, sy, tx, ty) });
        }
      }
    }

    if (candidates.length === 0) return [];

    // Sort by distance from troop, pick closest
    candidates.sort((a, b) => a.dist - b.dist);
    const target = candidates[0];

    return findPath(sx, sy, target.x, target.y);
  }

  return { findPath, findPathToBuilding, findNearestWalkable };
})();
