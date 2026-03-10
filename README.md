# Buildro — Clash of Clans Style Strategy Game

A browser-based, real-time base-building strategy game built entirely with native web technologies. No game engines.

---

## Architecture Diagram

```
┌────────────────────────────────────────────────────────────┐
│                     CLIENT (Browser)                        │
│                                                            │
│  ┌──────────┐  ┌──────────┐  ┌───────────┐  ┌──────────┐ │
│  │ Renderer  │  │GameLoop  │  │ Entity    │  │ UI       │ │
│  │ (Canvas)  │  │(rAF 60Hz)│  │ Manager   │  │ System   │ │
│  └─────┬────┘  └────┬─────┘  └─────┬─────┘  └────┬─────┘ │
│        │           │              │               │        │
│  ┌─────┴───────────┴──────────────┴───────────────┴─────┐  │
│  │              Game State (In-Memory)                   │  │
│  │  Buildings · Troops · Projectiles · Effects · Grid    │  │
│  └──────────────────┬────────────────────────────────────┘  │
│                     │                                       │
│  ┌──────────────────┴────────────────────────────────────┐  │
│  │  Subsystems:                                          │  │
│  │  GridSystem · Pathfinding (A*) · TroopAI · Combat     │  │
│  │  ResourceManager · Network (REST + WebSocket)          │  │
│  └──────────────────┬────────────────────────────────────┘  │
└─────────────────────┼──────────────────────────────────────┘
                      │ HTTP/REST + Socket.io
┌─────────────────────┼──────────────────────────────────────┐
│                SERVER (Node.js + Express)                    │
│                     │                                       │
│  ┌──────────────────┴────────────────────────────────────┐  │
│  │  Routes: /api/auth · /api/village · /api/battle       │  │
│  │  Middleware: JWT Auth                                  │  │
│  │  Controllers: Auth · Village · Battle                  │  │
│  │  Services: BattleValidator · Matchmaking               │  │
│  │  Socket.io: Real-time events (attacks, notifications)  │  │
│  └──────────────────┬────────────────────────────────────┘  │
│                     │                                       │
│  ┌──────────────────┴────────────────────────────────────┐  │
│  │  MongoDB: Users · Villages · BattleLogs               │  │
│  └───────────────────────────────────────────────────────┘  │
└────────────────────────────────────────────────────────────┘
```

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Rendering | HTML5 Canvas (2D) |
| Frontend | Vanilla JS, HTML5, CSS3 |
| Backend | Node.js, Express.js |
| Database | MongoDB + Mongoose |
| Real-time | Socket.io |
| Auth | JWT + bcrypt |

---

## Database Schema

### Users Collection
```
{
  username:     String (unique, 3-20 chars, alphanumeric)
  passwordHash: String (bcrypt)
  trophies:     Number (default: 0)
  resources:    { gold: Number, elixir: Number }
  villageId:    ObjectId → Village
  createdAt:    Date
  lastLogin:    Date
}
```

### Villages Collection
```
{
  ownerId:      ObjectId → User (unique)
  buildings:    [{
    type:        Enum(TownHall, GoldMine, ElixirCollector, Barracks, DefenseTower, GoldStorage, ElixirStorage)
    level:       Number
    health:      Number
    maxHealth:   Number
    position:    { x: Number, y: Number }
    size:        { w: Number, h: Number }
    upgrading:   Boolean
    upgradeFinishTime: Date
  }]
  troops:       { Barbarian: Number, Archer: Number, Giant: Number }
  troopsTraining: [{ type: String, finishTime: Date }]
  lastResourceCollection: Date
}
```

### BattleLogs Collection
```
{
  attackerId:        ObjectId → User
  defenderId:        ObjectId → User
  result:            Enum(win, loss, draw)
  starsEarned:       Number (0-3)
  resourcesLooted:   { gold: Number, elixir: Number }
  trophyChange:      Number
  buildingsDestroyed: Number
  troopsDeployed:    { Barbarian: Number, Archer: Number, Giant: Number }
  duration:          Number (seconds)
  createdAt:         Date
}
```

---

## API Endpoints

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/api/auth/register` | No | Create account + initial village |
| POST | `/api/auth/login` | No | Authenticate, get JWT |
| GET | `/api/village` | Yes | Get village, collect resources, check upgrades |
| POST | `/api/village/placeBuilding` | Yes | Place new building on grid |
| POST | `/api/village/upgradeBuilding` | Yes | Start building upgrade |
| POST | `/api/village/trainTroops` | Yes | Queue troops for training |
| POST | `/api/battle/start` | Yes | Find opponent, get enemy base layout |
| POST | `/api/battle/result` | Yes | Submit battle result for validation |

---

## Game Systems Explained

### 1. Canvas Rendering Engine (`renderer.js`)
- Camera system with pan (drag) and zoom (scroll wheel)
- Frustum culling — only draws visible entities
- Layer ordering: Grid → Buildings → Troops → Projectiles → Effects → HUD
- All sprites are procedurally generated on offscreen canvases and cached

### 2. Game Loop (`gameLoop.js`)
```
requestAnimationFrame → loop(timestamp)
  ├── dt = time since last frame (capped at 50ms)
  ├── UPDATE phase:
  │   ├── Resource production simulation
  │   ├── Entity updates (buildings, troops, projectiles, effects)
  │   ├── Combat system (if battle active)
  │   └── UI state sync
  └── RENDER phase:
      ├── Clear canvas (green background)
      ├── Draw grid
      ├── Draw all entities (EntityManager.renderAll)
      └── Draw HUD overlays (timer, deployment zones)
```

### 3. Grid Placement (`gridSystem.js`)
- 32×32 tile grid
- Occupancy tracking prevents overlapping buildings
- Snap-to-grid on hover during placement mode
- Green/red highlight preview shows valid/invalid positions

### 4. A* Pathfinding (`pathfinding.js`)
- Binary min-heap for O(log n) priority queue operations
- 8-directional movement with diagonal cost = √2
- Corner-cutting prevention (no squeezing through diagonal walls)
- Fallback: partial path to closest reachable point if no full path exists
- `findPathToBuilding()`: finds nearest walkable tile within attack range of a target

### 5. Troop AI (`troopAI.js`)
State machine: `idle → selectTarget → moving → attacking → [target dies] → selectTarget`
- **Giants** prioritize DefenseTower buildings, then fall back to nearest
- **Barbarians/Archers** attack nearest building
- Path recalculated every 1 second while moving
- Ranged troops (Archer) fire projectile entities; melee troops deal direct damage

### 6. Combat System (`combatSystem.js`)
- Defense towers independently select nearest troop in range and fire projectiles
- Projectiles track targets with homing behavior
- Battle ends when: all buildings destroyed, all troops dead, or 3-minute timer expires
- Star system: ≥50% destroyed = 1★, ≥75% = 2★, 100% = 3★

### 7. Entity Management (`entityManager.js`)
- Object pooling for troops, projectiles, and effects
- Every entity has `update(dt)`, `render()`, `takeDamage(amount)` methods
- Automatic cleanup of dead troops, finished projectiles, expired effects
- Spatial data embedded in entities for O(n) iteration

---

## Project Structure
```
Buildro/
├── package.json
├── README.md
├── client/
│   ├── index.html
│   ├── css/
│   │   └── style.css
│   └── js/
│       ├── main.js              # Entry point & input handling
│       ├── gameLoop.js           # requestAnimationFrame loop
│       ├── renderer.js           # Canvas rendering engine
│       ├── gridSystem.js         # 32x32 tile grid management
│       ├── entityManager.js      # Entity lifecycle & object pooling
│       ├── troopAI.js            # Troop behavior state machine
│       ├── pathfinding.js        # A* algorithm with min-heap
│       ├── combatSystem.js       # Battle logic & defense tower AI
│       ├── uiSystem.js           # All UI: menus, HUD, panels
│       ├── resourceManager.js    # Gold/elixir economy
│       ├── buildingTypes.js      # Building stat definitions
│       ├── troopTypes.js         # Troop stat definitions
│       ├── network.js            # REST API + WebSocket client
│       └── spriteRenderer.js     # Procedural sprite generation
└── server/
    ├── server.js                 # Express + Socket.io + MongoDB
    ├── middleware/
    │   └── auth.js               # JWT authentication
    ├── routes/
    │   ├── auth.js               # /register, /login
    │   ├── village.js            # Village CRUD endpoints
    │   └── battle.js             # Battle start/result
    ├── controllers/
    │   ├── authController.js     # Auth business logic
    │   ├── villageController.js  # Village + resource logic
    │   └── battleController.js   # Matchmaking + battle validation
    ├── models/
    │   ├── User.js               # Mongoose User schema
    │   ├── Village.js            # Mongoose Village schema
    │   └── BattleLog.js          # Mongoose BattleLog schema
    └── services/
        ├── battleValidator.js    # Anti-cheat damage validation
        └── matchmaking.js        # Trophy-based opponent matching
```

---

## Running Locally

### Prerequisites
- Node.js 18+
- MongoDB running on `localhost:27017` (or set `MONGO_URI` env var)

### Setup
```bash
cd Buildro
npm install
npm start
```

Then open `http://localhost:3000` in your browser.

### Environment Variables (optional)
```
PORT=3000
MONGO_URI=mongodb://127.0.0.1:27017/buildro
JWT_SECRET=your-secret-key-here
```

---

## Security

- **JWT Authentication**: All API endpoints (except login/register) require Bearer token
- **Password Hashing**: bcrypt with 12 salt rounds
- **Server-side Validation**: Grid bounds, resource sufficiency, troop counts
- **Anti-cheat**: Battle results validated against theoretical damage output
- **Input Sanitization**: Username regex validation, length limits on all inputs
- **No eval/innerHTML from user data**: All dynamic content is sanitized

---

## Performance Optimizations

| Technique | Where |
|-----------|-------|
| Object Pooling | Troops, projectiles, effects reuse objects |
| Sprite Caching | Offscreen canvas sprites cached by type+level |
| Frustum Culling | Only render entities visible on screen |
| Grid-based Spatial | O(1) occupancy checks via 2D grid array |
| Binary Min-Heap | A* priority queue for O(log n) path ops |
| Delta Time | Frame-independent updates at any FPS |
| Event Batching | UI updates throttled to state changes |

---

## Scaling to 100,000 Players

### Database
- **Sharding**: Shard by `ownerId` for villages, by `trophies` range for matchmaking
- **Read Replicas**: Separate reads (village loading) from writes (battle results)
- **Redis Cache**: Cache village data, active sessions, leaderboard
- **Indexes**: Already defined on `trophies`, `ownerId`, `attackerId+createdAt`

### Server
- **Horizontal Scaling**: Stateless Express servers behind a load balancer
- **Socket.io Redis Adapter**: Share WebSocket state across instances
- **Message Queue** (RabbitMQ/Kafka): Async battle result processing
- **Rate Limiting**: Per-IP and per-user rate limits on all endpoints

### Architecture
- **Microservices**: Split auth, village, battle, matchmaking into separate services
- **CDN**: Serve client static files from CloudFront/Cloudflare
- **Container Orchestration**: Kubernetes for auto-scaling based on player count
- **Battle Replay**: Store battle commands, not just results, for replay + deeper validation

### Client
- **WebGL Renderer**: Upgrade Canvas 2D to WebGL for 10x sprite throughput
- **Web Workers**: Offload pathfinding to background thread
- **Asset Bundling**: Sprite atlases, code minification, lazy loading
- **Service Worker**: Offline caching for repeat visits
#   b u i l d r o  
 