require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const path = require('path');
const errorHandler = require('./middlewares/errorHandler');

const app = express();

// Security
app.use(helmet({ crossOriginResourcePolicy: false }));
app.use(cors({ origin: ['http://localhost:5173', 'http://localhost:3000'], credentials: true }));

// Body parsing
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Static file serving for uploads
app.use('/uploads', express.static(path.join(__dirname, '..', 'uploads')));

// API Routes (all under /api/v1)
app.use('/api/v1/auth', require('./routes/auth'));
app.use('/api/v1/arsips', require('./routes/arsip'));
app.use('/api/v1/dashboard', require('./routes/dashboard'));
app.use('/api/v1/peminjamans', require('./routes/peminjaman'));
app.use('/api/v1/notifikasi', require('./routes/notifikasi'));
app.use('/api/v1/master', require('./routes/master'));
app.use('/api/v1/users', require('./routes/users'));
app.use('/api/v1/ocr', require('./routes/ocr'));
app.use('/api/v1/lpj', require('./routes/lpj'));

// Health check
app.get('/api/health', (req, res) => {
  res.json({ success: true, message: 'ArSIP Digital API berjalan', timestamp: new Date().toISOString() });
});

// Global error handler
app.use(errorHandler);

// Start server
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`\n🚀 ArSIP Digital API berjalan di http://localhost:${PORT}`);
  console.log(`📚 API prefix: /api/v1`);
  console.log(`🔑 Endpoints: auth, arsips, dashboard, peminjamans, notifikasi, master, users, ocr, lpj\n`);
});

module.exports = app;
