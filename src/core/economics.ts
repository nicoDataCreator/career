export interface EconomicsResult {
  revenue: number;
  costs: number;
  margin: number;
  pct: number;
  breakeven: number | null;
  breakdown: Array<{ label: string; value: number }>;
}

export function computeEconomics(
  orders: number,
  pickFee: number,
  shipPrice: number,
  shipCost: number,
  storageM3: number,
  storageRate: number,
  labor: number,
  packaging: number,
  fixed: number
): EconomicsResult {
  const storageRev = storageM3 * storageRate * 4.33;
  const revenue = orders * (pickFee + shipPrice) + storageRev;
  const costs = orders * (shipCost + labor + packaging) + fixed;
  const margin = revenue - costs;
  const pct = revenue ? (100 * margin) / revenue : 0;
  const contrib = pickFee + shipPrice - shipCost - labor - packaging;
  const breakeven =
    contrib > 0 ? Math.max(0, Math.ceil((fixed - storageRev) / contrib)) : null;

  const breakdown = [
    { label: 'Pick&pack', value: orders * pickFee },
    { label: 'Envío facturado', value: orders * shipPrice },
    { label: 'Storage', value: storageRev },
    { label: 'Carrier', value: -orders * shipCost },
    { label: 'Labor+packaging', value: -orders * (labor + packaging) },
    { label: 'Fijos', value: -fixed },
  ];

  return { revenue, costs, margin, pct, breakeven, breakdown };
}
