import { useState } from 'react';
import { computeEconomics } from '../core/economics';
import { DivergingBarChart } from './Charts';

export function EconomicsView() {
  const [orders, setOrders] = useState(3000);
  const [pick, setPick] = useState(2.5);
  const [labor, setLabor] = useState(1.05);
  const [shipPrice, setShipPrice] = useState(4.9);
  const [shipCost, setShipCost] = useState(3.8);
  const [packaging, setPackaging] = useState(0.35);
  const [m3, setM3] = useState(12);
  const [rate, setRate] = useState(6.0);
  const [fixed, setFixed] = useState(1800);

  const res = computeEconomics(
    orders,
    pick,
    shipPrice,
    shipCost,
    m3,
    rate,
    labor,
    packaging,
    fixed
  );

  const sensitivity = [0.8, 1.0, 1.2].map((factor) => {
    const ped = Math.trunc(orders * factor);
    const rr = computeEconomics(ped, pick, shipPrice, shipCost, m3, rate, labor, packaging, fixed);
    return {
      volumen: `${Math.round(factor * 100)}%`,
      pedidos: ped,
      margen: Math.round(rr.margin),
      pct: Math.round(rr.pct * 10) / 10,
    };
  });

  const sliders = [
    { label: 'Pedidos/mes', value: orders, min: 500, max: 20000, step: 500, fmt: (v: number) => v.toLocaleString('es-ES'), set: setOrders },
    { label: 'Precio envío EUR/ped.', value: shipPrice, min: 2, max: 10, step: 0.1, fmt: (v: number) => `€${v.toFixed(2)}`, set: setShipPrice },
    { label: 'm³ almacenados', value: m3, min: 1, max: 100, step: 1, fmt: (v: number) => `${v} m³`, set: setM3 },
    { label: 'Fee pick&pack EUR/ped.', value: pick, min: 1, max: 5, step: 0.1, fmt: (v: number) => `€${v.toFixed(2)}`, set: setPick },
    { label: 'Coste carrier EUR/ped.', value: shipCost, min: 2, max: 10, step: 0.1, fmt: (v: number) => `€${v.toFixed(2)}`, set: setShipCost },
    { label: 'EUR/m³/semana', value: rate, min: 2, max: 15, step: 0.5, fmt: (v: number) => `€${v.toFixed(2)}`, set: setRate },
    { label: 'Labor EUR/ped.', value: labor, min: 0.3, max: 3, step: 0.05, fmt: (v: number) => `€${v.toFixed(2)}`, set: setLabor },
    { label: 'Packaging EUR/ped.', value: packaging, min: 0.1, max: 1.5, step: 0.05, fmt: (v: number) => `€${v.toFixed(2)}`, set: setPackaging },
    { label: 'Fijos imputados EUR/mes', value: fixed, min: 0, max: 10000, step: 100, fmt: (v: number) => `€${v.toLocaleString('es-ES')}`, set: setFixed },
  ];

  return (
    <div className="space-y-6">
      <p className="text-sm text-[#8b949e]">
        Contribution margin por cuenta de fulfillment (modelo simplificado, teaser v0.3). Datos sintéticos.
      </p>

      {/* Parameter sliders */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-x-8 gap-y-5 bg-[#161b22] border border-[#30363d] rounded-lg p-5">
        {sliders.map((sl) => (
          <label key={sl.label} className="space-y-2 block">
            <div className="flex items-baseline justify-between text-xs gap-2">
              <span className="text-[#c9d1d9]">{sl.label}</span>
              <span className="font-mono tabular-nums text-[#e6edf3] font-medium">
                {sl.fmt(sl.value)}
              </span>
            </div>
            <input
              type="range"
              min={sl.min}
              max={sl.max}
              step={sl.step}
              value={sl.value}
              onChange={(e) => sl.set(Number(e.target.value))}
              className="w-full"
            />
          </label>
        ))}
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 border border-[#30363d] rounded-lg overflow-hidden bg-[#161b22]">
        <div className="p-4 sm:p-5">
          <div className="text-xs text-[#8b949e]">Ingresos EUR/mes</div>
          <div className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-[#e6edf3]">
            €{Math.round(res.revenue).toLocaleString('es-ES')}
          </div>
        </div>
        <div className="p-4 sm:p-5 border-l border-[#21262d]">
          <div className="text-xs text-[#8b949e]">Costes EUR/mes</div>
          <div className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-[#e6edf3]">
            €{Math.round(res.costs).toLocaleString('es-ES')}
          </div>
        </div>
        <div className="p-4 sm:p-5 border-t lg:border-t-0 lg:border-l border-[#21262d]">
          <div className="text-xs text-[#8b949e]">Margen EUR/mes</div>
          <div
            className={`mt-1.5 font-mono text-2xl font-semibold tabular-nums ${
              res.margin >= 0 ? 'text-[#3fb950]' : 'text-[#f85149]'
            }`}
          >
            €{Math.round(res.margin).toLocaleString('es-ES')}
          </div>
          <div className="mt-1 font-mono text-xs tabular-nums text-[#8b949e]">
            {res.pct.toFixed(1)}% margen
          </div>
        </div>
        <div className="p-4 sm:p-5 border-t border-l lg:border-t-0 border-[#21262d]">
          <div className="text-xs text-[#8b949e]">Break-even</div>
          <div className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-[#e6edf3]">
            {res.breakeven !== null ? `${res.breakeven.toLocaleString('es-ES')}` : 'n/a'}
          </div>
          <div className="mt-1 font-mono text-xs text-[#8b949e]">
            {res.breakeven !== null ? 'pedidos/mes' : 'contribución ≤ 0'}
          </div>
        </div>
      </div>

      {/* Breakdown & Sensitivity */}
      <div className="grid grid-cols-1 xl:grid-cols-[1.35fr_1fr] gap-6 items-start">
        <div className="bg-[#161b22] border border-[#30363d] rounded-lg p-5 space-y-4">
          <h2 className="text-base font-semibold text-[#e6edf3]">Desglose mensual</h2>
          <DivergingBarChart data={res.breakdown} />
        </div>

        <div className="bg-[#161b22] border border-[#30363d] rounded-lg overflow-hidden">
          <div className="px-5 py-4 border-b border-[#21262d]">
            <h2 className="text-base font-semibold text-[#e6edf3]">Sensibilidad ±20%</h2>
          </div>
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-[#30363d] text-xs text-[#8b949e] bg-[#0d1117]/40">
                <th className="px-4 py-2.5 font-medium">Volumen</th>
                <th className="px-4 py-2.5 font-medium text-right">Pedidos</th>
                <th className="px-4 py-2.5 font-medium text-right">Margen EUR</th>
                <th className="px-4 py-2.5 font-medium text-right">Margen %</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#21262d]">
              {sensitivity.map((row) => (
                <tr key={row.volumen} className="hover:bg-[#1c2128] transition-colors">
                  <td className="px-4 py-2.5 font-mono text-xs text-[#e6edf3]">{row.volumen}</td>
                  <td className="px-4 py-2.5 font-mono text-xs tabular-nums text-right text-[#c9d1d9]">
                    {row.pedidos.toLocaleString('es-ES')}
                  </td>
                  <td
                    className={`px-4 py-2.5 font-mono text-xs tabular-nums text-right ${
                      row.margen >= 0 ? 'text-[#3fb950]' : 'text-[#f85149]'
                    }`}
                  >
                    €{row.margen.toLocaleString('es-ES')}
                  </td>
                  <td className="px-4 py-2.5 font-mono text-xs tabular-nums text-right text-[#8b949e]">
                    {row.pct.toFixed(1)}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="px-5 py-3 text-xs text-[#8b949e] border-t border-[#21262d]">
            El margen de fulfillment vive en el volumen y el coste por pedido. Aquí se negocia con datos, no con intuición.
          </p>
        </div>
      </div>
    </div>
  );
}
