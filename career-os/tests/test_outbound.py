# -*- coding: utf-8 -*-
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
