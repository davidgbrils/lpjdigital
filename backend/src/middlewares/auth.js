/**
 * Auth Middleware — JWT verification, role check, security classification
 */
const jwt = require('jsonwebtoken');
const prisma = require('../config/database');

/**
 * Verify JWT token and attach user to request
 */
const verifyToken = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ success: false, message: 'Token autentikasi tidak ditemukan' });
    }

    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const user = await prisma.user.findUnique({
      where: { id: decoded.id },
      select: { id: true, nip: true, name: true, email: true, role: true, divisi: true, jabatan: true, avatar: true, isActive: true }
    });

    if (!user) {
      return res.status(401).json({ success: false, message: 'User tidak ditemukan' });
    }
    if (!user.isActive) {
      return res.status(401).json({ success: false, message: 'Akun telah dinonaktifkan' });
    }

    req.user = user;
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ success: false, message: 'Token telah kedaluwarsa' });
    }
    if (err.name === 'JsonWebTokenError') {
      return res.status(401).json({ success: false, message: 'Token tidak valid' });
    }
    next(err);
  }
};

/**
 * Check if user has one of the required roles
 * @param {...string} roles - Allowed roles
 */
const requireRole = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ success: false, message: 'Autentikasi diperlukan' });
    }
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ success: false, message: 'Akses ditolak. Anda tidak memiliki izin untuk aksi ini.' });
    }
    next();
  };
};

/**
 * Security classification access levels per role
 */
const SECURITY_ACCESS = {
  SUPER_ADMIN: ['biasa', 'terbatas', 'rahasia', 'sangat_rahasia'],
  ADMIN: ['biasa', 'terbatas', 'rahasia'],
  OPERATOR_ARSIP: ['biasa', 'terbatas', 'rahasia'],
  VERIFIKATOR: ['biasa', 'terbatas', 'rahasia'],
  VIEWER: ['biasa'],
};

/**
 * Check if user can access document with given security classification
 */
const checkSecurityAccess = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({ success: false, message: 'Autentikasi diperlukan' });
  }

  const doc = req.arsipDoc; // Set by previous middleware or controller
  if (!doc) return next();

  const allowed = SECURITY_ACCESS[req.user.role] || [];
  if (!allowed.includes(doc.klasifikasiKeamanan)) {
    return res.status(403).json({
      success: false,
      message: `Akses ditolak. Anda tidak memiliki izin untuk dokumen berklasifikasi "${doc.klasifikasiKeamanan}".`
    });
  }
  next();
};

/**
 * Get accessible security levels for a role
 * @param {string} role
 * @returns {string[]}
 */
const getAccessibleLevels = (role) => {
  return SECURITY_ACCESS[role] || ['biasa'];
};

module.exports = { verifyToken, requireRole, checkSecurityAccess, getAccessibleLevels, SECURITY_ACCESS };
