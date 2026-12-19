#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""crear_career_os.py — Genera el repo Career OS v0.2.2 completo + ZIP en tu maquina.
Uso:  python3 crear_career_os.py
Solo libreria estandar (no instala nada). Resultado:
  ./career-os/            -> repo completo listo para git push
  ./career_os_v0.2.2.zip  -> el ZIP que pediste
  verificacion automatica del nucleo (9/9 checks)
"""
import pathlib, sys, zipfile

FILES = {}
FILES["requirements.txt"] = r'''streamlit>=1.36
pandas>=2.0
gspread>=6.0
google-auth>=2.0
pytest>=7.0
'''

FILES[".gitignore"] = r'''# Datos reales y credenciales (NUNCA commitear)
data/
secrets/
.streamlit/secrets.toml
*.db

# Python
__pycache__/
*.pyc
*.pyo
.venv/
.pytest_cache/
*.egg-info/

# IDE
.vscode/
.idea/
'''

FILES[".streamlit/config.toml"] = r'''[theme]
primaryColor = "#3fb950"
backgroundColor = "#0d1117"
secondaryBackgroundColor = "#161b22"
textColor = "#e6edf3"

[server]
headless = true
'''

FILES[".streamlit/secrets.toml.example"] = r'''# COPIA este archivo como .streamlit/secrets.toml (gitignored). SOLO en local.
# La demo publica NO usa estos secretos (datos sinteticos).

[gcp_service_account]
type = "service_account"
project_id = "tu-proyecto"
private_key_id = "..."
private_key = "-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"
client_email = "career-os-reader@tu-proyecto.iam.gserviceaccount.com"
client_id = "..."
auth_uri = "https://accounts.google.com/o/oauth2/auth"
token_uri = "https://oauth2.googleapis.com/token"
auth_provider_x509_cert_url = "https://www.googleapis.com/oauth2/v1/certs"
client_x509_cert_url = "https://www.googleapis.com/robot/v1/metadata/x509/..."
'''

FILES["career_os/__init__.py"] = r''''''

FILES["tests/__init__.py"] = r''''''

FILES["career_os/config.py"] = r'''# -*- coding: utf-8 -*-
"""Metas de la Operacion Fichaje."""
import datetime as dt

DEADLINE = dt.date(2027, 12, 19)
H_META, C_META, E_META, K_META, F_META = 576, 30, 25, 45, 3
D_CONTACTOS, D_SCOUT, D_FINALES = dt.date(2027, 1, 15), dt.date(2027, 4, 1), dt.date(2027, 10, 31)
OTE_META, FIJO_MIN = 70000, 50000
'''

FILES["career_os/db.py"] = r'''# -*- coding: utf-8 -*-
"""Capa de datos: SQLite local (persistente) o in-memory (demo cloud)."""
import sqlite3

SCHEMA = """
CREATE TABLE IF NOT EXISTS companies(id INTEGER PRIMARY KEY,name TEXT UNIQUE,tier INT,category TEXT,hq TEXT,es_presence TEXT,fit INT);
CREATE TABLE IF NOT EXISTS contacts(id INTEGER PRIMARY KEY,name TEXT,company TEXT,role TEXT,country TEXT,strength INT,channel TEXT,next_action TEXT,next_date TEXT);
CREATE TABLE IF NOT EXISTS interactions(id INTEGER PRIMARY KEY,contact_id INT,date TEXT,type TEXT,summary TEXT);
CREATE TABLE IF NOT EXISTS opportunities(id INTEGER PRIMARY KEY,company TEXT,role TEXT,stage TEXT,ote_min INT,ote_max INT,fixed INT,next_step TEXT,next_date TEXT,notes TEXT);
CREATE TABLE IF NOT EXISTS weekly_log(week_start TEXT PRIMARY KEY,h_form INT,h_casos INT,h_red INT,h_busqueda INT,convos INT,casos INT,quota REAL,nota TEXT);
CREATE TABLE IF NOT EXISTS curriculum(id INTEGER PRIMARY KEY,modulo TEXT,unidad TEXT,area TEXT,trimestre TEXT,estado TEXT DEFAULT 'pendiente',entregable TEXT);
CREATE TABLE IF NOT EXISTS deliverables(id INTEGER PRIMARY KEY,nombre TEXT UNIQUE,fecha TEXT,estado TEXT DEFAULT 'pendiente',url TEXT);
"""
STAGES = ["identificado", "contacto", "cafe", "proceso", "final", "oferta", "descartado"]

def connect(path=":memory:"):
    con = sqlite3.connect(path, check_same_thread=False)
    con.row_factory = sqlite3.Row
    con.executescript(SCHEMA)
    return con
'''

FILES["career_os/economics.py"] = r'''# -*- coding: utf-8 -*-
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
'''

FILES["career_os/seeds.py"] = r'''# -*- coding: utf-8 -*-
"""Datos base (instancia real) y demo sintetica (instancia publica)."""
import datetime as dt

CURRICULUM = [
 ("M1 Estrategia","01 Pyme: evolucion y propuesta de valor","Estrategia","Q1","pendiente",""),
 ("M1 Estrategia","02 Analisis externo e interno","Estrategia","Q1","pendiente",""),
 ("M1 Estrategia","03 Modelos de negocio e implantacion","Estrategia","Q1","pendiente",""),
 ("M1 Estrategia","04 Internacionalizacion","Import-Export","Q2","pendiente",""),
 ("M1 Estrategia","05 Emprendimiento","Estrategia","Q4","pendiente",""),
 ("M3 Contabilidad","11 Estrategia financiera e info contable","Costos y margenes","Q1","pendiente",""),
 ("M3 Contabilidad","12 Balance y cuenta de PyG","Costos y margenes","Q1","pendiente",""),
 ("M3 Contabilidad","13 Analisis de estados financieros","Costos y margenes","Q1","pendiente",""),
 ("M3 Contabilidad","14 Seleccion de inversiones y financiacion","Costos y margenes","Q1","pendiente",""),
 ("M3 Contabilidad","15 Control presupuestario","Costos y margenes","Q1","pendiente",""),
 ("M5 Operaciones","21 Logistica integral","Logistica","Q2","pendiente",""),
 ("M5 Operaciones","22 Gestion de la calidad","Logistica","Q2","pendiente",""),
 ("M5 Operaciones","23 El proceso logistico","Logistica","Q2","pendiente",""),
 ("M5 Operaciones","24 Transformacion digital: mkt y RRHH","Digital","Q4","pendiente",""),
 ("M5 Operaciones","25 Transformacion digital: finanzas y ops","Digital","TODOS","en_curso","Career OS v0.2.2"),
 ("M4 RRHH","16 Atraccion, seleccion y acogida","Equipos","Q3","pendiente",""),
 ("M4 RRHH","17 Evaluacion, formacion y retribucion","Equipos","Q3","pendiente",""),
 ("M4 RRHH","18 Procesos administrativos RRHH","Equipos","Q3","pendiente",""),
 ("M4 RRHH","19 Gestion del cambio y comunicacion","Equipos","Q3","pendiente",""),
 ("M4 RRHH","20 Tendencias en RRHH","Equipos","Q3","pendiente",""),
 ("M2 Marketing","06 Estrategia e investigacion de mercados","Marketing","Q4","pendiente",""),
 ("M2 Marketing","07 Marketing mix","Marketing","Q4","pendiente",""),
 ("M2 Marketing","08 Gestion comercial y tecnicas de venta","Negociacion","Q3","pendiente",""),
 ("M2 Marketing","09 Merchandising","Marketing","Q4","pendiente",""),
 ("M2 Marketing","10 Marketing digital","Marketing","Q4","pendiente",""),
 ("COMPLEMENTARIO","Gestion del tiempo y reuniones","Transversal","Q1","pendiente",""),
 ("COMPLEMENTARIO","Comunicacion efectiva","Equipos","Q3","pendiente",""),
 ("COMPLEMENTARIO","Conflictos, negociacion y cambio","Negociacion","Q3","pendiente",""),
 ("COMPLEMENTARIO","Equipo, motivacion y liderazgo","Equipos","Q3","pendiente",""),
 ("COMPLEMENTARIO","Coaching y PNL","Equipos","Q3","pendiente",""),
 ("ANEXO","Incoterms 2020","Import-Export","Q2","pendiente",""),
 ("ANEXO","Aduanas, codigos HS y landed cost","Import-Export","Q2","pendiente",""),
 ("ANEXO","MAAN y negociacion Harvard (win-win)","Negociacion","Q3","pendiente",""),
 ("ANEXO","Kofman: liderazgo consciente","Equipos","Q3","pendiente","")]

DELIVERABLES = [
 ("Career OS v0.2.2 (tracker + CRM + unit economics + outbound)","2026-12-19","hecho"),
 ("Brag doc v0 (metricas Huboo)","2027-01-09","pendiente"),
 ("Mapa 30 contactos reales","2027-01-15","pendiente"),
 ("Modelo de margen de cuenta real","2027-02-28","pendiente"),
 ("CV + LinkedIn v2 posicionados","2027-03-31","pendiente"),
 ("Lista 25 empresas objetivo","2027-06-30","pendiente"),
 ("Dossier import-export ruta real","2027-06-30","pendiente"),
 ("Playbook negociacion win-win","2027-09-30","pendiente"),
 ("Pod/proyecto liderado en Huboo","2027-09-30","pendiente"),
 ("Oferta >=70k firmada","2027-12-19","pendiente")]

REAL_COMPANIES = [
 ("sennder",2,"Digital freight","Berlin","Hub Barcelona",5),("Auctane (ShipStation/Packlink)",2,"SaaS envios","Austin","Hub Madrid",5),
 ("Sendcloud",2,"SaaS envios","Eindhoven","Remote ES",4),("project44",2,"Visibilidad supply chain","Chicago","Remote EMEA",4),
 ("Shippeo",2,"Visibilidad supply chain","Paris","Equipo Iberia",4),("Transporeon (Trimble)",2,"Procurement transporte","Ulm","Remote EMEA",3),
 ("ShippyPro",3,"SaaS envios","Florencia","Corredor IT",4),("Savino Del Bene",3,"Freight forwarder","Scandicci","6 oficinas ES",5),
 ("FERCAM",3,"Logistica integral","Bolzano","Presencia ES",3),("Amazon (Transport/AMZL)",1,"Marketplace/Logistica","Seattle","Corp Madrid",4),
 ("Maersk",1,"Integrador logistico","Copenhague","Madrid",4),("DHL Supply Chain",1,"3PL","Bonn","Madrid",4),
 ("DSV",1,"3PL/Forwarder","Hedehusene","Madrid",4),("Kuehne+Nagel",1,"Forwarder","Schindellegi","Madrid",4),
 ("Rhenus",1,"3PL","Holzwickede","Madrid",3),("Huboo (Plan B interno)",0,"Fulfillment","Bristol","Madrid",3)]

DEMO_COMPANIES = [
 ("NordFulfill",2,"SaaS envios","Estocolmo","Hub Madrid",5),("Milano ShipTech",3,"SaaS envios","Milan","Corredor IT",4),
 ("Andes Logistics",2,"Digital freight","Santiago","LATAM-EU",5),("Iberia Last Mile",1,"Ultima milla","Madrid","Iberia",4),
 ("Alpine Freight",1,"Forwarder","Zurich","Madrid",4),("Baltic 3PL",1,"3PL","Gdansk","Remote EU",3),
 ("Tiber Commerce",3,"Fulfillment","Roma","Corredor IT",4),("Atlas Fulfillment",2,"Fulfillment","Lisboa","Iberia",4),
 ("Vela Shipping",2,"Visibilidad SC","Barcelona","Iberia",4),("Pampa Cargo",3,"Forwarder","Buenos Aires","LATAM-EU",5),
 ("Ebro Supply",1,"3PL","Zaragoza","Iberia",3),("Ficticia Corp (Plan B)",0,"Fulfillment","Madrid","Interno",3)]

DEMO_CONTACTS = [
 ("Lucia Ferrer","NordFulfill","Talent Acquisition","ES",2,"LinkedIn","Pedir cafe 15 min",-5),
 ("Marco Bellini","Milano ShipTech","Country Manager ES","IT",3,"Referido","Enviar dossier IT-ES",-2),
 ("Sofia Andrade","Andes Logistics","Head of Sales","LATAM",2,"LinkedIn","Follow-up intro",3),
 ("Jan Kowalski","Baltic 3PL","Sales Director","EU",1,"Evento","Conectar tras evento",7),
 ("Elena Rossi","Tiber Commerce","HR Business Partner","IT",2,"Email","Enviar CV v2",10),
 ("Tomas Silva","Atlas Fulfillment","COO","ES",3,"Referido","Pedir referral",14),
 ("Ana Beltran","Vela Shipping","Talent Lead","ES",2,"LinkedIn","Cafe scouting",21),
 ("Lars Nielsen","Alpine Freight","Regional Manager","EU",1,"LinkedIn","Mensaje intro",28)]

DEMO_OPPS = [
 ("NordFulfill","Senior AE Iberia","proceso",60000,75000,50000,"Entrevista hiring manager",12,"demo sintetico"),
 ("Milano ShipTech","AE Sur Europa","cafe",55000,70000,48000,"Cafe con Country Manager",6,"demo sintetico"),
 ("Andes Logistics","Head of Partnerships","final",70000,90000,55000,"Caso final + referencias",20,"demo sintetico")]

def _base(con):
    con.executemany("INSERT OR IGNORE INTO curriculum(modulo,unidad,area,trimestre,estado,entregable) VALUES(?,?,?,?,?,?)", CURRICULUM)
    con.executemany("INSERT OR IGNORE INTO deliverables(nombre,fecha,estado) VALUES(?,?,?)", DELIVERABLES)

def seed_base(con):
    _base(con)
    con.executemany("INSERT OR IGNORE INTO companies(name,tier,category,hq,es_presence,fit) VALUES(?,?,?,?,?,?)", REAL_COMPANIES)
    con.commit()

def seed_demo(con):
    _base(con)
    con.executemany("INSERT OR IGNORE INTO companies(name,tier,category,hq,es_presence,fit) VALUES(?,?,?,?,?,?)", DEMO_COMPANIES)
    today = dt.date.today()
    monday = today - dt.timedelta(days=today.weekday())
    hours = [(4,3,2,1),(5,3,2,2),(5,4,2,2),(5,3,2,2),(6,4,2,2),(4,2,2,1),(5,3,2,2),(5,4,3,1),(5,3,2,2),(6,4,2,2)]
    convos = [0,1,2,1,3,0,1,2,2,2]; casos = [0,1,1,1,2,0,1,1,1,2]; quotas = [None]*9 + [108.0]
    for i in range(10):
        wk = (monday - dt.timedelta(weeks=9-i)).isoformat()
        con.execute("INSERT OR REPLACE INTO weekly_log VALUES(?,?,?,?,?,?,?,?,?)",
                    (wk, *hours[i], convos[i], casos[i], quotas[i], "demo"))
    for c in DEMO_CONTACTS:
        nd = (today + dt.timedelta(days=c[7])).isoformat()
        con.execute("INSERT INTO contacts(name,company,role,country,strength,channel,next_action,next_date) VALUES(?,?,?,?,?,?,?,?)", (*c[:7], nd))
    for o in DEMO_OPPS:
        nd = (today + dt.timedelta(days=o[7])).isoformat()
        con.execute("INSERT INTO opportunities(company,role,stage,ote_min,ote_max,fixed,next_step,next_date,notes) VALUES(?,?,?,?,?,?,?,?,?)",
                    (o[0], o[1], o[2], o[3], o[4], o[5], o[6], nd, o[8]))
    con.execute("UPDATE curriculum SET estado='dominado' WHERE unidad LIKE '11 %' OR unidad LIKE '12 %'")
    con.execute("UPDATE curriculum SET estado='en_curso' WHERE unidad LIKE '13 %' OR unidad LIKE '25 %'")
    con.execute("UPDATE deliverables SET estado='hecho' WHERE nombre LIKE 'Career OS%' OR nombre LIKE 'Brag doc%'")
    con.execute("UPDATE deliverables SET estado='en_curso' WHERE nombre LIKE 'Modelo de margen%'")
    con.commit()
'''

FILES["career_os/metrics.py"] = r'''# -*- coding: utf-8 -*-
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
'''

FILES["career_os/outbound.py"] = r'''# -*- coding: utf-8 -*-
"""Adapter Google Sheets -> SQLite (v0.2.2). Tiempo real via service account (gspread).
Privacidad: datos reales SOLO en local. La sheet se comparte con la service account, NO con internet.
"""
import csv, io, os, re, json, datetime as dt, unicodedata, urllib.request

SHEET_ID = os.getenv("CAREER_OS_SHEET", "")  # ID real solo en local (env); no commitear
GID = 0
STAGES = ["nuevo", "contactado", "respondio", "reunion", "oportunidad", "cliente", "descartado"]

ALIASES = {
 "company": ["empresa","company","account","compania","negocio","brand","marca","cuenta"],
 "contact": ["contacto","nombre","name","contact name","nombre completo","full name"],
 "role": ["cargo","rol","role","title","puesto","job title"],
 "email": ["email","correo","e-mail","mail","email corporativo","contact","contact info"],
 "country": ["pais","country","mercado","market"],
 "channel": ["canal","channel","secuencia","sequence","medio"],
 "source": ["fuente","source","origen","lead source"],
 "status": ["estado","status","etapa","stage","fase","situacion"],
 "last_touch": ["date","fecha","ultimo contacto","last touch","last contact","last activity","ultima actividad"],
 "touches": ["toques","touches","intentos","attempts","emails enviados"],
 "notes": ["notas","notes","comentarios","comments","observaciones"],
 "username": ["username","usuario","handle","user","instagram","tiktok","ig"],
 "followers": ["followers","seguidores"],
 "sector": ["sector","industry","industria","vertical","categoria"],
 "arr": ["arr","revenue","facturacion","ingresos","ventas","estimated revenue"],
 "link": ["link","url","profile","perfil","website","web"],
}
COLUMN_OVERRIDES = {}

STATUS_MAP = {
 "nuevo":"nuevo","new":"nuevo","sin contactar":"nuevo","pendiente":"nuevo",
 "contactado":"contactado","contacted":"contactado","enviado":"contactado","en secuencia":"contactado","abierto":"contactado","opened":"contactado",
 "respondio":"respondio","replied":"respondio","respuesta":"respondio","interesado":"respondio","interested":"respondio",
 "reunion":"reunion","meeting":"reunion","meeting booked":"reunion","llamada agendada":"reunion","call":"reunion","demo":"reunion",
 "oportunidad":"oportunidad","opportunity":"oportunidad","sql":"oportunidad","propuesta":"oportunidad","negociacion":"oportunidad",
 "cliente":"cliente","customer":"cliente","ganado":"cliente","won":"cliente","cerrado ganado":"cliente",
 "no interesado":"descartado","not interested":"descartado","descartado":"descartado","lost":"descartado","perdido":"descartado","no fit":"descartado","descalificado":"descartado","unsubscribed":"descartado","bounce":"descartado",
}

SCHEMA_OUT = """
CREATE TABLE IF NOT EXISTS outbound(
 uid TEXT PRIMARY KEY, company TEXT, contact TEXT, role TEXT, email TEXT, country TEXT,
 channel TEXT, source TEXT, status_raw TEXT, stage TEXT, last_touch TEXT, touches INT, notes TEXT, updated_at TEXT,
 username TEXT, followers INT, sector TEXT, arr REAL, link TEXT);
"""
NEW_COLS = [("username","TEXT"),("followers","INT"),("sector","TEXT"),("arr","REAL"),("link","TEXT")]

def ensure(con):
    con.executescript(SCHEMA_OUT)
    cols = {r[1] for r in con.execute("PRAGMA table_info(outbound)")}
    for c, t in NEW_COLS:
        if c not in cols: con.execute(f"ALTER TABLE outbound ADD COLUMN {c} {t}")
    con.commit()

def _norm(s):
    s = unicodedata.normalize("NFKD", str(s or "")).encode("ascii", "ignore").decode().lower().strip()
    return re.sub(r"\s+", " ", s)

def detect_mapping(headers):
    nh = {_norm(h): h for h in headers if h and _norm(h) not in ("column 1","columna 1")}
    mp = {}
    for canon, aliases in ALIASES.items():
        ov = COLUMN_OVERRIDES.get(canon)
        if ov and ov in headers: mp[canon] = ov; continue
        for a in aliases:
            if _norm(a) in nh: mp[canon] = nh[_norm(a)]; break
    return mp

def parse_money(s):
    t = str(s or "").strip().lower().replace("€","").replace("$","").replace(" ","")
    if not t: return None
    mult = 1
    if t[-1] in "km":
        mult = 1000 if t[-1] == "k" else 1000000
        t = t[:-1]
    if re.fullmatch(r"\d{1,3}([.,]\d{3})+", t): t = t.replace(".","").replace(",","")
    else: t = t.replace(",", ".")
    try: return float(t) * mult
    except ValueError: return None

def parse_date(s):
    s = str(s or "").strip()
    for f in ("%Y-%m-%d","%d/%m/%Y","%m/%d/%Y","%d-%m-%Y","%d/%m/%y","%Y/%m/%d","%d %b %Y","%b %d, %Y"):
        try: return dt.datetime.strptime(s, f).date().isoformat()
        except ValueError: pass
    return None

def stage_of(raw):
    n = _norm(raw)
    if n in STATUS_MAP: return STATUS_MAP[n]
    for k, v in sorted(STATUS_MAP.items(), key=lambda kv: -len(kv[0])):
        if k in n: return v
    return "nuevo"

def read_csv(path_or_text, is_text=False):
    if is_text: return list(csv.DictReader(io.StringIO(path_or_text)))
    with open(path_or_text, newline="", encoding="utf-8-sig") as f:
        return list(csv.DictReader(f))

def _creds_from_env():
    p = os.getenv("GOOGLE_APPLICATION_CREDENTIALS")
    if p and os.path.exists(p): return json.load(open(p))
    j = os.getenv("CAREER_OS_SA_JSON")
    if j: return json.loads(j)
    return None

def fetch_live(sheet_id=None, gid=GID, creds_info=None):
    """Tiempo real via Google Sheets API. La sheet sigue privada: compartida solo con la service account."""
    sid = sheet_id or SHEET_ID
    if not sid: raise RuntimeError("Define CAREER_OS_SHEET (env) o pasa sheet_id.")
    try:
        import gspread
        from google.oauth2.service_account import Credentials
    except ImportError:
        raise RuntimeError("Falta dependencia: pip install gspread google-auth")
    info = creds_info or _creds_from_env()
    if not info: raise RuntimeError("Falta service account: secrets.toml [gcp_service_account] o GOOGLE_APPLICATION_CREDENTIALS")
    creds = Credentials.from_service_account_info(info, scopes=["https://www.googleapis.com/auth/spreadsheets.readonly"])
    ws = gspread.authorize(creds).open_by_key(sid).get_worksheet_by_id(gid)
    vals = ws.get_all_values()
    if not vals: return []
    headers = vals[0]
    return [{h: (v[i] if i < len(v) else "") for i, h in enumerate(headers) if h.strip()} for v in vals[1:]]

def fetch_url(sheet_id=None, gid=GID):
    """Solo si aceptas sheet visible por enlace (NO recomendado para datos reales de trabajo)."""
    sid = sheet_id or SHEET_ID
    if not sid: raise RuntimeError("Define CAREER_OS_SHEET (env) o pasa sheet_id.")
    url = f"https://docs.google.com/spreadsheets/d/{sid}/gviz/tq?tqx=out:csv&gid={gid}"
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
    with urllib.request.urlopen(req, timeout=30) as r:
        data = r.read().decode("utf-8", "replace")
    if "<html" in data[:300].lower():
        raise RuntimeError("La sheet requiere login. Usa service account (fetch_live) o CSV manual. NO la hagas publica.")
    return read_csv(data, is_text=True)

def upsert(con, rows):
    ensure(con)
    if not rows: return {"filas":0,"nuevos":0,"actualizados":0,"sin_uid":0,"sin_mapear":[],"mapping":{}}
    mp = detect_mapping(list(rows[0].keys()))
    has_status = "status" in mp
    st = {"filas":len(rows),"nuevos":0,"actualizados":0,"sin_uid":0,"sin_mapear":set(),"mapping":mp}
    today = dt.date.today().isoformat()
    upd = ("company=excluded.company,contact=excluded.contact,role=excluded.role,country=excluded.country,"
           "channel=excluded.channel,source=excluded.source,status_raw=excluded.status_raw,"
           "last_touch=COALESCE(excluded.last_touch,outbound.last_touch),touches=MAX(excluded.touches,outbound.touches),"
           "notes=excluded.notes,updated_at=excluded.updated_at,username=excluded.username,followers=excluded.followers,"
           "sector=excluded.sector,arr=excluded.arr,link=excluded.link")
    sql_keep = f"INSERT INTO outbound VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(uid) DO UPDATE SET {upd}"
    sql_stage = sql_keep.replace("ON CONFLICT(uid) DO UPDATE SET ", "ON CONFLICT(uid) DO UPDATE SET stage=excluded.stage,")
    for r in rows:
        g = lambda c: str(r.get(mp.get(c, ""), "") or "").strip()
        email = g("email").lower(); cont = g("contact"); comp = g("company") or cont
        uname = g("username")
        valid_email = email if ("@" in email and "." in email) else ""
        uid = valid_email or _norm(uname) or _norm(comp + "|" + cont) or email
        if not uid.strip("|"): st["sin_uid"] += 1; continue
        raw = g("status"); stg = stage_of(raw) if raw else "nuevo"
        sql = sql_stage if (has_status and raw) else sql_keep
        if has_status and raw and stg == "nuevo" and _norm(raw) not in STATUS_MAP: st["sin_mapear"].add(raw)
        foll = parse_money(g("followers")); arr = parse_money(g("arr"))
        lt = parse_date(g("last_touch"))
        try: touches = int(float(g("touches") or 0))
        except ValueError: touches = 0
        ex = con.execute("SELECT uid FROM outbound WHERE uid=?", (uid,)).fetchone()
        con.execute(sql, (uid, comp, cont, g("role"), email, g("country"), g("channel"), g("source"), raw, stg, lt,
                          touches, g("notes"), today, uname, int(foll) if foll is not None else None,
                          g("sector"), arr, g("link")))
        st["actualizados" if ex else "nuevos"] += 1
    con.commit(); st["sin_mapear"] = sorted(st["sin_mapear"]); return st

def funnel(con):
    ensure(con)
    cnt = {r[0]: r[1] for r in con.execute("SELECT stage, COUNT(*) FROM outbound GROUP BY stage")}
    order = {s: i for i, s in enumerate(STAGES)}
    total = sum(cnt.values())
    reached = lambda s: sum(v for k, v in cnt.items() if k != "descartado" and order.get(k, 0) >= order[s])
    c, rr, re_, op, cl = reached("contactado"), reached("respondio"), reached("reunion"), reached("oportunidad"), reached("cliente")
    pct = lambda a, b: round(100 * a / b, 1) if b else 0.0
    return {"total":total,"activos":total - cnt.get("descartado",0),"por_etapa":cnt,
            "contactados":c,"respondieron":rr,"reuniones":re_,"oportunidades":op,"clientes":cl,
            "tasa_respuesta":pct(rr,c),"tasa_reunion":pct(re_,rr),"tasa_opp":pct(op,re_),"tasa_cierre":pct(cl,op)}

def stale(con, days=14):
    ensure(con)
    lim = (dt.date.today() - dt.timedelta(days=days)).isoformat()
    return con.execute("SELECT company,contact,stage,last_touch FROM outbound WHERE stage NOT IN ('cliente','descartado') AND last_touch IS NOT NULL AND last_touch<? ORDER BY last_touch LIMIT 50", (lim,)).fetchall()

def seed_demo(con, n=48):
    import random
    ensure(con); rnd = random.Random(42); today = dt.date.today()
    comps = ["NordFulfill","Milano ShipTech","Andes Logistics","Iberia Last Mile","Alpine Freight","Baltic 3PL","Tiber Commerce","Atlas Fulfillment","Vela Shipping","Pampa Cargo","Ebro Supply","Lumen Brands","Delta Pets","Aurora Beauty","Kappa Sports","Vela Retail"]
    names = ["L. Ferrer","M. Bellini","S. Andrade","J. Kowalski","E. Rossi","T. Silva","A. Beltran","L. Nielsen","P. Costa","R. Vidal","N. Marino","C. Ortega"]
    pool = ["nuevo"]*6 + ["contactado"]*18 + ["respondio"]*10 + ["reunion"]*7 + ["oportunidad"]*4 + ["cliente"]*2 + ["descartado"]*5
    for i in range(n):
        stg = pool[i % len(pool)]
        con.execute("INSERT OR REPLACE INTO outbound VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)",
            (f"demo{i}@example.com", comps[i % len(comps)], names[i % len(names)], "Founder", f"demo{i}@example.com",
             rnd.choice(["ES","IT","LATAM"]), rnd.choice(["Email","LinkedIn","DM"]), rnd.choice(["Apollo","Referido","Evento","Inbound"]),
             stg, stg, (today - dt.timedelta(days=rnd.randint(0,45))).isoformat(), rnd.randint(1,6), "sintetico", today.isoformat(),
             f"@demo_brand{i}", rnd.choice([8000,25000,60000,150000,400000]), rnd.choice(["Moda","Belleza","Suplementos","Hogar","Mascotas","Deporte"]),
             rnd.choice([80000,150000,300000,600000,1200000]), f"https://instagram.com/demo_brand{i}"))
    con.commit()
'''

FILES["app.py"] = r'''# -*- coding: utf-8 -*-
"""Career OS v0.2.2 — UI Streamlit. El nucleo logico vive en career_os/ (sin Streamlit)."""
import os
import datetime as dt
import pandas as pd
import streamlit as st
from career_os import db, seeds, metrics as mt, config as cfg, economics as eco, outbound as ob

st.set_page_config(page_title="Career OS - Nico Coronel", page_icon="🏉", layout="wide")
MODE = os.getenv("CAREER_OS_MODE", "demo")

@st.cache_resource
def local_con():
    os.makedirs("data", exist_ok=True)
    con = db.connect("data/career_os.db")
    if con.execute("SELECT COUNT(*) FROM curriculum").fetchone()[0] == 0:
        seeds.seed_base(con)
    return con

if MODE == "local":
    con = local_con()
else:
    if "con" not in st.session_state:
        st.session_state.con = db.connect()
        seeds.seed_demo(st.session_state.con)
        ob.seed_demo(st.session_state.con)
    con = st.session_state.con

ob.ensure(con)

def df(q, args=()):
    cur = con.execute(q, args)
    rows = cur.fetchall()
    return pd.DataFrame([dict(r) for r in rows], columns=[d[0] for d in cur.description])

def ex(q, args=()):
    con.execute(q, args); con.commit()

s = mt.scoreboard(con)

with st.sidebar:
    st.title("🏉 Career OS")
    st.caption("Nico Coronel - Operacion Fichaje")
    if MODE == "local":
        st.success("MODO LOCAL - datos reales (privado)")
    else:
        st.warning("DEMO PUBLICA - datos sinteticos")
        st.caption("Sandbox por sesion: edita libre; se reinicia al recargar.")
        if st.button("♻️ Reset sandbox", key="reset"):
            st.session_state.con = db.connect()
            seeds.seed_demo(st.session_state.con)
            ob.seed_demo(st.session_state.con)
            st.rerun()
    st.metric("Dias para el objetivo", s["dias"])
    st.caption(f"Meta: OTE >=70k - fijo >=50k - {cfg.DEADLINE:%d-%b-%Y}")
    st.download_button("⬇️ Export SQL", "\n".join(con.iterdump()), "career_os_dump.sql", "text/plain", key="dump")

st.title("Career OS - del atleta al operador")
st.caption("Tracker de crecimiento - CRM de carrera - diploma simulado - unit economics - outbound live. Python + SQLite + Streamlit.")
t1, t2, t3, t4, t5, t6 = st.tabs(["🏉 Marcador", "🤝 CRM", "📚 Diploma", "📦 Entregables", "📊 Unit Economics", "📣 Outbound"])

with t1:
    r1 = st.columns(4)
    r1[0].metric("Horas", f"{s['horas']}/{cfg.H_META}", f"ritmo req. {s['pace']:.1f} h/sem")
    r1[1].metric("Semanas >=12h", f"{s['pct12']}%", f"meta >=85% - racha {s['streak']}")
    r1[2].metric("Contactos", f"{s['contactos']}/{cfg.C_META}", "antes 15-ene")
    r1[3].metric("Empresas", f"{s['empresas']}/{cfg.E_META}", "antes 30-jun")
    r2 = st.columns(4)
    r2[0].metric("Convos scouting", s["convos"], "2/sem desde 1-abr")
    r2[1].metric("Casos", f"{s['casos']}/{cfg.K_META}", "1/semana")
    r2[2].metric("Finales", f"{s['finales']}/{cfg.F_META}", "antes 31-oct")
    r2[3].metric("Oferta >=70k", "✅" if s["oferta"] else "---", "fijo >=50k")
    st.subheader("Proceso (controlable) - aqui ganas cada semana")
    st.progress(min(100, s["pct12"]), text=f"Semanas >=12h: {s['pct12']}% (meta 85%)")
    st.progress(min(100, int(100 * s["contactos"] / cfg.C_META)), text=f"Mapa de contactos: {s['contactos']}/{cfg.C_META}")
    st.progress(min(100, int(100 * s["casos"] / cfg.K_META)), text=f"Casos documentados: {s['casos']}/{cfg.K_META}")
    w = df("SELECT * FROM weekly_log ORDER BY week_start")
    if len(w):
        w["horas"] = w[["h_form", "h_casos", "h_red", "h_busqueda"]].sum(axis=1)
        st.bar_chart(w.set_index("week_start")["horas"])
        st.caption("Meta semanal: 12-14 h (formacion - casos - red - busqueda)")
    else:
        st.info("Sin semanas registradas aun. Usa el formulario de abajo.")
    with st.expander("📝 Registrar semana (film session)"):
        with st.form("f_week", clear_on_submit=True):
            monday = dt.date.today() - dt.timedelta(days=dt.date.today().weekday())
            wk = st.date_input("Semana (lunes)", value=monday, key="wk")
            c1, c2, c3, c4 = st.columns(4)
            hf = c1.number_input("Formacion h", 0, 40, 5, key="hf")
            hc = c2.number_input("Casos h", 0, 40, 3, key="hc")
            hr = c3.number_input("Red h", 0, 40, 2, key="hr")
            hb = c4.number_input("Busqueda h", 0, 40, 2, key="hb")
            c5, c6, c7 = st.columns(3)
            cv = c5.number_input("Convos scouting", 0, 50, 0, key="cv")
            ca = c6.number_input("Casos doc.", 0, 20, 0, key="ca")
            qo = c7.number_input("Quota % (0 = sin dato)", 0.0, 300.0, 0.0, key="qo")
            nota = st.text_input("Nota", key="nota")
            if st.form_submit_button("Guardar semana"):
                ex("INSERT OR REPLACE INTO weekly_log VALUES(?,?,?,?,?,?,?,?,?)",
                   (wk.isoformat(), hf, hc, hr, hb, cv, ca, qo or None, nota))
                st.rerun()
    st.subheader("⚠️ Follow-ups vencidos")
    fu = mt.followups(con)
    if len(fu):
        for f in fu:
            st.warning(f"{f['name']} ({f['company']}) -> {f['next_action']} - vencia {f['next_date']}")
    else:
        st.success("Sin follow-ups vencidos.")
    with st.expander("🎬 Film session completa (reporte autogenerado)"):
        st.markdown(mt.report(con))

with t2:
    tc1, tc2, tc3 = st.tabs(["Contactos", "Empresas", "Pipeline"])
    with tc1:
        st.dataframe(df("SELECT id,name,company,role,country,strength,channel,next_action,next_date FROM contacts ORDER BY next_date"), hide_index=True)
        with st.expander("➕ Nuevo contacto"):
            comps = [r["name"] for r in con.execute("SELECT name FROM companies ORDER BY name")]
            with st.form("f_contact", clear_on_submit=True):
                c1, c2 = st.columns(2)
                nm = c1.text_input("Nombre", key="ct_nm")
                co = c2.selectbox("Empresa", comps, key="ct_co")
                ro = c1.text_input("Rol", key="ct_ro")
                pa = c2.selectbox("Pais", ["ES", "IT", "LATAM", "EU", "Otro"], key="ct_pa")
                fv = c1.slider("Fuerza vinculo (1-5)", 1, 5, 2, key="ct_fv")
                ch = c2.selectbox("Canal", ["LinkedIn", "Email", "Referido", "Evento", "Otro"], key="ct_ch")
                na = c1.text_input("Proxima accion", key="ct_na")
                nd = c2.date_input("Fecha proxima accion", key="ct_nd")
                if st.form_submit_button("Anadir contacto"):
                    if nm.strip():
                        ex("INSERT INTO contacts(name,company,role,country,strength,channel,next_action,next_date) VALUES(?,?,?,?,?,?,?,?)",
                           (nm.strip(), co, ro, pa, fv, ch, na, nd.isoformat()))
                        st.rerun()
                    else:
                        st.error("Nombre obligatorio.")
    with tc2:
        tiers = st.multiselect("Tier", [0, 1, 2, 3], default=[0, 1, 2, 3], key="tiers")
        emp = df("SELECT name,tier,category,hq,es_presence,fit FROM companies ORDER BY tier,fit DESC")
        st.dataframe(emp[emp["tier"].isin(tiers)], hide_index=True)
        st.caption("Tier 0 = Plan B interno - 1 = global - 2 = tech logistica EU - 3 = corredor IT. fit = hipotesis 1-5, validar en scouting.")
    with tc3:
        ops = df("SELECT * FROM opportunities ORDER BY id")
        if len(ops):
            st.dataframe(ops[["id", "company", "role", "stage", "ote_min", "ote_max", "fixed", "next_step", "next_date"]], hide_index=True)
            labels = {int(r.id): f"#{r.id} - {r.company} - {r.role}" for r in ops.itertuples()}
            c1, c2, c3 = st.columns([2, 2, 1])
            oid = c1.selectbox("Proceso", list(labels), format_func=labels.get, key="mv_id")
            ns = c2.selectbox("Nueva fase", db.STAGES, key="mv_st")
            if c3.button("Mover", key="mv_go"):
                ex("UPDATE opportunities SET stage=? WHERE id=?", (ns, int(oid)))
                st.rerun()
        else:
            st.info("Sin procesos aun - se abren en Q2/Q3.")
        with st.expander("➕ Nuevo proceso"):
            comps = [r["name"] for r in con.execute("SELECT name FROM companies ORDER BY name")]
            with st.form("f_opp", clear_on_submit=True):
                c1, c2 = st.columns(2)
                co = c1.selectbox("Empresa", comps, key="op_co")
                ro = c2.text_input("Rol", key="op_ro")
                sg = c1.selectbox("Fase", db.STAGES, key="op_sg")
                fx = c2.number_input("Fijo EUR", 0, 200000, 50000, 1000, key="op_fx")
                o1 = c1.number_input("OTE min EUR", 0, 300000, 60000, 1000, key="op_o1")
                o2 = c2.number_input("OTE max EUR", 0, 300000, 80000, 1000, key="op_o2")
                nx = c1.text_input("Siguiente paso", key="op_nx")
                nd = c2.date_input("Fecha", key="op_nd")
                if st.form_submit_button("Anadir proceso"):
                    ex("INSERT INTO opportunities(company,role,stage,ote_min,ote_max,fixed,next_step,next_date,notes) VALUES(?,?,?,?,?,?,?,?,?)",
                       (co, ro, sg, o1, o2, fx, nx, nd.isoformat(), ""))
                    st.rerun()

with t3:
    st.caption("Regla: una unidad pasa a 'dominado' solo con entregable + teach-back de 5 min sin notas + respuesta a 'cuando NO aplica?'.")
    g = df("SELECT modulo, COUNT(*) n, SUM(estado='dominado') d, SUM(estado='en_curso') c FROM curriculum GROUP BY modulo")
    for r in g.itertuples():
        pct = int(100 * (r.d + 0.5 * r.c) / r.n)
        st.progress(pct, text=f"{r.modulo} - {r.d}/{r.n} dominadas" + (f" - {r.c} en curso" if r.c else ""))
    cur = df("SELECT id,modulo,unidad,area,trimestre,estado FROM curriculum ORDER BY id")
    ed = st.data_editor(cur, hide_index=True, key="ed_cur",
        column_config={"id": None, "estado": st.column_config.SelectboxColumn("estado", options=["pendiente", "en_curso", "dominado"])})
    if st.button("Guardar progreso", key="sv_cur"):
        for r in ed.itertuples():
            ex("UPDATE curriculum SET estado=? WHERE id=?", (r.estado, r.id))
        st.rerun()

with t4:
    dl = df("SELECT id,nombre,fecha,estado,url FROM deliverables ORDER BY fecha")
    ed2 = st.data_editor(dl, hide_index=True, key="ed_del",
        column_config={"id": None, "url": st.column_config.TextColumn("url (evidencia)"),
                       "estado": st.column_config.SelectboxColumn("estado", options=["pendiente", "en_curso", "hecho"])})
    if st.button("Guardar entregables", key="sv_del"):
        for r in ed2.itertuples():
            ex("UPDATE deliverables SET estado=?, url=? WHERE id=?", (r.estado, r.url or "", r.id))
        st.rerun()
    st.caption("Cada entregable es una pieza de portfolio: evidencia > titulo.")

with t5:
    st.caption("Contribution margin por cuenta de fulfillment (modelo simplificado, teaser del modulo v0.3). Datos sinteticos.")
    c1, c2, c3 = st.columns(3)
    orders = c1.slider("Pedidos/mes", 500, 20000, 3000, 500, key="ue_o")
    pick = c1.slider("Fee pick&pack EUR/pedido", 1.0, 5.0, 2.5, 0.1, key="ue_p")
    labor = c1.slider("Labor EUR/pedido", 0.3, 3.0, 1.05, 0.05, key="ue_l")
    sp = c2.slider("Precio envio EUR/pedido", 2.0, 10.0, 4.9, 0.1, key="ue_sp")
    sc = c2.slider("Coste carrier EUR/pedido", 2.0, 10.0, 3.8, 0.1, key="ue_sc")
    pack = c2.slider("Packaging EUR/pedido", 0.1, 1.5, 0.35, 0.05, key="ue_pk")
    m3 = c3.slider("m3 almacenados", 1, 100, 12, key="ue_m3")
    rate = c3.slider("EUR/m3/semana", 2.0, 15.0, 6.0, 0.5, key="ue_r")
    fixed = c3.slider("Fijos imputados EUR/mes", 0, 10000, 1800, 100, key="ue_f")
    r = eco.compute(orders, pick, sp, sc, m3, rate, labor, pack, fixed)
    m = st.columns(4)
    m[0].metric("Ingresos EUR/mes", f"{r['revenue']:,.0f}")
    m[1].metric("Costes EUR/mes", f"{r['costs']:,.0f}")
    m[2].metric("Margen EUR/mes", f"{r['margin']:,.0f}", f"{r['pct']:.1f}%")
    m[3].metric("Break-even", f"{r['breakeven']:,} ped." if r["breakeven"] is not None else "n/a")
    st.bar_chart(pd.DataFrame({"EUR/mes": r["breakdown"]}))
    sens = []
    for f_ in (0.8, 1.0, 1.2):
        rr = eco.compute(int(orders * f_), pick, sp, sc, m3, rate, labor, pack, fixed)
        sens.append({"volumen": f"{int(f_*100)}%", "pedidos": int(orders * f_),
                     "margen EUR": round(rr["margin"]), "margen %": round(rr["pct"], 1)})
    st.dataframe(pd.DataFrame(sens), hide_index=True)
    st.caption("Sensibilidad +/-20%: el margen de fulfillment vive en el volumen y el coste por pedido. Aqui se negocia con datos, no con intuicion.")

with t6:
    st.caption("Outbound -> SQLite local. Datos reales SOLO en local; la demo es sintetica. La sheet se comparte con la service account, no con internet.")
    if MODE == "local":
        with st.expander("🔴 En vivo - Google Sheets API", expanded=False):
            auto = st.checkbox("Auto-refresco (>60 s desde la ultima sync, en cada interaccion)", value=True, key="ob_auto")
            last = st.session_state.get("ob_sync")
            toca = (last is None) or (dt.datetime.now() - last).total_seconds() > 60
            if st.button("🔄 Actualizar ahora", key="ob_now") or (auto and toca):
                try:
                    creds = st.secrets.get("gcp_service_account")
                    rows = ob.fetch_live(creds_info=dict(creds) if creds else None)
                    stt = ob.upsert(con, rows)
                    st.session_state.ob_sync = dt.datetime.now()
                    st.success(f"Sync OK - {stt['filas']} filas - nuevos {stt['nuevos']} - actualizados {stt['actualizados']}")
                    if stt["sin_mapear"]:
                        st.warning(f"Estados sin mapear -> amplia STATUS_MAP: {stt['sin_mapear']}")
                except Exception as e:
                    st.info(f"En vivo no disponible ({e}). Configura la service account o usa el CSV manual.")
            st.caption(f"Ultima sync: {last or 'nunca'}")
        with st.expander("📄 Import manual (CSV)"):
            up = st.file_uploader("CSV de tu sheet (Archivo -> Descargar -> CSV)", type=["csv"], key="ob_up")
            if up is not None and st.button("Importar CSV", key="ob_go"):
                stt = ob.upsert(con, ob.read_csv(up.getvalue().decode("utf-8-sig"), is_text=True))
                st.success(f"Nuevos: {stt['nuevos']} - Actualizados: {stt['actualizados']}")
    f = ob.funnel(con)
    tot = df("SELECT COUNT(*) n, COALESCE(SUM(arr),0) arr, COUNT(DISTINCT sector) sect FROM outbound").iloc[0]
    if int(tot.n) == 0:
        st.info("Sin datos de outbound. Configura la sync en vivo o importa tu CSV (local).")
    else:
        m = st.columns(5)
        m[0].metric("Cuentas", int(tot.n))
        m[1].metric("ARR potencial", f"EUR {tot.arr:,.0f}")
        m[2].metric("Sectores", int(tot.sect))
        m[3].metric("Tasa respuesta", f"{f['tasa_respuesta']}%", f"{f['respondieron']} leads")
        m[4].metric("Reuniones / Opps", f"{f['reuniones']} / {f['oportunidades']}")
        st.subheader("🎯 Top cuentas por ARR (priorizacion ICP)")
        st.dataframe(df("SELECT company,contact,username,sector,arr,followers,stage,link FROM outbound ORDER BY arr DESC LIMIT 10"),
                     hide_index=True, column_config={"link": st.column_config.LinkColumn("perfil"),
                                                     "arr": st.column_config.NumberColumn("ARR EUR", format="%.0f")})
        sec = df("SELECT sector, COUNT(*) cuentas, COALESCE(SUM(arr),0) arr FROM outbound GROUP BY sector ORDER BY arr DESC")
        c1, c2 = st.columns(2)
        c1.bar_chart(sec.set_index("sector")["arr"])
        c2.dataframe(sec, hide_index=True)
        st.subheader("✏️ Etapa (edicion local - el sync no pisa celdas sin Estado)")
        edit = df("SELECT uid,company,username,arr,stage FROM outbound ORDER BY arr DESC")
        ed = st.data_editor(edit, hide_index=True, key="ob_ed",
            disabled=["uid","company","username","arr"],
            column_config={"uid": None, "arr": st.column_config.NumberColumn("ARR EUR", format="%.0f"),
                           "stage": st.column_config.SelectboxColumn("etapa", options=ob.STAGES)})
        if st.button("Guardar etapas", key="ob_sv"):
            for r in ed.itertuples():
                ex("UPDATE outbound SET stage=? WHERE uid=?", (r.stage, r.uid))
            st.rerun()
        st.subheader("📈 Embudo (acumulado, excluye descartados)")
        st.bar_chart(pd.DataFrame({"leads": f["por_etapa"]}))
        st.subheader("🧊 Leads frios (>14 dias sin toque)")
        fr = ob.stale(con)
        if len(fr):
            st.dataframe(pd.DataFrame([dict(r) for r in fr]).rename(columns={"company":"empresa","contact":"contacto","stage":"etapa","last_touch":"ultimo toque"}), hide_index=True)
        else:
            st.success("Ninguno (o sin fechas). Cadencia impecable.")
        sel = st.multiselect("Filtrar etapa", ob.STAGES, default=ob.STAGES, key="ob_f")
        todo = df("SELECT company,contact,username,sector,arr,followers,stage,last_touch,link FROM outbound ORDER BY arr DESC")
        st.dataframe(todo[todo["stage"].isin(sel)], hide_index=True)
'''

FILES["sync_outbound.py"] = r'''#!/usr/bin/env python3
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
'''

FILES["tests/test_core.py"] = r'''# -*- coding: utf-8 -*-
from career_os import db, seeds, metrics, economics

def test_seed_demo_scoreboard():
    con = db.connect(); seeds.seed_demo(con)
    s = metrics.scoreboard(con)
    assert s["horas"] > 0 and s["contactos"] >= 5 and s["empresas"] >= 10
    assert s["finales"] >= 1

def test_followups_overdue():
    con = db.connect(); seeds.seed_demo(con)
    assert len(metrics.followups(con)) >= 1

def test_economics():
    e = economics.compute(3000, 2.5, 4.9, 3.8, 12, 6.0, 1.05, 0.35, 1800)
    assert e["margin"] > 0 and e["breakeven"] > 0
    assert abs(sum(e["breakdown"].values()) - e["margin"]) < 1e-6
'''

FILES["tests/test_outbound.py"] = r'''# -*- coding: utf-8 -*-
from career_os import db, outbound as ob

CSV = """Date,Name,Username,Followers,Sector,ARR,Contact,Link,Column 1
12/12/2026,Aurora Beauty,@aurorabeauty,150K,Belleza,1.2M,hola@aurora.es,https://instagram.com/aurorabeauty,
13/12/2026,Kappa Sports,@kappasports,60000,Deporte,500k,,https://instagram.com/kappasports,
14/12/2026,Delta Pets,@deltapets,25000,Mascotas,150000,dm,https://instagram.com/deltapets,
"""

def test_mapping_exacto():
    mp = ob.detect_mapping(["Date","Name","Username","Followers","Sector","ARR","Contact","Link","Column 1"])
    assert mp == {"contact":"Name","email":"Contact","last_touch":"Date","username":"Username",
                  "followers":"Followers","sector":"Sector","arr":"ARR","link":"Link"}

def test_parse_money():
    for k, v in {"500k":500000, "1.2M":1200000, "1,200,000":1200000, "25.000":25000, "12.5K":12500, "":None, "N/A":None}.items():
        assert ob.parse_money(k) == v, (k, ob.parse_money(k), v)

def test_upsert_idempotente():
    con = db.connect(); rows = ob.read_csv(CSV, is_text=True)
    s = ob.upsert(con, rows)
    assert (s["nuevos"], s["actualizados"]) == (3, 0)
    s2 = ob.upsert(con, rows)
    assert (s2["nuevos"], s2["actualizados"]) == (0, 3)
    r = con.execute("SELECT arr, followers FROM outbound WHERE username='@kappasports'").fetchone()
    assert r[0] == 500000 and r[1] == 60000

def test_etapa_local_protegida():
    con = db.connect(); rows = ob.read_csv(CSV, is_text=True)
    ob.upsert(con, rows)
    con.execute("UPDATE outbound SET stage='reunion' WHERE uid='@kappasports'"); con.commit()
    ob.upsert(con, rows)
    assert con.execute("SELECT stage FROM outbound WHERE uid='@kappasports'").fetchone()[0] == "reunion"

def test_estado_sheet_manda():
    con = db.connect(); rows = ob.read_csv(CSV, is_text=True)
    ob.upsert(con, rows)
    con.execute("UPDATE outbound SET stage='reunion' WHERE uid='@kappasports'"); con.commit()
    csv2 = CSV.replace("Link,Column 1", "Link,Estado").replace("aurorabeauty,\n", "aurorabeauty,Meeting Booked\n")
    ob.upsert(con, ob.read_csv(csv2, is_text=True))
    assert con.execute("SELECT stage FROM outbound WHERE username='@aurorabeauty'").fetchone()[0] == "reunion"
    assert con.execute("SELECT stage FROM outbound WHERE uid='@kappasports'").fetchone()[0] == "reunion"

def test_demo_sintetica():
    con = db.connect(); ob.seed_demo(con)
    f = ob.funnel(con)
    assert f["total"] == 48 and f["reuniones"] >= 5 and f["clientes"] >= 1
'''

FILES["README.md"] = r'''# Career OS v0.2.2 — del atleta al operador

Tracker de crecimiento + CRM de carrera + diploma simulado + unit economics de fulfillment + outbound en vivo (Google Sheets).

## Dos modos (decision de arquitectura)
El filesystem de Streamlit Cloud es efimero -> doble modo con el mismo codigo:
- **demo** (default, Streamlit Cloud): datos 100% sinteticos, sandbox por sesion. Presentable, sin datos reales.
- **local** (`CAREER_OS_MODE=local`): SQLite persistente en `data/` (gitignored). Tus datos reales, solo en tu maquina.

## Quickstart
    pip install -r requirements.txt
    pytest -q                                  # 9 tests
    streamlit run app.py                       # demo sintetica
    CAREER_OS_MODE=local streamlit run app.py  # instancia real (PowerShell: $env:CAREER_OS_MODE="local"; streamlit run app.py)

## Deploy (Streamlit Community Cloud)
Repo en GitHub -> share.streamlit.io -> Create app -> main file `app.py` -> Deploy.
Sin secrets: la demo publica nunca toca tu sheet real.

## Conectar tu Google Sheet (solo local)
1. Google Cloud Console -> proyecto -> habilitar Google Sheets API.
2. IAM -> Cuentas de servicio -> crear `career-os-reader` -> Claves -> JSON.
3. Compartir tu sheet SOLO con el email de la service account (Lector). Sigue privada para el resto.
4. Credenciales: `.streamlit/secrets.toml` con bloque [gcp_service_account] (ver secrets.toml.example) o env GOOGLE_APPLICATION_CREDENTIALS.
5. Env local: CAREER_OS_SHEET=<id de tu sheet> (nunca commitear).
6. Sync: `python sync_outbound.py --live` o boton "Actualizar ahora" en la pestana Outbound.
   Alternativa sin API: `python sync_outbound.py --csv export.csv --inspect` y luego sin --inspect.

Mapeo automatico de encabezados ES/EN (Date/Name/Username/Followers/Sector/ARR/Contact/Link).
Sin columna Estado: las etapas se editan en local y el sync no las pisa (celda vacia respeta; celda con valor manda).
Recomendado: anadir columna Estado con dropdown (nuevo, contactado, respondio, reunion, oportunidad, cliente, descartado).

## Privacidad / NDA
Datos reales solo en local. `data/`, `*.db`, `secrets/`, `.streamlit/secrets.toml` gitignored.
La lista es del club; tus estadisticas son tuyas.

## Estructura
    app.py · sync_outbound.py · career_os/{db,seeds,metrics,economics,outbound,config}.py · tests/ · .streamlit/

## Roadmap
v0.3: modelo de margenes real anonimizado (local), instancia privada cloud (Supabase/Turso), reporte semanal automatico.

## Autor
Nico Coronel — BDM logistica e-commerce | Data Science (The Bridge) | AWS CP | ES/EN/IT | Madrid
'''


def main():
    root = pathlib.Path("career-os")
    for rel, content in FILES.items():
        p = root / rel
        p.parent.mkdir(parents=True, exist_ok=True)
        p.write_text(content, encoding="utf-8")
    zp = pathlib.Path("career_os_v0.2.2.zip")
    with zipfile.ZipFile(zp, "w", zipfile.ZIP_DEFLATED) as z:
        for rel in FILES:
            z.write(root / rel, rel)
    print(f"OK {len(FILES)} archivos -> {root.resolve()}")
    print(f"OK ZIP -> {zp.resolve()} ({zp.stat().st_size/1024:.1f} KB)")
    # Verificacion del nucleo (sin dependencias externas)
    sys.path.insert(0, str(root))
    for m in list(sys.modules):
        if m.startswith("career_os") or m.startswith("tests"):
            del sys.modules[m]
    from career_os import db, seeds, metrics, economics
    n = 0
    con = db.connect(); seeds.seed_demo(con)
    s = metrics.scoreboard(con)
    assert s["horas"] > 0 and s["contactos"] >= 5 and s["finales"] >= 1; n += 1
    assert len(metrics.followups(con)) >= 1; n += 1
    e = economics.compute(3000, 2.5, 4.9, 3.8, 12, 6.0, 1.05, 0.35, 1800)
    assert e["margin"] > 0 and abs(sum(e["breakdown"].values()) - e["margin"]) < 1e-6; n += 1
    import tests.test_outbound as t
    for name in sorted(dir(t)):
        if name.startswith("test_"):
            getattr(t, name)(); n += 1
    print(f"OK verificacion del nucleo: {n}/9 checks")
    print("")
    print("Siguientes pasos:")
    print("  cd career-os")
    print("  pip install -r requirements.txt")
    print("  streamlit run app.py                       # demo sintetica")
    print("  CAREER_OS_MODE=local streamlit run app.py  # real (privado)")
    print("  git init && git add . && git commit -m 'Career OS v0.2.2' && git branch -M main")

if __name__ == "__main__":
    main()
