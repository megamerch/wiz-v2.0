import { useEffect, useState } from 'react';
import { RefreshCw, Database, Layers, Tag, Clock, CheckCircle2, XCircle, AlertTriangle } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import type { PFSyncLog } from '../../types';

interface CatalogueCounts {
  models: number;
  items: number;
  categories: number;
}

export default function AdminCatalogue() {
  const [counts, setCounts] = useState<CatalogueCounts>({ models: 0, items: 0, categories: 0 });
  const [syncLogs, setSyncLogs] = useState<PFSyncLog[]>([]);
  const [syncing, setSyncing] = useState(false);
  const [syncResult, setSyncResult] = useState<{ success: boolean; message: string } | null>(null);
  const [lastSynced, setLastSynced] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    const [modelsRes, itemsRes, catsRes, logsRes, settingRes] = await Promise.all([
      supabase.from('pf_models').select('id', { count: 'exact', head: true }),
      supabase.from('pf_items').select('id', { count: 'exact', head: true }),
      supabase.from('pf_categories').select('id', { count: 'exact', head: true }),
      supabase.from('pf_sync_log').select('*').order('synced_at', { ascending: false }).limit(10),
      supabase.from('site_settings').select('value').eq('key', 'catalogue_last_synced').maybeSingle(),
    ]);

    setCounts({
      models: modelsRes.count ?? 0,
      items: itemsRes.count ?? 0,
      categories: catsRes.count ?? 0,
    });
    setSyncLogs(logsRes.data ?? []);
    setLastSynced(settingRes.data?.value ?? '');
    setLoading(false);
  }

  async function handleSync() {
    setSyncing(true);
    setSyncResult(null);

    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        setSyncResult({ success: false, message: 'Not authenticated' });
        setSyncing(false);
        return;
      }

      const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
      const res = await fetch(`${supabaseUrl}/functions/v1/sync-catalogue`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${session.access_token}`,
          'Content-Type': 'application/json',
          'apikey': import.meta.env.VITE_SUPABASE_ANON_KEY,
        },
      });

      const data = await res.json();

      if (res.ok && data.success) {
        setSyncResult({
          success: true,
          message: `Synced ${data.models} models, ${data.items} items, ${data.categories} categories`,
        });
      } else {
        setSyncResult({ success: false, message: data.error || 'Sync failed' });
      }
    } catch (err) {
      setSyncResult({
        success: false,
        message: err instanceof Error ? err.message : 'Network error',
      });
    }

    setSyncing(false);
    loadData();
  }

  function formatDate(dateStr: string) {
    if (!dateStr) return 'Never';
    return new Date(dateStr).toLocaleString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  }

  if (loading) {
    return (
      <div className="space-y-6">
        {[...Array(3)].map((_, i) => (
          <div key={i} className="bg-white rounded-xl border border-slate-200 p-6 animate-pulse">
            <div className="h-6 bg-slate-200 rounded w-1/4 mb-4" />
            <div className="h-4 bg-slate-100 rounded w-1/2" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-800 mb-1">Product Catalogue</h1>
        <p className="text-slate-500">Manage your PF Concept product feed sync and catalogue data.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <div className="flex items-center justify-between mb-3">
            <div className="bg-teal-50 text-teal-600 p-2.5 rounded-lg">
              <Database className="w-5 h-5" />
            </div>
          </div>
          <p className="text-2xl font-bold text-slate-800">{counts.models.toLocaleString()}</p>
          <p className="text-sm text-slate-500 mt-0.5">Product Models</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <div className="flex items-center justify-between mb-3">
            <div className="bg-blue-50 text-blue-600 p-2.5 rounded-lg">
              <Layers className="w-5 h-5" />
            </div>
          </div>
          <p className="text-2xl font-bold text-slate-800">{counts.items.toLocaleString()}</p>
          <p className="text-sm text-slate-500 mt-0.5">Item Variants</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <div className="flex items-center justify-between mb-3">
            <div className="bg-amber-50 text-amber-600 p-2.5 rounded-lg">
              <Tag className="w-5 h-5" />
            </div>
          </div>
          <p className="text-2xl font-bold text-slate-800">{counts.categories.toLocaleString()}</p>
          <p className="text-sm text-slate-500 mt-0.5">Categories</p>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-800">Sync Catalogue</h2>
            <p className="text-sm text-slate-500 mt-0.5">
              Pull latest product data from PF Concept feed. Feed updates daily at 05:00.
            </p>
          </div>
          <button
            onClick={handleSync}
            disabled={syncing}
            className="flex items-center gap-2 bg-teal-600 text-white px-5 py-2.5 rounded-lg font-medium hover:bg-teal-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <RefreshCw className={`w-4 h-4 ${syncing ? 'animate-spin' : ''}`} />
            {syncing ? 'Syncing...' : 'Sync Now'}
          </button>
        </div>

        <div className="flex items-center gap-2 text-sm text-slate-500">
          <Clock className="w-4 h-4" />
          Last synced: {formatDate(lastSynced)}
        </div>

        {syncResult && (
          <div className={`mt-4 p-4 rounded-lg flex items-start gap-3 ${
            syncResult.success
              ? 'bg-emerald-50 border border-emerald-200'
              : 'bg-red-50 border border-red-200'
          }`}>
            {syncResult.success ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
            ) : (
              <XCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
            )}
            <div>
              <p className={`font-medium ${syncResult.success ? 'text-emerald-800' : 'text-red-800'}`}>
                {syncResult.success ? 'Sync Complete' : 'Sync Failed'}
              </p>
              <p className={`text-sm mt-0.5 ${syncResult.success ? 'text-emerald-600' : 'text-red-600'}`}>
                {syncResult.message}
              </p>
            </div>
          </div>
        )}
      </div>

      {counts.models === 0 && !syncing && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-6 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <p className="font-medium text-amber-800">No products loaded</p>
            <p className="text-sm text-amber-600 mt-0.5">
              Click "Sync Now" to pull products from the PF Concept feed into your catalogue.
            </p>
          </div>
        </div>
      )}

      {syncLogs.length > 0 && (
        <div className="bg-white rounded-xl border border-slate-200 p-6">
          <h2 className="text-lg font-semibold text-slate-800 mb-4">Sync History</h2>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-200">
                  <th className="text-left text-xs font-semibold text-slate-500 uppercase tracking-wider pb-3 pr-4">Date</th>
                  <th className="text-left text-xs font-semibold text-slate-500 uppercase tracking-wider pb-3 pr-4">Status</th>
                  <th className="text-right text-xs font-semibold text-slate-500 uppercase tracking-wider pb-3 pr-4">Models</th>
                  <th className="text-right text-xs font-semibold text-slate-500 uppercase tracking-wider pb-3 pr-4">Items</th>
                  <th className="text-right text-xs font-semibold text-slate-500 uppercase tracking-wider pb-3">Categories</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {syncLogs.map((log) => (
                  <tr key={log.id} className="text-sm">
                    <td className="py-3 pr-4 text-slate-600">{formatDate(log.synced_at)}</td>
                    <td className="py-3 pr-4">
                      <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium ${
                        log.status === 'success'
                          ? 'bg-emerald-50 text-emerald-700'
                          : log.status === 'error'
                          ? 'bg-red-50 text-red-700'
                          : 'bg-amber-50 text-amber-700'
                      }`}>
                        {log.status === 'success' && <CheckCircle2 className="w-3 h-3" />}
                        {log.status === 'error' && <XCircle className="w-3 h-3" />}
                        {log.status}
                      </span>
                    </td>
                    <td className="py-3 pr-4 text-right text-slate-600">{log.models_count.toLocaleString()}</td>
                    <td className="py-3 pr-4 text-right text-slate-600">{log.items_count.toLocaleString()}</td>
                    <td className="py-3 text-right text-slate-600">{log.categories_count.toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
