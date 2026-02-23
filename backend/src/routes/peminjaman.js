const router = require('express').Router();
const peminjaman = require('../controllers/peminjamanController');
const { verifyToken, requireRole } = require('../middlewares/auth');
const { createPeminjamanRules, validate } = require('../validators');

router.use(verifyToken);

router.get('/', peminjaman.list);
router.post('/', createPeminjamanRules, validate, peminjaman.create);
router.post('/:id/approve', requireRole('ADMIN', 'SUPER_ADMIN', 'VERIFIKATOR'), peminjaman.approve);
router.post('/:id/reject', requireRole('ADMIN', 'SUPER_ADMIN', 'VERIFIKATOR'), peminjaman.reject);
router.post('/:id/konfirmasi-pinjam', requireRole('ADMIN', 'SUPER_ADMIN'), peminjaman.konfirmasiPinjam);
router.post('/:id/kembalikan', requireRole('ADMIN', 'SUPER_ADMIN'), peminjaman.kembalikan);

module.exports = router;
