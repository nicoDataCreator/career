import { ExternalLink } from 'lucide-react';
import { DELIVERABLE_STATES } from '../core/config';
import { Deliverable, DeliverableStatus } from '../core/types';

interface EntregablesViewProps {
  deliverables: Deliverable[];
  onUpdateDeliverable: (id: number, patch: Partial<Pick<Deliverable, 'estado' | 'url'>>) => void;
}

export function EntregablesView({ deliverables, onUpdateDeliverable }: EntregablesViewProps) {
  const sorted = [...deliverables].sort((a, b) => a.fecha.localeCompare(b.fecha));
  const doneCount = deliverables.filter((d) => d.estado === 'hecho').length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-2">
        <p className="text-sm text-[#8b949e]">
          Cada entregable es una pieza de portfolio: evidencia &gt; título.
        </p>
        <span className="font-mono text-xs tabular-nums text-[#8b949e]">
          {doneCount}/{deliverables.length} hechos
        </span>
      </div>

      <div className="border border-[#30363d] rounded-lg overflow-hidden bg-[#161b22]">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-[#30363d] text-xs text-[#8b949e] bg-[#0d1117]/40">
                <th className="px-4 py-2.5 font-medium">Entregable</th>
                <th className="px-4 py-2.5 font-medium whitespace-nowrap">Fecha objetivo</th>
                <th className="px-4 py-2.5 font-medium">Estado</th>
                <th className="px-4 py-2.5 font-medium">URL evidencia</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#21262d]">
              {sorted.map((d) => {
                const safeHref =
                  d.url && /^https?:\/\//i.test(d.url.trim()) ? d.url.trim() : null;
                return (
                  <tr key={d.id} className="hover:bg-[#1c2128] transition-colors">
                    <td className="px-4 py-2.5 text-[#e6edf3]">{d.nombre}</td>
                    <td className="px-4 py-2.5 font-mono text-xs tabular-nums text-[#8b949e] whitespace-nowrap">
                      {d.fecha}
                    </td>
                    <td className="px-4 py-2">
                      <select
                        value={d.estado}
                        onChange={(e) =>
                          onUpdateDeliverable(d.id, { estado: e.target.value as DeliverableStatus })
                        }
                        aria-label={`Estado de ${d.nombre}`}
                        className={`rounded bg-[#0d1117] border px-2 py-1 text-xs font-mono focus:outline-none focus:border-[#3fb950] cursor-pointer ${
                          d.estado === 'hecho'
                            ? 'border-[#3fb950]/70 text-[#3fb950]'
                            : d.estado === 'en_curso'
                            ? 'border-[#d29922]/70 text-[#d29922]'
                            : 'border-[#30363d] text-[#8b949e]'
                        }`}
                      >
                        {DELIVERABLE_STATES.map((st) => (
                          <option key={st} value={st} className="text-[#e6edf3] bg-[#0d1117]">
                            {st}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-4 py-2">
                      <div className="flex items-center gap-2">
                        <input
                          type="url"
                          value={d.url}
                          placeholder="https://..."
                          onChange={(e) => onUpdateDeliverable(d.id, { url: e.target.value })}
                          className="w-full min-w-[200px] rounded bg-[#0d1117] border border-[#30363d] px-2.5 py-1 text-xs font-mono text-[#e6edf3] placeholder:text-[#6e7681] focus:outline-none focus:border-[#3fb950]"
                        />
                        {safeHref && (
                          <a
                            href={safeHref}
                            target="_blank"
                            rel="noreferrer"
                            className="text-[#8b949e] hover:text-[#3fb950] transition-colors shrink-0"
                            aria-label={`Abrir evidencia de ${d.nombre}`}
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
