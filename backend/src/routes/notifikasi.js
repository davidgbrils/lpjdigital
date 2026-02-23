const router = require('express').Router();
const notifikasi = require('../controllers/notifikasiController');
const { verifyToken } = require('../middlewares/auth');

router.use(verifyToken);

router.get('/', notifikasi.list);
router.get('/unread-count', notifikasi.unreadCount);
router.post('/mark-all-read', notifikasi.markAllRead);
router.patch('/:id/mark-read', notifikasi.markRead);

module.exports = router;
