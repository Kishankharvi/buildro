const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Village = require('../models/Village');
const { JWT_SECRET } = require('../middleware/auth');

const SALT_ROUNDS = 12;

// Building definitions for initial village
const INITIAL_BUILDINGS = [
  { type: 'TownHall', level: 1, health: 1000, maxHealth: 1000, position: { x: 14, y: 14 }, size: { w: 4, h: 4 } },
  { type: 'GoldMine', level: 1, health: 400, maxHealth: 400, position: { x: 8, y: 10 }, size: { w: 2, h: 2 } },
  { type: 'ElixirCollector', level: 1, health: 400, maxHealth: 400, position: { x: 20, y: 10 }, size: { w: 2, h: 2 } },
  { type: 'GoldStorage', level: 1, health: 600, maxHealth: 600, position: { x: 8, y: 20 }, size: { w: 2, h: 2 } },
  { type: 'ElixirStorage', level: 1, health: 600, maxHealth: 600, position: { x: 20, y: 20 }, size: { w: 2, h: 2 } },
];

async function register(req, res) {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({ error: 'Username and password required' });
    }
    if (username.length < 3 || username.length > 20) {
      return res.status(400).json({ error: 'Username must be 3-20 characters' });
    }
    if (!/^[a-zA-Z0-9_]+$/.test(username)) {
      return res.status(400).json({ error: 'Username can only contain letters, numbers, underscores' });
    }
    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters' });
    }

    const existing = await User.findOne({ username });
    if (existing) {
      return res.status(409).json({ error: 'Username already taken' });
    }

    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
    const user = new User({ username, passwordHash });

    const village = new Village({
      ownerId: user._id,
      buildings: INITIAL_BUILDINGS
    });
    await village.save();

    user.villageId = village._id;
    await user.save();

    const token = jwt.sign({ userId: user._id }, JWT_SECRET, { expiresIn: '7d' });

    res.status(201).json({
      token,
      user: {
        id: user._id,
        username: user.username,
        trophies: user.trophies,
        resources: user.resources
      }
    });
  } catch (err) {
    console.error('Register error:', err);
    res.status(500).json({ error: 'Server error' });
  }
}

async function login(req, res) {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({ error: 'Username and password required' });
    }

    const user = await User.findOne({ username });
    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    user.lastLogin = new Date();
    await user.save();

    const token = jwt.sign({ userId: user._id }, JWT_SECRET, { expiresIn: '7d' });

    res.json({
      token,
      user: {
        id: user._id,
        username: user.username,
        trophies: user.trophies,
        resources: user.resources
      }
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Server error' });
  }
}

module.exports = { register, login };
