import fs from 'fs';
import path from 'path';
import { createCollateralWorkflowManualPdf } from '../src/utils/generatePdfManual';

// Ensure public directory exists
const publicDir = path.join(process.cwd(), 'public');
if (!fs.existsSync(publicDir)) {
  fs.mkdirSync(publicDir, { recursive: true });
}

const doc = createCollateralWorkflowManualPdf();
const pdfBuffer = Buffer.from(doc.output('arraybuffer'));

// Write to public/Collateral_Valuation_Workflow_Manual.pdf
const targetFile = path.join(publicDir, 'Collateral_Valuation_Workflow_Manual.pdf');
fs.writeFileSync(targetFile, pdfBuffer);
console.log(`Successfully generated PDF manual at: ${targetFile}`);

// Also write to root for convenient access
const rootFile = path.join(process.cwd(), 'Collateral_Valuation_Workflow_Manual.pdf');
fs.writeFileSync(rootFile, pdfBuffer);
console.log(`Successfully generated PDF manual at: ${rootFile}`);
