const prisma = require('../config/database');
const path = require('path');
const fs = require('fs');
const { uploadDir } = require('../config/upload');

exports.getAll = async (req, res) => {
  try {
    const {
      page = 1, limit = 20,
      search, categoryId, divisionId, classification, status,
      sortBy = 'createdAt', sortOrder = 'desc',
      startDate, endDate
    } = req.query;

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const take = parseInt(limit);

    const where = {};

    if (search) {
      where.OR = [
        { title: { contains: search, mode: 'insensitive' } },
        { documentNumber: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } }
      ];
    }
    if (categoryId) where.categoryId = categoryId;
    if (divisionId) where.divisionId = divisionId;
    if (classification) where.classification = classification;
    if (status) where.status = status;
    if (startDate || endDate) {
      where.documentDate = {};
      if (startDate) where.documentDate.gte = new Date(startDate);
      if (endDate) where.documentDate.lte = new Date(endDate);
    }

    const [documents, total] = await Promise.all([
      prisma.document.findMany({
        where,
        skip,
        take,
        orderBy: { [sortBy]: sortOrder },
        include: {
          category: { select: { id: true, name: true, code: true } },
          division: { select: { id: true, name: true, code: true } },
          uploadedBy: { select: { id: true, name: true } },
          files: { select: { id: true, fileName: true, fileSize: true, mimeType: true } }
        }
      }),
      prisma.document.count({ where })
    ]);

    res.json({
      documents,
      pagination: {
        page: parseInt(page),
        limit: take,
        total,
        totalPages: Math.ceil(total / take)
      }
    });
  } catch (error) {
    console.error('Get documents error:', error);
    res.status(500).json({ error: 'Gagal mengambil daftar dokumen' });
  }
};

exports.getById = async (req, res) => {
  try {
    const document = await prisma.document.findUnique({
      where: { id: req.params.id },
      include: {
        category: true,
        division: true,
        uploadedBy: { select: { id: true, name: true, email: true } },
        files: true
      }
    });

    if (!document) {
      return res.status(404).json({ error: 'Dokumen tidak ditemukan' });
    }

    res.json(document);
  } catch (error) {
    console.error('Get document error:', error);
    res.status(500).json({ error: 'Gagal mengambil detail dokumen' });
  }
};

exports.create = async (req, res) => {
  try {
    const {
      title, documentNumber, description, classification,
      categoryId, divisionId, documentDate, tags
    } = req.body;

    if (!title) {
      return res.status(400).json({ error: 'Judul dokumen wajib diisi' });
    }

    const docData = {
      title,
      documentNumber: documentNumber || null,
      description: description || null,
      classification: classification || 'BIASA',
      categoryId: categoryId || null,
      divisionId: divisionId || null,
      documentDate: documentDate ? new Date(documentDate) : null,
      tags: tags ? (Array.isArray(tags) ? tags : tags.split(',').map(t => t.trim())) : [],
      uploadedById: req.user.id
    };

    // Handle file uploads
    const fileData = [];
    if (req.files && req.files.length > 0) {
      for (const file of req.files) {
        fileData.push({
          fileName: file.originalname,
          filePath: file.path,
          fileSize: file.size,
          mimeType: file.mimetype
        });
      }
    }

    const document = await prisma.document.create({
      data: {
        ...docData,
        files: fileData.length > 0 ? { create: fileData } : undefined
      },
      include: {
        category: true,
        division: true,
        uploadedBy: { select: { id: true, name: true } },
        files: true
      }
    });

    // Audit log
    await prisma.auditLog.create({
      data: {
        userId: req.user.id,
        action: 'CREATE',
        entity: 'Document',
        entityId: document.id,
        details: { title: document.title, documentNumber: document.documentNumber }
      }
    });

    res.status(201).json(document);
  } catch (error) {
    console.error('Create document error:', error);
    if (error.code === 'P2002') {
      return res.status(409).json({ error: 'Nomor dokumen sudah ada' });
    }
    res.status(500).json({ error: 'Gagal membuat dokumen' });
  }
};

exports.update = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      title, documentNumber, description, classification,
      status, categoryId, divisionId, documentDate, tags
    } = req.body;

    const existing = await prisma.document.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({ error: 'Dokumen tidak ditemukan' });
    }

    const updateData = {};
    if (title !== undefined) updateData.title = title;
    if (documentNumber !== undefined) updateData.documentNumber = documentNumber || null;
    if (description !== undefined) updateData.description = description;
    if (classification !== undefined) updateData.classification = classification;
    if (status !== undefined) updateData.status = status;
    if (categoryId !== undefined) updateData.categoryId = categoryId || null;
    if (divisionId !== undefined) updateData.divisionId = divisionId || null;
    if (documentDate !== undefined) updateData.documentDate = documentDate ? new Date(documentDate) : null;
    if (tags !== undefined) updateData.tags = Array.isArray(tags) ? tags : tags.split(',').map(t => t.trim());

    // Handle new file uploads
    if (req.files && req.files.length > 0) {
      const fileData = req.files.map(file => ({
        fileName: file.originalname,
        filePath: file.path,
        fileSize: file.size,
        mimeType: file.mimetype,
        documentId: id
      }));
      await prisma.documentFile.createMany({ data: fileData });
    }

    const document = await prisma.document.update({
      where: { id },
      data: updateData,
      include: {
        category: true,
        division: true,
        uploadedBy: { select: { id: true, name: true } },
        files: true
      }
    });

    await prisma.auditLog.create({
      data: {
        userId: req.user.id,
        action: 'UPDATE',
        entity: 'Document',
        entityId: id,
        details: updateData
      }
    });

    res.json(document);
  } catch (error) {
    console.error('Update document error:', error);
    if (error.code === 'P2002') {
      return res.status(409).json({ error: 'Nomor dokumen sudah ada' });
    }
    res.status(500).json({ error: 'Gagal mengupdate dokumen' });
  }
};

exports.delete = async (req, res) => {
  try {
    const { id } = req.params;
    const existing = await prisma.document.findUnique({
      where: { id },
      include: { files: true }
    });

    if (!existing) {
      return res.status(404).json({ error: 'Dokumen tidak ditemukan' });
    }

    // Delete physical files
    for (const file of existing.files) {
      if (fs.existsSync(file.filePath)) {
        fs.unlinkSync(file.filePath);
      }
    }

    await prisma.document.delete({ where: { id } });

    await prisma.auditLog.create({
      data: {
        userId: req.user.id,
        action: 'DELETE',
        entity: 'Document',
        entityId: id,
        details: { title: existing.title }
      }
    });

    res.json({ message: 'Dokumen berhasil dihapus' });
  } catch (error) {
    console.error('Delete document error:', error);
    res.status(500).json({ error: 'Gagal menghapus dokumen' });
  }
};

exports.serveFile = async (req, res) => {
  try {
    const { id, fileId } = req.params;
    const file = await prisma.documentFile.findFirst({
      where: { id: fileId, documentId: id }
    });

    if (!file) {
      return res.status(404).json({ error: 'File tidak ditemukan' });
    }

    if (!fs.existsSync(file.filePath)) {
      return res.status(404).json({ error: 'File fisik tidak ditemukan' });
    }

    res.setHeader('Content-Type', file.mimeType);
    res.setHeader('Content-Disposition', `inline; filename="${file.fileName}"`);
    const stream = fs.createReadStream(file.filePath);
    stream.pipe(res);
  } catch (error) {
    console.error('Serve file error:', error);
    res.status(500).json({ error: 'Gagal menyajikan file' });
  }
};

exports.getStats = async (req, res) => {
  try {
    const [
      totalDocuments,
      documentsByStatus,
      documentsByClassification,
      documentsByDivision,
      documentsByCategory,
      recentDocuments
    ] = await Promise.all([
      prisma.document.count(),
      prisma.document.groupBy({ by: ['status'], _count: { _all: true } }),
      prisma.document.groupBy({ by: ['classification'], _count: { _all: true } }),
      prisma.document.groupBy({
        by: ['divisionId'],
        _count: { _all: true },
        where: { divisionId: { not: null } }
      }),
      prisma.document.groupBy({
        by: ['categoryId'],
        _count: { _all: true },
        where: { categoryId: { not: null } }
      }),
      prisma.document.findMany({
        take: 10,
        orderBy: { createdAt: 'desc' },
        include: {
          category: { select: { name: true, code: true } },
          division: { select: { name: true, code: true } },
          uploadedBy: { select: { name: true } }
        }
      })
    ]);

    // Resolve division and category names
    const divisions = await prisma.division.findMany({ select: { id: true, name: true, code: true } });
    const categories = await prisma.category.findMany({ select: { id: true, name: true, code: true } });

    const divisionMap = Object.fromEntries(divisions.map(d => [d.id, d]));
    const categoryMap = Object.fromEntries(categories.map(c => [c.id, c]));

    res.json({
      totalDocuments,
      documentsByStatus: documentsByStatus.map(s => ({ status: s.status, count: s._count._all })),
      documentsByClassification: documentsByClassification.map(c => ({ classification: c.classification, count: c._count._all })),
      documentsByDivision: documentsByDivision.map(d => ({
        division: divisionMap[d.divisionId] || { name: 'Unknown' },
        count: d._count._all
      })),
      documentsByCategory: documentsByCategory.map(c => ({
        category: categoryMap[c.categoryId] || { name: 'Unknown' },
        count: c._count._all
      })),
      recentDocuments
    });
  } catch (error) {
    console.error('Stats error:', error);
    res.status(500).json({ error: 'Gagal mengambil statistik' });
  }
};
