const router = require('express').Router();
const dashboard = require('../controllers/dashboardController');
const { verifyToken } = require('../middlewares/auth');

router.use(verifyToken);
router.get('/stats', dashboard.getStats);

module.exports = router;
