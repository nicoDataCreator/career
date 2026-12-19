import { useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
import { type User } from 'firebase/auth';
import {
  ExternalLink,
  Loader2,
  LogOut,
  RefreshCw,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import { OUTBOUND_STAGES } from '../core/config';
import {
  computeFunnel,
  getStaleLeads,
  parseCSV,
  upsertOutbound,
  type UpsertSummary,
} from '../core/outbound';
import { OutboundLead, OutboundStage } from '../core/types';
import {
  clearCachedSheetsToken,
  initSheetsAuth,
  signInWithGoogleSheets,
  signOutSheets,
} from '../lib/firebaseAuth';
import {
  extractGid,
  extractSpreadsheetId,
  fetchSheetRows,
  fetchSpreadsheetMeta,
  SheetsApiError,
  type SpreadsheetMeta,
} from '../lib/sheets';
import { readApiJson } from '../lib/http';
import { HorizontalBarChart, VerticalBarChart } from './Charts';
import { ColdEmailDrawer } from './ColdEmailDrawer';

const SHEET_INPUT_KEY = 'career_os_sheet_input_v1';
const SHEET_TAB_KEY = 'career_os_sheet_tab_v1';

interface OutboundViewProps {
  leads: OutboundLead[];
  onImportLeads: (next: OutboundLead[]) => void;
  onUpdateLeadStage: (uid: string, stage: OutboundStage) => void;
  onClearLeads: () => void;
}

function GoogleGIcon() {
  return (
    <svg viewBox="0 0 48 48" className="w-4 h-4 shrink-0" aria-hidden="true">
      <path
        fill="#EA4335"
        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
      />
      <path
        fill="#4285F4"
        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
      />
      <path
        fill="#FBBC05"
        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
      />
      <path
        fill="#34A853"
        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
      />
    </svg>
  );
}

export function OutboundView({
  leads,
  onImportLeads,
  onUpdateLeadStage,
  onClearLeads,
}: OutboundViewProps) {
  const fileRef = useRef<HTMLInputElement | null>(null);

  // Google Sheets OAuth state (access token kept in memory only via firebaseAuth.ts)
  const [user, setUser] = useState<User | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [isSigningIn, setIsSigningIn] = useState(false);

  // Sheet selection & sync state (no Sheet ID hardcoded in source)
  const [sheetInput, setSheetInput] = useState(() => {
    try {
      return window.localStorage.getItem(SHEET_INPUT_KEY) || '';
    } catch {
      return '';
    }
  });
  const [sheetMeta, setSheetMeta] = useState<SpreadsheetMeta | null>(null);
  const [selectedTab, setSelectedTab] = useState(() => {
    try {
      return window.localStorage.getItem(SHEET_TAB_KEY) || '';
    } catch {
      return '';
    }
  });
  const [isSyncing, setIsSyncing] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [importSummary, setImportSummary] = useState<UpsertSummary | null>(null);
  const [serverSheetConfigured, setServerSheetConfigured] = useState<boolean>(false);
  const [showCustomSheet, setShowCustomSheet] = useState<boolean>(false);
  const autoSyncedRef = useRef(false);
  const autoPublicTriedRef = useRef(false);

  // Filters & drawers
  const [stageFilter, setStageFilter] = useState<OutboundStage[]>(OUTBOUND_STAGES);
  const [search, setSearch] = useState('');
  const [emailLead, setEmailLead] = useState<OutboundLead | null>(null);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);

  useEffect(() => {
    fetch('/api/config/providers')
      .then((r) => (r.ok ? readApiJson<{ sheetConfigured?: boolean }>(r, '') : null))
      .then((data) => {
        if (data && typeof data.sheetConfigured === 'boolean') {
          setServerSheetConfigured(data.sheetConfigured);
        }
      })
      .catch(() => {
        setServerSheetConfigured(false);
      });
  }, []);

  useEffect(() => {
    const unsubscribe = initSheetsAuth(
      (signedInUser, token) => {
        setUser(signedInUser);
        setAccessToken(token);
        setIsCheckingAuth(false);
      },
      () => {
        setUser(null);
        setAccessToken(null);
        setIsCheckingAuth(false);
      }
    );
    return unsubscribe;
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(SHEET_INPUT_KEY, sheetInput);
    } catch {
      // ignore storage errors
    }
  }, [sheetInput]);

  useEffect(() => {
    try {
      window.localStorage.setItem(SHEET_TAB_KEY, selectedTab);
    } catch {
      // ignore storage errors
    }
  }, [selectedTab]);

  const handleGoogleSignIn = async () => {
    setIsSigningIn(true);
    setSyncError(null);
    try {
      const { user: signedInUser, accessToken: token } = await signInWithGoogleSheets();
      setUser(signedInUser);
      setAccessToken(token);
    } catch (err) {
      setSyncError(
        err instanceof Error
          ? err.message
          : 'No se pudo iniciar sesión con Google. Revisa que los pop-ups estén permitidos.'
      );
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    await signOutSheets();
    setUser(null);
    setAccessToken(null);
    setSheetMeta(null);
  };

  const handleSyncServerSheet = async (tokenOverride?: string, overrideTab?: string) => {
    const token = tokenOverride ?? accessToken;
    if (!token) {
      setSyncError('Primero inicia sesión con Google para leer tu hoja.');
      return;
    }

    setSyncError(null);
    setImportSummary(null);
    setIsSyncing(true);
    try {
      const targetTabParam = overrideTab || selectedTab;
      const query = targetTabParam ? `?tab=${encodeURIComponent(targetTabParam)}` : '';
      const res = await fetch(`/api/outbound/sheet/rows${query}`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      const data = await readApiJson<{
        error?: string;
        title?: string;
        tab?: string;
        tabs?: Array<{ sheetId: number; title: string }>;
        rows?: Array<Record<string, string>>;
      }>(res, `Error al leer Google Sheets (HTTP ${res.status}).`);

      if (!res.ok || data.error) {
        if (res.status === 401) {
          clearCachedSheetsToken();
          setAccessToken(null);
          setUser(null);
        }
        throw new Error(data.error || `Error al leer Google Sheets (HTTP ${res.status}).`);
      }

      setSheetMeta({
        spreadsheetId: 'server-configured',
        title: data.title || 'Hoja de outbound',
        tabs: data.tabs ?? [],
      });
      if (data.tab) setSelectedTab(data.tab);

      const summary = upsertOutbound(leads, data.rows ?? []);
      setImportSummary(summary);
      onImportLeads(summary.next);
      setLastSyncedAt(
        new Date().toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })
      );
    } catch (err) {
      setSyncError(err instanceof Error ? err.message : 'Error al sincronizar con Google Sheets.');
    } finally {
      setIsSyncing(false);
    }
  };

  const handleSyncPublicSheet = async (opts: {
    sheetId?: string;
    gid?: string;
    silentIfPrivate?: boolean;
  }) => {
    if (!opts.silentIfPrivate) {
      setSyncError(null);
      setImportSummary(null);
    }
    setIsSyncing(true);
    try {
      const params = new URLSearchParams();
      if (opts.sheetId) params.set('sheetId', opts.sheetId);
      if (opts.gid) params.set('gid', opts.gid);
      const qs = params.toString();
      const res = await fetch(`/api/outbound/sheet/public${qs ? `?${qs}` : ''}`);
      const data = await readApiJson<{
        error?: string;
        title?: string;
        rows?: Array<Record<string, string>>;
      }>(res, `Error al leer la hoja (HTTP ${res.status}).`);

      if (!res.ok || data.error) {
        if (opts.silentIfPrivate && res.status === 403) return;
        throw new Error(data.error || `Error al leer la hoja (HTTP ${res.status}).`);
      }

      if (data.title && !sheetMeta) {
        setSheetMeta({
          spreadsheetId: opts.sheetId || 'server-configured',
          title: data.title,
          tabs: [],
        });
      }

      const summary = upsertOutbound(leads, data.rows ?? []);
      setImportSummary(summary);
      onImportLeads(summary.next);
      setLastSyncedAt(
        new Date().toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })
      );
      setSyncError(null);
    } catch (err) {
      if (!opts.silentIfPrivate) {
        setSyncError(
          err instanceof Error ? err.message : 'Error al leer la hoja de Google Sheets.'
        );
      }
    } finally {
      setIsSyncing(false);
    }
  };

  useEffect(() => {
    if (serverSheetConfigured && !accessToken && !showCustomSheet && !autoPublicTriedRef.current && leads.length === 0) {
      autoPublicTriedRef.current = true;
      void handleSyncPublicSheet({ silentIfPrivate: true });
    }
  }, [serverSheetConfigured, accessToken, showCustomSheet, leads.length]);

  useEffect(() => {
    if (serverSheetConfigured && accessToken && !showCustomSheet && !autoSyncedRef.current) {
      autoSyncedRef.current = true;
      void handleSyncServerSheet(accessToken);
    }
    if (!accessToken) {
      autoSyncedRef.current = false;
    }
  }, [serverSheetConfigured, accessToken, showCustomSheet]);

  const handleSyncSheet = async (overrideTab?: string) => {
    if (serverSheetConfigured && !showCustomSheet) {
      if (accessToken) {
        await handleSyncServerSheet(undefined, overrideTab);
      } else {
        await handleSyncPublicSheet({});
      }
      return;
    }

    setSyncError(null);
    setImportSummary(null);

    const sheetId = extractSpreadsheetId(sheetInput);
    if (!sheetId) {
      setSyncError('Introduce un ID o URL válido de Google Sheets.');
      return;
    }

    // If not signed in with Google, read directly via server CSV link endpoint (works when shared by link)
    if (!accessToken) {
      await handleSyncPublicSheet({ sheetId, gid: extractGid(sheetInput) });
      return;
    }

    setIsSyncing(true);
    try {
      const meta = await fetchSpreadsheetMeta(sheetId, accessToken);
      setSheetMeta(meta);

      if (meta.tabs.length === 0) {
        throw new Error('La hoja no contiene pestañas legibles.');
      }

      const targetTab =
        overrideTab && meta.tabs.some((t) => t.title === overrideTab)
          ? overrideTab
          : selectedTab && meta.tabs.some((t) => t.title === selectedTab)
          ? selectedTab
          : meta.tabs[0].title;

      setSelectedTab(targetTab);

      const rows = await fetchSheetRows(sheetId, targetTab, accessToken);
      const summary = upsertOutbound(leads, rows);
      setImportSummary(summary);
      onImportLeads(summary.next);
      setLastSyncedAt(
        new Date().toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })
      );
    } catch (err) {
      if (err instanceof SheetsApiError && err.status === 401) {
        clearCachedSheetsToken();
        setAccessToken(null);
        setUser(null);
      }
      setSyncError(err instanceof Error ? err.message : 'Error al sincronizar con Google Sheets.');
    } finally {
      setIsSyncing(false);
    }
  };

  const handleCsvFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSyncError(null);
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result ?? '');
      const rows = parseCSV(text);
      const summary = upsertOutbound(leads, rows);
      setImportSummary(summary);
      if (summary.filas > 0) {
        onImportLeads(summary.next);
      } else {
        setSyncError('El archivo CSV no contiene filas de datos válidas.');
      }
      e.target.value = '';
    };
    reader.readAsText(file, 'utf-8');
  };

  const funnel = useMemo(() => computeFunnel(leads), [leads]);
  const stale = useMemo(() => getStaleLeads(leads, 14), [leads]);
  const totalArr = useMemo(() => leads.reduce((sum, l) => sum + (l.arr ?? 0), 0), [leads]);

  const sectors = useMemo(() => {
    const map = new Map<string, { sector: string; cuentas: number; arr: number }>();
    for (const l of leads) {
      const key = l.sector || 'Sin sector';
      const cur = map.get(key) ?? { sector: key, cuentas: 0, arr: 0 };
      cur.cuentas++;
      cur.arr += l.arr ?? 0;
      map.set(key, cur);
    }
    return Array.from(map.values()).sort((a, b) => b.arr - a.arr);
  }, [leads]);

  const topAccounts = useMemo(
    () => [...leads].sort((a, b) => (b.arr ?? 0) - (a.arr ?? 0)).slice(0, 10),
    [leads]
  );

  const filteredLeads = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...leads]
      .filter((l) => stageFilter.includes(l.stage))
      .filter((l) => {
        if (!q) return true;
        return (
          l.company.toLowerCase().includes(q) ||
          l.contact.toLowerCase().includes(q) ||
          l.username.toLowerCase().includes(q) ||
          l.sector.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => (b.arr ?? 0) - (a.arr ?? 0));
  }, [leads, stageFilter, search]);

  const toggleStage = (st: OutboundStage) => {
    setStageFilter((prev) =>
      prev.includes(st) ? prev.filter((s) => s !== st) : [...prev, st]
    );
  };

  const funnelChartData = OUTBOUND_STAGES.map((st) => ({
    label: st.slice(0, 6),
    sublabel: st,
    value: funnel.por_etapa[st] ?? 0,
    color: st === 'descartado' ? '#484f58' : '#3fb950',
  }));

  const connectionPanel = (
    <div className="bg-[#161b22] border border-[#30363d] rounded-lg p-5 space-y-4">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-[#e6edf3]">
            Conexión con Google Sheets (solo lectura)
          </h2>
          <p className="mt-0.5 text-xs text-[#8b949e]">
            {user
              ? `Conectado como ${user.email ?? 'cuenta de Google'}${
                  sheetMeta ? ` · ${sheetMeta.title}` : ''
                }${lastSyncedAt ? ` · sync ${lastSyncedAt}` : ''}`
              : 'Conecta tu cuenta de Google y pega la URL o ID de tu hoja para cargar tu lista real.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {!isCheckingAuth && !accessToken && (
            <button
              type="button"
              disabled={isSigningIn}
              onClick={handleGoogleSignIn}
              className="inline-flex items-center gap-2.5 px-4 py-2 rounded-md bg-white hover:bg-neutral-100 text-[#1f1f1f] text-xs font-medium border border-neutral-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-70"
            >
              {isSigningIn ? <Loader2 className="w-4 h-4 animate-spin" /> : <GoogleGIcon />}
              Sign in with Google
            </button>
          )}

          {accessToken && (
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-[#0d1117] border border-[#30363d] hover:border-[#484f58] text-xs text-[#c9d1d9] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Desconectar
            </button>
          )}

          <input
            ref={fileRef}
            type="file"
            accept=".csv,text/csv"
            onChange={handleCsvFile}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-[#0d1117] border border-[#30363d] hover:border-[#3fb950] text-xs font-medium text-[#e6edf3] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5 text-[#3fb950]" />
            Importar CSV
          </button>

          {leads.length > 0 && (
            <button
              type="button"
              onClick={() => setConfirmClearOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-[#0d1117] border border-[#30363d] hover:border-[#f85149]/70 text-xs text-[#8b949e] hover:text-[#f85149] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Limpiar
            </button>
          )}
        </div>
      </div>

      {/* Sheet ID & Tab selector */}
      <div className="grid grid-cols-1 md:grid-cols-[1fr_200px_auto] gap-2.5 pt-3 border-t border-[#21262d]">
        {serverSheetConfigured && !showCustomSheet ? (
          <div className="flex items-center justify-between gap-3 rounded-md bg-[#0d1117] border border-[#21262d] px-3 py-2 text-xs text-[#8b949e]">
            <span>Hoja configurada en el servidor (ID oculto)</span>
            <button
              type="button"
              onClick={() => setShowCustomSheet(true)}
              className="text-[#c9d1d9] hover:text-[#3fb950] underline cursor-pointer shrink-0"
            >
              Usar otra hoja
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={sheetInput}
              onChange={(e) => setSheetInput(e.target.value)}
              placeholder="Pega el ID o la URL completa de tu Google Sheet"
              className="w-full rounded-md bg-[#0d1117] border border-[#30363d] px-3 py-2 text-xs font-mono text-[#e6edf3] placeholder:text-[#6e7681] focus:outline-none focus:border-[#3fb950]"
            />
            {serverSheetConfigured && (
              <button
                type="button"
                onClick={() => setShowCustomSheet(false)}
                className="text-xs text-[#8b949e] hover:text-[#e6edf3] whitespace-nowrap cursor-pointer"
              >
                Usar env
              </button>
            )}
          </div>
        )}

        {sheetMeta && sheetMeta.tabs.length > 0 ? (
          <select
            value={selectedTab}
            onChange={(e) => {
              const nextTab = e.target.value;
              setSelectedTab(nextTab);
              if (accessToken) void handleSyncSheet(nextTab);
            }}
            aria-label="Pestaña de la hoja"
            className="w-full rounded-md bg-[#0d1117] border border-[#30363d] px-3 py-2 text-xs text-[#e6edf3] focus:outline-none focus:border-[#3fb950] cursor-pointer"
          >
            {sheetMeta.tabs.map((t) => (
              <option key={t.sheetId} value={t.title}>
                {t.title}
              </option>
            ))}
          </select>
        ) : (
          <div className="hidden md:flex items-center px-3 text-xs text-[#6e7681]">
            Pestaña detectada al leer
          </div>
        )}

        <button
          type="button"
          disabled={
            isSyncing ||
            ((!serverSheetConfigured || showCustomSheet) && !sheetInput.trim())
          }
          onClick={() => void handleSyncSheet()}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-md bg-[#3fb950] hover:bg-[#2ea043] disabled:opacity-50 text-[#0d1117] text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          {isSyncing ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <RefreshCw className="w-3.5 h-3.5" />
          )}
          {serverSheetConfigured && !showCustomSheet ? 'Actualizar ahora' : 'Sincronizar hoja'}
        </button>
      </div>

      {syncError && (
        <div className="rounded-md border border-[#f85149]/50 bg-[#f85149]/10 px-3.5 py-2.5 text-xs text-[#ffa198]">
          {syncError}
        </div>
      )}

      {importSummary && (
        <div className="rounded-md bg-[#0d1117] border border-[#21262d] px-3.5 py-2.5 text-xs font-mono text-[#c9d1d9] space-y-1">
          <div>
            Sync OK: {importSummary.filas} filas · nuevos {importSummary.nuevos} · actualizados{' '}
            {importSummary.actualizados} · sin UID {importSummary.sin_uid}
          </div>
          {Object.keys(importSummary.mapping).length > 0 && (
            <div className="text-[#8b949e]">
              Columnas:{' '}
              {Object.entries(importSummary.mapping)
                .map(([k, v]) => `${k}←${v}`)
                .join(', ')}
            </div>
          )}
          {importSummary.sin_mapear.length > 0 && (
            <div className="text-[#d29922]">
              Estados sin mapear: {importSummary.sin_mapear.join(', ')}
            </div>
          )}
        </div>
      )}
    </div>
  );

  return (
    <div className="space-y-6">
      {connectionPanel}

      {/* Real empty state when no Google Sheet or CSV has been connected yet */}
      {leads.length === 0 ? (
        <div className="bg-[#161b22] border border-[#30363d] rounded-lg px-6 py-12 text-center space-y-3">
          <h3 className="text-base font-semibold text-[#e6edf3]">Sin lista real conectada</h3>
          <p className="text-sm text-[#8b949e] max-w-lg mx-auto leading-relaxed">
            No se muestran datos ficticios. Inicia sesión con Google arriba, pega el ID o URL de tu hoja y pulsa <span className="text-[#e6edf3] font-medium">Sincronizar hoja</span> (o importa un CSV) para cargar tus cuentas y redactar emails en frío con IA.
          </p>
        </div>
      ) : (
        <>
          {/* KPIs */}
          <div className="grid grid-cols-2 lg:grid-cols-5 border border-[#30363d] rounded-lg overflow-hidden bg-[#161b22]">
            <div className="p-4">
              <div className="text-xs text-[#8b949e]">Cuentas</div>
              <div className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#e6edf3]">
                {leads.length}
              </div>
            </div>
            <div className="p-4 border-l border-[#21262d]">
              <div className="text-xs text-[#8b949e]">ARR potencial</div>
              <div className="mt-1 font-mono text-xl sm:text-2xl font-semibold tabular-nums text-[#e6edf3]">
                €{Math.round(totalArr).toLocaleString('es-ES')}
              </div>
            </div>
            <div className="p-4 border-t lg:border-t-0 lg:border-l border-[#21262d]">
              <div className="text-xs text-[#8b949e]">Sectores</div>
              <div className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#e6edf3]">
                {sectors.length}
              </div>
            </div>
            <div className="p-4 border-t border-l lg:border-t-0 border-[#21262d]">
              <div className="text-xs text-[#8b949e]">Tasa respuesta</div>
              <div className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#3fb950]">
                {funnel.tasa_respuesta}%
              </div>
              <div className="mt-0.5 font-mono text-xs tabular-nums text-[#8b949e]">
                {funnel.respondieron} leads
              </div>
            </div>
            <div className="p-4 border-t col-span-2 lg:col-span-1 lg:border-t-0 lg:border-l border-[#21262d]">
              <div className="text-xs text-[#8b949e]">Reuniones / Opps</div>
              <div className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#e6edf3]">
                {funnel.reuniones} / {funnel.oportunidades}
              </div>
              <div className="mt-0.5 font-mono text-xs tabular-nums text-[#8b949e]">
                {funnel.clientes} clientes
              </div>
            </div>
          </div>

          {/* Top 10 ICP */}
          <section className="space-y-3">
            <h2 className="text-base font-semibold text-[#e6edf3]">
              Top cuentas por ARR (priorización ICP)
            </h2>
            <div className="border border-[#30363d] rounded-lg overflow-hidden bg-[#161b22]">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-[#30363d] text-xs text-[#8b949e] bg-[#0d1117]/40">
                      <th className="px-4 py-2.5 font-medium">Empresa</th>
                      <th className="px-4 py-2.5 font-medium">Contacto</th>
                      <th className="px-4 py-2.5 font-medium">Usuario</th>
                      <th className="px-4 py-2.5 font-medium">Sector</th>
                      <th className="px-4 py-2.5 font-medium text-right">ARR EUR</th>
                      <th className="px-4 py-2.5 font-medium text-right">Followers</th>
                      <th className="px-4 py-2.5 font-medium">Etapa</th>
                      <th className="px-4 py-2.5 font-medium text-right">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#21262d]">
                    {topAccounts.map((l) => (
                      <tr key={l.uid} className="hover:bg-[#1c2128] transition-colors">
                        <td className="px-4 py-2.5 font-medium text-[#e6edf3] whitespace-nowrap">
                          {l.company}
                        </td>
                        <td className="px-4 py-2.5 text-[#c9d1d9] whitespace-nowrap">
                          {l.contact}
                        </td>
                        <td className="px-4 py-2.5 font-mono text-xs text-[#8b949e] whitespace-nowrap">
                          {l.username}
                        </td>
                        <td className="px-4 py-2.5 text-[#c9d1d9]">{l.sector}</td>
                        <td className="px-4 py-2.5 font-mono text-xs tabular-nums text-right text-[#e6edf3]">
                          {l.arr !== null ? `€${Math.round(l.arr).toLocaleString('es-ES')}` : '—'}
                        </td>
                        <td className="px-4 py-2.5 font-mono text-xs tabular-nums text-right text-[#8b949e]">
                          {l.followers !== null ? l.followers.toLocaleString('es-ES') : '—'}
                        </td>
                        <td className="px-4 py-2">
                          <select
                            value={l.stage}
                            onChange={(e) =>
                              onUpdateLeadStage(l.uid, e.target.value as OutboundStage)
                            }
                            aria-label={`Etapa de ${l.company}`}
                            className="rounded bg-[#0d1117] border border-[#30363d] px-2 py-1 text-xs font-mono text-[#e6edf3] focus:outline-none focus:border-[#3fb950] cursor-pointer"
                          >
                            {OUTBOUND_STAGES.map((st) => (
                              <option key={st} value={st}>
                                {st}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="px-4 py-2 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setEmailLead(l)}
                              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-[#0d1117] border border-[#30363d] hover:border-[#3fb950] text-xs font-medium text-[#e6edf3] transition-colors cursor-pointer"
                            >
                              <Sparkles className="w-3 h-3 text-[#3fb950]" />
                              Email IA
                            </button>
                            {l.link && /^https?:\/\//i.test(l.link) && (
                              <a
                                href={l.link}
                                target="_blank"
                                rel="noreferrer"
                                className="p-1 text-[#8b949e] hover:text-[#3fb950] transition-colors"
                                aria-label={`Abrir perfil de ${l.company}`}
                              >
                                <ExternalLink className="w-3.5 h-3.5" />
                              </a>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </section>

          {/* Sector ARR + Funnel */}
          <section className="grid grid-cols-1 xl:grid-cols-2 gap-6">
            <div className="bg-[#161b22] border border-[#30363d] rounded-lg p-5 space-y-4">
              <h2 className="text-base font-semibold text-[#e6edf3]">ARR potencial por sector</h2>
              <HorizontalBarChart
                data={sectors.map((s) => ({
                  label: s.sector,
                  meta: `${s.cuentas} cuentas`,
                  value: s.arr,
                }))}
                formatValue={(v) => `€${Math.round(v).toLocaleString('es-ES')}`}
              />
            </div>

            <div className="bg-[#161b22] border border-[#30363d] rounded-lg p-5 space-y-4">
              <div className="flex items-baseline justify-between gap-2">
                <h2 className="text-base font-semibold text-[#e6edf3]">Embudo de etapas</h2>
                <span className="font-mono text-xs tabular-nums text-[#8b949e]">
                  {funnel.activos} activos · {funnel.por_etapa.descartado} descartados
                </span>
              </div>
              <VerticalBarChart
                data={funnelChartData}
                height={175}
                formatValue={(v) => `${v} leads`}
              />
              <div className="pt-2 border-t border-[#21262d] grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div>
                  <div className="text-[#8b949e]">Respuesta</div>
                  <div className="font-mono tabular-nums text-[#e6edf3]">
                    {funnel.tasa_respuesta}%
                  </div>
                </div>
                <div>
                  <div className="text-[#8b949e]">Reunión</div>
                  <div className="font-mono tabular-nums text-[#e6edf3]">
                    {funnel.tasa_reunion}%
                  </div>
                </div>
                <div>
                  <div className="text-[#8b949e]">Oportunidad</div>
                  <div className="font-mono tabular-nums text-[#e6edf3]">{funnel.tasa_opp}%</div>
                </div>
                <div>
                  <div className="text-[#8b949e]">Cierre</div>
                  <div className="font-mono tabular-nums text-[#e6edf3]">
                    {funnel.tasa_cierre}%
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Stale leads */}
          <section className="space-y-3">
            <div className="flex items-baseline justify-between">
              <h2 className="text-base font-semibold text-[#e6edf3]">
                Leads fríos (&gt;14 días sin toque)
              </h2>
              <span className="font-mono text-xs tabular-nums text-[#8b949e]">
                {stale.length} cuentas
              </span>
            </div>

            {stale.length > 0 ? (
              <div className="border border-[#30363d] rounded-lg overflow-hidden bg-[#161b22]">
                <div className="max-h-60 overflow-y-auto overflow-x-auto">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead className="sticky top-0 bg-[#161b22] border-b border-[#30363d] text-xs text-[#8b949e]">
                      <tr>
                        <th className="px-4 py-2 font-medium">Empresa</th>
                        <th className="px-4 py-2 font-medium">Contacto</th>
                        <th className="px-4 py-2 font-medium">Etapa</th>
                        <th className="px-4 py-2 font-medium text-right">Último toque</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#21262d]">
                      {stale.map((l) => (
                        <tr key={l.uid} className="hover:bg-[#1c2128] transition-colors">
                          <td className="px-4 py-2 text-[#e6edf3]">{l.company}</td>
                          <td className="px-4 py-2 text-[#c9d1d9]">{l.contact}</td>
                          <td className="px-4 py-2 font-mono text-xs text-[#8b949e]">{l.stage}</td>
                          <td className="px-4 py-2 font-mono text-xs tabular-nums text-right text-[#d29922]">
                            {l.last_touch}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : (
              <div className="border border-[#30363d] rounded-lg px-4 py-3.5 bg-[#161b22] text-sm text-[#3fb950]">
                Ninguno (o sin fechas). Cadencia impecable.
              </div>
            )}
          </section>

          {/* Full filterable directory */}
          <section className="space-y-3">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1.5">
                {OUTBOUND_STAGES.map((st) => {
                  const active = stageFilter.includes(st);
                  return (
                    <button
                      key={st}
                      type="button"
                      onClick={() => toggleStage(st)}
                      className={`px-2.5 py-1 rounded text-xs font-mono border transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#21262d] border-[#3fb950]/70 text-[#e6edf3]'
                          : 'bg-[#0d1117] border-[#30363d] text-[#8b949e] hover:text-[#e6edf3]'
                      }`}
                    >
                      {st}
                    </button>
                  );
                })}
              </div>
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar empresa, contacto o sector..."
                className="w-full lg:w-72 rounded-md bg-[#161b22] border border-[#30363d] px-3 py-1.5 text-xs text-[#e6edf3] placeholder:text-[#6e7681] focus:outline-none focus:border-[#3fb950]"
              />
            </div>

            <div className="border border-[#30363d] rounded-lg overflow-hidden bg-[#161b22]">
              <div className="max-h-96 overflow-y-auto overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead className="sticky top-0 bg-[#161b22] border-b border-[#30363d] text-xs text-[#8b949e]">
                    <tr>
                      <th className="px-4 py-2 font-medium">Empresa</th>
                      <th className="px-4 py-2 font-medium">Contacto</th>
                      <th className="px-4 py-2 font-medium">Sector</th>
                      <th className="px-4 py-2 font-medium text-right">ARR EUR</th>
                      <th className="px-4 py-2 font-medium">Etapa</th>
                      <th className="px-4 py-2 font-medium text-right">Último toque</th>
                      <th className="px-4 py-2 font-medium text-right">Email IA</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#21262d]">
                    {filteredLeads.map((l) => (
                      <tr key={l.uid} className="hover:bg-[#1c2128] transition-colors">
                        <td className="px-4 py-2 text-[#e6edf3] whitespace-nowrap">{l.company}</td>
                        <td className="px-4 py-2 text-[#c9d1d9] whitespace-nowrap">{l.contact}</td>
                        <td className="px-4 py-2 text-[#8b949e]">{l.sector}</td>
                        <td className="px-4 py-2 font-mono text-xs tabular-nums text-right text-[#c9d1d9]">
                          {l.arr !== null ? `€${Math.round(l.arr).toLocaleString('es-ES')}` : '—'}
                        </td>
                        <td className="px-4 py-1.5">
                          <select
                            value={l.stage}
                            onChange={(e) =>
                              onUpdateLeadStage(l.uid, e.target.value as OutboundStage)
                            }
                            aria-label={`Cambiar etapa de ${l.company}`}
                            className="rounded bg-[#0d1117] border border-[#30363d] px-2 py-0.5 text-xs font-mono text-[#e6edf3] focus:outline-none focus:border-[#3fb950] cursor-pointer"
                          >
                            {OUTBOUND_STAGES.map((st) => (
                              <option key={st} value={st}>
                                {st}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="px-4 py-2 font-mono text-xs tabular-nums text-right text-[#8b949e] whitespace-nowrap">
                          {l.last_touch ?? '—'}
                        </td>
                        <td className="px-4 py-1.5 text-right">
                          <button
                            type="button"
                            onClick={() => setEmailLead(l)}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded bg-[#0d1117] border border-[#30363d] hover:border-[#3fb950] text-xs text-[#e6edf3] transition-colors cursor-pointer"
                          >
                            <Sparkles className="w-3 h-3 text-[#3fb950]" />
                            Redactar
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        </>
      )}

      {/* Confirmation modal for clearing loaded outbound list */}
      {confirmClearOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/60" onClick={() => setConfirmClearOpen(false)} />
          <div className="relative z-10 w-full max-w-sm rounded-lg bg-[#161b22] border border-[#30363d] p-5 space-y-4">
            <div>
              <h3 className="text-sm font-semibold text-[#e6edf3]">Limpiar lista de outbound</h3>
              <p className="mt-1.5 text-xs text-[#8b949e] leading-relaxed">
                ¿Quieres borrar las {leads.length} cuentas cargadas localmente? Esto no modifica tu Google Sheet.
              </p>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmClearOpen(false)}
                className="px-3 py-1.5 rounded-md border border-[#30363d] text-xs text-[#c9d1d9] hover:bg-[#1c2128] cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => {
                  onClearLeads();
                  setImportSummary(null);
                  setConfirmClearOpen(false);
                }}
                className="px-3 py-1.5 rounded-md bg-[#f85149] hover:bg-[#da3633] text-xs font-semibold text-white cursor-pointer"
              >
                Limpiar lista
              </button>
            </div>
          </div>
        </div>
      )}

      <ColdEmailDrawer lead={emailLead} onClose={() => setEmailLead(null)} />
    </div>
  );
}
