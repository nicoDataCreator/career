# -*- coding: utf-8 -*-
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
