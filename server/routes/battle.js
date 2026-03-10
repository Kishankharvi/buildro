const express = require('express');
const router = express.Router();
const { authMiddleware } = require('../middleware/auth');
const { startBattle, submitBattleResult } = require('../controllers/battleController');

router.post('/start', authMiddleware, startBattle);
router.post('/result', authMiddleware, submitBattleResult);

module.exports = router;
