# ArSIP Digital — ITCC Document Management System

Sistem manajemen arsip digital terpadu untuk **ITCC** (Information Technology Certification Center). Menggabungkan form input dokumen dan PDF viewer dalam satu workspace split-screen.

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Backend | Node.js + Express.js |
| Database | PostgreSQL + Prisma ORM |
| Auth | JWT + bcrypt |
| Frontend | Vue 3 + Vite + Tailwind CSS v3 |
| PDF Viewer | pdfjs-dist v3 |
| State | Pinia |

## Quick Start

### 1. Database Setup
Pastikan PostgreSQL berjalan, lalu buat database:
```sql
CREATE DATABASE arsip_digital;
```

### 2. Backend
```bash
cd backend
# Edit .env jika perlu (connection string, JWT secret)
npx prisma db push      # Buat tabel di database
npm run db:seed          # Seed data (divisi, kategori, user)
npm run dev              # Start server di :3000
```

### 3. Frontend
```bash
cd frontend
npm run dev              # Start dev server di :5173
```

### 4. Login
Buka `http://localhost:5173` dan login:
- **Admin**: admin@itcc.id / admin123
- **Petugas Arsip**: arsip@itcc.id / petugas123

## Fitur Utama

- **Split-Screen Workspace**: Form input (kiri) + PDF viewer (kanan), drag untuk resize
- **Dashboard**: Statistik dokumen per divisi, kategori, klasifikasi
- **Manajemen Dokumen**: CRUD, search, filter multi-parameter, pagination
- **Klasifikasi Keamanan**: Biasa, Terbatas, Rahasia, Sangat Rahasia
- **Upload File**: PDF, gambar (auto-organized per bulan)
- **JWT Auth + Role-Based Access**: Admin, Petugas Arsip, Viewer
