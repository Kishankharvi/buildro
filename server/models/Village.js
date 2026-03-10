const mongoose = require('mongoose');

const buildingSchema = new mongoose.Schema({
  type: {
    type: String,
    required: true,
    enum: ['TownHall', 'GoldMine', 'ElixirCollector', 'Barracks', 'DefenseTower', 'GoldStorage', 'ElixirStorage']
  },
  level: { type: Number, default: 1 },
  health: { type: Number, required: true },
  maxHealth: { type: Number, required: true },
  position: {
    x: { type: Number, required: true },
    y: { type: Number, required: true }
  },
  size: {
    w: { type: Number, default: 2 },
    h: { type: Number, default: 2 }
  },
  upgrading: { type: Boolean, default: false },
  upgradeFinishTime: { type: Date, default: null }
}, { _id: true });

const villageSchema = new mongoose.Schema({
  ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  buildings: [buildingSchema],
  troops: {
    Barbarian: { type: Number, default: 0 },
    Archer: { type: Number, default: 0 },
    Giant: { type: Number, default: 0 }
  },
  troopsTraining: [{
    type: { type: String },
    finishTime: Date
  }],
  lastResourceCollection: { type: Date, default: Date.now },
  createdAt: { type: Date, default: Date.now }
});

villageSchema.index({ ownerId: 1 });

module.exports = mongoose.model('Village', villageSchema);
