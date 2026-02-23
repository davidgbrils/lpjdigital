/**
 * Auth Controller — login, logout, me, profile, change-password
 */
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const prisma = require('../config/database');

/** POST /api/v1/auth/login */
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      return res.status(401).json({ success: false, message: 'Email atau password salah' });
    }
    if (!user.isActive) {
      return res.status(401).json({ success: false, message: 'Akun telah dinonaktifkan. Hubungi Administrator.' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Email atau password salah' });
    }

    // Update last login
    await prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });

    const token = jwt.sign(
      { id: user.id, name: user.name, email: user.email, role: user.role, divisi: user.divisi },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '24h' }
    );

    const { password: _, ...userData } = user;
    res.json({ success: true, message: 'Login berhasil', data: { token, user: userData } });
  } catch (err) { next(err); }
};

/** POST /api/v1/auth/logout */
const logout = (req, res) => {
  res.json({ success: true, message: 'Logout berhasil' });
};

/** GET /api/v1/auth/me */
const me = async (req, res, next) => {
  try {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    const [user, arsipCount] = await Promise.all([
      prisma.user.findUnique({
        where: { id: req.user.id },
        select: { id: true, nip: true, name: true, email: true, role: true, divisi: true, jabatan: true, avatar: true, isActive: true, lastLoginAt: true, createdAt: true }
      }),
      prisma.arsip.count({ where: { dibuatOleh: req.user.id, createdAt: { gte: startOfMonth }, deletedAt: null } })
    ]);

    res.json({ success: true, data: { ...user, stats: { arsipBulanIni: arsipCount } } });
  } catch (err) { next(err); }
};

/** PUT /api/v1/auth/profile */
const updateProfile = async (req, res, next) => {
  try {
    const { name, jabatan } = req.body;
    const data = {};
    if (name) data.name = name;
    if (jabatan !== undefined) data.jabatan = jabatan;

    // Handle avatar if uploaded
    if (req.file) {
      data.avatar = req.file.path.replace(/\\/g, '/');
    }

    const user = await prisma.user.update({
      where: { id: req.user.id },
      data,
      select: { id: true, nip: true, name: true, email: true, role: true, divisi: true, jabatan: true, avatar: true }
    });

    res.json({ success: true, message: 'Profil berhasil diperbarui', data: user });
  } catch (err) { next(err); }
};

/** PUT /api/v1/auth/change-password */
const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;

    const user = await prisma.user.findUnique({ where: { id: req.user.id } });
    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch) {
      return res.status(400).json({ success: false, message: 'Password saat ini salah' });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);
    await prisma.user.update({ where: { id: req.user.id }, data: { password: hashedPassword } });

    res.json({ success: true, message: 'Password berhasil diubah' });
  } catch (err) { next(err); }
};

module.exports = { login, logout, me, updateProfile, changePassword };
