# -*- coding: utf-8 -*-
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
