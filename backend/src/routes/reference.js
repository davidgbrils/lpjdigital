const express = require('express');
const router = express.Router();
const referenceController = require('../controllers/referenceController');
const { verifyToken } = require('../middlewares/auth');

router.use(verifyToken);

router.get('/divisions', referenceController.getDivisions);
router.get('/categories', referenceController.getCategories);

module.exports = router;
