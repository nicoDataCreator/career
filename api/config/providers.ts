import type { Request, Response } from 'express';
import { getConfiguredSheetId } from '../_lib/helpers.js';

export default function handler(_req: Request, res: Response) {
  res.status(200).json({
    geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
    openrouterConfigured: Boolean(process.env.OPENROUTER_API_KEY),
    sheetConfigured: Boolean(getConfiguredSheetId()),
  });
}
