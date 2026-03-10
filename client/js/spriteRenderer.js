/**
 * Buildro - Sprite Renderer
 * Generates and draws building/troop/effect sprites using Canvas primitives.
 * No external assets needed — everything is procedurally drawn.
 */

const SpriteRenderer = (() => {
  const spriteCache = new Map();

  function getCached(key, w, h, drawFn) {
    if (spriteCache.has(key)) return spriteCache.get(key);
    const offscreen = document.createElement('canvas');
    offscreen.width = w;
    offscreen.height = h;
    const octx = offscreen.getContext('2d');
    drawFn(octx, w, h);
    spriteCache.set(key, offscreen);
    return offscreen;
  }

  // ---- Building sprites ----

  function drawTownHall(ctx, w, h) {
    // Main structure
    ctx.fillStyle = '#8B4513';
    ctx.fillRect(w * 0.1, h * 0.3, w * 0.8, h * 0.65);
    // Roof
    ctx.fillStyle = '#DAA520';
    ctx.beginPath();
    ctx.moveTo(0, h * 0.35);
    ctx.lineTo(w * 0.5, 0);
    ctx.lineTo(w, h * 0.35);
    ctx.fill();
    // Door
    ctx.fillStyle = '#4a2800';
    ctx.fillRect(w * 0.35, h * 0.6, w * 0.3, h * 0.35);
    // Windows
    ctx.fillStyle = '#FFD700';
    ctx.fillRect(w * 0.15, h * 0.45, w * 0.15, h * 0.12);
    ctx.fillRect(w * 0.7, h * 0.45, w * 0.15, h * 0.12);
    // Star on top
    ctx.fillStyle = '#FFD700';
    ctx.beginPath();
    ctx.arc(w * 0.5, h * 0.15, w * 0.06, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawGoldMine(ctx, w, h) {
    // Mine shaft
    ctx.fillStyle = '#696969';
    ctx.fillRect(w * 0.15, h * 0.25, w * 0.7, h * 0.7);
    // Opening
    ctx.fillStyle = '#2F2F2F';
    ctx.beginPath();
    ctx.arc(w * 0.5, h * 0.55, w * 0.25, 0, Math.PI, true);
    ctx.fill();
    // Gold pile
    ctx.fillStyle = '#FFD700';
    ctx.beginPath();
    ctx.arc(w * 0.35, h * 0.82, w * 0.08, 0, Math.PI * 2);
    ctx.arc(w * 0.5, h * 0.78, w * 0.1, 0, Math.PI * 2);
    ctx.arc(w * 0.65, h * 0.82, w * 0.08, 0, Math.PI * 2);
    ctx.fill();
    // Pickaxe
    ctx.strokeStyle = '#8B4513';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(w * 0.65, h * 0.1);
    ctx.lineTo(w * 0.85, h * 0.4);
    ctx.stroke();
    ctx.fillStyle = '#A9A9A9';
    ctx.beginPath();
    ctx.moveTo(w * 0.6, h * 0.08);
    ctx.lineTo(w * 0.7, h * 0.08);
    ctx.lineTo(w * 0.68, h * 0.18);
    ctx.lineTo(w * 0.62, h * 0.18);
    ctx.fill();
  }

  function drawElixirCollector(ctx, w, h) {
    // Tank
    ctx.fillStyle = '#4B0082';
    ctx.fillRect(w * 0.2, h * 0.15, w * 0.6, h * 0.75);
    // Glass
    ctx.fillStyle = '#9932CC';
    ctx.globalAlpha = 0.7;
    ctx.fillRect(w * 0.25, h * 0.2, w * 0.5, h * 0.65);
    ctx.globalAlpha = 1;
    // Elixir level
    ctx.fillStyle = '#DA70D6';
    ctx.fillRect(w * 0.25, h * 0.45, w * 0.5, h * 0.4);
    // Bubbles
    ctx.fillStyle = '#EE82EE';
    ctx.beginPath();
    ctx.arc(w * 0.4, h * 0.55, w * 0.04, 0, Math.PI * 2);
    ctx.arc(w * 0.6, h * 0.5, w * 0.03, 0, Math.PI * 2);
    ctx.arc(w * 0.45, h * 0.4, w * 0.025, 0, Math.PI * 2);
    ctx.fill();
    // Top pipe
    ctx.fillStyle = '#696969';
    ctx.fillRect(w * 0.4, h * 0.05, w * 0.2, h * 0.12);
  }

  function drawBarracks(ctx, w, h) {
    // Main building
    ctx.fillStyle = '#8B0000';
    ctx.fillRect(w * 0.05, h * 0.25, w * 0.9, h * 0.7);
    // Roof
    ctx.fillStyle = '#A52A2A';
    ctx.beginPath();
    ctx.moveTo(0, h * 0.3);
    ctx.lineTo(w * 0.5, h * 0.05);
    ctx.lineTo(w, h * 0.3);
    ctx.fill();
    // Door
    ctx.fillStyle = '#4a0000';
    ctx.fillRect(w * 0.35, h * 0.55, w * 0.3, h * 0.4);
    // Sword emblem
    ctx.strokeStyle = '#FFD700';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(w * 0.5, h * 0.34);
    ctx.lineTo(w * 0.5, h * 0.52);
    ctx.moveTo(w * 0.4, h * 0.4);
    ctx.lineTo(w * 0.6, h * 0.4);
    ctx.stroke();
  }

  function drawDefenseTower(ctx, w, h) {
    // Tower base
    ctx.fillStyle = '#696969';
    ctx.fillRect(w * 0.2, h * 0.4, w * 0.6, h * 0.55);
    // Tower top
    ctx.fillStyle = '#808080';
    ctx.fillRect(w * 0.15, h * 0.25, w * 0.7, h * 0.18);
    // Crenellations
    ctx.fillStyle = '#A9A9A9';
    for (let i = 0; i < 4; i++) {
      ctx.fillRect(w * (0.15 + i * 0.2), h * 0.15, w * 0.1, h * 0.12);
    }
    // Arrow slit
    ctx.fillStyle = '#2F2F2F';
    ctx.fillRect(w * 0.45, h * 0.5, w * 0.1, h * 0.2);
    // Cannon
    ctx.fillStyle = '#333';
    ctx.fillRect(w * 0.35, h * 0.3, w * 0.3, h * 0.08);
  }

  function drawGoldStorage(ctx, w, h) {
    // Vault
    ctx.fillStyle = '#B8860B';
    ctx.fillRect(w * 0.1, h * 0.2, w * 0.8, h * 0.75);
    ctx.fillStyle = '#DAA520';
    ctx.fillRect(w * 0.15, h * 0.25, w * 0.7, h * 0.65);
    // Gold coins
    ctx.fillStyle = '#FFD700';
    ctx.beginPath();
    ctx.arc(w * 0.35, h * 0.7, w * 0.1, 0, Math.PI * 2);
    ctx.arc(w * 0.55, h * 0.65, w * 0.12, 0, Math.PI * 2);
    ctx.arc(w * 0.7, h * 0.72, w * 0.08, 0, Math.PI * 2);
    ctx.fill();
    // Lock
    ctx.fillStyle = '#696969';
    ctx.fillRect(w * 0.42, h * 0.35, w * 0.16, h * 0.15);
    ctx.beginPath();
    ctx.arc(w * 0.5, h * 0.35, w * 0.08, Math.PI, 0);
    ctx.stroke();
  }

  function drawElixirStorage(ctx, w, h) {
    // Tank body
    ctx.fillStyle = '#4B0082';
    ctx.beginPath();
    ctx.arc(w * 0.5, h * 0.55, w * 0.4, 0, Math.PI * 2);
    ctx.fill();
    // Glass
    ctx.fillStyle = '#9932CC';
    ctx.globalAlpha = 0.6;
    ctx.beginPath();
    ctx.arc(w * 0.5, h * 0.55, w * 0.33, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    // Elixir
    ctx.fillStyle = '#DA70D6';
    ctx.beginPath();
    ctx.arc(w * 0.5, h * 0.6, w * 0.25, 0, Math.PI);
    ctx.fill();
    // Top
    ctx.fillStyle = '#696969';
    ctx.fillRect(w * 0.35, h * 0.1, w * 0.3, h * 0.15);
  }

  const BUILDING_DRAWERS = {
    TownHall: drawTownHall,
    GoldMine: drawGoldMine,
    ElixirCollector: drawElixirCollector,
    Barracks: drawBarracks,
    DefenseTower: drawDefenseTower,
    GoldStorage: drawGoldStorage,
    ElixirStorage: drawElixirStorage
  };

  function getBuildingSprite(type, level, pixelW, pixelH) {
    const key = `building_${type}_${level}_${pixelW}x${pixelH}`;
    return getCached(key, pixelW, pixelH, (ctx, w, h) => {
      const drawer = BUILDING_DRAWERS[type];
      if (drawer) drawer(ctx, w, h);
      // Level badge
      if (level > 1) {
        ctx.fillStyle = '#FFD700';
        ctx.beginPath();
        ctx.arc(w - 10, 10, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#000';
        ctx.font = 'bold 10px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(level, w - 10, 10);
      }
    });
  }

  // ---- Troop sprites ----

  function drawBarbarian(ctx, w, h) {
    // Body
    ctx.fillStyle = '#DEB887';
    ctx.beginPath();
    ctx.arc(w * 0.5, h * 0.35, w * 0.25, 0, Math.PI * 2);
    ctx.fill();
    // Hair
    ctx.fillStyle = '#FFD700';
    ctx.beginPath();
    ctx.moveTo(w * 0.25, h * 0.3);
    ctx.lineTo(w * 0.5, h * 0.05);
    ctx.lineTo(w * 0.75, h * 0.3);
    ctx.fill();
    // Eyes
    ctx.fillStyle = '#000';
    ctx.fillRect(w * 0.38, h * 0.3, w * 0.06, h * 0.06);
    ctx.fillRect(w * 0.56, h * 0.3, w * 0.06, h * 0.06);
    // Angry mouth
    ctx.strokeStyle = '#000';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(w * 0.38, h * 0.45);
    ctx.lineTo(w * 0.62, h * 0.45);
    ctx.stroke();
    // Body
    ctx.fillStyle = '#DEB887';
    ctx.fillRect(w * 0.3, h * 0.55, w * 0.4, h * 0.3);
    // Sword
    ctx.fillStyle = '#C0C0C0';
    ctx.fillRect(w * 0.72, h * 0.3, w * 0.06, h * 0.45);
    ctx.fillStyle = '#8B4513';
    ctx.fillRect(w * 0.68, h * 0.7, w * 0.14, h * 0.06);
  }

  function drawArcher(ctx, w, h) {
    // Body
    ctx.fillStyle = '#FFDAB9';
    ctx.beginPath();
    ctx.arc(w * 0.5, h * 0.3, w * 0.2, 0, Math.PI * 2);
    ctx.fill();
    // Hair
    ctx.fillStyle = '#FF69B4';
    ctx.beginPath();
    ctx.arc(w * 0.5, h * 0.25, w * 0.22, Math.PI, 0);
    ctx.fill();
    // Eyes
    ctx.fillStyle = '#000';
    ctx.beginPath();
    ctx.arc(w * 0.4, h * 0.3, 2, 0, Math.PI * 2);
    ctx.arc(w * 0.6, h * 0.3, 2, 0, Math.PI * 2);
    ctx.fill();
    // Cape
    ctx.fillStyle = '#9932CC';
    ctx.fillRect(w * 0.3, h * 0.48, w * 0.4, h * 0.4);
    // Bow
    ctx.strokeStyle = '#8B4513';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(w * 0.8, h * 0.5, w * 0.2, -Math.PI * 0.4, Math.PI * 0.4);
    ctx.stroke();
    // String
    ctx.strokeStyle = '#DDD';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(w * 0.85, h * 0.32);
    ctx.lineTo(w * 0.85, h * 0.68);
    ctx.stroke();
  }

  function drawGiant(ctx, w, h) {
    // Body (large)
    ctx.fillStyle = '#D2691E';
    ctx.beginPath();
    ctx.arc(w * 0.5, h * 0.35, w * 0.3, 0, Math.PI * 2);
    ctx.fill();
    // Eyes
    ctx.fillStyle = '#FFF';
    ctx.beginPath();
    ctx.arc(w * 0.38, h * 0.3, w * 0.08, 0, Math.PI * 2);
    ctx.arc(w * 0.62, h * 0.3, w * 0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#000';
    ctx.beginPath();
    ctx.arc(w * 0.38, h * 0.3, w * 0.04, 0, Math.PI * 2);
    ctx.arc(w * 0.62, h * 0.3, w * 0.04, 0, Math.PI * 2);
    ctx.fill();
    // Body
    ctx.fillStyle = '#8B4513';
    ctx.fillRect(w * 0.2, h * 0.6, w * 0.6, h * 0.35);
    // Belt
    ctx.fillStyle = '#654321';
    ctx.fillRect(w * 0.2, h * 0.6, w * 0.6, h * 0.08);
    // Fists
    ctx.fillStyle = '#D2691E';
    ctx.beginPath();
    ctx.arc(w * 0.15, h * 0.7, w * 0.1, 0, Math.PI * 2);
    ctx.arc(w * 0.85, h * 0.7, w * 0.1, 0, Math.PI * 2);
    ctx.fill();
  }

  const TROOP_DRAWERS = {
    Barbarian: drawBarbarian,
    Archer: drawArcher,
    Giant: drawGiant
  };

  function getTroopSprite(type, pixelW, pixelH) {
    const key = `troop_${type}_${pixelW}x${pixelH}`;
    return getCached(key, pixelW, pixelH, (ctx, w, h) => {
      const drawer = TROOP_DRAWERS[type];
      if (drawer) drawer(ctx, w, h);
    });
  }

  // ---- Projectile ----
  function drawProjectile(ctx, x, y, type) {
    ctx.save();
    if (type === 'cannonball') {
      ctx.fillStyle = '#333';
      ctx.beginPath();
      ctx.arc(x, y, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FF4500';
      ctx.beginPath();
      ctx.arc(x - 2, y - 2, 2, 0, Math.PI * 2);
      ctx.fill();
    } else if (type === 'arrow') {
      ctx.strokeStyle = '#8B4513';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x - 6, y + 6);
      ctx.lineTo(x + 6, y - 6);
      ctx.stroke();
      ctx.fillStyle = '#A9A9A9';
      ctx.beginPath();
      ctx.moveTo(x + 6, y - 6);
      ctx.lineTo(x + 3, y - 2);
      ctx.lineTo(x + 2, y - 3);
      ctx.fill();
    }
    ctx.restore();
  }

  // ---- Health bar ----
  function drawHealthBar(ctx, x, y, w, current, max) {
    const ratio = Math.max(0, current / max);
    const barH = 4;

    ctx.fillStyle = '#333';
    ctx.fillRect(x, y, w, barH);

    const color = ratio > 0.6 ? '#0f0' : ratio > 0.3 ? '#ff0' : '#f00';
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w * ratio, barH);

    ctx.strokeStyle = '#000';
    ctx.lineWidth = 0.5;
    ctx.strokeRect(x, y, w, barH);
  }

  // ---- Explosion effect ----
  function drawExplosion(ctx, x, y, radius, progress) {
    const alpha = 1 - progress;
    ctx.save();
    ctx.globalAlpha = alpha;

    const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
    gradient.addColorStop(0, '#FFF');
    gradient.addColorStop(0.3, '#FF4500');
    gradient.addColorStop(0.6, '#FF6347');
    gradient.addColorStop(1, 'rgba(255,69,0,0)');

    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.globalAlpha = 1;
    ctx.restore();
  }

  // ---- Damage number ----
  function drawDamageNumber(ctx, x, y, damage, progress) {
    ctx.save();
    ctx.globalAlpha = 1 - progress;
    ctx.fillStyle = '#FF0000';
    ctx.font = 'bold 14px Arial';
    ctx.textAlign = 'center';
    ctx.fillText(`-${damage}`, x, y - progress * 30);
    ctx.restore();
  }

  return {
    getBuildingSprite,
    getTroopSprite,
    drawProjectile,
    drawHealthBar,
    drawExplosion,
    drawDamageNumber
  };
})();
