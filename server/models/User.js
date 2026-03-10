const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  username: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    minlength: 3,
    maxlength: 20,
    match: /^[a-zA-Z0-9_]+$/
  },
  passwordHash: { type: String, required: true },
  trophies: { type: Number, default: 0 },
  resources: {
    gold: { type: Number, default: 500 },
    elixir: { type: Number, default: 500 }
  },
  villageId: { type: mongoose.Schema.Types.ObjectId, ref: 'Village' },
  createdAt: { type: Date, default: Date.now },
  lastLogin: { type: Date, default: Date.now }
});

userSchema.index({ trophies: -1 });

module.exports = mongoose.model('User', userSchema);
