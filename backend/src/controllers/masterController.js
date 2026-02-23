/**
 * Master Data Controller — CRUD for klasifikasi, jenisDokumen, divisi, gedung, ruangan + dropdown
 */
const prisma = require('../config/database');

// ═══ KLASIFIKASI ═══
const listKlasifikasi = async (req, res, next) => {
  try {
    const data = await prisma.klasifikasi.findMany({ where: { isActive: true }, orderBy: { kode: 'asc' }, include: { parent: { select: { kode: true, nama: true } } } });
    res.json({ success: true, data });
  } catch (err) { next(err); }
};

const klasifikasiTree = async (req, res, next) => {
  try {
    const all = await prisma.klasifikasi.findMany({ where: { isActive: true }, orderBy: { kode: 'asc' } });
    const buildTree = (items, parentId = null) => {
      return items.filter(i => i.parentId === parentId).map(i => ({ ...i, children: buildTree(items, i.id) }));
    };
    res.json({ success: true, data: buildTree(all) });
  } catch (err) { next(err); }
};

const createKlasifikasi = async (req, res, next) => {
  try {
    const data = await prisma.klasifikasi.create({ data: req.body });
    res.status(201).json({ success: true, message: 'Klasifikasi berhasil dibuat', data });
  } catch (err) { next(err); }
};

const updateKlasifikasi = async (req, res, next) => {
  try {
    const data = await prisma.klasifikasi.update({ where: { id: parseInt(req.params.id) }, data: req.body });
    res.json({ success: true, message: 'Klasifikasi berhasil diperbarui', data });
  } catch (err) { next(err); }
};

const deleteKlasifikasi = async (req, res, next) => {
  try {
    const id = parseInt(req.params.id);
    const [children, arsips] = await Promise.all([
      prisma.klasifikasi.count({ where: { parentId: id } }),
      prisma.arsip.count({ where: { klasifikasiId: id } }),
    ]);
    if (children > 0) return res.status(400).json({ success: false, message: 'Tidak bisa menghapus klasifikasi yang memiliki sub-klasifikasi' });
    if (arsips > 0) return res.status(400).json({ success: false, message: 'Tidak bisa menghapus klasifikasi yang digunakan oleh arsip' });

    await prisma.klasifikasi.update({ where: { id }, data: { isActive: false } });
    res.json({ success: true, message: 'Klasifikasi berhasil dihapus' });
  } catch (err) { next(err); }
};

// ═══ JENIS DOKUMEN ═══
const listJenisDokumen = async (req, res, next) => {
  try {
    const data = await prisma.jenisDokumen.findMany({ where: { isActive: true }, orderBy: { nama: 'asc' } });
    res.json({ success: true, data });
  } catch (err) { next(err); }
};

const createJenisDokumen = async (req, res, next) => {
  try {
    const data = await prisma.jenisDokumen.create({ data: req.body });
    res.status(201).json({ success: true, message: 'Jenis dokumen berhasil dibuat', data });
  } catch (err) { next(err); }
};

const updateJenisDokumen = async (req, res, next) => {
  try {
    const data = await prisma.jenisDokumen.update({ where: { id: parseInt(req.params.id) }, data: req.body });
    res.json({ success: true, message: 'Jenis dokumen berhasil diperbarui', data });
  } catch (err) { next(err); }
};

const deleteJenisDokumen = async (req, res, next) => {
  try {
    await prisma.jenisDokumen.update({ where: { id: parseInt(req.params.id) }, data: { isActive: false } });
    res.json({ success: true, message: 'Jenis dokumen berhasil dihapus' });
  } catch (err) { next(err); }
};

// ═══ DIVISI ═══
const listDivisi = async (req, res, next) => {
  try {
    const data = await prisma.divisi.findMany({ where: { isActive: true }, orderBy: { nama: 'asc' }, include: { parent: { select: { nama: true } } } });
    res.json({ success: true, data });
  } catch (err) { next(err); }
};

const createDivisi = async (req, res, next) => {
  try {
    const data = await prisma.divisi.create({ data: req.body });
    res.status(201).json({ success: true, message: 'Divisi berhasil dibuat', data });
  } catch (err) { next(err); }
};

const updateDivisi = async (req, res, next) => {
  try {
    const data = await prisma.divisi.update({ where: { id: parseInt(req.params.id) }, data: req.body });
    res.json({ success: true, message: 'Divisi berhasil diperbarui', data });
  } catch (err) { next(err); }
};

const deleteDivisi = async (req, res, next) => {
  try {
    await prisma.divisi.update({ where: { id: parseInt(req.params.id) }, data: { isActive: false } });
    res.json({ success: true, message: 'Divisi berhasil dihapus' });
  } catch (err) { next(err); }
};

// ═══ GEDUNG ═══
const listGedung = async (req, res, next) => {
  try {
    const data = await prisma.gedung.findMany({ where: { isActive: true }, include: { ruangans: { where: { isActive: true } } }, orderBy: { nama: 'asc' } });
    res.json({ success: true, data });
  } catch (err) { next(err); }
};

const createGedung = async (req, res, next) => {
  try {
    const data = await prisma.gedung.create({ data: req.body });
    res.status(201).json({ success: true, message: 'Gedung berhasil dibuat', data });
  } catch (err) { next(err); }
};

const updateGedung = async (req, res, next) => {
  try {
    const data = await prisma.gedung.update({ where: { id: parseInt(req.params.id) }, data: req.body });
    res.json({ success: true, message: 'Gedung berhasil diperbarui', data });
  } catch (err) { next(err); }
};

const deleteGedung = async (req, res, next) => {
  try {
    await prisma.gedung.update({ where: { id: parseInt(req.params.id) }, data: { isActive: false } });
    res.json({ success: true, message: 'Gedung berhasil dihapus' });
  } catch (err) { next(err); }
};

// ═══ RUANGAN ═══
const listRuangan = async (req, res, next) => {
  try {
    const where = { isActive: true };
    if (req.query.gedungId) where.gedungId = parseInt(req.query.gedungId);
    const data = await prisma.ruangan.findMany({ where, include: { gedung: { select: { nama: true } } }, orderBy: { nama: 'asc' } });
    res.json({ success: true, data });
  } catch (err) { next(err); }
};

const createRuangan = async (req, res, next) => {
  try {
    const data = await prisma.ruangan.create({ data: req.body });
    res.status(201).json({ success: true, message: 'Ruangan berhasil dibuat', data });
  } catch (err) { next(err); }
};

const updateRuangan = async (req, res, next) => {
  try {
    const data = await prisma.ruangan.update({ where: { id: parseInt(req.params.id) }, data: req.body });
    res.json({ success: true, message: 'Ruangan berhasil diperbarui', data });
  } catch (err) { next(err); }
};

const deleteRuangan = async (req, res, next) => {
  try {
    await prisma.ruangan.update({ where: { id: parseInt(req.params.id) }, data: { isActive: false } });
    res.json({ success: true, message: 'Ruangan berhasil dihapus' });
  } catch (err) { next(err); }
};

// ═══ DROPDOWN (all reference data for forms) ═══
const getDropdownData = async (req, res, next) => {
  try {
    const [klasifikasis, jenisDokumens, divisis, gedungs, ruangans] = await Promise.all([
      prisma.klasifikasi.findMany({ where: { isActive: true }, select: { id: true, kode: true, nama: true, level: true, parentId: true }, orderBy: { kode: 'asc' } }),
      prisma.jenisDokumen.findMany({ where: { isActive: true }, select: { id: true, kode: true, nama: true, singkatan: true, defaultKlasifikasiKeamanan: true }, orderBy: { nama: 'asc' } }),
      prisma.divisi.findMany({ where: { isActive: true }, select: { id: true, kode: true, nama: true, singkatan: true }, orderBy: { nama: 'asc' } }),
      prisma.gedung.findMany({ where: { isActive: true }, select: { id: true, kode: true, nama: true }, orderBy: { nama: 'asc' } }),
      prisma.ruangan.findMany({ where: { isActive: true }, select: { id: true, kode: true, nama: true, lantai: true, gedungId: true, jenisRuangan: true }, orderBy: { nama: 'asc' } }),
    ]);
    res.json({ success: true, data: { klasifikasis, jenisDokumens, divisis, gedungs, ruangans } });
  } catch (err) { next(err); }
};

/** GET /api/v1/master/dropdown/check-nomor?nomor=xxx */
const checkNomorDokumen = async (req, res, next) => {
  try {
    const { nomor, excludeId } = req.query;
    if (!nomor) return res.json({ success: true, data: { available: true } });

    const where = { nomorDokumen: nomor, deletedAt: null };
    if (excludeId) where.id = { not: excludeId };

    const exists = await prisma.arsip.findFirst({ where, select: { id: true } });
    res.json({ success: true, data: { available: !exists } });
  } catch (err) { next(err); }
};

module.exports = {
  listKlasifikasi, klasifikasiTree, createKlasifikasi, updateKlasifikasi, deleteKlasifikasi,
  listJenisDokumen, createJenisDokumen, updateJenisDokumen, deleteJenisDokumen,
  listDivisi, createDivisi, updateDivisi, deleteDivisi,
  listGedung, createGedung, updateGedung, deleteGedung,
  listRuangan, createRuangan, updateRuangan, deleteRuangan,
  getDropdownData, checkNomorDokumen,
};
