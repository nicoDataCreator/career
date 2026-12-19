import type { Request, Response } from 'express';
import { runResearchEmail } from '../_lib/helpers.js';

export default async function handler(req: Request, res: Response) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Método no permitido. Usa POST.' });
    return;
  }

  try {
    const { status, payload } = await runResearchEmail(req.body);
    res.status(status).json(payload);
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Error al generar el email.';
    res.status(500).json({ error: msg });
  }
}
