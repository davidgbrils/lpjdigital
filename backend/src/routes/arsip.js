const router = require('express').Router();
const arsip = require('../controllers/arsipController');
const { verifyToken, requireRole } = require('../middlewares/auth');
const upload = require('../middlewares/upload');
const { createArsipRules, updateArsipRules, validate } = require('../validators');

router.use(verifyToken);

router.get('/', arsip.list);
router.get('/export', requireRole('ADMIN', 'SUPER_ADMIN'), arsip.exportData);
router.post('/', requireRole('ADMIN', 'OPERATOR_ARSIP'), upload.single('file'), createArsipRules, validate, arsip.create);
router.get('/:id', arsip.detail);
router.put('/:id', requireRole('ADMIN', 'OPERATOR_ARSIP'), upload.single('file'), updateArsipRules, validate, arsip.update);
router.delete('/bulk', requireRole('ADMIN', 'SUPER_ADMIN'), arsip.bulkDelete);
router.delete('/:id', requireRole('ADMIN', 'SUPER_ADMIN'), arsip.remove);
router.get('/:id/preview', arsip.preview);
router.get('/:id/download', arsip.download);
router.post('/:id/verify', requireRole('ADMIN', 'SUPER_ADMIN', 'VERIFIKATOR'), arsip.verify);
router.post('/:id/reject-verify', requireRole('ADMIN', 'SUPER_ADMIN', 'VERIFIKATOR'), arsip.rejectVerify);
router.get('/:id/logs', arsip.getLogs);

module.exports = router;
