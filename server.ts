import dotenv from 'dotenv';
import express, { type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

// Free-tier OpenRouter models tried in order when using OpenRouter
const OPENROUTER_FREE_MODELS = [
  'meta-llama/llama-3.3-70b-instruct:free',
  'google/gemma-3-27b-it:free',
  'mistralai/mistral-small-3.1-24b-instruct:free',
  'openrouter/free',
];

interface LeadInput {
  company?: string;
  contact?: string;
  role?: string;
  username?: string;
  followers?: number | null;
  sector?: string;
  arr?: number | null;
  country?: string;
  link?: string;
  notes?: string;
}

interface SourceCitation {
  url: string;
  title?: string;
}

interface ResearchEmailResult {
  providerUsed: 'gemini' | 'openrouter';
  modelUsed: string;
  research: string;
  expansionPotential: string;
  subject: string;
  body: string;
  sources: SourceCitation[];
  warning?: string;
}

function cleanText(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function isSafeHttpUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function buildSystemInstruction(language: string, tone: string): string {
  return [
    'Eres un estratega senior de outbound B2B especializado en logística e-commerce, fulfillment y expansión internacional (ES/EU/IT/LATAM).',
    'Tu tarea es investigar el contexto comercial de una marca/empresa y redactar un email en frío altamente personalizado, breve (máx. 130 palabras en el cuerpo), humano y sin clichés ni spam.',
    `Idioma del email y del análisis: ${language}.`,
    `Tono del email: ${tone}.`,
    'Analiza explícitamente: (1) qué hace la empresa y señales de tracción, (2) qué indican sus seguidores en redes sociales y sector sobre volumen operativo y necesidad de fulfillment/3PL, (3) oportunidades concretas de expansión geográfica o multicanal.',
    'Nunca inventes métricas falsas ni afirmes hechos que no estén en los datos o resultados de búsqueda.',
    'Devuelve EXACTAMENTE este formato con delimitadores (sin markdown fences):',
    '===RESEARCH===',
    '<2-4 frases concretas sobre contexto de la empresa, posicionamiento y señales encontradas>',
    '===EXPANSION===',
    '<2-3 frases evaluando potencial de expansión según followers, sector y ARR>',
    '===SUBJECT===',
    '<1 asunto corto y natural, máx. 60 caracteres>',
    '===BODY===',
    '<cuerpo del email en frío listo para enviar, con CTA ligero de 1 pregunta>',
  ].join('\n');
}

function buildUserPrompt(lead: LeadInput, instructions: string): string {
  const safeLink = lead.link && isSafeHttpUrl(lead.link) ? lead.link : 'No disponible';
  const lines = [
    'Datos del prospecto:',
    `- Empresa / Marca: ${lead.company || 'No especificada'}`,
    `- Contacto: ${lead.contact || 'No especificado'}`,
    `- Rol: ${lead.role || 'Founder / Responsable'}`,
    `- Usuario / Redes: ${lead.username || 'No disponible'}`,
    `- Seguidores en redes: ${typeof lead.followers === 'number' ? lead.followers.toLocaleString('es-ES') : 'No especificado'}`,
    `- Sector: ${lead.sector || 'No especificado'}`,
    `- ARR estimado (EUR): ${typeof lead.arr === 'number' ? `€${Math.round(lead.arr).toLocaleString('es-ES')}` : 'No especificado'}`,
    `- País / Mercado: ${lead.country || 'No especificado'}`,
    `- Link / Perfil: ${safeLink}`,
    lead.notes ? `- Notas: ${lead.notes}` : '',
    '',
    'Instrucciones adicionales del usuario:',
    instructions || 'Enfócate en aportar valor logístico/fulfillment con un ángulo consultivo y directo.',
    '',
    'Investiga el contexto de la marca (si tienes búsqueda web úsala) y redacta los 4 bloques exactamente como se indicaron.',
  ];
  return lines.filter(Boolean).join('\n');
}

function parseDelimitedOutput(rawText: string): {
  research: string;
  expansionPotential: string;
  subject: string;
  body: string;
} {
  const text = rawText.trim();
  const extract = (startMarker: string, endMarker?: string): string => {
    const startIdx = text.indexOf(startMarker);
    if (startIdx === -1) return '';
    const after = startIdx + startMarker.length;
    if (!endMarker) return text.slice(after).trim();
    const endIdx = text.indexOf(endMarker, after);
    return (endIdx === -1 ? text.slice(after) : text.slice(after, endIdx)).trim();
  };

  const research = extract('===RESEARCH===', '===EXPANSION===');
  const expansionPotential = extract('===EXPANSION===', '===SUBJECT===');
  const subject = extract('===SUBJECT===', '===BODY===').replace(/^["«]|["»]$/g, '').trim();
  const body = extract('===BODY===');

  if (!body && !subject) {
    return {
      research: research || 'No se recibieron bloques estructurados separados; se muestra el borrador completo.',
      expansionPotential,
      subject: '',
      body: text,
    };
  }

  return { research, expansionPotential, subject, body };
}

async function generateWithGemini(
  systemInstruction: string,
  userPrompt: string
): Promise<ResearchEmailResult> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY no está configurada en el servidor (Settings > Secrets).');
  }

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });

  const interaction = await ai.interactions.create({
    model: 'gemini-helium',
    input: userPrompt,
    system_instruction: systemInstruction,
    tools: [{ type: 'google_search' }],
    store: false,
  });

  const outputText = interaction.output_text?.trim();
  if (!outputText) {
    throw new Error('Gemini no devolvió texto para este prospecto.');
  }

  // Extract grounded web citations safely
  const seen = new Set<string>();
  const sources: SourceCitation[] = [];
  for (const step of interaction.steps ?? []) {
    if (step.type === 'model_output') {
      for (const block of step.content ?? []) {
        if (block.type === 'text') {
          for (const ann of block.annotations ?? []) {
            if (ann.type === 'url_citation' && ann.url && isSafeHttpUrl(ann.url) && !seen.has(ann.url)) {
              seen.add(ann.url);
              sources.push({ url: ann.url, title: ann.title });
            }
          }
        }
      }
    }
  }

  const parsed = parseDelimitedOutput(outputText);
  return {
    providerUsed: 'gemini',
    modelUsed: 'gemini-helium',
    ...parsed,
    sources,
  };
}

async function generateWithOpenRouter(
  systemInstruction: string,
  userPrompt: string
): Promise<ResearchEmailResult> {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) {
    throw new Error('OPENROUTER_API_KEY no está configurada en Settings > Secrets.');
  }

  const referer = process.env.APP_URL || 'http://localhost:3000';
  let lastError = 'Error desconocido en OpenRouter.';

  for (const model of OPENROUTER_FREE_MODELS) {
    try {
      const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
          'HTTP-Referer': referer,
          'X-Title': 'Career OS Outbound',
        },
        body: JSON.stringify({
          model,
          messages: [
            { role: 'system', content: systemInstruction },
            { role: 'user', content: userPrompt },
          ],
          temperature: 0.6,
        }),
      });

      if (!response.ok) {
        const errBody = await response.text().catch(() => '');
        lastError = `OpenRouter (${model}) HTTP ${response.status}: ${errBody.slice(0, 200)}`;
        continue;
      }

      const data = (await response.json()) as {
        model?: string;
        choices?: Array<{ message?: { content?: string } }>;
      };
      const text = data.choices?.[0]?.message?.content?.trim();
      if (!text) {
        lastError = `OpenRouter (${model}) devolvió una respuesta vacía.`;
        continue;
      }

      const parsed = parseDelimitedOutput(text);
      return {
        providerUsed: 'openrouter',
        modelUsed: data.model || model,
        ...parsed,
        sources: [],
      };
    } catch (err) {
      lastError = err instanceof Error ? err.message : String(err);
    }
  }

  throw new Error(lastError);
}

function validateSheetId(raw: unknown): string {
  const id = typeof raw === 'string' ? raw.trim() : '';
  return /^[a-zA-Z0-9_-]{15,100}$/.test(id) ? id : '';
}

function getConfiguredSheetId(): string {
  return validateSheetId(process.env.OUTBOUND_SHEET_ID || process.env.CAREER_OS_SHEET || '');
}

function getBearerToken(req: Request): string | null {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7).trim();
  return token.length >= 10 && token.length <= 4096 ? token : null;
}

function parseCsvText(text: string): Array<Record<string, string>> {
  const cleaned = text.replace(/^\uFEFF/, '');
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < cleaned.length; i++) {
    const ch = cleaned[i];
    const next = cleaned[i + 1];
    if (inQuotes) {
      if (ch === '"' && next === '"') {
        field += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field);
      field = '';
    } else if (ch === '\n') {
      row.push(field);
      if (row.some((c) => c.trim().length > 0)) rows.push(row);
      row = [];
      field = '';
    } else if (ch !== '\r') {
      field += ch;
    }
  }
  row.push(field);
  if (row.some((c) => c.trim().length > 0)) rows.push(row);
  if (rows.length < 2) return [];

  const headers = rows[0].map((h) => h.trim());
  return rows.slice(1).map((cols) => {
    const rec: Record<string, string> = {};
    headers.forEach((h, idx) => {
      if (h) rec[h] = (cols[idx] ?? '').trim();
    });
    return rec;
  });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '100kb' }));

  app.get('/api/outbound/sheet/public', async (req: Request, res: Response) => {
    const requestedId = validateSheetId(req.query.sheetId);
    const sheetId = requestedId || getConfiguredSheetId();
    if (!sheetId) {
      res.status(400).json({
        error: 'Introduce un ID o URL válido de Google Sheets (o configura OUTBOUND_SHEET_ID en Settings > Secrets).',
      });
      return;
    }

    const gidRaw = typeof req.query.gid === 'string' ? req.query.gid.trim() : '0';
    const gid = /^\d{1,12}$/.test(gidRaw) ? gidRaw : '0';

    try {
      const url = `https://docs.google.com/spreadsheets/d/${encodeURIComponent(
        sheetId
      )}/gviz/tq?tqx=out:csv&gid=${gid}`;

      const response = await fetch(url, {
        headers: { 'User-Agent': 'Mozilla/5.0' },
        redirect: 'follow',
      });

      const bodyText = await response.text();
      const lowerHead = bodyText.slice(0, 400).toLowerCase();

      if (!response.ok || lowerHead.includes('<!doctype html') || lowerHead.includes('<html')) {
        res.status(403).json({
          error:
            'Tu Google Sheet es privada y requiere permisos. En Google Sheets ponla en Compartir → "Cualquier persona con el enlace" (Lector) para leerla al instante sin login, o inicia sesión con Google, o sube el CSV.',
        });
        return;
      }

      const rows = parseCsvText(bodyText);
      res.json({
        title: 'Google Sheet',
        rows,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Error al leer la hoja de Google Sheets.';
      res.status(500).json({ error: msg });
    }
  });

  app.get('/api/config/providers', (_req: Request, res: Response) => {
    res.json({
      geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
      openrouterConfigured: Boolean(process.env.OPENROUTER_API_KEY),
      sheetConfigured: Boolean(getConfiguredSheetId()),
    });
  });

  app.get('/api/outbound/sheet/rows', async (req: Request, res: Response) => {
    const sheetId = getConfiguredSheetId();
    if (!sheetId) {
      res.status(404).json({
        error: 'OUTBOUND_SHEET_ID no está configurada en Settings > Secrets.',
      });
      return;
    }

    const token = getBearerToken(req);
    if (!token) {
      res.status(401).json({
        error: 'Falta autorización de Google. Inicia sesión para leer la hoja.',
      });
      return;
    }

    const requestedTab = cleanText(req.query.tab, 120);

    try {
      const metaUrl = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
        sheetId
      )}?fields=properties.title,sheets.properties(sheetId,title)`;

      const metaRes = await fetch(metaUrl, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!metaRes.ok) {
        const status = metaRes.status;
        if (status === 401) {
          res.status(401).json({ error: 'Tu sesión de Google caducó. Vuelve a conectar tu cuenta.' });
          return;
        }
        if (status === 403) {
          res.status(403).json({
            error: 'No tienes permiso de lectura sobre la hoja configurada.',
          });
          return;
        }
        if (status === 404) {
          res.status(404).json({
            error: 'No se encontró la hoja configurada en el servidor.',
          });
          return;
        }
        res.status(status).json({ error: `Error al leer metadatos de Google Sheets (HTTP ${status}).` });
        return;
      }

      const metaJson = (await metaRes.json()) as {
        properties?: { title?: string };
        sheets?: Array<{ properties?: { sheetId?: number; title?: string } }>;
      };

      const tabs = (metaJson.sheets ?? [])
        .map((s) => ({
          sheetId: s.properties?.sheetId ?? 0,
          title: s.properties?.title ?? '',
        }))
        .filter((t) => Boolean(t.title));

      if (tabs.length === 0) {
        res.status(422).json({ error: 'La hoja no contiene pestañas legibles.' });
        return;
      }

      const targetTab =
        requestedTab && tabs.some((t) => t.title === requestedTab)
          ? requestedTab
          : tabs[0].title;

      const safeRange = `'${targetTab.replace(/'/g, "''")}'`;
      const valuesUrl = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
        sheetId
      )}/values/${encodeURIComponent(safeRange)}`;

      const valRes = await fetch(valuesUrl, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!valRes.ok) {
        const status = valRes.status;
        if (status === 401) {
          res.status(401).json({ error: 'Tu sesión de Google caducó. Vuelve a conectar tu cuenta.' });
          return;
        }
        res.status(status).json({ error: `Error al leer filas de Google Sheets (HTTP ${status}).` });
        return;
      }

      const valJson = (await valRes.json()) as { values?: string[][] };
      const vals = valJson.values ?? [];
      const rows: Array<Record<string, string>> = [];

      if (vals.length >= 2) {
        const headers = vals[0].map((h) => String(h ?? '').trim());
        for (let i = 1; i < vals.length; i++) {
          const row = vals[i] ?? [];
          if (!row.some((cell) => String(cell ?? '').trim().length > 0)) continue;
          const rec: Record<string, string> = {};
          headers.forEach((h, idx) => {
            if (h) rec[h] = String(row[idx] ?? '').trim();
          });
          rows.push(rec);
        }
      }

      res.json({
        title: metaJson.properties?.title || 'Hoja de outbound',
        tab: targetTab,
        tabs,
        rows,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Error al conectar con Google Sheets.';
      res.status(500).json({ error: msg });
    }
  });

  app.post('/api/outbound/research-email', async (req: Request, res: Response) => {
    try {
      const body = req.body ?? {};
      const rawLead = (body.lead ?? {}) as Record<string, unknown>;
      const provider = body.provider === 'gemini' || body.provider === 'openrouter' ? body.provider : 'auto';
      const language = cleanText(body.language, 40) || 'Español';
      const tone = cleanText(body.tone, 60) || 'Directo y consultivo';
      const instructions = cleanText(body.instructions, 2000);

      const lead: LeadInput = {
        company: cleanText(rawLead.company, 160),
        contact: cleanText(rawLead.contact, 160),
        role: cleanText(rawLead.role, 120),
        username: cleanText(rawLead.username, 120),
        followers: typeof rawLead.followers === 'number' && Number.isFinite(rawLead.followers) ? rawLead.followers : null,
        sector: cleanText(rawLead.sector, 120),
        arr: typeof rawLead.arr === 'number' && Number.isFinite(rawLead.arr) ? rawLead.arr : null,
        country: cleanText(rawLead.country, 60),
        link: cleanText(rawLead.link, 400),
        notes: cleanText(rawLead.notes, 500),
      };

      if (!lead.company && !lead.contact && !lead.username) {
        res.status(400).json({ error: 'Se requiere al menos empresa, contacto o usuario del prospecto.' });
        return;
      }

      const systemInstruction = buildSystemInstruction(language, tone);
      const userPrompt = buildUserPrompt(lead, instructions);

      if (provider === 'gemini') {
        const result = await generateWithGemini(systemInstruction, userPrompt);
        res.json(result);
        return;
      }

      if (provider === 'openrouter') {
        const result = await generateWithOpenRouter(systemInstruction, userPrompt);
        res.json(result);
        return;
      }

      // Auto mode: try Gemini (free tier + search grounding) first, then OpenRouter free models
      let geminiError: string | null = null;
      if (process.env.GEMINI_API_KEY) {
        try {
          const result = await generateWithGemini(systemInstruction, userPrompt);
          res.json(result);
          return;
        } catch (err) {
          geminiError = err instanceof Error ? err.message : String(err);
        }
      }

      if (process.env.OPENROUTER_API_KEY) {
        const result = await generateWithOpenRouter(systemInstruction, userPrompt);
        if (geminiError) {
          result.warning = `Gemini no disponible (${geminiError.slice(0, 120)}). Se usó OpenRouter.`;
        }
        res.json(result);
        return;
      }

      res.status(502).json({
        error: geminiError
          ? `No se pudo generar con Gemini (${geminiError}). Configura OPENROUTER_API_KEY en Settings > Secrets si quieres respaldo automático.`
          : 'No hay claves configuradas en el servidor. Añade GEMINI_API_KEY u OPENROUTER_API_KEY en Settings > Secrets.',
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Error al generar el email.';
      res.status(500).json({ error: message });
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
