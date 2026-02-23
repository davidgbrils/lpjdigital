/**
 * OCR Controller — Extract text from PDF using pdf-parse + regex parsing
 */
const pdfParse = require('pdf-parse');
const fs = require('fs');

/** POST /api/v1/ocr/extract */
const extract = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'File wajib diunggah' });
    }

    if (req.file.mimetype !== 'application/pdf') {
      return res.status(400).json({ success: false, message: 'Hanya file PDF yang didukung untuk OCR' });
    }

    const dataBuffer = fs.readFileSync(req.file.path);
    const pdfData = await pdfParse(dataBuffer);
    const text = pdfData.text || '';

    // Regex parsing for common document fields
    const result = {
      rawText: text.substring(0, 500), // First 500 chars for preview
      halaman: pdfData.numpages,
      detected: {},
      confidenceScore: 0,
    };

    let score = 0;
    let checks = 0;

    // Detect nomor dokumen (patterns like: No. xxx, Nomor: xxx, NO : xxx)
    const nomorMatch = text.match(/(?:No(?:mor)?\.?\s*:?\s*)([A-Z0-9\-\.\/]+(?:\/[A-Z0-9\-\.]+)*)/i);
    if (nomorMatch) {
      result.detected.nomorDokumen = nomorMatch[1].trim();
      score++;
    }
    checks++;

    // Detect tanggal (Indonesian date formats)
    const tanggalMatch = text.match(/(\d{1,2})\s*(Januari|Februari|Maret|April|Mei|Juni|Juli|Agustus|September|Oktober|November|Desember)\s*(\d{4})/i);
    if (tanggalMatch) {
      const bulanMap = { januari: '01', februari: '02', maret: '03', april: '04', mei: '05', juni: '06', juli: '07', agustus: '08', september: '09', oktober: '10', november: '11', desember: '12' };
      const bulan = bulanMap[tanggalMatch[2].toLowerCase()];
      const day = tanggalMatch[1].padStart(2, '0');
      result.detected.tanggalDokumen = `${tanggalMatch[3]}-${bulan}-${day}`;
      score++;
    }
    checks++;

    // Detect judul/perihal
    const perihalMatch = text.match(/(?:Perihal|Hal|Tentang|Subject)\s*:?\s*(.+?)(?:\n|$)/i);
    if (perihalMatch) {
      result.detected.judulDokumen = perihalMatch[1].trim().substring(0, 600);
      score++;
    }
    checks++;

    // Detect penulis/vendor
    const penulisMatch = text.match(/(?:Dari|From|Pengirim|Dibuat oleh)\s*:?\s*(.+?)(?:\n|$)/i);
    if (penulisMatch) {
      result.detected.penulisVendor = penulisMatch[1].trim().substring(0, 250);
      score++;
    }
    checks++;

    // Detect jenis dokumen hints
    const lowerText = text.toLowerCase();
    if (lowerText.includes('surat keputusan') || lowerText.includes('keputusan')) {
      result.detected.jenisDokumenHint = 'SK';
      score++;
    } else if (lowerText.includes('kontrak') || lowerText.includes('perjanjian')) {
      result.detected.jenisDokumenHint = 'KONTRAK';
      score++;
    } else if (lowerText.includes('berita acara')) {
      result.detected.jenisDokumenHint = 'BA';
      score++;
    } else if (lowerText.includes('sertifikat') || lowerText.includes('sertifikasi')) {
      result.detected.jenisDokumenHint = 'SERT';
      score++;
    } else if (lowerText.includes('invoice') || lowerText.includes('faktur')) {
      result.detected.jenisDokumenHint = 'INV';
      score++;
    } else if (lowerText.includes('laporan pertanggungjawaban') || lowerText.includes('lpj')) {
      result.detected.jenisDokumenHint = 'LPJ';
      score++;
    }
    checks++;

    result.confidenceScore = checks > 0 ? Math.round((score / checks) * 100) / 100 : 0;

    res.json({ success: true, message: 'Ekstraksi OCR berhasil', data: result });
  } catch (err) { next(err); }
};

module.exports = { extract };
