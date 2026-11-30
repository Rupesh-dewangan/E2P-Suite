import express from 'express';
import path from 'path';
import fs from 'fs';

async function startServer() {
  const app = express();
  // Dev server binds to port 3000
  const PORT = 3000;

  // Liveness / readiness health check endpoints
  app.get(['/api/health', '/healthz', '/_health'], (_req, res) => {
    res.status(200).json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  // Dedicated PDF manual download routes
  app.get(['/api/download-manual-pdf', '/Collateral_Valuation_Workflow_Manual.pdf'], (_req, res) => {
    const pdfPath = path.join(process.cwd(), 'Collateral_Valuation_Workflow_Manual.pdf');
    const publicPdfPath = path.join(process.cwd(), 'public', 'Collateral_Valuation_Workflow_Manual.pdf');
    const fileToServe = fs.existsSync(pdfPath) ? pdfPath : publicPdfPath;

    if (fs.existsSync(fileToServe)) {
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', 'attachment; filename="Collateral_Valuation_Workflow_Manual.pdf"');
      return fs.createReadStream(fileToServe).pipe(res);
    }
    res.status(404).json({ error: 'PDF manual not found' });
  });

  const distPath = path.join(process.cwd(), 'dist');

  // In production mode, serve static assets from dist
  if (process.env.NODE_ENV === 'production') {
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });

  // Graceful shutdown on Cloud Run container termination
  process.on('SIGTERM', () => {
    server.close(() => {
      process.exit(0);
    });
  });
}

startServer();
