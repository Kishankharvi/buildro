const mongoose = require('mongoose');

const battleLogSchema = new mongoose.Schema({
  attackerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  defenderId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  result: {
    type: String,
    enum: ['win', 'loss', 'draw'],
    required: true
  },
  starsEarned: { type: Number, default: 0, min: 0, max: 3 },
  resourcesLooted: {
    gold: { type: Number, default: 0 },
    elixir: { type: Number, default: 0 }
  },
  trophyChange: { type: Number, default: 0 },
  buildingsDestroyed: { type: Number, default: 0 },
  troopsDeployed: {
    Barbarian: { type: Number, default: 0 },
    Archer: { type: Number, default: 0 },
    Giant: { type: Number, default: 0 }
  },
  duration: { type: Number, default: 0 },
  createdAt: { type: Date, default: Date.now }
});

battleLogSchema.index({ attackerId: 1, createdAt: -1 });
battleLogSchema.index({ defenderId: 1, createdAt: -1 });

module.exports = mongoose.model('BattleLog', battleLogSchema);
