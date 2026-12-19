import { useState } from 'react';

export interface SimpleBarDatum {
  label: string;
  sublabel?: string;
  value: number;
  color?: string;
}

export function VerticalBarChart({
  data,
  height = 200,
  targetLine,
  targetLabel,
  formatValue = (v) => String(v),
}: {
  data: SimpleBarDatum[];
  height?: number;
  targetLine?: number;
  targetLabel?: string;
  formatValue?: (v: number) => string;
}) {
  const [hovered, setHovered] = useState<number | null>(null);
  const maxVal = Math.max(targetLine ?? 0, ...data.map((d) => d.value), 1) * 1.15;
  const targetPct = targetLine !== undefined ? (targetLine / maxVal) * 100 : null;

  return (
    <div className="relative w-full select-none">
      <div className="relative flex items-end gap-2 sm:gap-3 pt-6 pb-1" style={{ height }}>
        {targetPct !== null && (
          <div
            className="pointer-events-none absolute left-0 right-0 border-t border-dashed border-[#3fb950]/60 flex justify-end"
            style={{ bottom: `${targetPct}%` }}
          >
            {targetLabel && (
              <span className="-translate-y-full pb-0.5 text-[11px] font-mono tabular-nums text-[#3fb950]">
                {targetLabel}
              </span>
            )}
          </div>
        )}

        {data.map((d, idx) => {
          const pct = Math.max(2, (d.value / maxVal) * 100);
          const isHov = hovered === idx;
          const isAtTarget = targetLine !== undefined && d.value >= targetLine;
          const barColor =
            d.color ?? (targetLine !== undefined ? (isAtTarget ? '#3fb950' : '#484f58') : '#3fb950');

          return (
            <div
              key={`${d.label}-${idx}`}
              className="relative flex-1 h-full flex flex-col justify-end items-center group cursor-pointer"
              onMouseEnter={() => setHovered(idx)}
              onMouseLeave={() => setHovered(null)}
            >
              {isHov && (
                <div className="absolute -top-1 left-1/2 -translate-x-1/2 -translate-y-full z-10 whitespace-nowrap rounded bg-[#1c2128] border border-[#30363d] px-2.5 py-1 text-xs font-mono tabular-nums text-[#e6edf3] shadow-lg pointer-events-none">
                  <div className="font-semibold">{formatValue(d.value)}</div>
                  {d.sublabel && <div className="text-[11px] text-[#8b949e]">{d.sublabel}</div>}
                </div>
              )}
              <div
                className="w-full max-w-[44px] rounded-t transition-all duration-150"
                style={{
                  height: `${pct}%`,
                  backgroundColor: barColor,
                  opacity: hovered === null || isHov ? 1 : 0.45,
                }}
              />
            </div>
          );
        })}
      </div>

      <div className="flex items-center gap-2 sm:gap-3 border-t border-[#30363d] pt-2">
        {data.map((d, idx) => (
          <div
            key={`lbl-${d.label}-${idx}`}
            className="flex-1 text-center text-[11px] font-mono tabular-nums text-[#8b949e] truncate"
            title={d.sublabel ?? d.label}
          >
            {d.label}
          </div>
        ))}
      </div>
    </div>
  );
}

export function DivergingBarChart({
  data,
  formatValue = (v) => `${v >= 0 ? '+' : ''}€${Math.round(v).toLocaleString('es-ES')}`,
}: {
  data: Array<{ label: string; value: number }>;
  formatValue?: (v: number) => string;
}) {
  const maxAbs = Math.max(...data.map((d) => Math.abs(d.value)), 1);

  return (
    <div className="space-y-3">
      {data.map((d) => {
        const isPos = d.value >= 0;
        const pct = Math.min(100, (Math.abs(d.value) / maxAbs) * 100);
        return (
          <div key={d.label} className="grid grid-cols-[120px_1fr_92px] sm:grid-cols-[140px_1fr_104px] items-center gap-3">
            <span className="text-xs text-[#c9d1d9] truncate">{d.label}</span>
            <div className="relative h-5 flex items-center">
              <div className="absolute left-1/2 top-0 bottom-0 w-px bg-[#30363d]" />
              <div className="w-1/2 h-full flex justify-end items-center pr-0">
                {!isPos && (
                  <div
                    className="h-3.5 rounded-l bg-[#f85149]/85 transition-all duration-150"
                    style={{ width: `${pct}%` }}
                  />
                )}
              </div>
              <div className="w-1/2 h-full flex justify-start items-center pl-0">
                {isPos && (
                  <div
                    className="h-3.5 rounded-r bg-[#3fb950]/90 transition-all duration-150"
                    style={{ width: `${pct}%` }}
                  />
                )}
              </div>
            </div>
            <span
              className={`text-right font-mono text-xs tabular-nums ${
                isPos ? 'text-[#3fb950]' : 'text-[#f85149]'
              }`}
            >
              {formatValue(d.value)}
            </span>
          </div>
        );
      })}
    </div>
  );
}

export function HorizontalBarChart({
  data,
  formatValue = (v) => v.toLocaleString('es-ES'),
  color = '#3fb950',
}: {
  data: Array<{ label: string; value: number; meta?: string }>;
  formatValue?: (v: number) => string;
  color?: string;
}) {
  const maxVal = Math.max(...data.map((d) => d.value), 1);

  return (
    <div className="space-y-3">
      {data.map((d) => {
        const pct = Math.max(2, (d.value / maxVal) * 100);
        return (
          <div key={d.label} className="space-y-1">
            <div className="flex items-baseline justify-between gap-2 text-xs">
              <span className="text-[#e6edf3] truncate">
                {d.label}
                {d.meta && <span className="ml-2 text-[#8b949e] font-mono tabular-nums">{d.meta}</span>}
              </span>
              <span className="font-mono tabular-nums text-[#8b949e] shrink-0">
                {formatValue(d.value)}
              </span>
            </div>
            <div className="h-2 w-full rounded bg-[#21262d] overflow-hidden">
              <div
                className="h-full rounded transition-all duration-150"
                style={{ width: `${pct}%`, backgroundColor: color }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
