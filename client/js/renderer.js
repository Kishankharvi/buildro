/**
 * Buildro - Canvas Rendering Engine
 * Handles all drawing: grid, buildings, troops, projectiles, effects.
 * Uses camera system for pan/zoom.
 */

const Renderer = (() => {
  let canvas, ctx;
  let camera = { x: 0, y: 0, zoom: 1 };
  const TILE_SIZE = 32;
  const GRID_COLS = 32;
  const GRID_ROWS = 32;

  function init(canvasEl) {
    canvas = canvasEl;
    ctx = canvas.getContext('2d');
    resize();
    window.addEventListener('resize', resize);
  }

  function resize() {
    canvas.width = canvas.parentElement.clientWidth;
    canvas.height = canvas.parentElement.clientHeight;
  }

  function getCtx() { return ctx; }
  function getCanvas() { return canvas; }
  function getCamera() { return camera; }
  function setCamera(c) { Object.assign(camera, c); }

  function getTileSize() { return TILE_SIZE * camera.zoom; }
  function getGridSize() { return { cols: GRID_COLS, rows: GRID_ROWS }; }

  // Convert screen coordinates to grid coordinates
  function screenToGrid(sx, sy) {
    const ts = getTileSize();
    const gx = Math.floor((sx - camera.x) / ts);
    const gy = Math.floor((sy - camera.y) / ts);
    return { x: gx, y: gy };
  }

  // Convert grid coordinates to screen coordinates
  function gridToScreen(gx, gy) {
    const ts = getTileSize();
    return {
      x: gx * ts + camera.x,
      y: gy * ts + camera.y
    };
  }

  function clear() {
    ctx.fillStyle = '#3a7d3a';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }

  function drawGrid(highlightCells) {
    const ts = getTileSize();

    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.lineWidth = 0.5;

    const startX = Math.max(0, Math.floor(-camera.x / ts));
    const startY = Math.max(0, Math.floor(-camera.y / ts));
    const endX = Math.min(GRID_COLS, Math.ceil((canvas.width - camera.x) / ts));
    const endY = Math.min(GRID_ROWS, Math.ceil((canvas.height - camera.y) / ts));

    for (let x = startX; x <= endX; x++) {
      const sx = x * ts + camera.x;
      ctx.beginPath();
      ctx.moveTo(sx, startY * ts + camera.y);
      ctx.lineTo(sx, endY * ts + camera.y);
      ctx.stroke();
    }
    for (let y = startY; y <= endY; y++) {
      const sy = y * ts + camera.y;
      ctx.beginPath();
      ctx.moveTo(startX * ts + camera.x, sy);
      ctx.lineTo(endX * ts + camera.x, sy);
      ctx.stroke();
    }

    // Highlight cells (for placement preview)
    if (highlightCells) {
      const { x, y, w, h, valid } = highlightCells;
      const pos = gridToScreen(x, y);
      ctx.fillStyle = valid ? 'rgba(0,255,0,0.3)' : 'rgba(255,0,0,0.3)';
      ctx.fillRect(pos.x, pos.y, w * ts, h * ts);
      ctx.strokeStyle = valid ? '#0f0' : '#f00';
      ctx.lineWidth = 2;
      ctx.strokeRect(pos.x, pos.y, w * ts, h * ts);
    }
  }

  function drawBuilding(building) {
    const ts = getTileSize();
    const size = building.size || { w: 2, h: 2 };
    const pos = gridToScreen(building.position.x, building.position.y);
    const pw = size.w * ts;
    const ph = size.h * ts;

    // Frustum culling
    if (pos.x + pw < 0 || pos.x > canvas.width || pos.y + ph < 0 || pos.y > canvas.height) return;

    const sprite = SpriteRenderer.getBuildingSprite(building.type, Math.floor(pw), Math.floor(ph));
    ctx.drawImage(sprite, pos.x, pos.y, pw, ph);

    // Health bar
    if (building.health < building.maxHealth) {
      SpriteRenderer.drawHealthBar(ctx, pos.x, pos.y - 8, pw, building.health, building.maxHealth);
    }

    // Upgrade indicator
    if (building.upgrading) {
      ctx.fillStyle = 'rgba(0,0,0,0.4)';
      ctx.fillRect(pos.x, pos.y, pw, ph);
      ctx.fillStyle = '#FFD700';
      ctx.font = `bold ${Math.floor(ts * 0.4)}px Arial`;
      ctx.textAlign = 'center';
      ctx.fillText('⚒', pos.x + pw / 2, pos.y + ph / 2 + 5);
    }
  }

  function drawTroop(troop) {
    const ts = getTileSize();
    const size = ts * 0.8;
    const sx = troop.x * ts + camera.x;
    const sy = troop.y * ts + camera.y;

    // Frustum culling
    if (sx + size < 0 || sx > canvas.width || sy + size < 0 || sy > canvas.height) return;

    const sprite = SpriteRenderer.getTroopSprite(troop.type, Math.floor(size), Math.floor(size));
    ctx.drawImage(sprite, sx - size / 2, sy - size / 2, size, size);

    // Health bar
    SpriteRenderer.drawHealthBar(ctx, sx - size / 2, sy - size / 2 - 8, size, troop.health, troop.maxHealth);
  }

  function drawProjectiles(projectiles) {
    for (const p of projectiles) {
      const sx = p.x * getTileSize() + camera.x;
      const sy = p.y * getTileSize() + camera.y;
      SpriteRenderer.drawProjectile(ctx, sx, sy, p.type || 'cannonball');
    }
  }

  function drawEffects(effects) {
    for (const e of effects) {
      const sx = e.x * getTileSize() + camera.x;
      const sy = e.y * getTileSize() + camera.y;
      if (e.type === 'explosion') {
        SpriteRenderer.drawExplosion(ctx, sx, sy, e.radius * getTileSize(), e.progress);
      } else if (e.type === 'damage') {
        SpriteRenderer.drawDamageNumber(ctx, sx, sy, e.value, e.progress);
      }
    }
  }

  function drawBattleTimer(timeLeft) {
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillRect(canvas.width / 2 - 50, 10, 100, 30);
    ctx.fillStyle = '#FFF';
    ctx.font = 'bold 18px Arial';
    ctx.textAlign = 'center';
    const mins = Math.floor(timeLeft / 60);
    const secs = Math.floor(timeLeft % 60);
    ctx.fillText(`${mins}:${secs.toString().padStart(2, '0')}`, canvas.width / 2, 32);
  }

  function drawDeploymentZone() {
    const ts = getTileSize();
    ctx.save();
    ctx.strokeStyle = 'rgba(255,0,0,0.5)';
    ctx.setLineDash([8, 4]);
    ctx.lineWidth = 2;

    // Top edge
    ctx.strokeRect(camera.x, camera.y - ts, GRID_COLS * ts, ts);
    // Bottom edge
    ctx.strokeRect(camera.x, GRID_ROWS * ts + camera.y, GRID_COLS * ts, ts);
    // Left edge
    ctx.strokeRect(camera.x - ts, camera.y, ts, GRID_ROWS * ts);
    // Right edge
    ctx.strokeRect(GRID_COLS * ts + camera.x, camera.y, ts, GRID_ROWS * ts);

    ctx.setLineDash([]);
    ctx.restore();
  }

  return {
    init, resize, clear, getCtx, getCanvas, getCamera, setCamera,
    getTileSize, getGridSize, screenToGrid, gridToScreen,
    drawGrid, drawBuilding, drawTroop, drawProjectiles, drawEffects,
    drawBattleTimer, drawDeploymentZone
  };
})();
