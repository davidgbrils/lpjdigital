const router = require('express').Router();
const lpj = require('../controllers/lpjController');
const { verifyToken, requireRole } = require('../middlewares/auth');
const upload = require('../middlewares/upload');

router.use(verifyToken);

router.get('/', lpj.list);
router.post('/', requireRole('ADMIN', 'OPERATOR_ARSIP'), upload.single('file'), lpj.create);
router.get('/:id', lpj.detail);
router.put('/:id', requireRole('ADMIN', 'OPERATOR_ARSIP'), upload.single('file'), lpj.update);
router.delete('/:id', requireRole('ADMIN', 'SUPER_ADMIN'), lpj.remove);
router.post('/:id/verify', requireRole('ADMIN', 'SUPER_ADMIN', 'VERIFIKATOR'), lpj.verify);

module.exports = router;
