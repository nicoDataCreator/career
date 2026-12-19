export type OpportunityStage =
  | 'identificado'
  | 'contacto'
  | 'cafe'
  | 'proceso'
  | 'final'
  | 'oferta'
  | 'descartado';

export type CurriculumStatus = 'pendiente' | 'en_curso' | 'dominado';
export type DeliverableStatus = 'pendiente' | 'en_curso' | 'hecho';

export type OutboundStage =
  | 'nuevo'
  | 'contactado'
  | 'respondio'
  | 'reunion'
  | 'oportunidad'
  | 'cliente'
  | 'descartado';

export interface Company {
  id: number;
  name: string;
  tier: number;
  category: string;
  hq: string;
  es_presence: string;
  fit: number;
}

export interface Contact {
  id: number;
  name: string;
  company: string;
  role: string;
  country: string;
  strength: number;
  channel: string;
  next_action: string;
  next_date: string;
}

export interface Opportunity {
  id: number;
  company: string;
  role: string;
  stage: OpportunityStage;
  ote_min: number;
  ote_max: number;
  fixed: number;
  next_step: string;
  next_date: string;
  notes: string;
}

export interface WeeklyLog {
  week_start: string;
  h_form: number;
  h_casos: number;
  h_red: number;
  h_busqueda: number;
  convos: number;
  casos: number;
  quota: number | null;
  nota: string;
}

export interface CurriculumItem {
  id: number;
  modulo: string;
  unidad: string;
  area: string;
  trimestre: string;
  estado: CurriculumStatus;
  entregable: string;
}

export interface Deliverable {
  id: number;
  nombre: string;
  fecha: string;
  estado: DeliverableStatus;
  url: string;
}

export interface OutboundLead {
  uid: string;
  company: string;
  contact: string;
  role: string;
  email: string;
  country: string;
  channel: string;
  source: string;
  status_raw: string;
  stage: OutboundStage;
  last_touch: string | null;
  touches: number;
  notes: string;
  updated_at: string;
  username: string;
  followers: number | null;
  sector: string;
  arr: number | null;
  link: string;
}

export interface CareerState {
  companies: Company[];
  contacts: Contact[];
  opportunities: Opportunity[];
  weekly_log: WeeklyLog[];
  curriculum: CurriculumItem[];
  deliverables: Deliverable[];
  outbound: OutboundLead[];
}

export type ActiveTab =
  | 'marcador'
  | 'crm'
  | 'diploma'
  | 'entregables'
  | 'economics'
  | 'outbound';
