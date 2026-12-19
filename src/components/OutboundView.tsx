import { useMemo, useRef, useState, type ChangeEvent } from 'react';
import { ExternalLink, Upload } from 'lucide-react';
import { OUTBOUND_STAGES } from '../core/config';
import {
  computeFunnel,
  getStaleLeads,
  parseCSV,
  upsertOutbound,
  type UpsertSummary,
} from '../core/outbound';
import { OutboundLead, OutboundStage } from '../core/types';
import { HorizontalBarChart, VerticalBarChart } from './Charts';

interface OutboundViewProps {
  leads: OutboundLead[];
  onImportLeads: (next: OutboundLead[]) => void;
  onUpdateLeadStage: (uid: string, stage: OutboundStage) => void;
}

export function OutboundView({ leads, onImportLeads, onUpdateLeadStage }: OutboundViewProps) {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [stageFilter, setStageFilter] = useState<OutboundStage[]>(OUTBOUND_STAGES);
  const [search, setSearch] = useState('');
  const [importSummary, setImportSummary] = useState<UpsertSummary | null>(null);

  const funnel = useMemo(() => computeFunnel(leads), [leads]);
  const stale = useMemo(() => getStaleLeads(leads, 14), [leads]);

  const totalArr = useMemo(
    () => leads.reduce((sum, l) => sum + (l.arr ?? 0), 0),
    [leads]
  );

  const sectors = useMemo(() => {
    const map = new Map<string, { sector: string; cuentas: number; arr: number }>();
    for (const l of leads) {
      const key = l.sector || 'Sin sector';
      const cur = map.get(key) ?? { sector: key, cuentas: 0, arr: 0 };
      cur.cuentas++;
      cur.arr += l.arr ?? 0;
      map.set(key, cur);
    }
    return Array.from(map.values()).sort((a, b) => b.arr - a.arr);
  }, [leads]);

  const topAccounts = useMemo(
    () => [...leads].sort((a, b) => (b.arr ?? 0) - (a.arr ?? 0)).slice(0, 10),
    [leads]
  );

  const filteredLeads = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...leads]
      .filter((l) => stageFilter.includes(l.stage))
      .filter((l) => {
        if (!q) return true;
        return (
          l.company.toLowerCase().includes(q) ||
          l.contact.toLowerCase().includes(q) ||
          l.username.toLowerCase().includes(q) ||
          l.sector.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => (b.arr ?? 0) - (a.arr ?? 0));
  }, [leads, stageFilter, search]);

  const toggleStage = (st: OutboundStage) => {
    setStageFilter((prev) =>
      prev.includes(st) ? prev.filter((s) => s !== st) : [...prev, st]
    );
  };

  const handleCsvFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result ?? '');
      const rows = parseCSV(text);
      const summary = upsertOutbound(leads, rows);
      setImportSummary(summary);
      if (summary.filas > 0) {
        onImportLeads(summary.next);
      }
      e.target.value = '';
    };
    reader.readAsText(file, 'utf-8');
  };

  const funnelChartData = OUTBOUND_STAGES.map((st) => ({
    label: st.slice(0, 6),
    sublabel: st,
    value: funnel.por_etapa[st] ?? 0,
    color: st === 'descartado' ? '#484f58' : '#3fb950',
  }));

  return (
    <div className="space-y-6">
      {/* Header row + CSV adapter */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <p className="text-sm text-[#8b949e]">
          Adapter de outbound con mapeo automático ES/EN (Date, Name, Username, Followers, Sector, ARR, Contact, Link).
        </p>
        <div className="shrink-0">
          <input
            ref={fileRef}
            type="file"
            accept=".csv,text/csv"
            onChange={handleCsvFile}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-md bg-[#161b22] border border-[#30363d] hover:border-[#3fb950] text-xs font-medium text-[#e6edf3] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5 text-[#3fb950]" />
            Importar CSV
          </button>
        </div>
      </div>

      {importSummary && (
        <div className="px-4 py-3 rounded-lg bg-[#161b22] border border-[#30363d] text-xs font-mono text-[#c9d1d9] space-y-1">
          <div>
            Sync CSV: {importSummary.filas} filas · nuevos {importSummary.nuevos} · actualizados{' '}
            {importSummary.actualizados} · sin UID {importSummary.sin_uid}
          </div>
          {Object.keys(importSummary.mapping).length > 0 && (
            <div className="text-[#8b949e]">
              Mapeo detectado:{' '}
              {Object.entries(importSummary.mapping)
                .map(([k, v]) => `${k}←${v}`)
                .join(', ')}
            </div>
          )}
          {importSummary.sin_mapear.length > 0 && (
            <div className="text-[#d29922]">
              Estados sin mapear: {importSummary.sin_mapear.join(', ')}
            </div>
          )}
        </div>
      )}

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-5 border border-[#30363d] rounded-lg overflow-hidden bg-[#161b22]">
        <div className="p-4">
          <div className="text-xs text-[#8b949e]">Cuentas</div>
          <div className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#e6edf3]">
            {leads.length}
          </div>
        </div>
        <div className="p-4 border-l border-[#21262d]">
          <div className="text-xs text-[#8b949e]">ARR potencial</div>
          <div className="mt-1 font-mono text-xl sm:text-2xl font-semibold tabular-nums text-[#e6edf3]">
            €{Math.round(totalArr).toLocaleString('es-ES')}
          </div>
        </div>
        <div className="p-4 border-t lg:border-t-0 lg:border-l border-[#21262d]">
          <div className="text-xs text-[#8b949e]">Sectores</div>
          <div className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#e6edf3]">
            {sectors.length}
          </div>
        </div>
        <div className="p-4 border-t border-l lg:border-t-0 border-[#21262d]">
          <div className="text-xs text-[#8b949e]">Tasa respuesta</div>
          <div className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#3fb950]">
            {funnel.tasa_respuesta}%
          </div>
          <div className="mt-0.5 font-mono text-xs tabular-nums text-[#8b949e]">
            {funnel.respondieron} leads
          </div>
        </div>
        <div className="p-4 border-t col-span-2 lg:col-span-1 lg:border-t-0 lg:border-l border-[#21262d]">
          <div className="text-xs text-[#8b949e]">Reuniones / Opps</div>
          <div className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#e6edf3]">
            {funnel.reuniones} / {funnel.oportunidades}
          </div>
          <div className="mt-0.5 font-mono text-xs tabular-nums text-[#8b949e]">
            {funnel.clientes} clientes
          </div>
        </div>
      </div>

      {/* Top 10 ICP */}
      <section className="space-y-3">
        <h2 className="text-base font-semibold text-[#e6edf3]">
          Top cuentas por ARR (priorización ICP)
        </h2>
        <div className="border border-[#30363d] rounded-lg overflow-hidden bg-[#161b22]">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[#30363d] text-xs text-[#8b949e] bg-[#0d1117]/40">
                  <th className="px-4 py-2.5 font-medium">Empresa</th>
                  <th className="px-4 py-2.5 font-medium">Contacto</th>
                  <th className="px-4 py-2.5 font-medium">Usuario</th>
                  <th className="px-4 py-2.5 font-medium">Sector</th>
                  <th className="px-4 py-2.5 font-medium text-right">ARR EUR</th>
                  <th className="px-4 py-2.5 font-medium text-right">Followers</th>
                  <th className="px-4 py-2.5 font-medium">Etapa</th>
                  <th className="px-4 py-2.5 font-medium">Perfil</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#21262d]">
                {topAccounts.map((l) => (
                  <tr key={l.uid} className="hover:bg-[#1c2128] transition-colors">
                    <td className="px-4 py-2.5 font-medium text-[#e6edf3] whitespace-nowrap">{l.company}</td>
                    <td className="px-4 py-2.5 text-[#c9d1d9] whitespace-nowrap">{l.contact}</td>
                    <td className="px-4 py-2.5 font-mono text-xs text-[#8b949e] whitespace-nowrap">{l.username}</td>
                    <td className="px-4 py-2.5 text-[#c9d1d9]">{l.sector}</td>
                    <td className="px-4 py-2.5 font-mono text-xs tabular-nums text-right text-[#e6edf3]">
                      {l.arr !== null ? `€${Math.round(l.arr).toLocaleString('es-ES')}` : '—'}
                    </td>
                    <td className="px-4 py-2.5 font-mono text-xs tabular-nums text-right text-[#8b949e]">
                      {l.followers !== null ? l.followers.toLocaleString('es-ES') : '—'}
                    </td>
                    <td className="px-4 py-2">
                      <select
                        value={l.stage}
                        onChange={(e) =>
                          onUpdateLeadStage(l.uid, e.target.value as OutboundStage)
                        }
                        aria-label={`Etapa de ${l.company}`}
                        className="rounded bg-[#0d1117] border border-[#30363d] px-2 py-1 text-xs font-mono text-[#e6edf3] focus:outline-none focus:border-[#3fb950] cursor-pointer"
                      >
                        {OUTBOUND_STAGES.map((st) => (
                          <option key={st} value={st}>{st}</option>
                        ))}
                      </select>
                    </td>
                    <td className="px-4 py-2.5">
                      {l.link && /^https?:\/\//i.test(l.link) ? (
                        <a
                          href={l.link}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-xs text-[#8b949e] hover:text-[#3fb950] transition-colors"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      ) : (
                        <span className="text-xs text-[#6e7681]">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Sector ARR + Funnel */}
      <section className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <div className="bg-[#161b22] border border-[#30363d] rounded-lg p-5 space-y-4">
          <h2 className="text-base font-semibold text-[#e6edf3]">ARR potencial por sector</h2>
          <HorizontalBarChart
            data={sectors.map((s) => ({
              label: s.sector,
              meta: `${s.cuentas} cuentas`,
              value: s.arr,
            }))}
            formatValue={(v) => `€${Math.round(v).toLocaleString('es-ES')}`}
          />
        </div>

        <div className="bg-[#161b22] border border-[#30363d] rounded-lg p-5 space-y-4">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="text-base font-semibold text-[#e6edf3]">Embudo de etapas</h2>
            <span className="font-mono text-xs tabular-nums text-[#8b949e]">
              {funnel.activos} activos · {funnel.por_etapa.descartado} descartados
            </span>
          </div>
          <VerticalBarChart
            data={funnelChartData}
            height={175}
            formatValue={(v) => `${v} leads`}
          />
          <div className="pt-2 border-t border-[#21262d] grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div>
              <div className="text-[#8b949e]">Respuesta</div>
              <div className="font-mono tabular-nums text-[#e6edf3]">{funnel.tasa_respuesta}%</div>
            </div>
            <div>
              <div className="text-[#8b949e]">Reunión</div>
              <div className="font-mono tabular-nums text-[#e6edf3]">{funnel.tasa_reunion}%</div>
            </div>
            <div>
              <div className="text-[#8b949e]">Oportunidad</div>
              <div className="font-mono tabular-nums text-[#e6edf3]">{funnel.tasa_opp}%</div>
            </div>
            <div>
              <div className="text-[#8b949e]">Cierre</div>
              <div className="font-mono tabular-nums text-[#e6edf3]">{funnel.tasa_cierre}%</div>
            </div>
          </div>
        </div>
      </section>

      {/* Stale leads */}
      <section className="space-y-3">
        <div className="flex items-baseline justify-between">
          <h2 className="text-base font-semibold text-[#e6edf3]">
            Leads fríos (&gt;14 días sin toque)
          </h2>
          <span className="font-mono text-xs tabular-nums text-[#8b949e]">
            {stale.length} cuentas
          </span>
        </div>

        {stale.length > 0 ? (
          <div className="border border-[#30363d] rounded-lg overflow-hidden bg-[#161b22]">
            <div className="max-h-60 overflow-y-auto overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead className="sticky top-0 bg-[#161b22] border-b border-[#30363d] text-xs text-[#8b949e]">
                  <tr>
                    <th className="px-4 py-2 font-medium">Empresa</th>
                    <th className="px-4 py-2 font-medium">Contacto</th>
                    <th className="px-4 py-2 font-medium">Etapa</th>
                    <th className="px-4 py-2 font-medium text-right">Último toque</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#21262d]">
                  {stale.map((l) => (
                    <tr key={l.uid} className="hover:bg-[#1c2128] transition-colors">
                      <td className="px-4 py-2 text-[#e6edf3]">{l.company}</td>
                      <td className="px-4 py-2 text-[#c9d1d9]">{l.contact}</td>
                      <td className="px-4 py-2 font-mono text-xs text-[#8b949e]">{l.stage}</td>
                      <td className="px-4 py-2 font-mono text-xs tabular-nums text-right text-[#d29922]">
                        {l.last_touch}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <div className="border border-[#30363d] rounded-lg px-4 py-3.5 bg-[#161b22] text-sm text-[#3fb950]">
            Ninguno (o sin fechas). Cadencia impecable.
          </div>
        )}
      </section>

      {/* Full filterable directory */}
      <section className="space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {OUTBOUND_STAGES.map((st) => {
              const active = stageFilter.includes(st);
              return (
                <button
                  key={st}
                  type="button"
                  onClick={() => toggleStage(st)}
                  className={`px-2.5 py-1 rounded text-xs font-mono border transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#21262d] border-[#3fb950]/70 text-[#e6edf3]'
                      : 'bg-[#0d1117] border-[#30363d] text-[#8b949e] hover:text-[#e6edf3]'
                  }`}
                >
                  {st}
                </button>
              );
            })}
          </div>
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar empresa, contacto o sector..."
            className="w-full lg:w-72 rounded-md bg-[#161b22] border border-[#30363d] px-3 py-1.5 text-xs text-[#e6edf3] placeholder:text-[#6e7681] focus:outline-none focus:border-[#3fb950]"
          />
        </div>

        <div className="border border-[#30363d] rounded-lg overflow-hidden bg-[#161b22]">
          <div className="max-h-96 overflow-y-auto overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead className="sticky top-0 bg-[#161b22] border-b border-[#30363d] text-xs text-[#8b949e]">
                <tr>
                  <th className="px-4 py-2 font-medium">Empresa</th>
                  <th className="px-4 py-2 font-medium">Contacto</th>
                  <th className="px-4 py-2 font-medium">Sector</th>
                  <th className="px-4 py-2 font-medium text-right">ARR EUR</th>
                  <th className="px-4 py-2 font-medium">Etapa</th>
                  <th className="px-4 py-2 font-medium text-right">Último toque</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#21262d]">
                {filteredLeads.map((l) => (
                  <tr key={l.uid} className="hover:bg-[#1c2128] transition-colors">
                    <td className="px-4 py-2 text-[#e6edf3] whitespace-nowrap">{l.company}</td>
                    <td className="px-4 py-2 text-[#c9d1d9] whitespace-nowrap">{l.contact}</td>
                    <td className="px-4 py-2 text-[#8b949e]">{l.sector}</td>
                    <td className="px-4 py-2 font-mono text-xs tabular-nums text-right text-[#c9d1d9]">
                      {l.arr !== null ? `€${Math.round(l.arr).toLocaleString('es-ES')}` : '—'}
                    </td>
                    <td className="px-4 py-1.5">
                      <select
                        value={l.stage}
                        onChange={(e) =>
                          onUpdateLeadStage(l.uid, e.target.value as OutboundStage)
                        }
                        aria-label={`Cambiar etapa de ${l.company}`}
                        className="rounded bg-[#0d1117] border border-[#30363d] px-2 py-0.5 text-xs font-mono text-[#e6edf3] focus:outline-none focus:border-[#3fb950] cursor-pointer"
                      >
                        {OUTBOUND_STAGES.map((st) => (
                          <option key={st} value={st}>{st}</option>
                        ))}
                      </select>
                    </td>
                    <td className="px-4 py-2 font-mono text-xs tabular-nums text-right text-[#8b949e] whitespace-nowrap">
                      {l.last_touch ?? '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
}
