import PDFDocument from 'pdfkit';
import getStream from 'get-stream';
// Note: get-stream is not listed in package.json intentionally; Vercel Node environment may already support streaming.
// If you prefer, you can collect chunks manually. For simplicity, this example uses a manual buffer.

export default async function handler(req, res) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'no-referrer');
  try {
    if (req.method !== 'POST') return res.status(405).json({ success: false, error: 'Method not allowed' });
    const { resume = '', coverLetter = '', filename = 'smartresume.pdf' } = req.body || {};
    if (!resume && !coverLetter) return res.status(400).json({ success: false, error: 'No content to generate PDF.' });
    const doc = new PDFDocument({ autoFirstPage: false });
    const chunks = [];
    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => {
      const result = Buffer.concat(chunks);
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.status(200).send(result);
    });
    doc.addPage({ size: 'A4', margins: { top: 50, bottom: 50, left: 50, right: 50 } });
    doc.fontSize(18).text('Resume', { underline: true });
    doc.moveDown(0.5);
    doc.fontSize(10).text(resume, { align: 'left' });
    doc.addPage({ size: 'A4', margins: { top: 50, bottom: 50, left: 50, right: 50 } });
    doc.fontSize(18).text('Cover Letter', { underline: true });
    doc.moveDown(0.5);
    doc.fontSize(10).text(coverLetter, { align: 'left' });
    doc.end();
  } catch (err) {
    console.error('PDF generation error', err);
    if (!res.headersSent) res.status(500).json({ success: false, error: 'PDF generation failed', detail: err?.message || err });
  }
}
