const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');
const jwt = require('jsonwebtoken');

const authRoutes = require('./routes/auth');
const villageRoutes = require('./routes/village');
const battleRoutes = require('./routes/battle');
const { JWT_SECRET } = require('./middleware/auth');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: '*', methods: ['GET', 'POST'] }
});

// Middleware
app.use(cors());
app.use(express.json());

// Serve static client files
app.use(express.static(path.join(__dirname, '..', 'client')));

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/village', villageRoutes);
app.use('/api/battle', battleRoutes);

// Health check
app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

// ---------- Socket.io ----------
const connectedPlayers = new Map();

io.use((socket, next) => {
  const token = socket.handshake.auth?.token;
  if (!token) return next(new Error('Authentication required'));

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    socket.userId = decoded.userId;
    next();
  } catch {
    next(new Error('Invalid token'));
  }
});

io.on('connection', (socket) => {
  console.log(`Player connected: ${socket.userId}`);
  connectedPlayers.set(socket.userId, socket.id);

  socket.on('village:update', (data) => {
    // Broadcast village updates to anyone viewing (for spectating)
    socket.broadcast.emit('village:updated', {
      playerId: socket.userId,
      ...data
    });
  });

  socket.on('battle:attack', (data) => {
    // Notify defender that they're being attacked
    const defenderSocketId = connectedPlayers.get(data.defenderId);
    if (defenderSocketId) {
      io.to(defenderSocketId).emit('battle:underAttack', {
        attackerId: socket.userId,
        attackerName: data.attackerName
      });
    }
  });

  socket.on('battle:result', (data) => {
    const defenderSocketId = connectedPlayers.get(data.defenderId);
    if (defenderSocketId) {
      io.to(defenderSocketId).emit('battle:defenseResult', data);
    }
  });

  socket.on('disconnect', () => {
    connectedPlayers.delete(socket.userId);
    console.log(`Player disconnected: ${socket.userId}`);
  });
});

// ---------- MongoDB & Start ----------
const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/buildro';
const PORT = process.env.PORT || 3000;

mongoose.connect(MONGO_URI)
  .then(() => {
    console.log('Connected to MongoDB');
    server.listen(PORT, () => {
      console.log(`Buildro server running on http://localhost:${PORT}`);
    });
  })
  .catch(err => {
    console.error('MongoDB connection error:', err.message);
    console.log('Starting server without database (demo mode)...');
    server.listen(PORT, () => {
      console.log(`Buildro server running on http://localhost:${PORT} (no DB)`);
    });
  });

module.exports = { app, server, io };
