import { useMemo, useState } from 'react';
import { CURRICULUM_STATES } from '../core/config';
import { CurriculumItem, CurriculumStatus } from '../core/types';

interface DiplomaViewProps {
  curriculum: CurriculumItem[];
  onUpdateStatus: (id: number, status: CurriculumStatus) => void;
}

export function DiplomaView({ curriculum, onUpdateStatus }: DiplomaViewProps) {
  const [moduleFilter, setModuleFilter] = useState<string>('todos');

  const modules = useMemo(() => {
    const map = new Map<string, { modulo: string; n: number; d: number; c: number }>();
    for (const u of curriculum) {
      const curr = map.get(u.modulo) ?? { modulo: u.modulo, n: 0, d: 0, c: 0 };
      curr.n++;
      if (u.estado === 'dominado') curr.d++;
      if (u.estado === 'en_curso') curr.c++;
      map.set(u.modulo, curr);
    }
    return Array.from(map.values());
  }, [curriculum]);

  const filtered =
    moduleFilter === 'todos'
      ? curriculum
      : curriculum.filter((u) => u.modulo === moduleFilter);

  return (
    <div className="space-y-6">
      <p className="text-sm text-[#8b949e]">
        Regla: una unidad pasa a <span className="text-[#e6edf3] font-mono">dominado</span> solo con entregable + teach-back de 5 min sin notas + respuesta a «¿cuándo NO aplica?».
      </p>

      {/* Module progress summary */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4 bg-[#161b22] border border-[#30363d] rounded-lg p-5">
        {modules.map((m) => {
          const pct = Math.round((100 * (m.d + 0.5 * m.c)) / m.n);
          return (
            <div key={m.modulo} className="space-y-1.5">
              <div className="flex items-baseline justify-between gap-2 text-xs">
                <button
                  type="button"
                  onClick={() =>
                    setModuleFilter((prev) => (prev === m.modulo ? 'todos' : m.modulo))
                  }
                  className="text-left text-[#e6edf3] hover:text-[#3fb950] transition-colors cursor-pointer"
                >
                  {m.modulo}
                </button>
                <span className="font-mono tabular-nums text-[#8b949e] shrink-0">
                  {m.d}/{m.n} dominadas{m.c ? ` · ${m.c} en curso` : ''}
                </span>
              </div>
              <div className="h-2 w-full rounded bg-[#21262d] overflow-hidden">
                <div
                  className="h-full rounded bg-[#3fb950] transition-all duration-150"
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* Filter control */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs text-[#8b949e] mr-1">Módulo:</span>
        <select
          value={moduleFilter}
          onChange={(e) => setModuleFilter(e.target.value)}
          className="rounded-md bg-[#161b22] border border-[#30363d] px-3 py-1.5 text-xs text-[#e6edf3] focus:outline-none focus:border-[#3fb950] cursor-pointer"
        >
          <option value="todos">Todos los módulos ({curriculum.length})</option>
          {modules.map((m) => (
            <option key={m.modulo} value={m.modulo}>
              {m.modulo} ({m.n})
            </option>
          ))}
        </select>
      </div>

      {/* Editable curriculum table */}
      <div className="border border-[#30363d] rounded-lg overflow-hidden bg-[#161b22]">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-[#30363d] text-xs text-[#8b949e] bg-[#0d1117]/40">
                <th className="px-4 py-2.5 font-medium">Módulo</th>
                <th className="px-4 py-2.5 font-medium">Unidad</th>
                <th className="px-4 py-2.5 font-medium">Área</th>
                <th className="px-4 py-2.5 font-medium">Trimestre</th>
                <th className="px-4 py-2.5 font-medium">Estado</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#21262d]">
              {filtered.map((u) => (
                <tr key={u.id} className="hover:bg-[#1c2128] transition-colors">
                  <td className="px-4 py-2.5 text-xs text-[#8b949e] whitespace-nowrap">{u.modulo}</td>
                  <td className="px-4 py-2.5 text-[#e6edf3]">{u.unidad}</td>
                  <td className="px-4 py-2.5 text-xs text-[#c9d1d9] whitespace-nowrap">{u.area}</td>
                  <td className="px-4 py-2.5 font-mono text-xs text-[#8b949e]">{u.trimestre}</td>
                  <td className="px-4 py-2">
                    <select
                      value={u.estado}
                      onChange={(e) => onUpdateStatus(u.id, e.target.value as CurriculumStatus)}
                      aria-label={`Estado de ${u.unidad}`}
                      className={`rounded bg-[#0d1117] border px-2 py-1 text-xs font-mono focus:outline-none focus:border-[#3fb950] cursor-pointer ${
                        u.estado === 'dominado'
                          ? 'border-[#3fb950]/70 text-[#3fb950]'
                          : u.estado === 'en_curso'
                          ? 'border-[#d29922]/70 text-[#d29922]'
                          : 'border-[#30363d] text-[#8b949e]'
                      }`}
                    >
                      {CURRICULUM_STATES.map((st) => (
                        <option key={st} value={st} className="text-[#e6edf3] bg-[#0d1117]">
                          {st}
                        </option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
