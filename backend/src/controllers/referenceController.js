const prisma = require('../config/database');

exports.getDivisions = async (req, res) => {
  try {
    const divisions = await prisma.division.findMany({
      orderBy: { name: 'asc' },
      include: { _count: { select: { documents: true, users: true } } }
    });
    res.json(divisions);
  } catch (error) {
    console.error('Get divisions error:', error);
    res.status(500).json({ error: 'Gagal mengambil daftar divisi' });
  }
};

exports.getCategories = async (req, res) => {
  try {
    const categories = await prisma.category.findMany({
      orderBy: { name: 'asc' },
      include: { _count: { select: { documents: true } } }
    });
    res.json(categories);
  } catch (error) {
    console.error('Get categories error:', error);
    res.status(500).json({ error: 'Gagal mengambil daftar kategori' });
  }
};
