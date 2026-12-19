export interface SheetTabMeta {
  sheetId: number;
  title: string;
}

export interface SpreadsheetMeta {
  spreadsheetId: string;
  title: string;
  tabs: SheetTabMeta[];
}

export class SheetsApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export function extractSpreadsheetId(input: string): string | null {
  const raw = input.trim();
  if (!raw) return null;
  const urlMatch = raw.match(/\/spreadsheets\/d\/([a-zA-Z0-9_-]{15,100})/);
  if (urlMatch) return urlMatch[1];
  if (/^[a-zA-Z0-9_-]{15,100}$/.test(raw)) return raw;
  return null;
}

export function extractGid(input: string): string {
  const match = input.match(/[?&#]gid=(\d{1,12})/);
  return match ? match[1] : '0';
}

function buildError(status: number, detail: string): SheetsApiError {
  if (status === 401) {
    return new SheetsApiError(
      401,
      'Tu sesión de Google caducó. Vuelve a conectar tu cuenta para leer la hoja.'
    );
  }
  if (status === 403) {
    return new SheetsApiError(
      403,
      'No tienes permiso de lectura sobre esa hoja (o la API de Google Sheets no está habilitada para tu cuenta).'
    );
  }
  if (status === 404) {
    return new SheetsApiError(
      404,
      'No se encontró la hoja de cálculo. Revisa que el ID o URL sea correcto.'
    );
  }
  return new SheetsApiError(status, detail || `Error al leer Google Sheets (HTTP ${status}).`);
}

export async function fetchSpreadsheetMeta(
  spreadsheetId: string,
  accessToken: string
): Promise<SpreadsheetMeta> {
  const url = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
    spreadsheetId
  )}?fields=properties.title,sheets.properties(sheetId,title)`;

  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (!res.ok) {
    const errJson = (await res.json().catch(() => null)) as {
      error?: { message?: string };
    } | null;
    throw buildError(res.status, errJson?.error?.message ?? '');
  }

  const data = (await res.json()) as {
    properties?: { title?: string };
    sheets?: Array<{ properties?: { sheetId?: number; title?: string } }>;
  };

  const tabs: SheetTabMeta[] = (data.sheets ?? [])
    .map((s) => ({
      sheetId: s.properties?.sheetId ?? 0,
      title: s.properties?.title ?? '',
    }))
    .filter((t) => Boolean(t.title));

  return {
    spreadsheetId,
    title: data.properties?.title || 'Hoja de cálculo',
    tabs,
  };
}

export async function fetchSheetRows(
  spreadsheetId: string,
  sheetTitle: string,
  accessToken: string
): Promise<Array<Record<string, string>>> {
  const safeRange = `'${sheetTitle.replace(/'/g, "''")}'`;
  const url = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
    spreadsheetId
  )}/values/${encodeURIComponent(safeRange)}`;

  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (!res.ok) {
    const errJson = (await res.json().catch(() => null)) as {
      error?: { message?: string };
    } | null;
    throw buildError(res.status, errJson?.error?.message ?? '');
  }

  const data = (await res.json()) as { values?: string[][] };
  const vals = data.values ?? [];
  if (vals.length < 2) return [];

  const headers = vals[0].map((h) => String(h ?? '').trim());
  const rows: Array<Record<string, string>> = [];

  for (let i = 1; i < vals.length; i++) {
    const row = vals[i] ?? [];
    if (!row.some((cell) => String(cell ?? '').trim().length > 0)) continue;
    const rec: Record<string, string> = {};
    headers.forEach((h, idx) => {
      if (h) rec[h] = String(row[idx] ?? '').trim();
    });
    rows.push(rec);
  }

  return rows;
}
