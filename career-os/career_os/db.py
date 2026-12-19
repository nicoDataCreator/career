# -*- coding: utf-8 -*-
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
