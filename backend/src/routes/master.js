const router = require('express').Router();
const m = require('../controllers/masterController');
const { verifyToken, requireRole } = require('../middlewares/auth');
const v = require('../validators');

router.use(verifyToken);

// Dropdown (accessible by all authenticated users)
router.get('/dropdown', m.getDropdownData);
router.get('/dropdown/check-nomor', m.checkNomorDokumen);

// Master CRUD (ADMIN/SUPER_ADMIN only)
const adminOnly = requireRole('ADMIN', 'SUPER_ADMIN');

// Klasifikasi
router.get('/klasifikasis', adminOnly, m.listKlasifikasi);
router.get('/klasifikasis/tree', adminOnly, m.klasifikasiTree);
router.post('/klasifikasis', adminOnly, v.masterKlasifikasiRules, v.validate, m.createKlasifikasi);
router.put('/klasifikasis/:id', adminOnly, m.updateKlasifikasi);
router.delete('/klasifikasis/:id', adminOnly, m.deleteKlasifikasi);

// Jenis Dokumen
router.get('/jenis-dokumens', adminOnly, m.listJenisDokumen);
router.post('/jenis-dokumens', adminOnly, v.masterJenisRules, v.validate, m.createJenisDokumen);
router.put('/jenis-dokumens/:id', adminOnly, m.updateJenisDokumen);
router.delete('/jenis-dokumens/:id', adminOnly, m.deleteJenisDokumen);

// Divisi
router.get('/divisis', adminOnly, m.listDivisi);
router.post('/divisis', adminOnly, v.masterDivisiRules, v.validate, m.createDivisi);
router.put('/divisis/:id', adminOnly, m.updateDivisi);
router.delete('/divisis/:id', adminOnly, m.deleteDivisi);

// Gedung
router.get('/gedungs', adminOnly, m.listGedung);
router.post('/gedungs', adminOnly, v.masterGedungRules, v.validate, m.createGedung);
router.put('/gedungs/:id', adminOnly, m.updateGedung);
router.delete('/gedungs/:id', adminOnly, m.deleteGedung);

// Ruangan
router.get('/ruangans', adminOnly, m.listRuangan);
router.post('/ruangans', adminOnly, v.masterRuanganRules, v.validate, m.createRuangan);
router.put('/ruangans/:id', adminOnly, m.updateRuangan);
router.delete('/ruangans/:id', adminOnly, m.deleteRuangan);

module.exports = router;
