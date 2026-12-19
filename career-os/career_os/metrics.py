# -*- coding: utf-8 -*-
"""Marcador dual, follow-ups y film session. Sin dependencia de Streamlit."""
import datetime as dt
import math
from . import config as cfg

def scoreboard(con):
    hoy = dt.date.today()
    w = con.execute("SELECT * FROM weekly_log ORDER BY week_start").fetchall()
    tot = lambda r: r["h_form"] + r["h_casos"] + r["h_red"] + r["h_busqueda"]
    horas = sum(map(tot, w)); ge12 = sum(tot(r) >= 12 for r in w); streak = 0
    for r in w[::-1]:
        if tot(r) >= 12: streak += 1
        else: break
    n = lambda q: con.execute(q).fetchone()[0]
    cur = dict(con.execute("SELECT estado, COUNT(*) FROM curriculum GROUP BY estado").fetchall())
    s = {"hoy": hoy, "dias": (cfg.DEADLINE - hoy).days, "semanas": len(w), "horas": horas,
         "ge12": ge12, "streak": streak,
         "convos": n("SELECT COALESCE(SUM(convos),0) FROM weekly_log"),
         "casos": n("SELECT COALESCE(SUM(casos),0) FROM weekly_log"),
         "contactos": n("SELECT COUNT(*) FROM contacts"),
         "empresas": n("SELECT COUNT(*) FROM companies"),
         "finales": n("SELECT COUNT(*) FROM opportunities WHERE stage IN ('final','oferta')"),
         "oferta": n(f"SELECT COUNT(*) FROM opportunities WHERE stage='oferta' AND ote_max>={cfg.OTE_META} AND fixed>={cfg.FIJO_MIN}"),
         "dom": cur.get("dominado", 0), "curso": cur.get("en_curso", 0), "units": sum(cur.values()),
         "quota": (w[-1]["quota"] if w else None)}
    s["pace"] = max(0, cfg.H_META - horas) / max(1, s["dias"] // 7)
    s["pct12"] = round(100 * ge12 / len(w)) if w else 0
    return s

def followups(con):
    return con.execute(
        "SELECT name, company, next_action, next_date FROM contacts "
        "WHERE next_date IS NOT NULL AND next_date<=? ORDER BY next_date",
        (dt.date.today().isoformat(),)).fetchall()

def report(con):
    s = scoreboard(con); L = []; add = L.append
    flag = lambda ok, warn: "🟢" if ok else ("🟡" if warn else "🔴")
    add(f"# 🏉 FILM SESSION — {s['hoy']}")
    add(f"**Dias para el fichaje: {s['dias']}** · Ritmo necesario: {s['pace']:.1f} h/sem (meta 12–14)")
    add("\n## PROCESO (100% controlable)")
    add(f"- Horas: {s['horas']}/{cfg.H_META} · Semanas ≥12h: {s['ge12']}/{s['semanas']} ({s['pct12']}%) {flag(s['pct12']>=85, s['pct12']>=60)} · Racha: {s['streak']}")
    dc = (cfg.D_CONTACTOS - s["hoy"]).days
    need = math.ceil(max(0, cfg.C_META - s["contactos"]) / max(1, math.ceil(dc / 7))) if dc > 0 else max(0, cfg.C_META - s["contactos"])
    add(f"- Contactos: {s['contactos']}/{cfg.C_META} antes del 15-ene ({dc} dias) → carga {need}/semana {flag(s['contactos']>=cfg.C_META, s['contactos']>=10)}")
    add(f"- Empresas: {s['empresas']}/{cfg.E_META} antes del 30-jun {flag(s['empresas']>=cfg.E_META, s['empresas']>=16)}")
    if s["hoy"] < cfg.D_SCOUT:
        add(f"- Scouting: {s['convos']} conversaciones ⚪ (meta 2/sem arranca el 1-abr)")
    else:
        add(f"- Scouting: {s['convos']} conversaciones {flag(s['convos']>=2, s['convos']>=1)} (meta 2/sem)")
    add(f"- Casos documentados: {s['casos']}/{cfg.K_META} (1/semana)")
    add("\n## RESULTADO (influenciable — se revisa, no se sufre)")
    add(f"- Quota ultimo registro: {s['quota'] if s['quota'] is not None else '—'}% (meta ≥100% trimestral)")
    add(f"- Finales: {s['finales']}/{cfg.F_META} antes del 31-oct · Oferta ≥{cfg.OTE_META//1000}k (fijo ≥{cfg.FIJO_MIN//1000}k): {'✅' if s['oferta'] else 'pendiente'}")
    add(f"\n## DIPLOMA SIMULADO: {s['dom']}/{s['units']} dominadas · {s['curso']} en curso")
    add("\n## ⚠️ FOLLOW-UPS VENCIDOS")
    fu = followups(con)
    for f in fu:
        add(f"- {f['name']} ({f['company']}) → {f['next_action']} [vencia {f['next_date']}]")
    if not fu: add("- Sin vencidos. ✅")
    return "\n".join(L)
