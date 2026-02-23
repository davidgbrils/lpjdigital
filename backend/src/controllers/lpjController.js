/**
 * LPJ (Laporan Pertanggungjawaban) Controller
 */
const prisma = require('../config/database');

/** GET /api/v1/lpj */
const list = async (req, res, next) => {
  try {
    const { page = 1, perPage = 20, status, divisiId, search } = req.query;
    const where = { deletedAt: null };
    if (status) where.status = status;
    if (divisiId) where.divisiId = parseInt(divisiId);
    if (search) {
      where.OR = [
        { nomorLPJ: { contains: search, mode: 'insensitive' } },
        { judulKegiatan: { contains: search, mode: 'insensitive' } },
        { penanggungJawab: { contains: search, mode: 'insensitive' } },
      ];
    }

    const skip = (parseInt(page) - 1) * parseInt(perPage);
    const [data, total] = await Promise.all([
      prisma.lPJ.findMany({ where, skip, take: parseInt(perPage), orderBy: { createdAt: 'desc' } }),
      prisma.lPJ.count({ where }),
    ]);

    res.json({ success: true, data, meta: { currentPage: parseInt(page), lastPage: Math.ceil(total / parseInt(perPage)), total, perPage: parseInt(perPage) } });
  } catch (err) { next(err); }
};

/** POST /api/v1/lpj */
const create = async (req, res, next) => {
  try {
    const data = {
      nomorLPJ: req.body.nomorLPJ,
      judulKegiatan: req.body.judulKegiatan,
      tanggalKegiatan: new Date(req.body.tanggalKegiatan),
      divisiId: parseInt(req.body.divisiId),
      penanggungJawab: req.body.penanggungJawab,
      deskripsi: req.body.deskripsi || null,
      totalAnggaran: parseFloat(req.body.totalAnggaran) || 0,
      totalRealisasi: parseFloat(req.body.totalRealisasi) || 0,
      status: req.body.status || 'draft',
      catatan: req.body.catatan || null,
      dibuatOleh: req.user.id,
    };

    if (req.file) {
      data.filePath = req.file.path.replace(/\\/g, '/');
      data.fileOriginalName = req.file.originalname;
    }

    const lpj = await prisma.lPJ.create({ data });
    res.status(201).json({ success: true, message: 'LPJ berhasil dibuat', data: lpj });
  } catch (err) { next(err); }
};

/** GET /api/v1/lpj/:id */
const detail = async (req, res, next) => {
  try {
    const lpj = await prisma.lPJ.findFirst({ where: { id: req.params.id, deletedAt: null } });
    if (!lpj) return res.status(404).json({ success: false, message: 'LPJ tidak ditemukan' });
    res.json({ success: true, data: lpj });
  } catch (err) { next(err); }
};

/** PUT /api/v1/lpj/:id */
const update = async (req, res, next) => {
  try {
    const data = {};
    if (req.body.nomorLPJ) data.nomorLPJ = req.body.nomorLPJ;
    if (req.body.judulKegiatan) data.judulKegiatan = req.body.judulKegiatan;
    if (req.body.tanggalKegiatan) data.tanggalKegiatan = new Date(req.body.tanggalKegiatan);
    if (req.body.divisiId) data.divisiId = parseInt(req.body.divisiId);
    if (req.body.penanggungJawab) data.penanggungJawab = req.body.penanggungJawab;
    if (req.body.deskripsi !== undefined) data.deskripsi = req.body.deskripsi;
    if (req.body.totalAnggaran !== undefined) data.totalAnggaran = parseFloat(req.body.totalAnggaran);
    if (req.body.totalRealisasi !== undefined) data.totalRealisasi = parseFloat(req.body.totalRealisasi);
    if (req.body.status) data.status = req.body.status;
    if (req.body.catatan !== undefined) data.catatan = req.body.catatan;

    if (req.file) {
      data.filePath = req.file.path.replace(/\\/g, '/');
      data.fileOriginalName = req.file.originalname;
    }

    const lpj = await prisma.lPJ.update({ where: { id: req.params.id }, data });
    res.json({ success: true, message: 'LPJ berhasil diperbarui', data: lpj });
  } catch (err) { next(err); }
};

/** DELETE /api/v1/lpj/:id */
const remove = async (req, res, next) => {
  try {
    await prisma.lPJ.update({ where: { id: req.params.id }, data: { deletedAt: new Date() } });
    res.json({ success: true, message: 'LPJ berhasil dihapus' });
  } catch (err) { next(err); }
};

/** POST /api/v1/lpj/:id/verify */
const verify = async (req, res, next) => {
  try {
    const lpj = await prisma.lPJ.update({
      where: { id: req.params.id },
      data: { status: 'terverifikasi', diverifikasiOleh: req.user.id, verifiedAt: new Date() }
    });
    res.json({ success: true, message: 'LPJ berhasil diverifikasi', data: lpj });
  } catch (err) { next(err); }
};

module.exports = { list, create, detail, update, remove, verify };
