import type { Request, Response } from 'express';
import { fetchPublicSheetPayload } from '../../_lib/helpers.js';

export default async function handler(req: Request, res: Response) {
  try {
    const { status, payload } = await fetchPublicSheetPayload(req.query.sheetId, req.query.gid);
    res.status(status).json(payload);
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Error al leer la hoja de Google Sheets.';
    res.status(500).json({ error: msg });
  }
}
