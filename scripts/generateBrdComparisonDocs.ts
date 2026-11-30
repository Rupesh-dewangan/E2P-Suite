import fs from 'fs';
import path from 'path';
import {
  createBrdComparisonPdf,
  createBrdComparisonWordHtml,
} from '../src/utils/generateBrdComparisonReport';

const publicDir = path.join(process.cwd(), 'public');
if (!fs.existsSync(publicDir)) {
  fs.mkdirSync(publicDir, { recursive: true });
}

// 1. Generate PDF
const pdfDoc = createBrdComparisonPdf();
const pdfBuffer = Buffer.from(pdfDoc.output('arraybuffer'));
const publicPdfPath = path.join(publicDir, 'Agreement_Management_BRD_Comparison.pdf');
const rootPdfPath = path.join(process.cwd(), 'Agreement_Management_BRD_Comparison.pdf');
fs.writeFileSync(publicPdfPath, pdfBuffer);
fs.writeFileSync(rootPdfPath, pdfBuffer);
console.log(
  `Generated PDF (${pdfDoc.getNumberOfPages()} pages, ${pdfBuffer.length} bytes): ${publicPdfPath}`
);

// 2. Generate Word (.doc)
const wordHtml = createBrdComparisonWordHtml();
const publicDocPath = path.join(publicDir, 'Agreement_Management_BRD_Comparison.doc');
const rootDocPath = path.join(process.cwd(), 'Agreement_Management_BRD_Comparison.doc');
fs.writeFileSync(publicDocPath, wordHtml, 'utf8');
fs.writeFileSync(rootDocPath, wordHtml, 'utf8');
console.log(`Generated Word DOC (${Buffer.byteLength(wordHtml, 'utf8')} bytes): ${publicDocPath}`);
