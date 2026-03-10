/**
 * Buildro - Resource Manager
 * Handles client-side resource tracking, production simulation, and storage caps.
 */

const ResourceManager = (() => {
  let resources = { gold: 500, elixir: 500 };
  let lastUpdate = Date.now();

  function init(res) {
    resources = { gold: res?.gold || 500, elixir: res?.elixir || 500 };
    lastUpdate = Date.now();
  }

  function getResources() {
    return { ...resources };
  }

  function setResources(res) {
    resources.gold = res.gold;
    resources.elixir = res.elixir;
  }

  function canAfford(goldCost, elixirCost) {
    return resources.gold >= goldCost && resources.elixir >= elixirCost;
  }

  function spend(goldCost, elixirCost) {
    if (!canAfford(goldCost, elixirCost)) return false;
    resources.gold -= goldCost;
    resources.elixir -= elixirCost;
    return true;
  }

  function add(gold, elixir) {
    resources.gold += gold;
    resources.elixir += elixir;
  }

  // Simulate resource production client-side (between server syncs)
  function simulateProduction(buildings) {
    const now = Date.now();
    const minutes = (now - lastUpdate) / 60000;
    lastUpdate = now;

    if (minutes < 0.01) return;

    let goldRate = 0;
    let elixirRate = 0;
    let goldCap = 5000;
    let elixirCap = 5000;

    for (const b of buildings) {
      if (b.destroyed) continue;
      if (b.type === 'GoldMine') {
        const rates = BuildingTypes.GoldMine.productionPerMin;
        goldRate += (rates && rates[b.level]) || 10 * b.level;
      } else if (b.type === 'ElixirCollector') {
        const rates = BuildingTypes.ElixirCollector.productionPerMin;
        elixirRate += (rates && rates[b.level]) || 10 * b.level;
      } else if (b.type === 'GoldStorage') {
        const caps = BuildingTypes.GoldStorage.capacity;
        goldCap += (caps && caps[b.level]) || 5000 * b.level;
      } else if (b.type === 'ElixirStorage') {
        const caps = BuildingTypes.ElixirStorage.capacity;
        elixirCap += (caps && caps[b.level]) || 5000 * b.level;
      }
    }

    resources.gold = Math.min(Math.floor(resources.gold + goldRate * minutes), goldCap);
    resources.elixir = Math.min(Math.floor(resources.elixir + elixirRate * minutes), elixirCap);
  }

  return {
    init, getResources, setResources, canAfford, spend, add, simulateProduction
  };
})();
