const express = require('express');
const router = express.Router();
const { authMiddleware } = require('../middleware/auth');
const { getVillage, placeBuilding, upgradeBuilding, trainTroops } = require('../controllers/villageController');

router.get('/', authMiddleware, getVillage);
router.post('/placeBuilding', authMiddleware, placeBuilding);
router.post('/upgradeBuilding', authMiddleware, upgradeBuilding);
router.post('/trainTroops', authMiddleware, trainTroops);

module.exports = router;
