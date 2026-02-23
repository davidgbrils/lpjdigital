/**
 * User Management Controller — CRUD, reset password, toggle active
 */
const bcrypt = require('bcrypt');
const prisma = require('../config/database');
const crypto = require('crypto');

/** GET /api/v1/users */
const list = async (req, res, next) => {
  try {
    const { page = 1, perPage = 20, role, isActive, search } = req.query;
    const where = {};
    if (role) where.role = role;
    if (isActive !== undefined) where.isActive = isActive === 'true';
    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
        { nip: { contains: search, mode: 'insensitive' } },
      ];
    }

    // Non-super admin cannot see super admins
    if (req.user.role !== 'SUPER_ADMIN') {
      where.role = where.role ? where.role : { not: 'SUPER_ADMIN' };
    }

    const skip = (parseInt(page) - 1) * parseInt(perPage);
    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where, skip, take: parseInt(perPage),
        select: { id: true, nip: true, name: true, email: true, role: true, divisi: true, jabatan: true, avatar: true, isActive: true, lastLoginAt: true, createdAt: true },
        orderBy: { name: 'asc' },
      }),
      prisma.user.count({ where }),
    ]);

    res.json({ success: true, data: users, meta: { currentPage: parseInt(page), lastPage: Math.ceil(total / parseInt(perPage)), total, perPage: parseInt(perPage) } });
  } catch (err) { next(err); }
};

/** POST /api/v1/users */
const create = async (req, res, next) => {
  try {
    const { name, email, password, role, nip, divisi, jabatan } = req.body;

    // Admin cannot create Super Admin
    if (req.user.role === 'ADMIN' && role === 'SUPER_ADMIN') {
      return res.status(403).json({ success: false, message: 'Admin tidak bisa membuat akun Super Admin' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await prisma.user.create({
      data: { name, email, password: hashedPassword, role, nip: nip || null, divisi: divisi || null, jabatan: jabatan || null },
      select: { id: true, nip: true, name: true, email: true, role: true, divisi: true, jabatan: true, isActive: true, createdAt: true },
    });

    res.status(201).json({ success: true, message: 'Pengguna berhasil dibuat', data: user });
  } catch (err) { next(err); }
};

/** GET /api/v1/users/:id */
const detail = async (req, res, next) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.params.id },
      select: { id: true, nip: true, name: true, email: true, role: true, divisi: true, jabatan: true, avatar: true, isActive: true, lastLoginAt: true, createdAt: true },
    });
    if (!user) return res.status(404).json({ success: false, message: 'Pengguna tidak ditemukan' });

    // Activity stats
    const [arsipCount, logCount] = await Promise.all([
      prisma.arsip.count({ where: { dibuatOleh: user.id, deletedAt: null } }),
      prisma.arsipLog.count({ where: { userId: user.id } }),
    ]);

    res.json({ success: true, data: { ...user, stats: { totalArsip: arsipCount, totalAktivitas: logCount } } });
  } catch (err) { next(err); }
};

/** PUT /api/v1/users/:id */
const update = async (req, res, next) => {
  try {
    const { name, email, role, nip, divisi, jabatan } = req.body;
    const data = {};
    if (name) data.name = name;
    if (email) data.email = email;
    if (role) data.role = role;
    if (nip !== undefined) data.nip = nip || null;
    if (divisi !== undefined) data.divisi = divisi || null;
    if (jabatan !== undefined) data.jabatan = jabatan || null;

    const user = await prisma.user.update({
      where: { id: req.params.id },
      data,
      select: { id: true, nip: true, name: true, email: true, role: true, divisi: true, jabatan: true, isActive: true },
    });

    res.json({ success: true, message: 'Pengguna berhasil diperbarui', data: user });
  } catch (err) { next(err); }
};

/** POST /api/v1/users/:id/reset-password */
const resetPassword = async (req, res, next) => {
  try {
    const newPassword = crypto.randomBytes(4).toString('hex'); // 8 char random
    const hashedPassword = await bcrypt.hash(newPassword, 10);

    await prisma.user.update({ where: { id: req.params.id }, data: { password: hashedPassword } });

    res.json({ success: true, message: 'Password berhasil direset', data: { newPassword } });
  } catch (err) { next(err); }
};

/** PATCH /api/v1/users/:id/toggle-active */
const toggleActive = async (req, res, next) => {
  try {
    const user = await prisma.user.findUnique({ where: { id: req.params.id }, select: { isActive: true } });
    if (!user) return res.status(404).json({ success: false, message: 'Pengguna tidak ditemukan' });

    const updated = await prisma.user.update({
      where: { id: req.params.id },
      data: { isActive: !user.isActive },
      select: { id: true, name: true, isActive: true },
    });

    res.json({ success: true, message: updated.isActive ? 'Pengguna diaktifkan' : 'Pengguna dinonaktifkan', data: updated });
  } catch (err) { next(err); }
};

module.exports = { list, create, detail, update, resetPassword, toggleActive };
