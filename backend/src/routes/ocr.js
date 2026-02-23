const router = require('express').Router();
const ocr = require('../controllers/ocrController');
const { verifyToken, requireRole } = require('../middlewares/auth');
const upload = require('../middlewares/upload');

router.use(verifyToken);
router.post('/extract', requireRole('ADMIN', 'OPERATOR_ARSIP'), upload.single('file'), ocr.extract);

module.exports = router;
