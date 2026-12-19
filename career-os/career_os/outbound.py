# -*- coding: utf-8 -*-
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
