import { CONFIG, daysBetween, todayISO } from './config';
import { CareerState, Contact } from './types';

export interface Scoreboard {
  hoy: string;
  dias: number;
  semanas: number;
  horas: number;
  ge12: number;
  streak: number;
  convos: number;
  casos: number;
  contactos: number;
  empresas: number;
  finales: number;
  oferta: number;
  dom: number;
  curso: number;
  units: number;
  quota: number | null;
  pace: number;
  pct12: number;
}

export function computeScoreboard(state: CareerState): Scoreboard {
  const hoy = todayISO();
  const w = [...state.weekly_log].sort((a, b) => a.week_start.localeCompare(b.week_start));
  const tot = (r: (typeof w)[number]) => r.h_form + r.h_casos + r.h_red + r.h_busqueda;

  const horas = w.reduce((s, r) => s + tot(r), 0);
  const ge12 = w.filter((r) => tot(r) >= 12).length;
  let streak = 0;
  for (let i = w.length - 1; i >= 0; i--) {
    if (tot(w[i]) >= 12) streak++;
    else break;
  }

  const dom = state.curriculum.filter((c) => c.estado === 'dominado').length;
  const curso = state.curriculum.filter((c) => c.estado === 'en_curso').length;
  const dias = daysBetween(hoy, CONFIG.DEADLINE);

  return {
    hoy,
    dias,
    semanas: w.length,
    horas,
    ge12,
    streak,
    convos: w.reduce((s, r) => s + r.convos, 0),
    casos: w.reduce((s, r) => s + r.casos, 0),
    contactos: state.contacts.length,
    empresas: state.companies.length,
    finales: state.opportunities.filter((o) => o.stage === 'final' || o.stage === 'oferta').length,
    oferta: state.opportunities.filter(
      (o) =>
        o.stage === 'oferta' &&
        o.ote_max >= CONFIG.OTE_META &&
        o.fixed >= CONFIG.FIJO_MIN
    ).length,
    dom,
    curso,
    units: state.curriculum.length,
    quota: w.length ? w[w.length - 1].quota : null,
    pace: Math.max(0, CONFIG.H_META - horas) / Math.max(1, Math.floor(dias / 7)),
    pct12: w.length ? Math.round((100 * ge12) / w.length) : 0,
  };
}

export function getOverdueFollowups(state: CareerState): Contact[] {
  const hoy = todayISO();
  return state.contacts
    .filter((c) => c.next_date && c.next_date <= hoy)
    .sort((a, b) => a.next_date.localeCompare(b.next_date));
}

export function buildFilmSessionReport(state: CareerState): string {
  const s = computeScoreboard(state);
  const flag = (ok: boolean, warn: boolean) => (ok ? 'ON TRACK' : warn ? 'ATENCIÓN' : 'RIESGO');
  const dc = daysBetween(s.hoy, CONFIG.D_CONTACTOS);
  const need =
    dc > 0
      ? Math.ceil(Math.max(0, CONFIG.C_META - s.contactos) / Math.max(1, Math.ceil(dc / 7)))
      : Math.max(0, CONFIG.C_META - s.contactos);

  const lines: string[] = [
    `FILM SESSION — ${s.hoy}`,
    `Días para el fichaje: ${s.dias} · Ritmo necesario: ${s.pace.toFixed(1)} h/sem (meta 12–14)`,
    '',
    'PROCESO (100% controlable)',
    `- Horas: ${s.horas}/${CONFIG.H_META} · Semanas ≥12h: ${s.ge12}/${s.semanas} (${s.pct12}%) [${flag(s.pct12 >= 85, s.pct12 >= 60)}] · Racha: ${s.streak}`,
    `- Contactos: ${s.contactos}/${CONFIG.C_META} antes del 15-ene (${dc} días) → carga ${need}/semana [${flag(s.contactos >= CONFIG.C_META, s.contactos >= 10)}]`,
    `- Empresas: ${s.empresas}/${CONFIG.E_META} antes del 30-jun [${flag(s.empresas >= CONFIG.E_META, s.empresas >= 16)}]`,
    s.hoy < CONFIG.D_SCOUT
      ? `- Scouting: ${s.convos} conversaciones (meta 2/sem arranca el 1-abr)`
      : `- Scouting: ${s.convos} conversaciones [${flag(s.convos >= 2, s.convos >= 1)}] (meta 2/sem)`,
    `- Casos documentados: ${s.casos}/${CONFIG.K_META} (1/semana)`,
    '',
    'RESULTADO (influenciable — se revisa, no se sufre)',
    `- Quota último registro: ${s.quota !== null ? `${s.quota}%` : '—'} (meta ≥100% trimestral)`,
    `- Finales: ${s.finales}/${CONFIG.F_META} antes del 31-oct · Oferta ≥${CONFIG.OTE_META / 1000}k (fijo ≥${CONFIG.FIJO_MIN / 1000}k): ${s.oferta ? 'Lograda' : 'Pendiente'}`,
    '',
    `DIPLOMA SIMULADO: ${s.dom}/${s.units} dominadas · ${s.curso} en curso`,
    '',
    'FOLLOW-UPS VENCIDOS',
  ];

  const fu = getOverdueFollowups(state);
  if (fu.length) {
    fu.forEach((f) =>
      lines.push(`- ${f.name} (${f.company}) → ${f.next_action} [vencía ${f.next_date}]`)
    );
  } else {
    lines.push('- Sin vencidos.');
  }

  return lines.join('\n');
}

function sqlVal(v: string | number | null | undefined): string {
  if (v === null || v === undefined) return 'NULL';
  if (typeof v === 'number') return Number.isFinite(v) ? String(v) : 'NULL';
  return `'${String(v).replace(/'/g, "''")}'`;
}

export function exportSqlDump(state: CareerState): string {
  const out: string[] = [
    'BEGIN TRANSACTION;',
    'CREATE TABLE IF NOT EXISTS companies(id INTEGER PRIMARY KEY,name TEXT UNIQUE,tier INT,category TEXT,hq TEXT,es_presence TEXT,fit INT);',
    'CREATE TABLE IF NOT EXISTS contacts(id INTEGER PRIMARY KEY,name TEXT,company TEXT,role TEXT,country TEXT,strength INT,channel TEXT,next_action TEXT,next_date TEXT);',
    'CREATE TABLE IF NOT EXISTS opportunities(id INTEGER PRIMARY KEY,company TEXT,role TEXT,stage TEXT,ote_min INT,ote_max INT,fixed INT,next_step TEXT,next_date TEXT,notes TEXT);',
    'CREATE TABLE IF NOT EXISTS weekly_log(week_start TEXT PRIMARY KEY,h_form INT,h_casos INT,h_red INT,h_busqueda INT,convos INT,casos INT,quota REAL,nota TEXT);',
    "CREATE TABLE IF NOT EXISTS curriculum(id INTEGER PRIMARY KEY,modulo TEXT,unidad TEXT,area TEXT,trimestre TEXT,estado TEXT DEFAULT 'pendiente',entregable TEXT);",
    "CREATE TABLE IF NOT EXISTS deliverables(id INTEGER PRIMARY KEY,nombre TEXT UNIQUE,fecha TEXT,estado TEXT DEFAULT 'pendiente',url TEXT);",
    'CREATE TABLE IF NOT EXISTS outbound(uid TEXT PRIMARY KEY,company TEXT,contact TEXT,role TEXT,email TEXT,country TEXT,channel TEXT,source TEXT,status_raw TEXT,stage TEXT,last_touch TEXT,touches INT,notes TEXT,updated_at TEXT,username TEXT,followers INT,sector TEXT,arr REAL,link TEXT);',
  ];

  for (const c of state.companies) {
    out.push(`INSERT INTO companies VALUES(${c.id},${sqlVal(c.name)},${c.tier},${sqlVal(c.category)},${sqlVal(c.hq)},${sqlVal(c.es_presence)},${c.fit});`);
  }
  for (const c of state.contacts) {
    out.push(`INSERT INTO contacts VALUES(${c.id},${sqlVal(c.name)},${sqlVal(c.company)},${sqlVal(c.role)},${sqlVal(c.country)},${c.strength},${sqlVal(c.channel)},${sqlVal(c.next_action)},${sqlVal(c.next_date)});`);
  }
  for (const o of state.opportunities) {
    out.push(`INSERT INTO opportunities VALUES(${o.id},${sqlVal(o.company)},${sqlVal(o.role)},${sqlVal(o.stage)},${o.ote_min},${o.ote_max},${o.fixed},${sqlVal(o.next_step)},${sqlVal(o.next_date)},${sqlVal(o.notes)});`);
  }
  for (const w of state.weekly_log) {
    out.push(`INSERT INTO weekly_log VALUES(${sqlVal(w.week_start)},${w.h_form},${w.h_casos},${w.h_red},${w.h_busqueda},${w.convos},${w.casos},${sqlVal(w.quota)},${sqlVal(w.nota)});`);
  }
  for (const u of state.curriculum) {
    out.push(`INSERT INTO curriculum VALUES(${u.id},${sqlVal(u.modulo)},${sqlVal(u.unidad)},${sqlVal(u.area)},${sqlVal(u.trimestre)},${sqlVal(u.estado)},${sqlVal(u.entregable)});`);
  }
  for (const d of state.deliverables) {
    out.push(`INSERT INTO deliverables VALUES(${d.id},${sqlVal(d.nombre)},${sqlVal(d.fecha)},${sqlVal(d.estado)},${sqlVal(d.url)});`);
  }
  for (const l of state.outbound) {
    out.push(`INSERT INTO outbound VALUES(${sqlVal(l.uid)},${sqlVal(l.company)},${sqlVal(l.contact)},${sqlVal(l.role)},${sqlVal(l.email)},${sqlVal(l.country)},${sqlVal(l.channel)},${sqlVal(l.source)},${sqlVal(l.status_raw)},${sqlVal(l.stage)},${sqlVal(l.last_touch)},${l.touches},${sqlVal(l.notes)},${sqlVal(l.updated_at)},${sqlVal(l.username)},${sqlVal(l.followers)},${sqlVal(l.sector)},${sqlVal(l.arr)},${sqlVal(l.link)});`);
  }
  out.push('COMMIT;');
  return out.join('\n');
}
