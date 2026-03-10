/**
 * Buildro - UI System
 * Manages all HUD elements: resource bar, build menu, troop training, battle screens.
 * Renders HTML overlays that interact with the Canvas game.
 */

const UISystem = (() => {
  let currentScreen = 'login'; // 'login', 'village', 'battle', 'battleResult'
  let selectedBuildingType = null;
  let placementMode = false;
  let placementPreview = null;
  let selectedBuilding = null;
  let battleData = null;
  let selectedTroopForDeploy = null;
  let availableTroopsForBattle = {};
  let notifications = [];

  // Cached DOM elements
  let els = {};

  function init() {
    els = {
      loginScreen: document.getElementById('login-screen'),
      villageScreen: document.getElementById('village-screen'),
      battleScreen: document.getElementById('battle-screen'),
      battleResultScreen: document.getElementById('battle-result-screen'),
      // Login
      loginUsername: document.getElementById('login-username'),
      loginPassword: document.getElementById('login-password'),
      loginBtn: document.getElementById('login-btn'),
      registerBtn: document.getElementById('register-btn'),
      loginError: document.getElementById('login-error'),
      // HUD
      goldDisplay: document.getElementById('gold-display'),
      elixirDisplay: document.getElementById('elixir-display'),
      trophyDisplay: document.getElementById('trophy-display'),
      usernameDisplay: document.getElementById('username-display'),
      // Build menu
      buildMenu: document.getElementById('build-menu'),
      buildBtn: document.getElementById('build-btn'),
      buildOptions: document.getElementById('build-options'),
      // Troop menu
      troopMenu: document.getElementById('troop-menu'),
      troopBtn: document.getElementById('troop-btn'),
      troopOptions: document.getElementById('troop-options'),
      troopCounts: document.getElementById('troop-counts'),
      // Attack
      attackBtn: document.getElementById('attack-btn'),
      // Building info
      buildingInfo: document.getElementById('building-info'),
      buildingInfoContent: document.getElementById('building-info-content'),
      // Battle
      battleTimerDisplay: document.getElementById('battle-timer'),
      battleTroopBar: document.getElementById('battle-troop-bar'),
      // Battle result
      resultStars: document.getElementById('result-stars'),
      resultDestruction: document.getElementById('result-destruction'),
      resultLoot: document.getElementById('result-loot'),
      resultTrophies: document.getElementById('result-trophies'),
      resultBackBtn: document.getElementById('result-back-btn'),
      // Notifications
      notificationArea: document.getElementById('notification-area'),
      // Cancel build
      cancelBuildBtn: document.getElementById('cancel-build-btn'),
    };

    bindEvents();
  }

  function bindEvents() {
    // Login
    els.loginBtn.addEventListener('click', handleLogin);
    els.registerBtn.addEventListener('click', handleRegister);
    els.loginPassword.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') handleLogin();
    });

    // Build menu toggle
    els.buildBtn.addEventListener('click', () => {
      els.buildOptions.classList.toggle('hidden');
      els.troopOptions.classList.add('hidden');
    });

    // Troop menu toggle
    els.troopBtn.addEventListener('click', () => {
      els.troopOptions.classList.toggle('hidden');
      els.buildOptions.classList.add('hidden');
    });

    // Attack button
    els.attackBtn.addEventListener('click', handleStartBattle);

    // Result back button
    els.resultBackBtn.addEventListener('click', () => {
      showScreen('village');
      GameLoop.loadVillage();
    });

    // Cancel placement
    els.cancelBuildBtn.addEventListener('click', cancelPlacement);

    // Build options
    for (const type of Object.keys(BuildingTypes)) {
      const btn = document.createElement('button');
      btn.className = 'build-option-btn';
      const typeDef = BuildingTypes[type];
      const cost = typeDef.levels[1];
      let costText = '';
      if (cost.costGold > 0) costText += `${cost.costGold}G `;
      if (cost.costElixir > 0) costText += `${cost.costElixir}E`;
      if (!costText) costText = 'Free';
      btn.innerHTML = `<strong>${typeDef.name}</strong><br><small>${costText}</small>`;
      btn.addEventListener('click', () => startPlacement(type));
      els.buildOptions.appendChild(btn);
    }

    // Troop training options
    for (const type of Object.keys(TroopTypes)) {
      const btn = document.createElement('button');
      btn.className = 'troop-option-btn';
      const typeDef = TroopTypes[type];
      let costText = '';
      if (typeDef.trainCost.gold > 0) costText += `${typeDef.trainCost.gold}G `;
      if (typeDef.trainCost.elixir > 0) costText += `${typeDef.trainCost.elixir}E`;
      btn.innerHTML = `<strong>${typeDef.name}</strong><br><small>${costText}</small>`;
      btn.addEventListener('click', () => handleTrainTroop(type));
      els.troopOptions.appendChild(btn);
    }
  }

  function showScreen(screen) {
    currentScreen = screen;
    els.loginScreen.classList.toggle('hidden', screen !== 'login');

    const gameContainer = document.getElementById('game-container');
    const showGame = screen === 'village' || screen === 'battle' || screen === 'battleResult';
    gameContainer.classList.toggle('hidden', !showGame);

    els.villageScreen.classList.toggle('hidden', screen !== 'village');
    els.battleScreen.classList.toggle('hidden', screen !== 'battle');
    els.battleResultScreen.classList.toggle('hidden', screen !== 'battleResult');

    if (showGame) {
      // Ensure canvas resizes when container becomes visible
      setTimeout(() => Renderer.resize(), 0);
    }
  }

  // ---- Login ----
  async function handleLogin() {
    const username = els.loginUsername.value.trim();
    const password = els.loginPassword.value;
    if (!username || !password) {
      els.loginError.textContent = 'Enter username and password';
      return;
    }
    try {
      els.loginError.textContent = '';
      await Network.login(username, password);
      showScreen('village');
      Network.connectSocket();
      GameLoop.loadVillage();
    } catch (err) {
      els.loginError.textContent = err.message;
    }
  }

  async function handleRegister() {
    const username = els.loginUsername.value.trim();
    const password = els.loginPassword.value;
    if (!username || !password) {
      els.loginError.textContent = 'Enter username and password';
      return;
    }
    try {
      els.loginError.textContent = '';
      await Network.register(username, password);
      showScreen('village');
      Network.connectSocket();
      GameLoop.loadVillage();
    } catch (err) {
      els.loginError.textContent = err.message;
    }
  }

  // ---- Resources HUD ----
  function updateResourceDisplay(resources, trophies, username) {
    if (els.goldDisplay) els.goldDisplay.textContent = formatNumber(resources.gold);
    if (els.elixirDisplay) els.elixirDisplay.textContent = formatNumber(resources.elixir);
    if (els.trophyDisplay) els.trophyDisplay.textContent = trophies || 0;
    if (els.usernameDisplay && username) els.usernameDisplay.textContent = username;
  }

  function updateTroopCounts(troops) {
    if (!els.troopCounts) return;
    els.troopCounts.innerHTML = Object.entries(troops || {})
      .map(([type, count]) => `<span class="troop-count">${type}: ${count}</span>`)
      .join(' ');
  }

  // ---- Build placement ----
  function startPlacement(type) {
    selectedBuildingType = type;
    placementMode = true;
    placementPreview = null;
    els.buildOptions.classList.add('hidden');
    els.cancelBuildBtn.classList.remove('hidden');
    showNotification(`Click grid to place ${BuildingTypes[type].name}`);
  }

  function cancelPlacement() {
    placementMode = false;
    selectedBuildingType = null;
    placementPreview = null;
    els.cancelBuildBtn.classList.add('hidden');
  }

  function isPlacementMode() { return placementMode; }
  function getSelectedBuildingType() { return selectedBuildingType; }
  function getPlacementPreview() { return placementPreview; }

  function updatePlacementPreview(gridX, gridY) {
    if (!placementMode || !selectedBuildingType) return;
    const size = BuildingTypes[selectedBuildingType].size;
    const valid = GridSystem.canPlace(gridX, gridY, size.w, size.h);
    placementPreview = { x: gridX, y: gridY, w: size.w, h: size.h, valid };
  }

  async function confirmPlacement(gridX, gridY) {
    if (!placementMode || !selectedBuildingType) return;

    const type = selectedBuildingType;
    const size = BuildingTypes[type].size;

    if (!GridSystem.canPlace(gridX, gridY, size.w, size.h)) {
      showNotification('Cannot place here!');
      return;
    }

    const cost = BuildingTypes[type].levels[1];
    if (!ResourceManager.canAfford(cost.costGold, cost.costElixir)) {
      showNotification('Not enough resources!');
      return;
    }

    try {
      const result = await Network.placeBuilding(type, gridX, gridY);
      ResourceManager.setResources(result.resources);
      showNotification(`${BuildingTypes[type].name} placed!`);
      cancelPlacement();
      GameLoop.loadVillage(); // refresh
    } catch (err) {
      showNotification(err.message);
    }
  }

  // ---- Building info ----
  function showBuildingInfo(building) {
    selectedBuilding = building;
    const typeData = BuildingTypes[building.type];
    const levelData = typeData?.levels[building.level + 1];

    let html = `<h3>${typeData?.name || building.type} (Lv.${building.level})</h3>`;
    html += `<p>HP: ${building.health}/${building.maxHealth}</p>`;

    if (building.upgrading) {
      const timeLeft = Math.max(0, Math.ceil((new Date(building.upgradeFinishTime) - Date.now()) / 1000));
      html += `<p>Upgrading... ${timeLeft}s remaining</p>`;
    } else if (levelData) {
      let costStr = '';
      if (levelData.costGold) costStr += `${levelData.costGold} Gold `;
      if (levelData.costElixir) costStr += `${levelData.costElixir} Elixir`;
      html += `<p>Upgrade to Lv.${building.level + 1}: ${costStr}</p>`;
      html += `<button id="upgrade-btn" class="action-btn">Upgrade</button>`;
    }

    els.buildingInfoContent.innerHTML = html;
    els.buildingInfo.classList.remove('hidden');

    const upgradeBtn = document.getElementById('upgrade-btn');
    if (upgradeBtn) {
      upgradeBtn.addEventListener('click', () => handleUpgrade(building));
    }
  }

  function hideBuildingInfo() {
    selectedBuilding = null;
    els.buildingInfo.classList.add('hidden');
  }

  async function handleUpgrade(building) {
    try {
      const result = await Network.upgradeBuilding(building.id);
      ResourceManager.setResources(result.resources);
      showNotification('Upgrade started!');
      hideBuildingInfo();
      GameLoop.loadVillage();
    } catch (err) {
      showNotification(err.message);
    }
  }

  // ---- Troop training ----
  async function handleTrainTroop(type) {
    try {
      els.troopOptions.classList.add('hidden');
      const result = await Network.trainTroops(type, 1);
      ResourceManager.setResources(result.resources);
      showNotification(`${TroopTypes[type].name} training started!`);
    } catch (err) {
      showNotification(err.message);
    }
  }

  // ---- Battle ----
  async function handleStartBattle() {
    try {
      showNotification('Finding opponent...');
      const data = await Network.startBattle();
      battleData = data;
      availableTroopsForBattle = { ...data.availableTroops };
      selectedTroopForDeploy = null;

      showScreen('battle');
      CombatSystem.startBattle(data.enemyVillage.buildings);
      Network.emitBattleStart(data.opponent.id, '');

      updateBattleTroopBar();
    } catch (err) {
      showNotification(err.message);
    }
  }

  function updateBattleTroopBar() {
    if (!els.battleTroopBar) return;
    els.battleTroopBar.innerHTML = '';

    for (const [type, count] of Object.entries(availableTroopsForBattle)) {
      if (count <= 0) continue;
      const btn = document.createElement('button');
      btn.className = `battle-troop-btn ${selectedTroopForDeploy === type ? 'selected' : ''}`;
      btn.innerHTML = `${type}<br>${count}`;
      btn.addEventListener('click', () => {
        selectedTroopForDeploy = type;
        updateBattleTroopBar();
      });
      els.battleTroopBar.appendChild(btn);
    }
  }

  function getSelectedTroopForDeploy() { return selectedTroopForDeploy; }

  function consumeDeployTroop(type) {
    if (!availableTroopsForBattle[type] || availableTroopsForBattle[type] <= 0) return false;
    availableTroopsForBattle[type]--;
    updateBattleTroopBar();
    return true;
  }

  function showBattleResult(result) {
    showScreen('battleResult');

    const starStr = '★'.repeat(result.stars) + '☆'.repeat(3 - result.stars);
    els.resultStars.textContent = starStr;
    els.resultDestruction.textContent = `${result.destroyRatio}% destruction`;
    els.resultLoot.textContent = `Loot: ${result.loot?.gold || 0} Gold, ${result.loot?.elixir || 0} Elixir`;
    els.resultTrophies.textContent = `Trophies: ${result.trophyChange > 0 ? '+' : ''}${result.trophyChange}`;
  }

  function getBattleData() { return battleData; }

  // ---- Notifications ----
  function showNotification(text) {
    const div = document.createElement('div');
    div.className = 'notification';
    div.textContent = text;
    els.notificationArea.appendChild(div);

    setTimeout(() => {
      div.classList.add('fade-out');
      setTimeout(() => div.remove(), 500);
    }, 2500);
  }

  function formatNumber(n) {
    if (n >= 1000000) return (n / 1000000).toFixed(1) + 'M';
    if (n >= 1000) return (n / 1000).toFixed(1) + 'K';
    return String(n);
  }

  function getCurrentScreen() { return currentScreen; }

  return {
    init, showScreen, getCurrentScreen,
    updateResourceDisplay, updateTroopCounts,
    startPlacement, cancelPlacement, isPlacementMode,
    getSelectedBuildingType, getPlacementPreview, updatePlacementPreview,
    confirmPlacement,
    showBuildingInfo, hideBuildingInfo,
    handleStartBattle, showBattleResult, getBattleData,
    getSelectedTroopForDeploy, consumeDeployTroop, updateBattleTroopBar,
    showNotification
  };
})();
