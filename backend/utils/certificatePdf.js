const PDFDocument = require('pdfkit');

/**
 * Generates and streams an A4 landscape PDF certificate to the Express HTTP response.
 */
function streamCertificatePdf(cert, res) {
  const doc = new PDFDocument({
    layout: 'landscape',
    size: 'A4',
    margin: 48,
  });

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="Upward-Certificate-${cert.certificateId}.pdf"`
  );

  doc.on('error', (err) => {
    console.error('PDF generation stream error:', err.message);
    if (!res.headersSent) {
      res.status(500).json({ message: 'Failed to generate certificate PDF.' });
    }
  });

  doc.pipe(res);

  const pageWidth = doc.page.width;
  const pageHeight = doc.page.height;

  // Warm ivory background
  doc.rect(0, 0, pageWidth, pageHeight).fill('#FAF9F6');

  // Architectural outer border & inner hairline
  doc
    .rect(24, 24, pageWidth - 48, pageHeight - 48)
    .lineWidth(2)
    .stroke('#0F4C5C');
  doc
    .rect(32, 32, pageWidth - 64, pageHeight - 64)
    .lineWidth(0.75)
    .stroke('#CBD5E1');

  // Brand mark & header
  doc
    .roundedRect(pageWidth / 2 - 20, 56, 40, 40, 9)
    .fill('#14171C');
  doc
    .strokeColor('#FFFFFF')
    .lineWidth(2.4)
    .moveTo(pageWidth / 2 - 8, 84)
    .lineTo(pageWidth / 2 - 8, 68)
    .lineTo(pageWidth / 2, 62)
    .lineTo(pageWidth / 2 + 8, 68)
    .lineTo(pageWidth / 2 + 8, 84)
    .stroke();

  doc
    .fillColor('#0F4C5C')
    .font('Helvetica-Bold')
    .fontSize(13)
    .text('UPWARD', 0, 108, { align: 'center', characterSpacing: 3 });

  doc
    .fillColor('#64748B')
    .font('Helvetica')
    .fontSize(9.5)
    .text('LEARNING MANAGEMENT SYSTEM', 0, 126, { align: 'center', characterSpacing: 1.5 });

  // Certificate heading
  doc
    .fillColor('#0F172A')
    .font('Helvetica-Bold')
    .fontSize(30)
    .text('Certificate of Completion', 0, 165, { align: 'center' });

  doc
    .fillColor('#475569')
    .font('Helvetica')
    .fontSize(13)
    .text('This confirms that', 0, 215, { align: 'center' });

  // Learner name
  doc
    .fillColor('#0F4C5C')
    .font('Helvetica-Bold')
    .fontSize(28)
    .text(cert.studentName, 60, 245, { align: 'center', width: pageWidth - 120 });

  doc
    .moveTo(pageWidth / 2 - 170, 286)
    .lineTo(pageWidth / 2 + 170, 286)
    .lineWidth(1)
    .stroke('#CBD5E1');

  doc
    .fillColor('#475569')
    .font('Helvetica')
    .fontSize(13)
    .text('has successfully fulfilled all curriculum requirements for', 0, 304, {
      align: 'center',
    });

  // Course title
  doc
    .fillColor('#0F172A')
    .font('Helvetica-Bold')
    .fontSize(21)
    .text(cert.courseTitle, 70, 334, { align: 'center', width: pageWidth - 140 });

  const formattedDate = new Date(cert.issuedAt).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const footerY = 435;
  doc
    .fillColor('#64748B')
    .font('Helvetica-Bold')
    .fontSize(9)
    .text('INSTRUCTOR', 80, footerY, { width: 200, align: 'left' });
  doc
    .fillColor('#0F172A')
    .font('Helvetica-Bold')
    .fontSize(12)
    .text(cert.instructorName, 80, footerY + 15, { width: 200, align: 'left' });

  doc
    .fillColor('#64748B')
    .font('Helvetica-Bold')
    .fontSize(9)
    .text('COMPLETION DATE', pageWidth / 2 - 100, footerY, { width: 200, align: 'center' });
  doc
    .fillColor('#0F172A')
    .font('Helvetica-Bold')
    .fontSize(12)
    .text(formattedDate, pageWidth / 2 - 100, footerY + 15, { width: 200, align: 'center' });

  doc
    .fillColor('#64748B')
    .font('Helvetica-Bold')
    .fontSize(9)
    .text('CERTIFICATE ID', pageWidth - 280, footerY, { width: 200, align: 'right' });
  doc
    .fillColor('#0F4C5C')
    .font('Courier-Bold')
    .fontSize(11)
    .text(cert.certificateId, pageWidth - 280, footerY + 16, { width: 200, align: 'right' });

  const clientUrl = (process.env.CLIENT_URL || 'http://localhost:5173').split(',')[0].trim();
  doc
    .fillColor('#64748B')
    .font('Helvetica')
    .fontSize(9)
    .text(
      `Verify authenticity at ${clientUrl}/verify/${cert.certificateId}  •  Issued by Upward Learning Management System`,
      0,
      512,
      { align: 'center' }
    );

  doc.end();
}

module.exports = { streamCertificatePdf };
