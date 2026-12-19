import { OpportunityStage, OutboundStage } from './types';

export const CONFIG = {
  DEADLINE: '2027-12-19',
  H_META: 576,
  C_META: 30,
  E_META: 25,
  K_META: 45,
  F_META: 3,
  D_CONTACTOS: '2027-01-15',
  D_SCOUT: '2027-04-01',
  D_FINALES: '2027-10-31',
  OTE_META: 70000,
  FIJO_MIN: 50000,
} as const;

export const OPP_STAGES: OpportunityStage[] = [
  'identificado',
  'contacto',
  'cafe',
  'proceso',
  'final',
  'oferta',
  'descartado',
];

export const OUTBOUND_STAGES: OutboundStage[] = [
  'nuevo',
  'contactado',
  'respondio',
  'reunion',
  'oportunidad',
  'cliente',
  'descartado',
];

export const CURRICULUM_STATES = ['pendiente', 'en_curso', 'dominado'] as const;
export const DELIVERABLE_STATES = ['pendiente', 'en_curso', 'hecho'] as const;

export function todayISO(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function addDaysISO(baseISO: string, days: number): string {
  const [y, m, d] = baseISO.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + days);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
}

export function daysBetween(fromISO: string, toISO: string): number {
  const [fy, fm, fd] = fromISO.split('-').map(Number);
  const [ty, tm, td] = toISO.split('-').map(Number);
  const a = Date.UTC(fy, fm - 1, fd);
  const b = Date.UTC(ty, tm - 1, td);
  return Math.round((b - a) / 86400000);
}

export function mondayOfCurrentWeekISO(): string {
  const d = new Date();
  const day = d.getDay(); // 0 = Sun, 1 = Mon
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
