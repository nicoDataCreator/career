#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Sincroniza tu base de outbound (Google Sheets) al SQLite LOCAL. Nunca a la demo publica."""
import argparse, os
from career_os import db, outbound as ob

def main():
    ap = argparse.ArgumentParser(description="Outbound -> Career OS (local)")
    ap.add_argument("--csv", help="ruta al CSV descargado de Sheets")
    ap.add_argument("--url", action="store_true", help="fetch por URL (solo si la sheet es visible por enlace)")
    ap.add_argument("--live", action="store_true", help="Google Sheets API via service account (recomendado)")
    ap.add_argument("--sheet", default=None, help="ID de la sheet (o env CAREER_OS_SHEET)")
    ap.add_argument("--gid", type=int, default=ob.GID)
    ap.add_argument("--inspect", action="store_true", help="solo encabezados + mapeo sugerido, sin importar")
    a = ap.parse_args()
    if a.csv: rows = ob.read_csv(a.csv)
    elif a.live: rows = ob.fetch_live(sheet_id=a.sheet, gid=a.gid)
    elif a.url: rows = ob.fetch_url(sheet_id=a.sheet, gid=a.gid)
    else: ap.error("usa --live (recomendado), --csv archivo.csv o --url")
    if not rows: print("CSV vacio."); return
    headers = list(rows[0].keys())
    mp = ob.detect_mapping(headers)
    print("Encabezados:", headers)
    print("Mapeo sugerido:", mp)
    faltan = [c for c in ("company", "status") if c not in mp]
    if faltan: print("AVISO criticos sin mapear:", faltan, "-> edita COLUMN_OVERRIDES en career_os/outbound.py")
    if a.inspect: return
    os.makedirs("data", exist_ok=True)
    con = db.connect("data/career_os.db")
    s = ob.upsert(con, rows)
    print(f"Filas: {s['filas']} - Nuevos: {s['nuevos']} - Actualizados: {s['actualizados']} - Sin UID: {s['sin_uid']}")
    if s["sin_mapear"]: print("Estados sin mapear (anadir a STATUS_MAP):", s["sin_mapear"])
    f = ob.funnel(con)
    print(f"Embudo: contactados {f['contactados']} -> respuestas {f['respondieron']} ({f['tasa_respuesta']}%) -> reuniones {f['reuniones']} ({f['tasa_reunion']}%) -> opps {f['oportunidades']} -> clientes {f['clientes']}")

if __name__ == "__main__": main()
