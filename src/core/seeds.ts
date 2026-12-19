import { addDaysISO, mondayOfCurrentWeekISO, todayISO } from './config';
import {
  CareerState,
  Company,
  Contact,
  CurriculumItem,
  Deliverable,
  Opportunity,
  OutboundLead,
  OutboundStage,
  WeeklyLog,
} from './types';

const RAW_CURRICULUM: Array<[string, string, string, string, 'pendiente' | 'en_curso' | 'dominado', string]> = [
  ['M1 Estrategia', '01 Pyme: evolucion y propuesta de valor', 'Estrategia', 'Q1', 'pendiente', ''],
  ['M1 Estrategia', '02 Analisis externo e interno', 'Estrategia', 'Q1', 'pendiente', ''],
  ['M1 Estrategia', '03 Modelos de negocio e implantacion', 'Estrategia', 'Q1', 'pendiente', ''],
  ['M1 Estrategia', '04 Internacionalizacion', 'Import-Export', 'Q2', 'pendiente', ''],
  ['M1 Estrategia', '05 Emprendimiento', 'Estrategia', 'Q4', 'pendiente', ''],
  ['M3 Contabilidad', '11 Estrategia financiera e info contable', 'Costos y margenes', 'Q1', 'pendiente', ''],
  ['M3 Contabilidad', '12 Balance y cuenta de PyG', 'Costos y margenes', 'Q1', 'pendiente', ''],
  ['M3 Contabilidad', '13 Analisis de estados financieros', 'Costos y margenes', 'Q1', 'pendiente', ''],
  ['M3 Contabilidad', '14 Seleccion de inversiones y financiacion', 'Costos y margenes', 'Q1', 'pendiente', ''],
  ['M3 Contabilidad', '15 Control presupuestario', 'Costos y margenes', 'Q1', 'pendiente', ''],
  ['M5 Operaciones', '21 Logistica integral', 'Logistica', 'Q2', 'pendiente', ''],
  ['M5 Operaciones', '22 Gestion de la calidad', 'Logistica', 'Q2', 'pendiente', ''],
  ['M5 Operaciones', '23 El proceso logistico', 'Logistica', 'Q2', 'pendiente', ''],
  ['M5 Operaciones', '24 Transformacion digital: mkt y RRHH', 'Digital', 'Q4', 'pendiente', ''],
  ['M5 Operaciones', '25 Transformacion digital: finanzas y ops', 'Digital', 'TODOS', 'en_curso', 'Career OS v0.2.2'],
  ['M4 RRHH', '16 Atraccion, seleccion y acogida', 'Equipos', 'Q3', 'pendiente', ''],
  ['M4 RRHH', '17 Evaluacion, formacion y retribucion', 'Equipos', 'Q3', 'pendiente', ''],
  ['M4 RRHH', '18 Procesos administrativos RRHH', 'Equipos', 'Q3', 'pendiente', ''],
  ['M4 RRHH', '19 Gestion del cambio y comunicacion', 'Equipos', 'Q3', 'pendiente', ''],
  ['M4 RRHH', '20 Tendencias en RRHH', 'Equipos', 'Q3', 'pendiente', ''],
  ['M2 Marketing', '06 Estrategia e investigacion de mercados', 'Marketing', 'Q4', 'pendiente', ''],
  ['M2 Marketing', '07 Marketing mix', 'Marketing', 'Q4', 'pendiente', ''],
  ['M2 Marketing', '08 Gestion comercial y tecnicas de venta', 'Negociacion', 'Q3', 'pendiente', ''],
  ['M2 Marketing', '09 Merchandising', 'Marketing', 'Q4', 'pendiente', ''],
  ['M2 Marketing', '10 Marketing digital', 'Marketing', 'Q4', 'pendiente', ''],
  ['COMPLEMENTARIO', 'Gestion del tiempo y reuniones', 'Transversal', 'Q1', 'pendiente', ''],
  ['COMPLEMENTARIO', 'Comunicacion efectiva', 'Equipos', 'Q3', 'pendiente', ''],
  ['COMPLEMENTARIO', 'Conflictos, negociacion y cambio', 'Negociacion', 'Q3', 'pendiente', ''],
  ['COMPLEMENTARIO', 'Equipo, motivacion y liderazgo', 'Equipos', 'Q3', 'pendiente', ''],
  ['COMPLEMENTARIO', 'Coaching y PNL', 'Equipos', 'Q3', 'pendiente', ''],
  ['ANEXO', 'Incoterms 2020', 'Import-Export', 'Q2', 'pendiente', ''],
  ['ANEXO', 'Aduanas, codigos HS y landed cost', 'Import-Export', 'Q2', 'pendiente', ''],
  ['ANEXO', 'MAAN y negociacion Harvard (win-win)', 'Negociacion', 'Q3', 'pendiente', ''],
  ['ANEXO', 'Kofman: liderazgo consciente', 'Equipos', 'Q3', 'pendiente', ''],
];

const RAW_DELIVERABLES: Array<[string, string, 'pendiente' | 'en_curso' | 'hecho']> = [
  ['Career OS v0.2.2 (tracker + CRM + unit economics + outbound)', '2026-12-19', 'hecho'],
  ['Brag doc v0 (metricas Huboo)', '2027-01-09', 'pendiente'],
  ['Mapa 30 contactos reales', '2027-01-15', 'pendiente'],
  ['Modelo de margen de cuenta real', '2027-02-28', 'pendiente'],
  ['CV + LinkedIn v2 posicionados', '2027-03-31', 'pendiente'],
  ['Lista 25 empresas objetivo', '2027-06-30', 'pendiente'],
  ['Dossier import-export ruta real', '2027-06-30', 'pendiente'],
  ['Playbook negociacion win-win', '2027-09-30', 'pendiente'],
  ['Pod/proyecto liderado en Huboo', '2027-09-30', 'pendiente'],
  ['Oferta >=70k firmada', '2027-12-19', 'pendiente'],
];

const DEMO_COMPANIES: Array<[string, number, string, string, string, number]> = [
  ['NordFulfill', 2, 'SaaS envios', 'Estocolmo', 'Hub Madrid', 5],
  ['Milano ShipTech', 3, 'SaaS envios', 'Milan', 'Corredor IT', 4],
  ['Andes Logistics', 2, 'Digital freight', 'Santiago', 'LATAM-EU', 5],
  ['Iberia Last Mile', 1, 'Ultima milla', 'Madrid', 'Iberia', 4],
  ['Alpine Freight', 1, 'Forwarder', 'Zurich', 'Madrid', 4],
  ['Baltic 3PL', 1, '3PL', 'Gdansk', 'Remote EU', 3],
  ['Tiber Commerce', 3, 'Fulfillment', 'Roma', 'Corredor IT', 4],
  ['Atlas Fulfillment', 2, 'Fulfillment', 'Lisboa', 'Iberia', 4],
  ['Vela Shipping', 2, 'Visibilidad SC', 'Barcelona', 'Iberia', 4],
  ['Pampa Cargo', 3, 'Forwarder', 'Buenos Aires', 'LATAM-EU', 5],
  ['Ebro Supply', 1, '3PL', 'Zaragoza', 'Iberia', 3],
  ['Ficticia Corp (Plan B)', 0, 'Fulfillment', 'Madrid', 'Interno', 3],
];

const DEMO_CONTACTS: Array<[string, string, string, string, number, string, string, number]> = [
  ['Lucia Ferrer', 'NordFulfill', 'Talent Acquisition', 'ES', 2, 'LinkedIn', 'Pedir cafe 15 min', -5],
  ['Marco Bellini', 'Milano ShipTech', 'Country Manager ES', 'IT', 3, 'Referido', 'Enviar dossier IT-ES', -2],
  ['Sofia Andrade', 'Andes Logistics', 'Head of Sales', 'LATAM', 2, 'LinkedIn', 'Follow-up intro', 3],
  ['Jan Kowalski', 'Baltic 3PL', 'Sales Director', 'EU', 1, 'Evento', 'Conectar tras evento', 7],
  ['Elena Rossi', 'Tiber Commerce', 'HR Business Partner', 'IT', 2, 'Email', 'Enviar CV v2', 10],
  ['Tomas Silva', 'Atlas Fulfillment', 'COO', 'ES', 3, 'Referido', 'Pedir referral', 14],
  ['Ana Beltran', 'Vela Shipping', 'Talent Lead', 'ES', 2, 'LinkedIn', 'Cafe scouting', 21],
  ['Lars Nielsen', 'Alpine Freight', 'Regional Manager', 'EU', 1, 'LinkedIn', 'Mensaje intro', 28],
];

const DEMO_OPPS: Array<[string, string, Opportunity['stage'], number, number, number, string, number, string]> = [
  ['NordFulfill', 'Senior AE Iberia', 'proceso', 60000, 75000, 50000, 'Entrevista hiring manager', 12, 'demo sintetico'],
  ['Milano ShipTech', 'AE Sur Europa', 'cafe', 55000, 70000, 48000, 'Cafe con Country Manager', 6, 'demo sintetico'],
  ['Andes Logistics', 'Head of Partnerships', 'final', 70000, 90000, 55000, 'Caso final + referencias', 20, 'demo sintetico'],
];

// Deterministic PRNG so the demo sandbox always resets cleanly to identical synthetic leads
function mulberry32(seed: number): () => number {
  let a = seed;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function seedOutboundDemo(n = 48): OutboundLead[] {
  const rnd = mulberry32(42);
  const pick = <T,>(arr: T[]): T => arr[Math.floor(rnd() * arr.length)];
  const randInt = (min: number, max: number) => min + Math.floor(rnd() * (max - min + 1));

  const today = todayISO();
  const comps = [
    'NordFulfill', 'Milano ShipTech', 'Andes Logistics', 'Iberia Last Mile',
    'Alpine Freight', 'Baltic 3PL', 'Tiber Commerce', 'Atlas Fulfillment',
    'Vela Shipping', 'Pampa Cargo', 'Ebro Supply', 'Lumen Brands',
    'Delta Pets', 'Aurora Beauty', 'Kappa Sports', 'Vela Retail',
  ];
  const names = [
    'L. Ferrer', 'M. Bellini', 'S. Andrade', 'J. Kowalski', 'E. Rossi', 'T. Silva',
    'A. Beltran', 'L. Nielsen', 'P. Costa', 'R. Vidal', 'N. Marino', 'C. Ortega',
  ];
  const pool: OutboundStage[] = [
    ...Array(6).fill('nuevo'),
    ...Array(18).fill('contactado'),
    ...Array(10).fill('respondio'),
    ...Array(7).fill('reunion'),
    ...Array(4).fill('oportunidad'),
    ...Array(2).fill('cliente'),
    ...Array(5).fill('descartado'),
  ];

  const leads: OutboundLead[] = [];
  for (let i = 0; i < n; i++) {
    const stg = pool[i % pool.length];
    leads.push({
      uid: `demo${i}@example.com`,
      company: comps[i % comps.length],
      contact: names[i % names.length],
      role: 'Founder',
      email: `demo${i}@example.com`,
      country: pick(['ES', 'IT', 'LATAM']),
      channel: pick(['Email', 'LinkedIn', 'DM']),
      source: pick(['Apollo', 'Referido', 'Evento', 'Inbound']),
      status_raw: stg,
      stage: stg,
      last_touch: addDaysISO(today, -randInt(0, 45)),
      touches: randInt(1, 6),
      notes: 'sintetico',
      updated_at: today,
      username: `@demo_brand${i}`,
      followers: pick([8000, 25000, 60000, 150000, 400000]),
      sector: pick(['Moda', 'Belleza', 'Suplementos', 'Hogar', 'Mascotas', 'Deporte']),
      arr: pick([80000, 150000, 300000, 600000, 1200000]),
      link: `https://instagram.com/demo_brand${i}`,
    });
  }
  return leads;
}

export function createDemoState(): CareerState {
  const today = todayISO();
  const monday = mondayOfCurrentWeekISO();

  const companies: Company[] = DEMO_COMPANIES.map((c, idx) => ({
    id: idx + 1,
    name: c[0],
    tier: c[1],
    category: c[2],
    hq: c[3],
    es_presence: c[4],
    fit: c[5],
  }));

  const contacts: Contact[] = DEMO_CONTACTS.map((c, idx) => ({
    id: idx + 1,
    name: c[0],
    company: c[1],
    role: c[2],
    country: c[3],
    strength: c[4],
    channel: c[5],
    next_action: c[6],
    next_date: addDaysISO(today, c[7]),
  }));

  const opportunities: Opportunity[] = DEMO_OPPS.map((o, idx) => ({
    id: idx + 1,
    company: o[0],
    role: o[1],
    stage: o[2],
    ote_min: o[3],
    ote_max: o[4],
    fixed: o[5],
    next_step: o[6],
    next_date: addDaysISO(today, o[7]),
    notes: o[8],
  }));

  const hours: Array<[number, number, number, number]> = [
    [4, 3, 2, 1], [5, 3, 2, 2], [5, 4, 2, 2], [5, 3, 2, 2], [6, 4, 2, 2],
    [4, 2, 2, 1], [5, 3, 2, 2], [5, 4, 3, 1], [5, 3, 2, 2], [6, 4, 2, 2],
  ];
  const convos = [0, 1, 2, 1, 3, 0, 1, 2, 2, 2];
  const casos = [0, 1, 1, 1, 2, 0, 1, 1, 1, 2];
  const quotas: Array<number | null> = [...Array(9).fill(null), 108.0];

  const weekly_log: WeeklyLog[] = hours.map((h, i) => ({
    week_start: addDaysISO(monday, -(9 - i) * 7),
    h_form: h[0],
    h_casos: h[1],
    h_red: h[2],
    h_busqueda: h[3],
    convos: convos[i],
    casos: casos[i],
    quota: quotas[i],
    nota: 'demo',
  }));

  const curriculum: CurriculumItem[] = RAW_CURRICULUM.map((c, idx) => {
    let estado = c[4];
    if (c[1].startsWith('11 ') || c[1].startsWith('12 ')) estado = 'dominado';
    if (c[1].startsWith('13 ') || c[1].startsWith('25 ')) estado = 'en_curso';
    return {
      id: idx + 1,
      modulo: c[0],
      unidad: c[1],
      area: c[2],
      trimestre: c[3],
      estado,
      entregable: c[5],
    };
  });

  const deliverables: Deliverable[] = RAW_DELIVERABLES.map((d, idx) => {
    let estado = d[2];
    if (d[0].startsWith('Career OS') || d[0].startsWith('Brag doc')) estado = 'hecho';
    if (d[0].startsWith('Modelo de margen')) estado = 'en_curso';
    return {
      id: idx + 1,
      nombre: d[0],
      fecha: d[1],
      estado,
      url: '',
    };
  });

  return {
    companies,
    contacts,
    opportunities,
    weekly_log,
    curriculum,
    deliverables,
    outbound: seedOutboundDemo(48),
  };
}
