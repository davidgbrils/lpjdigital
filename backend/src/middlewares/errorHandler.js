/**
 * Global Error Handler Middleware
 */
const errorHandler = (err, req, res, next) => {
  console.error(`[ERROR] ${req.method} ${req.path}:`, err.message);
  if (process.env.NODE_ENV === 'development') {
    console.error(err.stack);
  }

  // Prisma unique constraint violation
  if (err.code === 'P2002') {
    const field = err.meta?.target?.join(', ') || 'field';
    return res.status(409).json({
      success: false,
      message: `Data dengan ${field} tersebut sudah ada.`
    });
  }

  // Prisma record not found
  if (err.code === 'P2025') {
    return res.status(404).json({
      success: false,
      message: 'Data tidak ditemukan.'
    });
  }

  // JWT errors
  if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
    return res.status(401).json({
      success: false,
      message: 'Token autentikasi tidak valid.'
    });
  }

  // Multer file size error
  if (err.code === 'LIMIT_FILE_SIZE') {
    return res.status(413).json({
      success: false,
      message: 'Ukuran file melebihi batas maksimal 50MB.'
    });
  }

  // Multer file type error
  if (err.message === 'INVALID_FILE_TYPE') {
    return res.status(400).json({
      success: false,
      message: 'Jenis file tidak diizinkan. Gunakan PDF, JPG, PNG, atau TIFF.'
    });
  }

  // Validation error
  if (err.type === 'VALIDATION_ERROR') {
    return res.status(400).json({
      success: false,
      message: err.message,
      errors: err.errors
    });
  }

  // Default 500
  return res.status(err.status || 500).json({
    success: false,
    message: process.env.NODE_ENV === 'development' ? err.message : 'Terjadi kesalahan pada server.'
  });
};

module.exports = errorHandler;
