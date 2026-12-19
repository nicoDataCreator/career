import { useState, type FormEvent } from 'react';
import { ChevronDown, ChevronUp, Plus } from 'lucide-react';
import { CONFIG, mondayOfCurrentWeekISO } from '../core/config';
import { buildFilmSessionReport, computeScoreboard, getOverdueFollowups } from '../core/metrics';
import { CareerState, WeeklyLog } from '../core/types';
import { VerticalBarChart } from './Charts';

interface MarcadorViewProps {
  state: CareerState;
  onLogWeek: (entry: WeeklyLog) => void;
}

export function MarcadorView({ state, onLogWeek }: MarcadorViewProps) {
  const s = computeScoreboard(state);
  const followups = getOverdueFollowups(state);
  const sortedWeeks = [...state.weekly_log].sort((a, b) => a.week_start.localeCompare(b.week_start));

  const [showLogForm, setShowLogForm] = useState(false);
  const [showReport, setShowReport] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  const [weekStart, setWeekStart] = useState(mondayOfCurrentWeekISO());
  const [hForm, setHForm] = useState(5);
  const [hCasos, setHCasos] = useState(3);
  const [hRed, setHRed] = useState(2);
  const [hBusqueda, setHBusqueda] = useState(2);
  const [convos, setConvos] = useState(0);
  const [casos, setCasos] = useState(0);
  const [quota, setQuota] = useState(0);
  const [nota, setNota] = useState('');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onLogWeek({
      week_start: weekStart,
      h_form: Number(hForm) || 0,
      h_casos: Number(hCasos) || 0,
      h_red: Number(hRed) || 0,
      h_busqueda: Number(hBusqueda) || 0,
      convos: Number(convos) || 0,
      casos: Number(casos) || 0,
      quota: quota > 0 ? Number(quota) : null,
      nota: nota.trim(),
    });
    setNota('');
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2500);
  };

  const chartData = sortedWeeks.map((w) => {
    const total = w.h_form + w.h_casos + w.h_red + w.h_busqueda;
    return {
      label: w.week_start.slice(5),
      sublabel: `${w.week_start} · F${w.h_form} C${w.h_casos} R${w.h_red} B${w.h_busqueda}`,
      value: total,
    };
  });

  const kpis = [
    { label: 'Horas', value: `${s.horas}/${CONFIG.H_META}`, sub: `ritmo req. ${s.pace.toFixed(1)} h/sem` },
    { label: 'Semanas ≥12h', value: `${s.pct12}%`, sub: `meta ≥85% · racha ${s.streak}` },
    { label: 'Contactos', value: `${s.contactos}/${CONFIG.C_META}`, sub: 'antes 15-ene' },
    { label: 'Empresas', value: `${s.empresas}/${CONFIG.E_META}`, sub: 'antes 30-jun' },
    { label: 'Convos scouting', value: String(s.convos), sub: '2/sem desde 1-abr' },
    { label: 'Casos', value: `${s.casos}/${CONFIG.K_META}`, sub: '1/semana' },
    { label: 'Finales', value: `${s.finales}/${CONFIG.F_META}`, sub: 'antes 31-oct' },
    { label: 'Oferta ≥70k', value: s.oferta ? 'Lograda' : 'Pendiente', sub: 'fijo ≥50k', highlight: s.oferta > 0 },
  ];

  const progressRows = [
    {
      label: `Semanas ≥12h`,
      meta: `${s.pct12}% (meta 85%)`,
      pct: Math.min(100, s.pct12),
    },
    {
      label: `Mapa de contactos`,
      meta: `${s.contactos}/${CONFIG.C_META}`,
      pct: Math.min(100, Math.round((100 * s.contactos) / CONFIG.C_META)),
    },
    {
      label: `Casos documentados`,
      meta: `${s.casos}/${CONFIG.K_META}`,
      pct: Math.min(100, Math.round((100 * s.casos) / CONFIG.K_META)),
    },
  ];

  return (
    <div className="space-y-8">
      {/* Dual scoreboard metrics */}
      <section>
        <div className="grid grid-cols-2 lg:grid-cols-4 border border-[#30363d] rounded-lg overflow-hidden bg-[#161b22]">
          {kpis.map((k, idx) => (
            <div
              key={k.label}
              className={`p-4 sm:p-5 border-[#21262d] ${
                idx % 2 === 1 ? 'border-l' : ''
              } ${idx >= 2 ? 'border-t' : ''} lg:border-t-0 ${
                idx >= 4 ? 'lg:border-t' : ''
              } ${idx % 4 !== 0 ? 'lg:border-l' : 'lg:border-l-0'}`}
            >
              <div className="text-xs text-[#8b949e]">{k.label}</div>
              <div
                className={`mt-1.5 font-mono text-2xl font-semibold tabular-nums ${
                  k.highlight ? 'text-[#3fb950]' : 'text-[#e6edf3]'
                }`}
              >
                {k.value}
              </div>
              <div className="mt-1 text-xs text-[#8b949e] font-mono tabular-nums">{k.sub}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Process progress + weekly chart */}
      <section className="grid grid-cols-1 xl:grid-cols-[1fr_1.4fr] gap-6 items-start">
        <div className="bg-[#161b22] border border-[#30363d] rounded-lg p-5 space-y-5">
          <div>
            <h2 className="text-base font-semibold text-[#e6edf3]">
              Proceso controlable
            </h2>
            <p className="mt-1 text-xs text-[#8b949e]">
              Aquí se gana cada semana. El resultado se revisa, no se sufre.
            </p>
          </div>
          <div className="space-y-4">
            {progressRows.map((p) => (
              <div key={p.label} className="space-y-1.5">
                <div className="flex items-baseline justify-between text-xs">
                  <span className="text-[#e6edf3]">{p.label}</span>
                  <span className="font-mono tabular-nums text-[#8b949e]">{p.meta}</span>
                </div>
                <div className="h-2 w-full rounded bg-[#21262d] overflow-hidden">
                  <div
                    className="h-full rounded bg-[#3fb950] transition-all duration-150"
                    style={{ width: `${p.pct}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
          <div className="pt-3 border-t border-[#21262d] flex items-center justify-between text-xs text-[#8b949e]">
            <span>Diploma simulado</span>
            <span className="font-mono tabular-nums text-[#e6edf3]">
              {s.dom}/{s.units} dominadas · {s.curso} en curso
            </span>
          </div>
          <div className="flex items-center justify-between text-xs text-[#8b949e]">
            <span>Quota último registro</span>
            <span className="font-mono tabular-nums text-[#e6edf3]">
              {s.quota !== null ? `${s.quota.toFixed(1)}%` : '—'}
            </span>
          </div>
        </div>

        <div className="bg-[#161b22] border border-[#30363d] rounded-lg p-5 space-y-4">
          <div className="flex items-baseline justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-[#e6edf3]">Horas semanales</h2>
              <p className="mt-1 text-xs text-[#8b949e]">
                Meta: 12–14 h por semana (formación, casos, red, búsqueda)
              </p>
            </div>
            <span className="font-mono text-xs tabular-nums text-[#8b949e] shrink-0">
              {sortedWeeks.length} semanas
            </span>
          </div>

          {sortedWeeks.length > 0 ? (
            <VerticalBarChart
              data={chartData}
              height={210}
              targetLine={12}
              targetLabel="meta 12h"
              formatValue={(v) => `${v} h`}
            />
          ) : (
            <div className="py-12 text-center text-sm text-[#8b949e]">
              Sin semanas registradas aún. Registra tu primera semana abajo.
            </div>
          )}
        </div>
      </section>

      {/* Log week accordion */}
      <section className="bg-[#161b22] border border-[#30363d] rounded-lg overflow-hidden">
        <button
          type="button"
          onClick={() => setShowLogForm((v) => !v)}
          className="w-full px-5 py-3.5 flex items-center justify-between text-left hover:bg-[#1c2128] transition-colors cursor-pointer"
        >
          <span className="flex items-center gap-2 text-sm font-medium text-[#e6edf3]">
            <Plus className="w-4 h-4 text-[#3fb950]" />
            Registrar semana (film session)
          </span>
          {showLogForm ? (
            <ChevronUp className="w-4 h-4 text-[#8b949e]" />
          ) : (
            <ChevronDown className="w-4 h-4 text-[#8b949e]" />
          )}
        </button>

        {showLogForm && (
          <form onSubmit={handleSubmit} className="px-5 pb-5 pt-3 border-t border-[#21262d] space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
              <label className="space-y-1 text-xs text-[#8b949e]">
                <span>Semana (lunes)</span>
                <input
                  type="date"
                  value={weekStart}
                  onChange={(e) => setWeekStart(e.target.value)}
                  className="w-full rounded-md bg-[#0d1117] border border-[#30363d] px-3 py-2 text-sm text-[#e6edf3] font-mono tabular-nums focus:outline-none focus:border-[#3fb950]"
                />
              </label>
              <label className="space-y-1 text-xs text-[#8b949e]">
                <span>Formación (h)</span>
                <input
                  type="number"
                  min={0}
                  max={40}
                  value={hForm}
                  onChange={(e) => setHForm(Number(e.target.value))}
                  className="w-full rounded-md bg-[#0d1117] border border-[#30363d] px-3 py-2 text-sm text-[#e6edf3] font-mono tabular-nums focus:outline-none focus:border-[#3fb950]"
                />
              </label>
              <label className="space-y-1 text-xs text-[#8b949e]">
                <span>Casos (h)</span>
                <input
                  type="number"
                  min={0}
                  max={40}
                  value={hCasos}
                  onChange={(e) => setHCasos(Number(e.target.value))}
                  className="w-full rounded-md bg-[#0d1117] border border-[#30363d] px-3 py-2 text-sm text-[#e6edf3] font-mono tabular-nums focus:outline-none focus:border-[#3fb950]"
                />
              </label>
              <label className="space-y-1 text-xs text-[#8b949e]">
                <span>Red (h)</span>
                <input
                  type="number"
                  min={0}
                  max={40}
                  value={hRed}
                  onChange={(e) => setHRed(Number(e.target.value))}
                  className="w-full rounded-md bg-[#0d1117] border border-[#30363d] px-3 py-2 text-sm text-[#e6edf3] font-mono tabular-nums focus:outline-none focus:border-[#3fb950]"
                />
              </label>
              <label className="space-y-1 text-xs text-[#8b949e]">
                <span>Búsqueda (h)</span>
                <input
                  type="number"
                  min={0}
                  max={40}
                  value={hBusqueda}
                  onChange={(e) => setHBusqueda(Number(e.target.value))}
                  className="w-full rounded-md bg-[#0d1117] border border-[#30363d] px-3 py-2 text-sm text-[#e6edf3] font-mono tabular-nums focus:outline-none focus:border-[#3fb950]"
                />
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <label className="space-y-1 text-xs text-[#8b949e]">
                <span>Convos scouting</span>
                <input
                  type="number"
                  min={0}
                  max={50}
                  value={convos}
                  onChange={(e) => setConvos(Number(e.target.value))}
                  className="w-full rounded-md bg-[#0d1117] border border-[#30363d] px-3 py-2 text-sm text-[#e6edf3] font-mono tabular-nums focus:outline-none focus:border-[#3fb950]"
                />
              </label>
              <label className="space-y-1 text-xs text-[#8b949e]">
                <span>Casos doc.</span>
                <input
                  type="number"
                  min={0}
                  max={20}
                  value={casos}
                  onChange={(e) => setCasos(Number(e.target.value))}
                  className="w-full rounded-md bg-[#0d1117] border border-[#30363d] px-3 py-2 text-sm text-[#e6edf3] font-mono tabular-nums focus:outline-none focus:border-[#3fb950]"
                />
              </label>
              <label className="space-y-1 text-xs text-[#8b949e]">
                <span>Quota % (0 = sin dato)</span>
                <input
                  type="number"
                  min={0}
                  max={300}
                  step={0.5}
                  value={quota}
                  onChange={(e) => setQuota(Number(e.target.value))}
                  className="w-full rounded-md bg-[#0d1117] border border-[#30363d] px-3 py-2 text-sm text-[#e6edf3] font-mono tabular-nums focus:outline-none focus:border-[#3fb950]"
                />
              </label>
              <label className="space-y-1 text-xs text-[#8b949e]">
                <span>Nota</span>
                <input
                  type="text"
                  value={nota}
                  onChange={(e) => setNota(e.target.value)}
                  placeholder="Aprendizaje clave"
                  className="w-full rounded-md bg-[#0d1117] border border-[#30363d] px-3 py-2 text-sm text-[#e6edf3] placeholder:text-[#6e7681] focus:outline-none focus:border-[#3fb950]"
                />
              </label>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="submit"
                className="px-4 py-2 rounded-md bg-[#3fb950] hover:bg-[#2ea043] text-[#0d1117] text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Guardar semana
              </button>
              <span className="text-xs font-mono tabular-nums text-[#8b949e]">
                Total: {hForm + hCasos + hRed + hBusqueda} h
              </span>
              {savedNotice && (
                <span className="text-xs text-[#3fb950]">Semana guardada</span>
              )}
            </div>
          </form>
        )}
      </section>

      {/* Overdue follow-ups */}
      <section className="space-y-3">
        <div className="flex items-baseline justify-between">
          <h2 className="text-base font-semibold text-[#e6edf3]">Follow-ups vencidos</h2>
          <span className="text-xs font-mono tabular-nums text-[#8b949e]">
            {followups.length} pendientes
          </span>
        </div>

        {followups.length > 0 ? (
          <div className="border border-[#30363d] rounded-lg divide-y divide-[#21262d] bg-[#161b22]">
            {followups.map((f) => (
              <div
                key={f.id}
                className="px-4 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 text-sm"
              >
                <div>
                  <span className="font-medium text-[#e6edf3]">{f.name}</span>
                  <span className="mx-2 text-[#484f58]">·</span>
                  <span className="text-[#8b949e]">{f.company}</span>
                  <span className="mx-2 text-[#484f58]">→</span>
                  <span className="text-[#e6edf3]">{f.next_action}</span>
                </div>
                <span className="text-xs font-mono tabular-nums text-[#d29922] shrink-0">
                  vencía {f.next_date}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <div className="border border-[#30363d] rounded-lg px-4 py-4 bg-[#161b22] text-sm text-[#3fb950]">
            Sin follow-ups vencidos.
          </div>
        )}
      </section>

      {/* Film session report */}
      <section className="bg-[#161b22] border border-[#30363d] rounded-lg overflow-hidden">
        <button
          type="button"
          onClick={() => setShowReport((v) => !v)}
          className="w-full px-5 py-3.5 flex items-center justify-between text-left hover:bg-[#1c2128] transition-colors cursor-pointer"
        >
          <span className="text-sm font-medium text-[#e6edf3]">
            Film session completa (reporte autogenerado)
          </span>
          {showReport ? (
            <ChevronUp className="w-4 h-4 text-[#8b949e]" />
          ) : (
            <ChevronDown className="w-4 h-4 text-[#8b949e]" />
          )}
        </button>
        {showReport && (
          <pre className="px-5 py-4 border-t border-[#21262d] bg-[#0d1117] font-mono text-xs leading-relaxed text-[#c9d1d9] overflow-x-auto whitespace-pre-wrap">
            {buildFilmSessionReport(state)}
          </pre>
        )}
      </section>
    </div>
  );
}
