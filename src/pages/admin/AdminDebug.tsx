import { useEffect, useState } from 'react';
import {
  RefreshCw, CheckCircle, XCircle, Database, Key, Globe, Server,
  Zap, Clock, AlertTriangle, Play, FileText, ArrowRight
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../context/AuthContext';

interface CheckResult {
  label: string;
  status: 'ok' | 'error' | 'loading';
  detail: string;
  icon: React.ComponentType<{ className?: string }>;
}

interface SyncLogEntry {
  id: string;
  sync_type: string;
  status: string;
  error_message: string | null;
  products_synced: number | null;
  colors_synced: number | null;
  skus_synced: number | null;
  sync_duration_ms: number | null;
  sync_started_at: string | null;
  sync_completed_at: string | null;
  api_response: string | null;
  created_at: string;
}

interface PenCarrieConfig {
  id: string;
  customer_code: string;
  api_endpoint: string;
  environment: string;
  auto_sync_enabled: boolean;
  sync_prices: boolean;
  last_sync_at: string | null;
  last_sync_status: string | null;
  ip_whitelisted: boolean;
}

interface PenCarrieTestResult {
  status: 'idle' | 'testing' | 'success' | 'error';
  message: string;
  details: Record<string, unknown> | null;
  duration_ms: number | null;
}

export default function AdminDebug() {
  const [checks, setChecks] = useState<CheckResult[]>([]);
  const [running, setRunning] = useState(false);
  const { user, isAdmin } = useAuth();
  const [tableCounts, setTableCounts] = useState<Record<string, number | null>>({});

  const [pencarrieConfig, setPencarrieConfig] = useState<PenCarrieConfig | null>(null);
  const [syncLogs, setSyncLogs] = useState<SyncLogEntry[]>([]);
  const [pencarrieTest, setPencarrieTest] = useState<PenCarrieTestResult>({
    status: 'idle', message: '', details: null, duration_ms: null
  });
  const [expandedLog, setExpandedLog] = useState<string | null>(null);
  const [pencarrieCounts, setPencarrieCounts] = useState<Record<string, number | null>>({});

  async function runChecks() {
    setRunning(true);
    const results: CheckResult[] = [];

    results.push({
      label: 'Supabase URL',
      status: import.meta.env.VITE_SUPABASE_URL ? 'ok' : 'error',
      detail: import.meta.env.VITE_SUPABASE_URL
        ? `Connected to ${new URL(import.meta.env.VITE_SUPABASE_URL).hostname}`
        : 'VITE_SUPABASE_URL is not set',
      icon: Globe,
    });

    results.push({
      label: 'Supabase Anon Key',
      status: import.meta.env.VITE_SUPABASE_ANON_KEY ? 'ok' : 'error',
      detail: import.meta.env.VITE_SUPABASE_ANON_KEY
        ? `Key present (${import.meta.env.VITE_SUPABASE_ANON_KEY.substring(0, 20)}...)`
        : 'VITE_SUPABASE_ANON_KEY is not set',
      icon: Key,
    });

    try {
      const { error } = await supabase.from('site_settings').select('key').limit(1);
      results.push({
        label: 'Database Connection',
        status: error ? 'error' : 'ok',
        detail: error ? error.message : 'Successfully connected to database',
        icon: Database,
      });
    } catch (err) {
      results.push({
        label: 'Database Connection',
        status: 'error',
        detail: String(err),
        icon: Database,
      });
    }

    results.push({
      label: 'Auth Status',
      status: user ? 'ok' : 'error',
      detail: user ? `Logged in as ${user.email}` : 'Not authenticated',
      icon: Key,
    });

    results.push({
      label: 'Admin Access',
      status: isAdmin ? 'ok' : 'error',
      detail: isAdmin ? 'User has admin privileges' : 'User is not an admin',
      icon: Server,
    });

    const tables = ['sliders', 'pages', 'services', 'site_settings', 'admin_profiles'];
    const counts: Record<string, number | null> = {};

    for (const table of tables) {
      try {
        const { count, error } = await supabase.from(table).select('*', { count: 'exact', head: true });
        counts[table] = error ? null : (count ?? 0);
        results.push({
          label: `Table: ${table}`,
          status: error ? 'error' : 'ok',
          detail: error ? error.message : `${count ?? 0} rows`,
          icon: Database,
        });
      } catch {
        counts[table] = null;
        results.push({
          label: `Table: ${table}`,
          status: 'error',
          detail: 'Failed to query table',
          icon: Database,
        });
      }
    }

    setTableCounts(counts);
    setChecks(results);

    await loadPencarrieData();

    setRunning(false);
  }

  async function loadPencarrieData() {
    const { data: config } = await supabase
      .from('pencarrie_config')
      .select('*')
      .maybeSingle();
    setPencarrieConfig(config);

    const { data: logs } = await supabase
      .from('pencarrie_sync_log')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(20);
    setSyncLogs(logs || []);

    const pcTables = ['pencarrie_products', 'pencarrie_colors', 'pencarrie_stock'];
    const pcCounts: Record<string, number | null> = {};
    for (const table of pcTables) {
      try {
        const { count, error } = await supabase.from(table).select('*', { count: 'exact', head: true });
        pcCounts[table] = error ? null : (count ?? 0);
      } catch {
        pcCounts[table] = null;
      }
    }
    setPencarrieCounts(pcCounts);
  }

  async function runPencarrieTest() {
    setPencarrieTest({ status: 'testing', message: 'Calling pencarrie-sync edge function...', details: null, duration_ms: null });
    const start = Date.now();

    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        setPencarrieTest({ status: 'error', message: 'Not authenticated. Please log in first.', details: null, duration_ms: Date.now() - start });
        return;
      }

      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/pencarrie-sync`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${session.access_token}`,
            'Content-Type': 'application/json',
            'apikey': import.meta.env.VITE_SUPABASE_ANON_KEY,
          },
        }
      );

      const duration = Date.now() - start;
      const body = await response.json();

      if (response.ok) {
        setPencarrieTest({
          status: 'success',
          message: `Sync completed: ${body.products || 0} products, ${body.colors || 0} colors, ${body.skus || 0} SKUs`,
          details: body,
          duration_ms: duration,
        });
      } else {
        setPencarrieTest({
          status: 'error',
          message: body.error || `HTTP ${response.status} ${response.statusText}`,
          details: body,
          duration_ms: duration,
        });
      }
    } catch (err) {
      setPencarrieTest({
        status: 'error',
        message: err instanceof Error ? err.message : 'Unknown error',
        details: null,
        duration_ms: Date.now() - start,
      });
    }

    await loadPencarrieData();
  }

  useEffect(() => { runChecks(); }, []);

  function formatTimestamp(ts: string | null) {
    if (!ts) return 'Never';
    const d = new Date(ts);
    return d.toLocaleString();
  }

  function getStatusColor(status: string) {
    switch (status) {
      case 'success': return 'bg-green-100 text-green-700';
      case 'error': return 'bg-red-100 text-red-700';
      case 'in_progress': return 'bg-amber-100 text-amber-700';
      case 'partial': return 'bg-orange-100 text-orange-700';
      default: return 'bg-slate-100 text-slate-700';
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Debug Panel</h1>
          <p className="text-sm text-slate-500">System health checks and diagnostics</p>
        </div>
        <button
          onClick={runChecks}
          disabled={running}
          className="bg-teal-600 text-white px-4 py-2.5 rounded-lg text-sm font-semibold hover:bg-teal-700 transition-colors flex items-center gap-2 disabled:opacity-50"
        >
          <RefreshCw className={`w-4 h-4 ${running ? 'animate-spin' : ''}`} />
          {running ? 'Running...' : 'Re-run Checks'}
        </button>
      </div>

      <div className="space-y-3">
        {checks.map((check, i) => (
          <div key={i} className="bg-white rounded-xl border border-slate-200 p-4 flex items-center gap-4">
            <div className={`p-2 rounded-lg shrink-0 ${
              check.status === 'ok' ? 'bg-green-50' : check.status === 'error' ? 'bg-red-50' : 'bg-slate-50'
            }`}>
              {check.status === 'ok' ? (
                <CheckCircle className="w-5 h-5 text-green-600" />
              ) : (
                <XCircle className="w-5 h-5 text-red-500" />
              )}
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-medium text-slate-800 text-sm">{check.label}</p>
              <p className="text-xs text-slate-500 truncate">{check.detail}</p>
            </div>
            <span className={`text-xs font-medium px-2.5 py-1 rounded-full ${
              check.status === 'ok' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
            }`}>
              {check.status === 'ok' ? 'PASS' : 'FAIL'}
            </span>
          </div>
        ))}
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-6">
        <h2 className="text-lg font-semibold text-slate-800 mb-4">Table Row Counts</h2>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
          {Object.entries(tableCounts).map(([table, count]) => (
            <div key={table} className="bg-slate-50 rounded-lg p-4 text-center">
              <p className="text-2xl font-bold text-slate-800">{count ?? '-'}</p>
              <p className="text-xs text-slate-500 mt-1">{table}</p>
            </div>
          ))}
        </div>
      </div>

      {/* PenCarrie API Diagnostics */}
      <div className="bg-white rounded-xl border-2 border-teal-200 overflow-hidden">
        <div className="bg-teal-50 border-b border-teal-200 px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-teal-100 p-2 rounded-lg">
              <Zap className="w-5 h-5 text-teal-700" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-slate-800">PenCarrie API Diagnostics</h2>
              <p className="text-xs text-slate-500">Connection testing, sync history, and configuration</p>
            </div>
          </div>
          <button
            onClick={runPencarrieTest}
            disabled={pencarrieTest.status === 'testing'}
            className="bg-teal-600 text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-teal-700 transition-colors flex items-center gap-2 disabled:opacity-50"
          >
            {pencarrieTest.status === 'testing' ? (
              <RefreshCw className="w-4 h-4 animate-spin" />
            ) : (
              <Play className="w-4 h-4" />
            )}
            {pencarrieTest.status === 'testing' ? 'Syncing...' : 'Test Sync Now'}
          </button>
        </div>

        <div className="p-6 space-y-6">

          {/* Test Result */}
          {pencarrieTest.status !== 'idle' && (
            <div className={`rounded-lg border p-4 ${
              pencarrieTest.status === 'success' ? 'bg-green-50 border-green-200' :
              pencarrieTest.status === 'error' ? 'bg-red-50 border-red-200' :
              'bg-amber-50 border-amber-200'
            }`}>
              <div className="flex items-start gap-3">
                {pencarrieTest.status === 'success' && <CheckCircle className="w-5 h-5 text-green-600 mt-0.5 shrink-0" />}
                {pencarrieTest.status === 'error' && <XCircle className="w-5 h-5 text-red-500 mt-0.5 shrink-0" />}
                {pencarrieTest.status === 'testing' && <RefreshCw className="w-5 h-5 text-amber-600 mt-0.5 shrink-0 animate-spin" />}
                <div className="flex-1 min-w-0">
                  <p className={`font-medium text-sm ${
                    pencarrieTest.status === 'success' ? 'text-green-800' :
                    pencarrieTest.status === 'error' ? 'text-red-800' :
                    'text-amber-800'
                  }`}>
                    {pencarrieTest.status === 'testing' ? 'Test In Progress' :
                     pencarrieTest.status === 'success' ? 'Sync Successful' : 'Sync Failed'}
                  </p>
                  <p className={`text-sm mt-1 ${
                    pencarrieTest.status === 'success' ? 'text-green-700' :
                    pencarrieTest.status === 'error' ? 'text-red-700' :
                    'text-amber-700'
                  }`}>
                    {pencarrieTest.message}
                  </p>
                  {pencarrieTest.duration_ms !== null && (
                    <p className="text-xs text-slate-500 mt-1 flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      Response time: {(pencarrieTest.duration_ms / 1000).toFixed(1)}s
                    </p>
                  )}
                  {pencarrieTest.details && (
                    <details className="mt-3">
                      <summary className="text-xs font-medium cursor-pointer text-slate-600 hover:text-slate-800">
                        Raw Response
                      </summary>
                      <pre className="mt-2 text-xs bg-white/50 rounded p-3 overflow-x-auto whitespace-pre-wrap break-all border border-slate-200">
                        {JSON.stringify(pencarrieTest.details, null, 2)}
                      </pre>
                    </details>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Configuration Check */}
          <div>
            <h3 className="text-sm font-semibold text-slate-700 mb-3 flex items-center gap-2">
              <Server className="w-4 h-4" />
              Configuration
            </h3>
            {pencarrieConfig ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <ConfigItem label="Customer Code" value={pencarrieConfig.customer_code} status="ok" />
                <ConfigItem label="Environment" value={pencarrieConfig.environment} status="ok" />
                <ConfigItem
                  label="API Endpoint (config)"
                  value={pencarrieConfig.api_endpoint}
                  status="ok"
                />
                <ConfigItem
                  label="Resolved Gateway URL"
                  value={pencarrieConfig.environment === 'sandbox'
                    ? 'https://sandbox.pencarrie.com/gateway/pcgetstockcsv'
                    : 'https://pencarrie.com/gateway/pcgetstockcsv'}
                  status="ok"
                />
                <ConfigItem label="Auto Sync" value={pencarrieConfig.auto_sync_enabled ? 'Enabled' : 'Disabled'} status={pencarrieConfig.auto_sync_enabled ? 'ok' : 'warn'} />
                <ConfigItem label="Sync Prices" value={pencarrieConfig.sync_prices ? 'Yes' : 'No'} status="ok" />
                <ConfigItem label="IP Whitelisted" value={pencarrieConfig.ip_whitelisted ? 'Yes' : 'No'} status={pencarrieConfig.ip_whitelisted ? 'ok' : 'warn'} />
                <ConfigItem label="Last Sync Status" value={pencarrieConfig.last_sync_status || 'Never synced'} status={pencarrieConfig.last_sync_status === 'success' ? 'ok' : pencarrieConfig.last_sync_status === 'error' ? 'error' : 'warn'} />
                <ConfigItem label="Last Sync At" value={formatTimestamp(pencarrieConfig.last_sync_at)} status={pencarrieConfig.last_sync_at ? 'ok' : 'warn'} />
              </div>
            ) : (
              <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-center gap-3">
                <XCircle className="w-5 h-5 text-red-500 shrink-0" />
                <div>
                  <p className="text-sm font-medium text-red-800">No PenCarrie configuration found</p>
                  <p className="text-xs text-red-600 mt-0.5">The pencarrie_config table is empty. Add a configuration row to enable syncing.</p>
                </div>
              </div>
            )}
          </div>

          {/* Edge Function Endpoint Check */}
          <div>
            <h3 className="text-sm font-semibold text-slate-700 mb-3 flex items-center gap-2">
              <Globe className="w-4 h-4" />
              Edge Function Endpoint
            </h3>
            <div className="bg-slate-50 rounded-lg p-3 font-mono text-xs text-slate-600 flex items-center gap-2 overflow-x-auto">
              <span className="bg-teal-100 text-teal-700 px-2 py-0.5 rounded font-semibold text-[10px]">POST</span>
              <span>{import.meta.env.VITE_SUPABASE_URL}/functions/v1/pencarrie-sync</span>
            </div>
          </div>

          {/* PenCarrie Table Counts */}
          <div>
            <h3 className="text-sm font-semibold text-slate-700 mb-3 flex items-center gap-2">
              <Database className="w-4 h-4" />
              PenCarrie Data
            </h3>
            <div className="grid grid-cols-3 gap-3">
              {Object.entries(pencarrieCounts).map(([table, count]) => {
                const shortName = table.replace('pencarrie_', '');
                return (
                  <div key={table} className={`rounded-lg p-4 text-center border ${
                    count === null ? 'bg-red-50 border-red-200' :
                    count === 0 ? 'bg-amber-50 border-amber-200' :
                    'bg-green-50 border-green-200'
                  }`}>
                    <p className={`text-2xl font-bold ${
                      count === null ? 'text-red-600' :
                      count === 0 ? 'text-amber-600' :
                      'text-green-700'
                    }`}>{count ?? 'ERR'}</p>
                    <p className="text-xs text-slate-500 mt-1">{shortName}</p>
                  </div>
                );
              })}
            </div>
            {Object.values(pencarrieCounts).every(c => c === 0 || c === null) && (
              <div className="mt-3 bg-amber-50 border border-amber-200 rounded-lg p-3 flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-600 mt-0.5 shrink-0" />
                <p className="text-xs text-amber-700">All PenCarrie tables are empty. Hit "Test Sync Now" above to attempt a data pull and diagnose issues.</p>
              </div>
            )}
          </div>

          {/* Sync History */}
          <div>
            <h3 className="text-sm font-semibold text-slate-700 mb-3 flex items-center gap-2">
              <FileText className="w-4 h-4" />
              Sync History ({syncLogs.length} entries)
            </h3>
            {syncLogs.length === 0 ? (
              <div className="bg-slate-50 rounded-lg p-6 text-center">
                <Clock className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                <p className="text-sm text-slate-500">No sync attempts recorded yet</p>
                <p className="text-xs text-slate-400 mt-1">Run a test sync to see results here</p>
              </div>
            ) : (
              <div className="space-y-2">
                {syncLogs.map((log) => (
                  <div key={log.id} className="border border-slate-200 rounded-lg overflow-hidden">
                    <button
                      onClick={() => setExpandedLog(expandedLog === log.id ? null : log.id)}
                      className="w-full p-3 flex items-center gap-3 hover:bg-slate-50 transition-colors text-left"
                    >
                      <ArrowRight className={`w-4 h-4 text-slate-400 transition-transform shrink-0 ${expandedLog === log.id ? 'rotate-90' : ''}`} />
                      <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${getStatusColor(log.status)}`}>
                        {log.status.toUpperCase()}
                      </span>
                      <span className="text-xs text-slate-500 flex-1 min-w-0 truncate">
                        {formatTimestamp(log.sync_started_at || log.created_at)}
                      </span>
                      {log.sync_duration_ms && (
                        <span className="text-xs text-slate-400 shrink-0">{(log.sync_duration_ms / 1000).toFixed(1)}s</span>
                      )}
                      {log.products_synced !== null && (
                        <span className="text-xs text-slate-500 shrink-0">
                          {log.products_synced}p / {log.colors_synced}c / {log.skus_synced}s
                        </span>
                      )}
                    </button>

                    {expandedLog === log.id && (
                      <div className="border-t border-slate-200 p-4 bg-slate-50 space-y-3">
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
                          <div>
                            <p className="text-slate-400 mb-0.5">Type</p>
                            <p className="text-slate-700 font-medium">{log.sync_type}</p>
                          </div>
                          <div>
                            <p className="text-slate-400 mb-0.5">Started</p>
                            <p className="text-slate-700 font-medium">{formatTimestamp(log.sync_started_at)}</p>
                          </div>
                          <div>
                            <p className="text-slate-400 mb-0.5">Completed</p>
                            <p className="text-slate-700 font-medium">{formatTimestamp(log.sync_completed_at)}</p>
                          </div>
                          <div>
                            <p className="text-slate-400 mb-0.5">Duration</p>
                            <p className="text-slate-700 font-medium">{log.sync_duration_ms ? `${(log.sync_duration_ms / 1000).toFixed(1)}s` : '-'}</p>
                          </div>
                        </div>

                        {log.products_synced !== null && (
                          <div className="grid grid-cols-3 gap-3">
                            <div className="bg-white rounded p-2 text-center border border-slate-200">
                              <p className="text-lg font-bold text-slate-800">{log.products_synced ?? 0}</p>
                              <p className="text-[10px] text-slate-500">Products</p>
                            </div>
                            <div className="bg-white rounded p-2 text-center border border-slate-200">
                              <p className="text-lg font-bold text-slate-800">{log.colors_synced ?? 0}</p>
                              <p className="text-[10px] text-slate-500">Colors</p>
                            </div>
                            <div className="bg-white rounded p-2 text-center border border-slate-200">
                              <p className="text-lg font-bold text-slate-800">{log.skus_synced ?? 0}</p>
                              <p className="text-[10px] text-slate-500">SKUs</p>
                            </div>
                          </div>
                        )}

                        {log.error_message && (
                          <div className="bg-red-50 border border-red-200 rounded p-3">
                            <p className="text-xs font-medium text-red-700 mb-1">Error Message</p>
                            <pre className="text-xs text-red-600 whitespace-pre-wrap break-all">{log.error_message}</pre>
                          </div>
                        )}

                        {log.api_response && (
                          <div className="bg-blue-50 border border-blue-200 rounded p-3">
                            <p className="text-xs font-medium text-blue-700 mb-1">API Response / Debug Info</p>
                            <pre className="text-xs text-blue-600 whitespace-pre-wrap break-all max-h-48 overflow-y-auto">{log.api_response}</pre>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Environment */}
      <div className="bg-white rounded-xl border border-slate-200 p-6">
        <h2 className="text-lg font-semibold text-slate-800 mb-4">Environment</h2>
        <div className="space-y-2 text-sm font-mono">
          <div className="flex gap-2">
            <span className="text-slate-500 w-48 shrink-0">MODE:</span>
            <span className="text-slate-800">{import.meta.env.MODE}</span>
          </div>
          <div className="flex gap-2">
            <span className="text-slate-500 w-48 shrink-0">BASE_URL:</span>
            <span className="text-slate-800">{import.meta.env.BASE_URL}</span>
          </div>
          <div className="flex gap-2">
            <span className="text-slate-500 w-48 shrink-0">DEV:</span>
            <span className="text-slate-800">{String(import.meta.env.DEV)}</span>
          </div>
          <div className="flex gap-2">
            <span className="text-slate-500 w-48 shrink-0">SUPABASE_URL:</span>
            <span className="text-slate-800 truncate">{import.meta.env.VITE_SUPABASE_URL || 'Not set'}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

function ConfigItem({ label, value, status }: { label: string; value: string; status: 'ok' | 'error' | 'warn' }) {
  return (
    <div className={`rounded-lg border p-3 ${
      status === 'ok' ? 'bg-white border-slate-200' :
      status === 'error' ? 'bg-red-50 border-red-200' :
      'bg-amber-50 border-amber-200'
    }`}>
      <p className="text-[10px] uppercase tracking-wider text-slate-400 mb-0.5">{label}</p>
      <p className={`text-sm font-medium break-all ${
        status === 'ok' ? 'text-slate-800' :
        status === 'error' ? 'text-red-700' :
        'text-amber-700'
      }`}>{value}</p>
    </div>
  );
}
