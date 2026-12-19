import dotenv from 'dotenv';
import express, { type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  fetchPrivateSheetPayload,
  fetchPublicSheetPayload,
  getConfiguredSheetId,
  runResearchEmail,
} from './api/_lib/helpers.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '100kb' }));

  app.get('/api/config/providers', (_req: Request, res: Response) => {
    res.json({
      geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
      openrouterConfigured: Boolean(process.env.OPENROUTER_API_KEY),
      sheetConfigured: Boolean(getConfiguredSheetId()),
    });
  });

  app.get('/api/outbound/sheet/public', async (req: Request, res: Response) => {
    try {
      const { status, payload } = await fetchPublicSheetPayload(req.query.sheetId, req.query.gid);
      res.status(status).json(payload);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Error al leer la hoja de Google Sheets.';
      res.status(500).json({ error: msg });
    }
  });

  app.get('/api/outbound/sheet/rows', async (req: Request, res: Response) => {
    try {
      const { status, payload } = await fetchPrivateSheetPayload(
        req.headers.authorization,
        req.query.tab
      );
      res.status(status).json(payload);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Error al conectar con Google Sheets.';
      res.status(500).json({ error: msg });
    }
  });

  app.post('/api/outbound/research-email', async (req: Request, res: Response) => {
    try {
      const { status, payload } = await runResearchEmail(req.body);
      res.status(status).json(payload);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Error al generar el email.';
      res.status(500).json({ error: msg });
    }
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req: Request, res: Response) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Career OS server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
