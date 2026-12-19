import { OUTBOUND_STAGES, todayISO, addDaysISO } from './config';
import { OutboundLead, OutboundStage } from './types';

const ALIASES: Record<string, string[]> = {
  company: ['empresa', 'company', 'account', 'compania', 'negocio', 'brand', 'marca', 'cuenta'],
  contact: ['contacto', 'nombre', 'name', 'contact name', 'nombre completo', 'full name'],
  role: ['cargo', 'rol', 'role', 'title', 'puesto', 'job title'],
  email: ['email', 'correo', 'e-mail', 'mail', 'email corporativo', 'contact', 'contact info'],
  country: ['pais', 'country', 'mercado', 'market'],
  channel: ['canal', 'channel', 'secuencia', 'sequence', 'medio'],
  source: ['fuente', 'source', 'origen', 'lead source'],
  status: ['estado', 'status', 'etapa', 'stage', 'fase', 'situacion'],
  last_touch: ['date', 'fecha', 'ultimo contacto', 'last touch', 'last contact', 'last activity', 'ultima actividad'],
  touches: ['toques', 'touches', 'intentos', 'attempts', 'emails enviados'],
  notes: ['notas', 'notes', 'comentarios', 'comments', 'observaciones'],
  username: ['username', 'usuario', 'handle', 'user', 'instagram', 'tiktok', 'ig'],
  followers: ['followers', 'seguidores'],
  sector: ['sector', 'industry', 'industria', 'vertical', 'categoria'],
  arr: ['arr', 'revenue', 'facturacion', 'ingresos', 'ventas', 'estimated revenue'],
  link: ['link', 'url', 'profile', 'perfil', 'website', 'web'],
};

const STATUS_MAP: Record<string, OutboundStage> = {
  nuevo: 'nuevo',
  new: 'nuevo',
  'sin contactar': 'nuevo',
  pendiente: 'nuevo',
  contactado: 'contactado',
  contacted: 'contactado',
  enviado: 'contactado',
  'en secuencia': 'contactado',
  abierto: 'contactado',
  opened: 'contactado',
  respondio: 'respondio',
  replied: 'respondio',
  respuesta: 'respondio',
  interesado: 'respondio',
  interested: 'respondio',
  reunion: 'reunion',
  meeting: 'reunion',
  'meeting booked': 'reunion',
  'llamada agendada': 'reunion',
  call: 'reunion',
  demo: 'reunion',
  oportunidad: 'oportunidad',
  opportunity: 'oportunidad',
  sql: 'oportunidad',
  propuesta: 'oportunidad',
  negociacion: 'oportunidad',
  cliente: 'cliente',
  customer: 'cliente',
  ganado: 'cliente',
  won: 'cliente',
  'cerrado ganado': 'cliente',
  'no interesado': 'descartado',
  'not interested': 'descartado',
  descartado: 'descartado',
  lost: 'descartado',
  perdido: 'descartado',
  'no fit': 'descartado',
  descalificado: 'descartado',
  unsubscribed: 'descartado',
  bounce: 'descartado',
};

function norm(s: string): string {
  return String(s || '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/\s+/g, ' ');
}

export function detectMapping(headers: string[]): Record<string, string> {
  const nh: Record<string, string> = {};
  for (const h of headers) {
    const n = norm(h);
    if (h && n !== 'column 1' && n !== 'columna 1') {
      nh[n] = h;
    }
  }
  const mp: Record<string, string> = {};
  for (const [canon, aliases] of Object.entries(ALIASES)) {
    for (const a of aliases) {
      const na = norm(a);
      if (na in nh) {
        mp[canon] = nh[na];
        break;
      }
    }
  }
  return mp;
}

export function parseMoney(s: string): number | null {
  let t = String(s || '')
    .trim()
    .toLowerCase()
    .replace(/[€$\s]/g, '');
  if (!t) return null;
  let mult = 1;
  const last = t[t.length - 1];
  if (last === 'k' || last === 'm') {
    mult = last === 'k' ? 1000 : 1000000;
    t = t.slice(0, -1);
  }
  if (/^\d{1,3}([.,]\d{3})+$/.test(t)) {
    t = t.replace(/[.,]/g, '');
  } else {
    t = t.replace(',', '.');
  }
  const val = Number(t);
  return Number.isFinite(val) ? val * mult : null;
}

export function parseDate(s: string): string | null {
  const raw = String(s || '').trim();
  if (!raw) return null;
  const iso = raw.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/);
  if (iso) {
    const [, y, m, d] = iso;
    return `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
  }
  const dmy = raw.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{2,4})$/);
  if (dmy) {
    const [, a, b, yRaw] = dmy;
    const y = yRaw.length === 2 ? `20${yRaw}` : yRaw;
    const n1 = Number(a);
    const n2 = Number(b);
    // Prefer DD/MM/YYYY like career_os/outbound.py
    if (n1 >= 1 && n1 <= 31 && n2 >= 1 && n2 <= 12) {
      return `${y}-${String(n2).padStart(2, '0')}-${String(n1).padStart(2, '0')}`;
    }
    if (n2 >= 1 && n2 <= 31 && n1 >= 1 && n1 <= 12) {
      return `${y}-${String(n1).padStart(2, '0')}-${String(n2).padStart(2, '0')}`;
    }
  }
  const parsed = Date.parse(raw);
  if (!Number.isNaN(parsed)) {
    const dt = new Date(parsed);
    return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
  }
  return null;
}

export function stageOf(raw: string): OutboundStage {
  const n = norm(raw);
  if (n in STATUS_MAP) return STATUS_MAP[n];
  const entries = Object.entries(STATUS_MAP).sort((a, b) => b[0].length - a[0].length);
  for (const [k, v] of entries) {
    if (n.includes(k)) return v;
  }
  return 'nuevo';
}

export function parseCSV(text: string): Array<Record<string, string>> {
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
      rec[h] = (cols[idx] ?? '').trim();
    });
    return rec;
  });
}

export interface UpsertSummary {
  filas: number;
  nuevos: number;
  actualizados: number;
  sin_uid: number;
  sin_mapear: string[];
  mapping: Record<string, string>;
  next: OutboundLead[];
}

export function upsertOutbound(
  current: OutboundLead[],
  rows: Array<Record<string, string>>
): UpsertSummary {
  if (!rows.length) {
    return {
      filas: 0,
      nuevos: 0,
      actualizados: 0,
      sin_uid: 0,
      sin_mapear: [],
      mapping: {},
      next: current,
    };
  }
  const mp = detectMapping(Object.keys(rows[0]));
  const hasStatus = 'status' in mp;
  const map = new Map<string, OutboundLead>(current.map((l) => [l.uid, { ...l }]));
  const unmapped = new Set<string>();
  const today = todayISO();
  let nuevos = 0;
  let actualizados = 0;
  let sin_uid = 0;

  for (const r of rows) {
    const g = (c: string) => String(r[mp[c] ?? ''] ?? '').trim();
    const email = g('email').toLowerCase();
    const cont = g('contact');
    const comp = g('company') || cont;
    const uname = g('username');
    const validEmail = email.includes('@') && email.includes('.') ? email : '';
    const uid = validEmail || norm(uname) || norm(`${comp}|${cont}`) || email;
    if (!uid.replace(/\|/g, '')) {
      sin_uid++;
      continue;
    }
    const raw = g('status');
    const stg = raw ? stageOf(raw) : 'nuevo';
    if (hasStatus && raw && stg === 'nuevo' && !(norm(raw) in STATUS_MAP)) {
      unmapped.add(raw);
    }
    const foll = parseMoney(g('followers'));
    const arr = parseMoney(g('arr'));
    const lt = parseDate(g('last_touch'));
    const touchesNum = Number.parseFloat(g('touches') || '0');
    const touches = Number.isFinite(touchesNum) ? Math.trunc(touchesNum) : 0;

    const existing = map.get(uid);
    if (existing) {
      map.set(uid, {
        ...existing,
        company: comp,
        contact: cont,
        role: g('role'),
        country: g('country'),
        channel: g('channel'),
        source: g('source'),
        status_raw: raw,
        // Preserve local stage when sheet status cell is empty
        stage: hasStatus && raw ? stg : existing.stage,
        last_touch: lt ?? existing.last_touch,
        touches: Math.max(touches, existing.touches),
        notes: g('notes'),
        updated_at: today,
        username: uname,
        followers: foll !== null ? Math.trunc(foll) : null,
        sector: g('sector'),
        arr,
        link: g('link'),
      });
      actualizados++;
    } else {
      map.set(uid, {
        uid,
        company: comp,
        contact: cont,
        role: g('role'),
        email,
        country: g('country'),
        channel: g('channel'),
        source: g('source'),
        status_raw: raw,
        stage: stg,
        last_touch: lt,
        touches,
        notes: g('notes'),
        updated_at: today,
        username: uname,
        followers: foll !== null ? Math.trunc(foll) : null,
        sector: g('sector'),
        arr,
        link: g('link'),
      });
      nuevos++;
    }
  }

  return {
    filas: rows.length,
    nuevos,
    actualizados,
    sin_uid,
    sin_mapear: Array.from(unmapped).sort(),
    mapping: mp,
    next: Array.from(map.values()),
  };
}

export interface FunnelMetrics {
  total: number;
  activos: number;
  por_etapa: Record<OutboundStage, number>;
  contactados: number;
  respondieron: number;
  reuniones: number;
  oportunidades: number;
  clientes: number;
  tasa_respuesta: number;
  tasa_reunion: number;
  tasa_opp: number;
  tasa_cierre: number;
}

export function computeFunnel(leads: OutboundLead[]): FunnelMetrics {
  const por_etapa = OUTBOUND_STAGES.reduce(
    (acc, s) => {
      acc[s] = 0;
      return acc;
    },
    {} as Record<OutboundStage, number>
  );
  for (const l of leads) {
    por_etapa[l.stage] = (por_etapa[l.stage] ?? 0) + 1;
  }
  const order = Object.fromEntries(OUTBOUND_STAGES.map((s, i) => [s, i])) as Record<
    OutboundStage,
    number
  >;
  const reached = (stage: OutboundStage) =>
    OUTBOUND_STAGES.reduce((sum, s) => {
      if (s === 'descartado') return sum;
      return order[s] >= order[stage] ? sum + por_etapa[s] : sum;
    }, 0);

  const contactados = reached('contactado');
  const respondieron = reached('respondio');
  const reuniones = reached('reunion');
  const oportunidades = reached('oportunidad');
  const clientes = reached('cliente');
  const pct = (a: number, b: number) => (b ? Math.round((1000 * a) / b) / 10 : 0);

  return {
    total: leads.length,
    activos: leads.length - por_etapa.descartado,
    por_etapa,
    contactados,
    respondieron,
    reuniones,
    oportunidades,
    clientes,
    tasa_respuesta: pct(respondieron, contactados),
    tasa_reunion: pct(reuniones, respondieron),
    tasa_opp: pct(oportunidades, reuniones),
    tasa_cierre: pct(clientes, oportunidades),
  };
}

export function getStaleLeads(leads: OutboundLead[], days = 14): OutboundLead[] {
  const lim = addDaysISO(todayISO(), -days);
  return leads
    .filter(
      (l) =>
        l.stage !== 'cliente' &&
        l.stage !== 'descartado' &&
        l.last_touch !== null &&
        l.last_touch < lim
    )
    .sort((a, b) => (a.last_touch ?? '').localeCompare(b.last_touch ?? ''))
    .slice(0, 50);
}
