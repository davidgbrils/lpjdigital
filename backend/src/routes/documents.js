const express = require('express');
const router = express.Router();
const documentController = require('../controllers/documentController');
const { verifyToken, requireRole } = require('../middlewares/auth');
const { upload } = require('../config/upload');

router.use(verifyToken);

router.get('/stats', documentController.getStats);
router.get('/', documentController.getAll);
router.get('/:id', documentController.getById);
router.post('/', requireRole('ADMIN', 'PETUGAS_ARSIP'), upload.array('files', 10), documentController.create);
router.put('/:id', requireRole('ADMIN', 'PETUGAS_ARSIP'), upload.array('files', 10), documentController.update);
router.delete('/:id', requireRole('ADMIN'), documentController.delete);
router.get('/:id/files/:fileId', documentController.serveFile);

module.exports = router;
