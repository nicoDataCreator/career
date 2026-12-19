import { GoogleGenAI } from '@google/genai';

export const OPENROUTER_FREE_MODELS = [
  'meta-llama/llama-3.3-70b-instruct:free',
  'google/gemma-3-27b-it:free',
  'mistralai/mistral-small-3.1-24b-instruct:free',
  'openrouter/free',
];

export interface LeadInput {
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

export interface SourceCitation {
  url: string;
  title?: string;
}

export interface ResearchEmailResult {
  providerUsed: 'gemini' | 'openrouter';
  modelUsed: string;
  research: string;
  expansionPotential: string;
  subject: string;
  body: string;
  sources: SourceCitation[];
  warning?: string;
}

export function cleanText(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

export function isSafeHttpUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function validateSheetId(raw: unknown): string {
  const id = typeof raw === 'string' ? raw.trim() : '';
  return /^[a-zA-Z0-9_-]{15,100}$/.test(id) ? id : '';
}

export function getConfiguredSheetId(): string {
  return validateSheetId(process.env.OUTBOUND_SHEET_ID || process.env.CAREER_OS_SHEET || '');
}

export function getBearerTokenFromHeader(authHeader: unknown): string | null {
  if (typeof authHeader !== 'string' || !authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7).trim();
  return token.length >= 10 && token.length <= 4096 ? token : null;
}

export function parseCsvText(text: string): Array<Record<string, string>> {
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

export function buildSystemInstruction(language: string, tone: string): string {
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

export function buildUserPrompt(lead: LeadInput, instructions: string): string {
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

export async function generateWithGemini(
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

export async function generateWithOpenRouter(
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

export async function runResearchEmail(rawBody: unknown): Promise<{
  status: number;
  payload: ResearchEmailResult | { error: string };
}> {
  const body = (rawBody ?? {}) as Record<string, unknown>;
  const rawLead = (body.lead ?? {}) as Record<string, unknown>;
  const provider =
    body.provider === 'gemini' || body.provider === 'openrouter' ? body.provider : 'auto';
  const language = cleanText(body.language, 40) || 'Español';
  const tone = cleanText(body.tone, 60) || 'Directo y consultivo';
  const instructions = cleanText(body.instructions, 2000);

  const lead: LeadInput = {
    company: cleanText(rawLead.company, 160),
    contact: cleanText(rawLead.contact, 160),
    role: cleanText(rawLead.role, 120),
    username: cleanText(rawLead.username, 120),
    followers:
      typeof rawLead.followers === 'number' && Number.isFinite(rawLead.followers)
        ? rawLead.followers
        : null,
    sector: cleanText(rawLead.sector, 120),
    arr: typeof rawLead.arr === 'number' && Number.isFinite(rawLead.arr) ? rawLead.arr : null,
    country: cleanText(rawLead.country, 60),
    link: cleanText(rawLead.link, 400),
    notes: cleanText(rawLead.notes, 500),
  };

  if (!lead.company && !lead.contact && !lead.username) {
    return {
      status: 400,
      payload: { error: 'Se requiere al menos empresa, contacto o usuario del prospecto.' },
    };
  }

  const systemInstruction = buildSystemInstruction(language, tone);
  const userPrompt = buildUserPrompt(lead, instructions);

  if (provider === 'gemini') {
    const result = await generateWithGemini(systemInstruction, userPrompt);
    return { status: 200, payload: result };
  }

  if (provider === 'openrouter') {
    const result = await generateWithOpenRouter(systemInstruction, userPrompt);
    return { status: 200, payload: result };
  }

  let geminiError: string | null = null;
  if (process.env.GEMINI_API_KEY) {
    try {
      const result = await generateWithGemini(systemInstruction, userPrompt);
      return { status: 200, payload: result };
    } catch (err) {
      geminiError = err instanceof Error ? err.message : String(err);
    }
  }

  if (process.env.OPENROUTER_API_KEY) {
    const result = await generateWithOpenRouter(systemInstruction, userPrompt);
    if (geminiError) {
      result.warning = `Gemini no disponible (${geminiError.slice(0, 120)}). Se usó OpenRouter.`;
    }
    return { status: 200, payload: result };
  }

  return {
    status: 502,
    payload: {
      error: geminiError
        ? `No se pudo generar con Gemini (${geminiError}). Configura OPENROUTER_API_KEY en Settings > Secrets si quieres respaldo automático.`
        : 'No hay claves configuradas en el servidor. Añade GEMINI_API_KEY u OPENROUTER_API_KEY en Settings > Secrets.',
    },
  };
}

export async function fetchPublicSheetPayload(
  sheetIdRaw: unknown,
  gidRaw: unknown
): Promise<{ status: number; payload: { title: string; rows: Array<Record<string, string>> } | { error: string } }> {
  const sheetId = validateSheetId(sheetIdRaw) || getConfiguredSheetId();
  if (!sheetId) {
    return {
      status: 400,
      payload: {
        error:
          'Introduce un ID o URL válido de Google Sheets (o configura OUTBOUND_SHEET_ID en Settings > Secrets).',
      },
    };
  }

  const gidStr = typeof gidRaw === 'string' ? gidRaw.trim() : '0';
  const gid = /^\d{1,12}$/.test(gidStr) ? gidStr : '0';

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
    return {
      status: 403,
      payload: {
        error:
          'Tu Google Sheet es privada y requiere permisos. En Google Sheets ponla en Compartir → "Cualquier persona con el enlace" (Lector) para leerla al instante sin login, o inicia sesión con Google, o sube el CSV.',
      },
    };
  }

  return {
    status: 200,
    payload: {
      title: 'Google Sheet',
      rows: parseCsvText(bodyText),
    },
  };
}

export async function fetchPrivateSheetPayload(
  authHeader: unknown,
  requestedTabRaw: unknown
): Promise<{
  status: number;
  payload:
    | {
        title: string;
        tab: string;
        tabs: Array<{ sheetId: number; title: string }>;
        rows: Array<Record<string, string>>;
      }
    | { error: string };
}> {
  const sheetId = getConfiguredSheetId();
  if (!sheetId) {
    return {
      status: 404,
      payload: { error: 'OUTBOUND_SHEET_ID no está configurada en Settings > Secrets.' },
    };
  }

  const token = getBearerTokenFromHeader(authHeader);
  if (!token) {
    return {
      status: 401,
      payload: { error: 'Falta autorización de Google. Inicia sesión para leer la hoja.' },
    };
  }

  const requestedTab = cleanText(requestedTabRaw, 120);
  const metaUrl = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
    sheetId
  )}?fields=properties.title,sheets.properties(sheetId,title)`;

  const metaRes = await fetch(metaUrl, {
    headers: { Authorization: `Bearer ${token}` },
  });

  if (!metaRes.ok) {
    const status = metaRes.status;
    if (status === 401) {
      return { status: 401, payload: { error: 'Tu sesión de Google caducó. Vuelve a conectar tu cuenta.' } };
    }
    if (status === 403) {
      return { status: 403, payload: { error: 'No tienes permiso de lectura sobre la hoja configurada.' } };
    }
    if (status === 404) {
      return { status: 404, payload: { error: 'No se encontró la hoja configurada en el servidor.' } };
    }
    return {
      status,
      payload: { error: `Error al leer metadatos de Google Sheets (HTTP ${status}).` },
    };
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
    return { status: 422, payload: { error: 'La hoja no contiene pestañas legibles.' } };
  }

  const targetTab =
    requestedTab && tabs.some((t) => t.title === requestedTab) ? requestedTab : tabs[0].title;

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
      return { status: 401, payload: { error: 'Tu sesión de Google caducó. Vuelve a conectar tu cuenta.' } };
    }
    return {
      status,
      payload: { error: `Error al leer filas de Google Sheets (HTTP ${status}).` },
    };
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

  return {
    status: 200,
    payload: {
      title: metaJson.properties?.title || 'Hoja de outbound',
      tab: targetTab,
      tabs,
      rows,
    },
  };
}
