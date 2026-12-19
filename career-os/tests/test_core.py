# -*- coding: utf-8 -*-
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
