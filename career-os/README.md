# Career OS v0.2.2 — del atleta al operador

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
