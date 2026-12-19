# -*- coding: utf-8 -*-
"""Unit economics de fulfillment: contribution margin por cuenta (modelo simplificado)."""
import math

def compute(orders, pick_fee, ship_price, ship_cost, storage_m3, storage_rate, labor, packaging, fixed):
    storage_rev = storage_m3 * storage_rate * 4.33
    revenue = orders * (pick_fee + ship_price) + storage_rev
    costs = orders * (ship_cost + labor + packaging) + fixed
    margin = revenue - costs
    pct = 100 * margin / revenue if revenue else 0.0
    contrib = pick_fee + ship_price - ship_cost - labor - packaging
    breakeven = max(0, math.ceil((fixed - storage_rev) / contrib)) if contrib > 0 else None
    breakdown = {"Pick&pack": orders * pick_fee, "Envio facturado": orders * ship_price,
                 "Storage": storage_rev, "Carrier": -orders * ship_cost,
                 "Labor+packaging": -orders * (labor + packaging), "Fijos": -fixed}
    return {"revenue": revenue, "costs": costs, "margin": margin, "pct": pct,
            "breakeven": breakeven, "breakdown": breakdown}
