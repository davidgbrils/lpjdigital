/**
 * Notifikasi Controller — list, unread count, mark read
 */
const prisma = require('../config/database');

/** GET /api/v1/notifikasi */
const list = async (req, res, next) => {
  try {
    const { page = 1, perPage = 20 } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(perPage);

    const [data, total] = await Promise.all([
      prisma.notifikasi.findMany({
        where: { userId: req.user.id },
        orderBy: { createdAt: 'desc' },
        skip, take: parseInt(perPage),
      }),
      prisma.notifikasi.count({ where: { userId: req.user.id } }),
    ]);

    res.json({ success: true, data, meta: { currentPage: parseInt(page), lastPage: Math.ceil(total / parseInt(perPage)), total, perPage: parseInt(perPage) } });
  } catch (err) { next(err); }
};

/** GET /api/v1/notifikasi/unread-count */
const unreadCount = async (req, res, next) => {
  try {
    const count = await prisma.notifikasi.count({ where: { userId: req.user.id, dibaca: false } });
    res.json({ success: true, data: count });
  } catch (err) { next(err); }
};

/** POST /api/v1/notifikasi/mark-all-read */
const markAllRead = async (req, res, next) => {
  try {
    await prisma.notifikasi.updateMany({
      where: { userId: req.user.id, dibaca: false },
      data: { dibaca: true, dibacaAt: new Date() }
    });
    res.json({ success: true, message: 'Semua notifikasi ditandai dibaca' });
  } catch (err) { next(err); }
};

/** PATCH /api/v1/notifikasi/:id/mark-read */
const markRead = async (req, res, next) => {
  try {
    await prisma.notifikasi.update({
      where: { id: parseInt(req.params.id) },
      data: { dibaca: true, dibacaAt: new Date() }
    });
    res.json({ success: true, message: 'Notifikasi ditandai dibaca' });
  } catch (err) { next(err); }
};

module.exports = { list, unreadCount, markAllRead, markRead };
