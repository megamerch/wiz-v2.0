import { useState, useEffect } from 'react';
import { ShoppingBag, Key, RefreshCw, AlertCircle, Info, CheckCircle, XCircle, Clock, Package, Search } from 'lucide-react';
import { supabase } from '../../lib/supabase';

interface PenCarrieConfig {
  id: string;
  customer_code: string;
  api_endpoint: string;
  environment: string;
  auto_sync_enabled: boolean;
  sync_prices: boolean;
  last_sync_at: string | null;
  last_sync_status: string;
  ip_whitelisted: boolean;
}

interface SyncLog {
  id: string;
  sync_started_at: string;
  sync_completed_at: string | null;
  sync_type: string;
  status: string;
  products_synced: number;
  skus_synced: number;
  error_message: string;
}

interface Stats {
  products: number;
  skus: number;
  colors: number;
}

interface Product {
  id: string;
  style_code: string;
  product_name: string;
  brand: string;
  created_at: string;
}

interface StockItem {
  sku: string;
  fts_stock: number;
  size_code: string;
  color_code: string;
  last_updated: string;
}

export default function AdminFullCatalogue() {
  const [config, setConfig] = useState<PenCarrieConfig | null>(null);
  const [stats, setStats] = useState<Stats>({ products: 0, skus: 0, colors: 0 });
  const [syncLogs, setSyncLogs] = useState<SyncLog[]>([]);
  const [isSyncing, setIsSyncing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [environment, setEnvironment] = useState<'sandbox' | 'production'>('sandbox');
  const [products, setProducts] = useState<Product[]>([]);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [stockItems, setStockItems] = useState<StockItem[]>([]);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    loadConfig();
    loadStats();
    loadSyncLogs();
    loadProducts();
  }, []);

  useEffect(() => {
    if (selectedProduct) {
      loadStockForProduct(selectedProduct.style_code);
    }
  }, [selectedProduct]);

  const loadConfig = async () => {
    try {
      const { data, error } = await supabase
        .from('pencarrie_config')
        .select('*')
        .single();

      if (error) throw error;
      if (data) {
        setConfig(data);
        setEnvironment(data.environment as 'sandbox' | 'production');
      }
    } catch (err) {
      console.error('Error loading config:', err);
      setError('Failed to load configuration');
    }
  };

  const loadStats = async () => {
    try {
      const { count: productCount } = await supabase
        .from('pencarrie_products')
        .select('*', { count: 'exact', head: true });

      const { count: skuCount } = await supabase
        .from('pencarrie_stock')
        .select('*', { count: 'exact', head: true });

      const { count: colorCount } = await supabase
        .from('pencarrie_colors')
        .select('*', { count: 'exact', head: true });

      setStats({
        products: productCount || 0,
        skus: skuCount || 0,
        colors: colorCount || 0,
      });
    } catch (err) {
      console.error('Error loading stats:', err);
    }
  };

  const loadSyncLogs = async () => {
    try {
      const { data, error } = await supabase
        .from('pencarrie_sync_log')
        .select('*')
        .order('sync_started_at', { ascending: false })
        .limit(10);

      if (error) throw error;
      setSyncLogs(data || []);
    } catch (err) {
      console.error('Error loading sync logs:', err);
    }
  };

  const loadProducts = async () => {
    try {
      const { data, error } = await supabase
        .from('pencarrie_products')
        .select('*')
        .order('product_name', { ascending: true })
        .limit(100);

      if (error) throw error;
      setProducts(data || []);
    } catch (err) {
      console.error('Error loading products:', err);
    }
  };

  const loadStockForProduct = async (styleCode: string) => {
    try {
      const { data, error } = await supabase
        .from('pencarrie_stock')
        .select('*')
        .eq('style_code', styleCode)
        .order('color_code', { ascending: true });

      if (error) throw error;
      setStockItems(data || []);
    } catch (err) {
      console.error('Error loading stock:', err);
      setStockItems([]);
    }
  };

  const updateConfig = async (updates: Partial<PenCarrieConfig>) => {
    if (!config) return;

    try {
      const { error } = await supabase
        .from('pencarrie_config')
        .update({ ...updates, updated_at: new Date().toISOString() })
        .eq('id', config.id);

      if (error) throw error;
      await loadConfig();
      setSuccessMessage('Configuration updated successfully');
      setTimeout(() => setSuccessMessage(null), 3000);
    } catch (err) {
      console.error('Error updating config:', err);
      setError('Failed to update configuration');
      setTimeout(() => setError(null), 5000);
    }
  };

  const handleEnvironmentChange = async (env: 'sandbox' | 'production') => {
    setEnvironment(env);
    const endpoint = env === 'sandbox'
      ? 'https://sandbox.pencarrie.com/gateway'
      : 'https://pencarrie.com/gateway';

    await updateConfig({ environment: env, api_endpoint: endpoint });
  };

  const handleSync = async () => {
    setIsSyncing(true);
    setError(null);
    setSuccessMessage(null);

    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        throw new Error('Not authenticated');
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

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Sync failed');
      }

      const result = await response.json();
      setSuccessMessage(`Sync completed! ${result.products} products, ${result.skus} SKUs synced.`);
      await loadStats();
      await loadSyncLogs();
      await loadConfig();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Sync failed';
      setError(message);
    } finally {
      setIsSyncing(false);
    }
  };

  const formatDate = (dateString: string | null) => {
    if (!dateString) return 'Never';
    return new Date(dateString).toLocaleString();
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'success':
        return <CheckCircle className="w-4 h-4 text-green-600" />;
      case 'error':
        return <XCircle className="w-4 h-4 text-red-600" />;
      case 'in_progress':
        return <Clock className="w-4 h-4 text-blue-600 animate-spin" />;
      default:
        return <Clock className="w-4 h-4 text-slate-400" />;
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-800">Full Collection Catalogue</h1>
        <p className="text-sm text-slate-500">Manage PenCarrie clothing range integration</p>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-4 flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
          <div className="text-sm text-red-800">
            <p className="font-semibold mb-1">Error</p>
            <p>{error}</p>
          </div>
        </div>
      )}

      {successMessage && (
        <div className="bg-green-50 border border-green-200 rounded-xl p-4 flex items-start gap-3">
          <CheckCircle className="w-5 h-5 text-green-600 shrink-0 mt-0.5" />
          <div className="text-sm text-green-800">
            <p className="font-semibold mb-1">Success</p>
            <p>{successMessage}</p>
          </div>
        </div>
      )}

      <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 flex items-start gap-3">
        <Info className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
        <div className="text-sm text-blue-800">
          <p className="font-semibold mb-1">PenCarrie API Integration</p>
          <p>Customer Code: <strong>WIZD</strong> | This integration syncs the full PenCarrie clothing catalogue including stock levels and pricing.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <p className="text-xs text-slate-500 mb-1">Total Products</p>
          <p className="text-2xl font-bold text-slate-800">{stats.products.toLocaleString()}</p>
          <p className="text-xs text-slate-400 mt-1">Product families</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <p className="text-xs text-slate-500 mb-1">Color Variants</p>
          <p className="text-2xl font-bold text-slate-800">{stats.colors.toLocaleString()}</p>
          <p className="text-xs text-slate-400 mt-1">Color options</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <p className="text-xs text-slate-500 mb-1">Total SKUs</p>
          <p className="text-2xl font-bold text-slate-800">{stats.skus.toLocaleString()}</p>
          <p className="text-xs text-slate-400 mt-1">Size/color combinations</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <p className="text-xs text-slate-500 mb-1">Last Sync</p>
          <p className="text-sm font-semibold text-slate-800">{formatDate(config?.last_sync_at || null)}</p>
          <div className="flex items-center gap-1 mt-1">
            {getStatusIcon(config?.last_sync_status || 'pending')}
            <p className="text-xs text-slate-400 capitalize">{config?.last_sync_status || 'pending'}</p>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-6">
        <h2 className="text-lg font-semibold text-slate-800 mb-4 flex items-center gap-2">
          <Key className="w-5 h-5 text-teal-600" />
          API Configuration
        </h2>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              Customer Code
            </label>
            <input
              type="text"
              value={config?.customer_code || 'WIZD'}
              className="w-full px-4 py-2.5 border border-slate-300 rounded-lg text-sm bg-slate-50"
              disabled
            />
            <p className="text-xs text-slate-500 mt-1">Your PenCarrie customer code</p>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              Environment
            </label>
            <div className="flex gap-3">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="environment"
                  checked={environment === 'sandbox'}
                  onChange={() => handleEnvironmentChange('sandbox')}
                  className="w-4 h-4 text-teal-600 focus:ring-teal-500"
                />
                <span className="text-sm text-slate-700">Sandbox (Testing)</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="environment"
                  checked={environment === 'production'}
                  onChange={() => handleEnvironmentChange('production')}
                  className="w-4 h-4 text-teal-600 focus:ring-teal-500"
                />
                <span className="text-sm text-slate-700">Production (Live)</span>
              </label>
            </div>
            <p className="text-xs text-slate-500 mt-1">Current environment: <strong>{environment}</strong></p>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              API Endpoint
            </label>
            <input
              type="text"
              value={config?.api_endpoint || ''}
              className="w-full px-4 py-2.5 border border-slate-300 rounded-lg text-sm bg-slate-50"
              disabled
            />
            <p className="text-xs text-slate-500 mt-1">PenCarrie API gateway endpoint</p>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-6">
        <h2 className="text-lg font-semibold text-slate-800 mb-4 flex items-center gap-2">
          <ShoppingBag className="w-5 h-5 text-teal-600" />
          Sync Settings
        </h2>

        <div className="space-y-4">
          <div className="flex items-center justify-between p-4 border border-slate-200 rounded-lg">
            <div>
              <p className="font-medium text-slate-800">Auto-sync enabled</p>
              <p className="text-xs text-slate-500 mt-0.5">Automatically sync products daily</p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                className="sr-only peer"
                checked={config?.auto_sync_enabled || false}
                onChange={(e) => updateConfig({ auto_sync_enabled: e.target.checked })}
              />
              <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-teal-300 rounded-full peer peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-teal-600"></div>
            </label>
          </div>

          <div className="flex items-center justify-between p-4 border border-slate-200 rounded-lg">
            <div>
              <p className="font-medium text-slate-800">Sync pricing data</p>
              <p className="text-xs text-slate-500 mt-0.5">Include pricing information in sync</p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                className="sr-only peer"
                checked={config?.sync_prices || false}
                onChange={(e) => updateConfig({ sync_prices: e.target.checked })}
              />
              <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-teal-300 rounded-full peer peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-teal-600"></div>
            </label>
          </div>
        </div>

        <div className="mt-6 pt-6 border-t border-slate-200">
          <button
            onClick={handleSync}
            disabled={isSyncing}
            className="bg-teal-600 text-white px-6 py-2.5 rounded-lg text-sm font-semibold hover:bg-teal-700 transition-colors flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <RefreshCw className={`w-4 h-4 ${isSyncing ? 'animate-spin' : ''}`} />
            {isSyncing ? 'Syncing...' : 'Manual Sync Now'}
          </button>
          <p className="text-xs text-slate-500 mt-2">Last sync: {formatDate(config?.last_sync_at || null)}</p>
        </div>
      </div>

      {syncLogs.length > 0 && (
        <div className="bg-white rounded-xl border border-slate-200 p-6">
          <h2 className="text-lg font-semibold text-slate-800 mb-4">Sync History</h2>
          <div className="space-y-2">
            {syncLogs.map((log) => (
              <div
                key={log.id}
                className="flex items-center justify-between p-3 border border-slate-200 rounded-lg"
              >
                <div className="flex items-center gap-3">
                  {getStatusIcon(log.status)}
                  <div>
                    <p className="text-sm font-medium text-slate-800">
                      {formatDate(log.sync_started_at)}
                    </p>
                    {log.status === 'success' && (
                      <p className="text-xs text-slate-500">
                        {log.products_synced} products, {log.skus_synced} SKUs
                      </p>
                    )}
                    {log.status === 'error' && log.error_message && (
                      <p className="text-xs text-red-600">{log.error_message}</p>
                    )}
                  </div>
                </div>
                <span className="text-xs text-slate-500 capitalize">{log.status}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="bg-white rounded-xl border border-slate-200 p-6">
        <h2 className="text-lg font-semibold text-slate-800 mb-4 flex items-center gap-2">
          <Package className="w-5 h-5 text-teal-600" />
          Product Browser
        </h2>

        <div className="mb-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search products by style code or name..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="border border-slate-200 rounded-lg overflow-hidden">
            <div className="bg-slate-50 px-4 py-2.5 border-b border-slate-200">
              <p className="text-sm font-semibold text-slate-700">Products</p>
            </div>
            <div className="max-h-96 overflow-y-auto">
              {products.length === 0 ? (
                <div className="p-8 text-center text-sm text-slate-500">
                  No products synced yet. Run a sync to load products.
                </div>
              ) : (
                <div className="divide-y divide-slate-200">
                  {products
                    .filter((product) => {
                      if (!searchTerm) return true;
                      const search = searchTerm.toLowerCase();
                      return (
                        product.style_code.toLowerCase().includes(search) ||
                        product.product_name.toLowerCase().includes(search)
                      );
                    })
                    .map((product) => (
                      <button
                        key={product.id}
                        onClick={() => setSelectedProduct(product)}
                        className={`w-full text-left px-4 py-3 hover:bg-slate-50 transition-colors ${
                          selectedProduct?.id === product.id ? 'bg-teal-50 hover:bg-teal-100' : ''
                        }`}
                      >
                        <p className="text-sm font-medium text-slate-800">{product.style_code}</p>
                        <p className="text-xs text-slate-500 mt-0.5">{product.product_name}</p>
                        {product.brand && (
                          <p className="text-xs text-slate-400 mt-0.5">{product.brand}</p>
                        )}
                      </button>
                    ))}
                </div>
              )}
            </div>
          </div>

          <div className="border border-slate-200 rounded-lg overflow-hidden">
            <div className="bg-slate-50 px-4 py-2.5 border-b border-slate-200">
              <p className="text-sm font-semibold text-slate-700">Stock Details</p>
            </div>
            <div className="max-h-96 overflow-y-auto">
              {!selectedProduct ? (
                <div className="p-8 text-center text-sm text-slate-500">
                  Select a product to view stock details
                </div>
              ) : stockItems.length === 0 ? (
                <div className="p-8 text-center text-sm text-slate-500">
                  No stock data available for this product
                </div>
              ) : (
                <div className="divide-y divide-slate-200">
                  {stockItems.map((item) => (
                    <div key={item.sku} className="px-4 py-3">
                      <div className="flex items-center justify-between mb-1">
                        <p className="text-sm font-medium text-slate-800">{item.sku}</p>
                        <span
                          className={`px-2 py-0.5 text-xs font-semibold rounded-full ${
                            item.fts_stock > 0
                              ? 'bg-green-100 text-green-800'
                              : 'bg-red-100 text-red-800'
                          }`}
                        >
                          {item.fts_stock} FTS
                        </span>
                      </div>
                      <div className="flex items-center gap-3 text-xs text-slate-500">
                        <span>Color: {item.color_code}</span>
                        <span>•</span>
                        <span>Size: {item.size_code}</span>
                      </div>
                      <p className="text-xs text-slate-400 mt-1">
                        Updated: {formatDate(item.last_updated)}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
