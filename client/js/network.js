/**
 * Buildro - Network Layer
 * Handles all API calls and WebSocket communication.
 */

const Network = (() => {
  const API_BASE = '';
  let token = null;
  let socket = null;
  let userId = null;

  function setToken(t) {
    token = t;
    if (t) localStorage.setItem('buildro_token', t);
    else localStorage.removeItem('buildro_token');
  }

  function getToken() {
    if (!token) token = localStorage.getItem('buildro_token');
    return token;
  }

  async function api(method, path, body) {
    const headers = { 'Content-Type': 'application/json' };
    const t = getToken();
    if (t) headers['Authorization'] = `Bearer ${t}`;

    const opts = { method, headers };
    if (body) opts.body = JSON.stringify(body);

    const res = await fetch(`${API_BASE}${path}`, opts);
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Request failed');
    return data;
  }

  // Auth
  async function register(username, password) {
    const data = await api('POST', '/api/auth/register', { username, password });
    setToken(data.token);
    userId = data.user.id;
    return data;
  }

  async function login(username, password) {
    const data = await api('POST', '/api/auth/login', { username, password });
    setToken(data.token);
    userId = data.user.id;
    return data;
  }

  function logout() {
    setToken(null);
    userId = null;
    if (socket) socket.disconnect();
  }

  // Village
  async function getVillage() {
    return api('GET', '/api/village');
  }

  async function placeBuilding(type, x, y) {
    return api('POST', '/api/village/placeBuilding', { type, x, y });
  }

  async function upgradeBuilding(buildingId) {
    return api('POST', '/api/village/upgradeBuilding', { buildingId });
  }

  async function trainTroops(troopType, count) {
    return api('POST', '/api/village/trainTroops', { troopType, count });
  }

  // Battle
  async function startBattle() {
    return api('POST', '/api/battle/start');
  }

  async function submitBattleResult(result) {
    return api('POST', '/api/battle/result', result);
  }

  // WebSocket
  function connectSocket() {
    if (socket) socket.disconnect();

    const t = getToken();
    if (!t) return;

    socket = io({ auth: { token: t } });

    socket.on('connect', () => {
      console.log('Socket connected');
    });

    socket.on('battle:underAttack', (data) => {
      UISystem.showNotification(`You are being attacked by ${data.attackerName}!`);
    });

    socket.on('battle:defenseResult', (data) => {
      UISystem.showNotification(`Defense result: ${data.result}`);
    });

    socket.on('disconnect', () => {
      console.log('Socket disconnected');
    });
  }

  function emitBattleStart(defenderId, attackerName) {
    if (socket) socket.emit('battle:attack', { defenderId, attackerName });
  }

  function emitBattleResult(data) {
    if (socket) socket.emit('battle:result', data);
  }

  return {
    register, login, logout,
    getVillage, placeBuilding, upgradeBuilding, trainTroops,
    startBattle, submitBattleResult,
    connectSocket, emitBattleStart, emitBattleResult,
    getToken, setToken
  };
})();
