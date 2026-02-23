const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcrypt');
const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  // ═══ DIVISI ═══
  const divisis = await Promise.all([
    prisma.divisi.upsert({ where: { kode: 'DIV-IT' }, update: {}, create: { kode: 'DIV-IT', nama: 'Divisi Teknologi Informasi', singkatan: 'IT', kepala: 'Kepala Divisi IT' } }),
    prisma.divisi.upsert({ where: { kode: 'DIV-MC' }, update: {}, create: { kode: 'DIV-MC', nama: 'Divisi Media & Komunikasi', singkatan: 'MC', kepala: 'Kepala Divisi MC' } }),
    prisma.divisi.upsert({ where: { kode: 'DIV-AF' }, update: {}, create: { kode: 'DIV-AF', nama: 'Divisi Administrasi & Keuangan', singkatan: 'AF', kepala: 'Kepala Divisi AF' } }),
    prisma.divisi.upsert({ where: { kode: 'DIV-EP' }, update: {}, create: { kode: 'DIV-EP', nama: 'Divisi Pendidikan & Penerbitan', singkatan: 'EP', kepala: 'Kepala Divisi EP' } }),
    prisma.divisi.upsert({ where: { kode: 'DIV-CERT' }, update: {}, create: { kode: 'DIV-CERT', nama: 'Divisi Sertifikasi', singkatan: 'CERT', kepala: 'Kepala Divisi Sertifikasi' } }),
  ]);
  console.log(`  ✅ ${divisis.length} divisi`);

  // ═══ JENIS DOKUMEN ═══
  const jenisDokumens = [
    { kode: 'SK', nama: 'Surat Keputusan', singkatan: 'SK', defaultKlasifikasiKeamanan: 'terbatas' },
    { kode: 'SP', nama: 'Surat Perintah', singkatan: 'SP', defaultKlasifikasiKeamanan: 'biasa' },
    { kode: 'SERT', nama: 'Sertifikat', singkatan: 'SERT', defaultKlasifikasiKeamanan: 'biasa' },
    { kode: 'KONTRAK', nama: 'Kontrak/Perjanjian', singkatan: 'KTR', defaultKlasifikasiKeamanan: 'terbatas' },
    { kode: 'SOAL', nama: 'Soal Ujian', singkatan: 'SOAL', defaultKlasifikasiKeamanan: 'rahasia' },
    { kode: 'LAP', nama: 'Laporan', singkatan: 'LAP', defaultKlasifikasiKeamanan: 'biasa' },
    { kode: 'NOT', nama: 'Notulensi Rapat', singkatan: 'NOT', defaultKlasifikasiKeamanan: 'terbatas' },
    { kode: 'MOU', nama: 'Memorandum of Understanding', singkatan: 'MOU', defaultKlasifikasiKeamanan: 'terbatas' },
    { kode: 'INV', nama: 'Invoice/Faktur', singkatan: 'INV', defaultKlasifikasiKeamanan: 'biasa' },
    { kode: 'PROP', nama: 'Proposal', singkatan: 'PROP', defaultKlasifikasiKeamanan: 'biasa' },
    { kode: 'BA', nama: 'Berita Acara', singkatan: 'BA', defaultKlasifikasiKeamanan: 'biasa' },
    { kode: 'SOP', nama: 'Standard Operating Procedure', singkatan: 'SOP', defaultKlasifikasiKeamanan: 'biasa' },
    { kode: 'LPJ', nama: 'Laporan Pertanggungjawaban', singkatan: 'LPJ', defaultKlasifikasiKeamanan: 'terbatas' },
    { kode: 'SURAT', nama: 'Surat Masuk/Keluar', singkatan: 'SM', defaultKlasifikasiKeamanan: 'biasa' },
  ];
  for (const jd of jenisDokumens) {
    await prisma.jenisDokumen.upsert({ where: { kode: jd.kode }, update: {}, create: jd });
  }
  console.log(`  ✅ ${jenisDokumens.length} jenis dokumen`);

  // ═══ KLASIFIKASI (3 level) ═══
  const klas1 = await prisma.klasifikasi.upsert({
    where: { kode: 'KP' }, update: {},
    create: { kode: 'KP', nama: 'Ketatausahaan & Persuratan', level: 'KODE', retensiAktif: 3, retensiInaktif: 7, nasibAkhir: 'musnah' }
  });
  const klas2 = await prisma.klasifikasi.upsert({
    where: { kode: 'KU' }, update: {},
    create: { kode: 'KU', nama: 'Keuangan', level: 'KODE', retensiAktif: 5, retensiInaktif: 10, nasibAkhir: 'permanen' }
  });
  const klas3 = await prisma.klasifikasi.upsert({
    where: { kode: 'KG' }, update: {},
    create: { kode: 'KG', nama: 'Kepegawaian', level: 'KODE', retensiAktif: 5, retensiInaktif: 10, nasibAkhir: 'permanen' }
  });
  const klas4 = await prisma.klasifikasi.upsert({
    where: { kode: 'SR' }, update: {},
    create: { kode: 'SR', nama: 'Sertifikasi', level: 'KODE', retensiAktif: 10, retensiInaktif: 25, nasibAkhir: 'permanen' }
  });
  const klas5 = await prisma.klasifikasi.upsert({
    where: { kode: 'PD' }, update: {},
    create: { kode: 'PD', nama: 'Pendidikan & Pelatihan', level: 'KODE', retensiAktif: 5, retensiInaktif: 10, nasibAkhir: 'dinilai_kembali' }
  });

  // Sub-klasifikasi (level 2)
  const subKlas = [
    { kode: 'KP.01', nama: 'Surat Masuk', parentId: klas1.id, level: 'SUB_KODE' },
    { kode: 'KP.02', nama: 'Surat Keluar', parentId: klas1.id, level: 'SUB_KODE' },
    { kode: 'KU.01', nama: 'Anggaran', parentId: klas2.id, level: 'SUB_KODE' },
    { kode: 'KU.02', nama: 'Pembayaran', parentId: klas2.id, level: 'SUB_KODE' },
    { kode: 'KU.03', nama: 'Pertanggungjawaban', parentId: klas2.id, level: 'SUB_KODE' },
    { kode: 'KG.01', nama: 'Data Pegawai', parentId: klas3.id, level: 'SUB_KODE' },
    { kode: 'SR.01', nama: 'Ujian Sertifikasi', parentId: klas4.id, level: 'SUB_KODE' },
    { kode: 'SR.02', nama: 'Sertifikat Kompetensi', parentId: klas4.id, level: 'SUB_KODE' },
    { kode: 'SR.03', nama: 'Soal Ujian', parentId: klas4.id, level: 'SUB_KODE' },
    { kode: 'PD.01', nama: 'Kurikulum', parentId: klas5.id, level: 'SUB_KODE' },
    { kode: 'PD.02', nama: 'Materi Pelatihan', parentId: klas5.id, level: 'SUB_KODE' },
  ];
  const subResults = [];
  for (const sk of subKlas) {
    const r = await prisma.klasifikasi.upsert({ where: { kode: sk.kode }, update: {}, create: sk });
    subResults.push(r);
  }

  // Sub-sub-klasifikasi (level 3)
  const subSubKlas = [
    { kode: 'KP.01.01', nama: 'Surat Masuk Internal', parentId: subResults[0].id, level: 'SUB_SUB_KODE' },
    { kode: 'KP.01.02', nama: 'Surat Masuk Eksternal', parentId: subResults[0].id, level: 'SUB_SUB_KODE' },
    { kode: 'KU.01.01', nama: 'Rencana Anggaran', parentId: subResults[2].id, level: 'SUB_SUB_KODE' },
    { kode: 'KU.02.01', nama: 'Kuitansi Pembayaran', parentId: subResults[3].id, level: 'SUB_SUB_KODE' },
    { kode: 'KU.03.01', nama: 'LPJ Kegiatan', parentId: subResults[4].id, level: 'SUB_SUB_KODE' },
    { kode: 'KU.03.02', nama: 'LPJ Keuangan', parentId: subResults[4].id, level: 'SUB_SUB_KODE' },
    { kode: 'SR.01.01', nama: 'Jadwal Ujian', parentId: subResults[6].id, level: 'SUB_SUB_KODE' },
    { kode: 'SR.02.01', nama: 'Sertifikat Terbit', parentId: subResults[7].id, level: 'SUB_SUB_KODE' },
    { kode: 'SR.03.01', nama: 'Bank Soal Aktif', parentId: subResults[8].id, level: 'SUB_SUB_KODE' },
  ];
  for (const ssk of subSubKlas) {
    await prisma.klasifikasi.upsert({ where: { kode: ssk.kode }, update: {}, create: ssk });
  }
  console.log(`  ✅ ${5 + subKlas.length + subSubKlas.length} klasifikasi (3 level)`);

  // ═══ GEDUNG & RUANGAN ═══
  const gedung = await prisma.gedung.upsert({
    where: { kode: 'GD-ITCC' }, update: {},
    create: { kode: 'GD-ITCC', nama: 'Gedung ITCC', alamat: 'Jl. Teknologi No. 1' }
  });
  const ruangans = [
    { gedungId: gedung.id, kode: 'R-ARSIP-1', nama: 'Ruang Arsip Utama', lantai: '1', jenisRuangan: 'arsip' },
    { gedungId: gedung.id, kode: 'R-ARSIP-2', nama: 'Ruang Arsip Cadangan', lantai: '2', jenisRuangan: 'arsip' },
    { gedungId: gedung.id, kode: 'R-SERVER', nama: 'Ruang Server', lantai: '1', jenisRuangan: 'server' },
    { gedungId: gedung.id, kode: 'R-KERJA-1', nama: 'Ruang Kerja Lt.1', lantai: '1', jenisRuangan: 'kerja' },
  ];
  for (const r of ruangans) {
    await prisma.ruangan.upsert({
      where: { gedungId_kode: { gedungId: r.gedungId, kode: r.kode } },
      update: {}, create: r
    });
  }
  console.log(`  ✅ 1 gedung, ${ruangans.length} ruangan`);

  // ═══ USERS ═══
  const hash = await bcrypt.hash('password123', 10);
  const users = [
    { nip: 'SA001', name: 'Super Administrator', email: 'superadmin@itcc.id', password: hash, role: 'SUPER_ADMIN', divisi: 'Divisi Teknologi Informasi', jabatan: 'Super Admin Sistem' },
    { nip: 'AD001', name: 'Admin Arsip', email: 'admin@itcc.id', password: hash, role: 'ADMIN', divisi: 'Divisi Administrasi & Keuangan', jabatan: 'Admin Arsip' },
    { nip: 'OP001', name: 'Operator Arsip', email: 'operator@itcc.id', password: hash, role: 'OPERATOR_ARSIP', divisi: 'Divisi Administrasi & Keuangan', jabatan: 'Petugas Arsip' },
    { nip: 'VR001', name: 'Verifikator', email: 'verifikator@itcc.id', password: hash, role: 'VERIFIKATOR', divisi: 'Divisi Administrasi & Keuangan', jabatan: 'Verifikator Arsip' },
    { nip: 'VW001', name: 'Pengguna Viewer', email: 'viewer@itcc.id', password: hash, role: 'VIEWER', divisi: 'Divisi Teknologi Informasi', jabatan: 'Staff IT' },
  ];
  for (const u of users) {
    await prisma.user.upsert({ where: { email: u.email }, update: {}, create: u });
  }
  console.log(`  ✅ ${users.length} users (password: password123)`);

  console.log('\n🎉 Seeding selesai!');
}

main()
  .catch(e => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
