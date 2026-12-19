import type { Request, Response } from 'express';
import { fetchPrivateSheetPayload } from '../../_lib/helpers.js';

export default async function handler(req: Request, res: Response) {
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
}
