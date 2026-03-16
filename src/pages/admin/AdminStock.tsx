import { useEffect, useState, useRef, useCallback, useMemo } from 'react';
import {
  Plus, Trash2, Search, Filter, Package, AlertTriangle,
  ChevronDown, ChevronUp, X, Save, Download, Upload, AlertCircle, CheckCircle2,
  BarChart2, Pencil, Copy,
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import type { StockItem } from '../../types';
import { exportStockTemplate, exportStockData, parseStockImport, type ImportResult } from '../../lib/stockImportExport';

const categoryOptions = [
  'general', 'garments', 'inks', 'threads', 'transfer-media',
  'packaging', 'labels', 'equipment', 'consumables', 'promotional',
];

const unitOptions = ['pcs', 'rolls', 'boxes', 'kg', 'litres', 'metres', 'sheets', 'sets', 'pairs', 'Cop', 'Cobb'];

const emptyItem: Partial<StockItem> = {
  name: '',
  sku: '',
  category: 'general',
  description: '',
  quantity: 0,
  min_quantity: 0,
  unit: 'pcs',
  unit_cost: 0,
  location: '',
  supplier: '',
  brand: '',
  colour: '',
  size: '',
  notes: '',
  is_active: true,
};

function fmt(n: number) {
  return '£' + n.toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function labelCase(s: string) {
  return s.split('-').map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
}

export default function AdminStock() {
  const [items, setItems] = useState<StockItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterCategory, setFilterCategory] = useState('all');
  const [filterStatus, setFilterStatus] = useState<'all' | 'low' | 'active' | 'inactive'>('all');
  const [filterBrand, setFilterBrand] = useState('all');
  const [filterColour, setFilterColour] = useState('all');
  const [filterSize, setFilterSize] = useState('all');
  const [showForm, setShowForm] = useState(false);
  const [editItem, setEditItem] = useState<Partial<StockItem>>(emptyItem);
  const [editId, setEditId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [sortField, setSortField] = useState<'name' | 'quantity' | 'updated_at'>('updated_at');
  const [sortAsc, setSortAsc] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [showReport, setShowReport] = useState(false);
  const autoSaveTimers = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  const importFileRef = useRef<HTMLInputElement>(null);
  const [importing, setImporting] = useState(false);
  const [importResult, setImportResult] = useState<ImportResult | null>(null);

  const loadItems = useCallback(async () => {
    const { data } = await supabase
      .from('stock_items')
      .select('*')
      .order('updated_at', { ascending: false });
    setItems(data ?? []);
    setLoading(false);
  }, []);

  useEffect(() => {
    loadItems();
    return () => {
      Object.values(autoSaveTimers.current).forEach(clearTimeout);
    };
  }, [loadItems]);

  const brandOptions = useMemo(
    () => Array.from(new Set(items.map((i) => i.brand).filter(Boolean))).sort(),
    [items],
  );
  const colourOptions = useMemo(
    () => Array.from(new Set(items.map((i) => i.colour).filter(Boolean))).sort(),
    [items],
  );
  const sizeOptions = useMemo(
    () => Array.from(new Set(items.map((i) => i.size).filter(Boolean))).sort(),
    [items],
  );

  function autoSaveItem(id: string, updates: Partial<StockItem>) {
    if (autoSaveTimers.current[id]) clearTimeout(autoSaveTimers.current[id]);
    autoSaveTimers.current[id] = setTimeout(async () => {
      await supabase
        .from('stock_items')
        .update({ ...updates, updated_at: new Date().toISOString() })
        .eq('id', id);
    }, 800);
  }

  function handleInlineChange(item: StockItem, field: keyof StockItem, value: string | number | boolean) {
    setItems((prev) =>
      prev.map((i) =>
        i.id === item.id ? { ...i, [field]: value, updated_at: new Date().toISOString() } : i
      )
    );
    autoSaveItem(item.id, { [field]: value });
  }

  async function handleSaveNew() {
    setSaving(true);
    if (editId) {
      await supabase
        .from('stock_items')
        .update({ ...editItem, updated_at: new Date().toISOString() })
        .eq('id', editId);
    } else {
      await supabase.from('stock_items').insert(editItem);
    }
    setSaving(false);
    setShowForm(false);
    setEditItem(emptyItem);
    setEditId(null);
    loadItems();
  }

  function openEdit(item: StockItem) {
    setEditItem({ ...item });
    setEditId(item.id);
    setShowForm(true);
  }

  async function handleDelete(id: string, name: string) {
    if (!confirm(`Delete "${name}"? This cannot be undone.`)) return;
    await supabase.from('stock_items').delete().eq('id', id);
    loadItems();
  }

  async function handleDuplicate(item: StockItem) {
    const duplicated = {
      ...item,
      name: `${item.name} (Copy)`,
      sku: item.sku ? `${item.sku}-COPY` : '',
      id: undefined,
      created_at: undefined,
      updated_at: undefined,
    };
    delete duplicated.id;
    delete duplicated.created_at;
    delete duplicated.updated_at;

    await supabase.from('stock_items').insert(duplicated);
    loadItems();
  }

  async function handleImportFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setImporting(true);
    setImportResult(null);

    try {
      const parsed = await parseStockImport(file);
      if (parsed.errors.length > 0 && parsed.rows.length === 0) {
        setImportResult(parsed);
        setImporting(false);
        return;
      }

      let inserted = 0;
      let updated = 0;
      const rowErrors: string[] = [];

      for (const row of parsed.rows) {
        if (row.sku) {
          const { data: existing } = await supabase
            .from('stock_items')
            .select('id')
            .eq('sku', row.sku)
            .maybeSingle();

          if (existing) {
            const { error } = await supabase
              .from('stock_items')
              .update({ ...row, updated_at: new Date().toISOString() })
              .eq('id', existing.id);
            if (error) rowErrors.push(`SKU ${row.sku}: ${error.message}`);
            else updated++;
          } else {
            const { error } = await supabase.from('stock_items').insert(row);
            if (error) rowErrors.push(`SKU ${row.sku}: ${error.message}`);
            else inserted++;
          }
        } else {
          const { error } = await supabase.from('stock_items').insert(row);
          if (error) rowErrors.push(`Row "${row.name}": ${error.message}`);
          else inserted++;
        }
      }

      setImportResult({
        rows: parsed.rows,
        errors: [...parsed.errors, ...rowErrors],
        inserted,
        updated,
      });
      loadItems();
    } catch (err) {
      setImportResult({ rows: [], errors: [String(err)], inserted: 0, updated: 0 });
    }

    setImporting(false);
    if (importFileRef.current) importFileRef.current.value = '';
  }

  function toggleSort(field: 'name' | 'quantity' | 'updated_at') {
    if (sortField === field) {
      setSortAsc(!sortAsc);
    } else {
      setSortField(field);
      setSortAsc(true);
    }
  }

  const filtered = items
    .filter((i) => {
      const matchesSearch =
        !search ||
        i.name.toLowerCase().includes(search.toLowerCase()) ||
        i.sku.toLowerCase().includes(search.toLowerCase()) ||
        i.supplier.toLowerCase().includes(search.toLowerCase()) ||
        i.brand.toLowerCase().includes(search.toLowerCase());
      const matchesCat = filterCategory === 'all' || i.category === filterCategory;
      const matchesStatus =
        filterStatus === 'all' ||
        (filterStatus === 'low' && i.quantity <= i.min_quantity) ||
        (filterStatus === 'active' && i.is_active) ||
        (filterStatus === 'inactive' && !i.is_active);
      const matchesBrand = filterBrand === 'all' || i.brand === filterBrand;
      const matchesColour = filterColour === 'all' || i.colour === filterColour;
      const matchesSize = filterSize === 'all' || i.size === filterSize;
      return matchesSearch && matchesCat && matchesStatus && matchesBrand && matchesColour && matchesSize;
    })
    .sort((a, b) => {
      const dir = sortAsc ? 1 : -1;
      if (sortField === 'name') return a.name.localeCompare(b.name) * dir;
      if (sortField === 'quantity') return (a.quantity - b.quantity) * dir;
      return (new Date(a.updated_at).getTime() - new Date(b.updated_at).getTime()) * dir;
    });

  const lowStockCount = items.filter((i) => i.is_active && i.quantity <= i.min_quantity).length;
  const totalValue = items.reduce((sum, i) => sum + i.quantity * i.unit_cost, 0);
  const filteredValue = filtered.reduce((sum, i) => sum + i.quantity * i.unit_cost, 0);

  const hasActiveFilters =
    filterCategory !== 'all' || filterStatus !== 'all' ||
    filterBrand !== 'all' || filterColour !== 'all' || filterSize !== 'all' || search;

  function clearFilters() {
    setSearch('');
    setFilterCategory('all');
    setFilterStatus('all');
    setFilterBrand('all');
    setFilterColour('all');
    setFilterSize('all');
  }

  const reportRows = useMemo(() => {
    const map: Record<string, { qty: number; value: number; items: number }> = {};
    filtered.forEach((i) => {
      if (!map[i.category]) map[i.category] = { qty: 0, value: 0, items: 0 };
      map[i.category].qty += i.quantity;
      map[i.category].value += i.quantity * i.unit_cost;
      map[i.category].items++;
    });
    return Object.entries(map)
      .map(([cat, d]) => ({ cat, ...d }))
      .sort((a, b) => b.value - a.value);
  }, [filtered]);

  function exportReport() {
    const lines = [
      'Category,Items,Total Qty,Value on Hand (GBP)',
      ...reportRows.map((r) => `${labelCase(r.cat)},${r.items},${r.qty},${r.value.toFixed(2)}`),
      `,,Total,${filteredValue.toFixed(2)}`,
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `stock-value-report-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const maxVal = reportRows.length > 0 ? reportRows[0].value : 1;

  if (loading) {
    return (
      <div className="animate-pulse space-y-4">
        {[1, 2, 3, 4].map((n) => (
          <div key={n} className="h-16 bg-slate-200 rounded-lg" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Stock & Assets</h1>
          <p className="text-sm text-slate-500">Manage inventory, stock levels, and assets</p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={() => setShowReport((v) => !v)}
            className={`border px-4 py-2.5 rounded-lg text-sm font-medium transition-colors flex items-center gap-2 ${
              showReport
                ? 'bg-teal-600 border-teal-600 text-white hover:bg-teal-700'
                : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
            }`}
          >
            <BarChart2 className="w-4 h-4" /> Value Report
          </button>
          <button
            onClick={() => exportStockTemplate()}
            className="bg-white border border-slate-300 text-slate-700 px-4 py-2.5 rounded-lg text-sm font-medium hover:bg-slate-50 transition-colors flex items-center gap-2"
            title="Download blank CSV template"
          >
            <Download className="w-4 h-4 text-slate-500" /> Template
          </button>
          <button
            onClick={() => exportStockData(items)}
            className="bg-white border border-slate-300 text-slate-700 px-4 py-2.5 rounded-lg text-sm font-medium hover:bg-slate-50 transition-colors flex items-center gap-2"
            title="Export current stock as CSV"
          >
            <Download className="w-4 h-4 text-teal-600" /> Export
          </button>
          <label className={`cursor-pointer bg-white border border-slate-300 text-slate-700 px-4 py-2.5 rounded-lg text-sm font-medium hover:bg-slate-50 transition-colors flex items-center gap-2 ${importing ? 'opacity-50 cursor-not-allowed' : ''}`}>
            <Upload className="w-4 h-4 text-slate-500" />
            {importing ? 'Importing...' : 'Import'}
            <input
              ref={importFileRef}
              type="file"
              accept=".csv,.xlsx,.xls"
              className="hidden"
              disabled={importing}
              onChange={handleImportFile}
            />
          </label>
          <button
            onClick={() => {
              setEditItem(emptyItem);
              setEditId(null);
              setShowForm(true);
            }}
            className="bg-teal-600 text-white px-5 py-2.5 rounded-lg text-sm font-semibold hover:bg-teal-700 transition-colors flex items-center gap-2"
          >
            <Plus className="w-4 h-4" /> Add Item
          </button>
        </div>
      </div>

      {importResult && (
        <div className={`rounded-xl border p-4 ${importResult.errors.length > 0 && importResult.inserted === 0 && importResult.updated === 0 ? 'bg-red-50 border-red-200' : 'bg-green-50 border-green-200'}`}>
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-2.5">
              {importResult.errors.length > 0 && importResult.inserted === 0 && importResult.updated === 0 ? (
                <AlertCircle className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />
              ) : (
                <CheckCircle2 className="w-5 h-5 text-green-600 shrink-0 mt-0.5" />
              )}
              <div>
                <p className="text-sm font-semibold text-slate-800">
                  Import complete — {importResult.inserted} added, {importResult.updated} updated
                </p>
                {importResult.errors.length > 0 && (
                  <ul className="mt-1 space-y-0.5">
                    {importResult.errors.map((e, i) => (
                      <li key={i} className="text-xs text-red-600">{e}</li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
            <button onClick={() => setImportResult(null)} className="text-slate-400 hover:text-slate-600 shrink-0">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <p className="text-xs text-slate-500 mb-1">Total Items</p>
          <p className="text-2xl font-bold text-slate-800">{items.length}</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <p className="text-xs text-slate-500 mb-1">Active Items</p>
          <p className="text-2xl font-bold text-slate-800">{items.filter((i) => i.is_active).length}</p>
        </div>
        <div className={`rounded-xl border p-4 ${lowStockCount > 0 ? 'bg-amber-50 border-amber-200' : 'bg-white border-slate-200'}`}>
          <p className="text-xs text-slate-500 mb-1">Low Stock Alerts</p>
          <p className={`text-2xl font-bold ${lowStockCount > 0 ? 'text-amber-600' : 'text-slate-800'}`}>
            {lowStockCount}
          </p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <p className="text-xs text-slate-500 mb-1">Total Value</p>
          <p className="text-2xl font-bold text-slate-800">
            {fmt(totalValue)}
          </p>
        </div>
      </div>

      {showReport && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
            <div>
              <h2 className="text-base font-semibold text-slate-800">Value on Hand Report</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {hasActiveFilters
                  ? `Showing filtered view — ${filtered.length} of ${items.length} items`
                  : `All ${items.length} items`}
              </p>
            </div>
            <button
              onClick={exportReport}
              className="flex items-center gap-2 text-sm font-medium text-teal-700 bg-teal-50 hover:bg-teal-100 border border-teal-200 px-4 py-2 rounded-lg transition-colors"
            >
              <Download className="w-4 h-4" /> Export CSV
            </button>
          </div>
          <div className="p-5">
            {reportRows.length === 0 ? (
              <p className="text-sm text-slate-500 text-center py-6">No items match the current filters.</p>
            ) : (
              <div className="space-y-3">
                {reportRows.map((r) => {
                  const pct = maxVal > 0 ? (r.value / maxVal) * 100 : 0;
                  return (
                    <div key={r.cat} className="flex items-center gap-3">
                      <div className="w-28 shrink-0">
                        <span className="text-xs font-medium text-slate-700">{labelCase(r.cat)}</span>
                      </div>
                      <div className="flex-1 bg-slate-100 rounded-full h-5 overflow-hidden">
                        <div
                          className="bg-teal-500 h-5 rounded-full transition-all duration-500"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <div className="w-20 text-right shrink-0">
                        <span className="text-sm font-semibold text-slate-800">{fmt(r.value)}</span>
                      </div>
                      <div className="w-24 text-right shrink-0 text-xs text-slate-500">
                        {r.items} item{r.items !== 1 ? 's' : ''} · {r.qty} units
                      </div>
                    </div>
                  );
                })}
                <div className="border-t border-slate-200 pt-3 flex justify-between items-center">
                  <span className="text-sm font-semibold text-slate-700">
                    {hasActiveFilters ? 'Filtered Total' : 'Grand Total'}
                  </span>
                  <span className="text-lg font-bold text-slate-900">{fmt(filteredValue)}</span>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      <div className="flex flex-col gap-3">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search by name, SKU, supplier or brand..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-teal-500 focus:border-teal-500 outline-none"
            />
          </div>
          <div className="relative">
            <Filter className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <select
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value)}
              className="pl-10 pr-8 py-2.5 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-teal-500 focus:border-teal-500 outline-none bg-white appearance-none"
            >
              <option value="all">All Categories</option>
              {categoryOptions.map((c) => (
                <option key={c} value={c}>{labelCase(c)}</option>
              ))}
            </select>
          </div>
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value as typeof filterStatus)}
            className="px-4 py-2.5 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-teal-500 focus:border-teal-500 outline-none bg-white"
          >
            <option value="all">All Status</option>
            <option value="low">Low Stock</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </div>

        {(brandOptions.length > 0 || colourOptions.length > 0 || sizeOptions.length > 0) && (
          <div className="flex flex-wrap gap-2 items-center">
            <span className="text-xs text-slate-500 font-medium pr-1">Filter by:</span>
            {brandOptions.length > 0 && (
              <select
                value={filterBrand}
                onChange={(e) => setFilterBrand(e.target.value)}
                className="px-3 py-2 border border-slate-300 rounded-lg text-xs focus:ring-2 focus:ring-teal-500 focus:border-teal-500 outline-none bg-white"
              >
                <option value="all">All Brands</option>
                {brandOptions.map((b) => <option key={b} value={b}>{b}</option>)}
              </select>
            )}
            {colourOptions.length > 0 && (
              <select
                value={filterColour}
                onChange={(e) => setFilterColour(e.target.value)}
                className="px-3 py-2 border border-slate-300 rounded-lg text-xs focus:ring-2 focus:ring-teal-500 focus:border-teal-500 outline-none bg-white"
              >
                <option value="all">All Colours</option>
                {colourOptions.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            )}
            {sizeOptions.length > 0 && (
              <select
                value={filterSize}
                onChange={(e) => setFilterSize(e.target.value)}
                className="px-3 py-2 border border-slate-300 rounded-lg text-xs focus:ring-2 focus:ring-teal-500 focus:border-teal-500 outline-none bg-white"
              >
                <option value="all">All Sizes</option>
                {sizeOptions.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            )}
            {hasActiveFilters && (
              <button
                onClick={clearFilters}
                className="flex items-center gap-1 px-3 py-2 rounded-lg text-xs text-red-600 bg-red-50 border border-red-200 hover:bg-red-100 transition-colors"
              >
                <X className="w-3 h-3" /> Clear filters
              </button>
            )}
          </div>
        )}

        {hasActiveFilters && (
          <div className="flex items-center justify-between text-xs text-slate-500 bg-slate-50 rounded-lg px-3 py-2">
            <span>
              Showing <strong className="text-slate-700">{filtered.length}</strong> of {items.length} items —
              value on hand: <strong className="text-teal-700">{fmt(filteredValue)}</strong>
            </span>
          </div>
        )}
      </div>

      {showForm && (
        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-lg font-semibold text-slate-800">
              {editId ? 'Edit Item' : 'New Stock Item'}
            </h2>
            <button onClick={() => setShowForm(false)} className="p-1 text-slate-400 hover:text-slate-600">
              <X className="w-5 h-5" />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Name *</label>
              <input
                type="text"
                value={editItem.name ?? ''}
                onChange={(e) => setEditItem({ ...editItem, name: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-teal-500 focus:border-teal-500 outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">SKU</label>
              <input
                type="text"
                value={editItem.sku ?? ''}
                onChange={(e) => setEditItem({ ...editItem, sku: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-teal-500 focus:border-teal-500 outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Category</label>
              <select
                value={editItem.category ?? 'general'}
                onChange={(e) => setEditItem({ ...editItem, category: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-teal-500 focus:border-teal-500 outline-none bg-white"
              >
                {categoryOptions.map((c) => (
                  <option key={c} value={c}>{labelCase(c)}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Quantity</label>
              <input
                type="number"
                min={0}
                value={editItem.quantity ?? 0}
                onChange={(e) => setEditItem({ ...editItem, quantity: parseInt(e.target.value) || 0 })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-teal-500 focus:border-teal-500 outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Min Quantity (alert)</label>
              <input
                type="number"
                min={0}
                value={editItem.min_quantity ?? 0}
                onChange={(e) => setEditItem({ ...editItem, min_quantity: parseInt(e.target.value) || 0 })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-teal-500 focus:border-teal-500 outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Unit</label>
              <select
                value={editItem.unit ?? 'pcs'}
                onChange={(e) => setEditItem({ ...editItem, unit: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-teal-500 focus:border-teal-500 outline-none bg-white"
              >
                {unitOptions.map((u) => (
                  <option key={u} value={u}>{u}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Unit Cost (£)</label>
              <input
                type="number"
                min={0}
                step={0.01}
                value={editItem.unit_cost ?? 0}
                onChange={(e) => setEditItem({ ...editItem, unit_cost: parseFloat(e.target.value) || 0 })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-teal-500 focus:border-teal-500 outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Location</label>
              <input
                type="text"
                value={editItem.location ?? ''}
                onChange={(e) => setEditItem({ ...editItem, location: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-teal-500 focus:border-teal-500 outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Supplier</label>
              <input
                type="text"
                value={editItem.supplier ?? ''}
                onChange={(e) => setEditItem({ ...editItem, supplier: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-teal-500 focus:border-teal-500 outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Brand</label>
              <input
                type="text"
                placeholder="e.g. Gildan, Epson"
                value={editItem.brand ?? ''}
                onChange={(e) => setEditItem({ ...editItem, brand: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-teal-500 focus:border-teal-500 outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Colour</label>
              <input
                type="text"
                placeholder="e.g. White, Navy, #FF0000"
                value={editItem.colour ?? ''}
                onChange={(e) => setEditItem({ ...editItem, colour: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-teal-500 focus:border-teal-500 outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Size</label>
              <input
                type="text"
                placeholder="e.g. S, M, L, XL, A4, 500ml"
                value={editItem.size ?? ''}
                onChange={(e) => setEditItem({ ...editItem, size: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-teal-500 focus:border-teal-500 outline-none"
              />
            </div>
            <div className="sm:col-span-2 lg:col-span-3">
              <label className="block text-xs font-medium text-slate-600 mb-1">Description</label>
              <input
                type="text"
                value={editItem.description ?? ''}
                onChange={(e) => setEditItem({ ...editItem, description: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-teal-500 focus:border-teal-500 outline-none"
              />
            </div>
            <div className="sm:col-span-2 lg:col-span-3">
              <label className="block text-xs font-medium text-slate-600 mb-1">Notes</label>
              <textarea
                rows={2}
                value={editItem.notes ?? ''}
                onChange={(e) => setEditItem({ ...editItem, notes: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-teal-500 focus:border-teal-500 outline-none resize-none"
              />
            </div>
          </div>
          <div className="flex items-center gap-3 mt-5">
            <button
              onClick={handleSaveNew}
              disabled={saving || !editItem.name}
              className="bg-teal-600 text-white px-5 py-2 rounded-lg text-sm font-semibold hover:bg-teal-700 transition-colors flex items-center gap-2 disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              {saving ? 'Saving...' : editId ? 'Update Item' : 'Add Item'}
            </button>
            <button
              onClick={() => {
                setShowForm(false);
                setEditItem(emptyItem);
                setEditId(null);
              }}
              className="px-5 py-2 rounded-lg text-sm font-medium text-slate-600 hover:bg-slate-100 transition-colors"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-12 text-center">
          <div className="bg-slate-100 p-4 rounded-full w-fit mx-auto mb-4">
            <Package className="w-8 h-8 text-slate-400" />
          </div>
          <h3 className="font-semibold text-slate-700 mb-1">No stock items found</h3>
          <p className="text-sm text-slate-500">
            {hasActiveFilters ? 'Try adjusting your filters.' : 'Add items to start tracking your inventory.'}
          </p>
          {hasActiveFilters && (
            <button onClick={clearFilters} className="mt-3 text-sm text-teal-600 hover:underline">Clear all filters</button>
          )}
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200">
                  <th className="text-left px-4 py-3 font-medium text-slate-600">
                    <button onClick={() => toggleSort('name')} className="flex items-center gap-1 hover:text-teal-600">
                      Item
                      {sortField === 'name' && (sortAsc ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />)}
                    </button>
                  </th>
                  <th className="text-left px-4 py-3 font-medium text-slate-600">SKU</th>
                  <th className="text-left px-4 py-3 font-medium text-slate-600">Category</th>
                  <th className="text-right px-4 py-3 font-medium text-slate-600">
                    <button onClick={() => toggleSort('quantity')} className="flex items-center gap-1 ml-auto hover:text-teal-600">
                      Qty
                      {sortField === 'quantity' && (sortAsc ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />)}
                    </button>
                  </th>
                  <th className="text-right px-4 py-3 font-medium text-slate-600">Unit Cost</th>
                  <th className="text-right px-4 py-3 font-medium text-slate-600">Value</th>
                  <th className="text-left px-4 py-3 font-medium text-slate-600">Location</th>
                  <th className="text-center px-4 py-3 font-medium text-slate-600">Status</th>
                  <th className="text-right px-4 py-3 font-medium text-slate-600">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((item) => {
                  const isLow = item.is_active && item.quantity <= item.min_quantity;
                  const isExpanded = expandedId === item.id;

                  return (
                    <tr key={item.id} className="border-b border-slate-100 last:border-0 group">
                      <td className="px-4 py-3">
                        <button
                          onClick={() => setExpandedId(isExpanded ? null : item.id)}
                          className="font-medium text-slate-800 hover:text-teal-600 text-left"
                        >
                          {item.name}
                        </button>
                        {isExpanded && (
                          <div className="mt-2 space-y-1 text-xs text-slate-500">
                            {item.description && <p>{item.description}</p>}
                            <div className="flex flex-wrap gap-x-4 gap-y-0.5">
                              {item.brand && <p>Brand: <span className="text-slate-700 font-medium">{item.brand}</span></p>}
                              {item.colour && <p>Colour: <span className="text-slate-700 font-medium">{item.colour}</span></p>}
                              {item.size && <p>Size: <span className="text-slate-700 font-medium">{item.size}</span></p>}
                            </div>
                            {item.supplier && <p>Supplier: {item.supplier}</p>}
                            {item.notes && <p>Notes: {item.notes}</p>}
                            {item.last_restocked && (
                              <p>Last restocked: {new Date(item.last_restocked).toLocaleDateString()}</p>
                            )}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3 text-slate-500 font-mono text-xs">{item.sku || '-'}</td>
                      <td className="px-4 py-3">
                        <span className="text-xs bg-slate-100 text-slate-600 px-2 py-0.5 rounded">
                          {labelCase(item.category)}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {isLow && <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />}
                          <input
                            type="number"
                            min={0}
                            value={item.quantity}
                            onChange={(e) =>
                              handleInlineChange(item, 'quantity', parseInt(e.target.value) || 0)
                            }
                            className={`w-16 text-right px-1.5 py-1 border rounded text-xs outline-none focus:ring-1 focus:ring-teal-500 ${
                              isLow ? 'border-amber-300 bg-amber-50' : 'border-slate-200'
                            }`}
                          />
                          <span className="text-xs text-slate-400">{item.unit}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right text-slate-600">
                        {fmt(item.unit_cost)}
                      </td>
                      <td className="px-4 py-3 text-right font-medium text-slate-800">
                        {fmt(item.quantity * item.unit_cost)}
                      </td>
                      <td className="px-4 py-3 text-slate-500 text-xs">{item.location || '-'}</td>
                      <td className="px-4 py-3 text-center">
                        <button
                          onClick={() => handleInlineChange(item, 'is_active', !item.is_active)}
                          className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                            item.is_active
                              ? 'bg-green-100 text-green-700'
                              : 'bg-slate-100 text-slate-500'
                          }`}
                        >
                          {item.is_active ? 'Active' : 'Inactive'}
                        </button>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex items-center justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button
                            onClick={() => openEdit(item)}
                            className="p-1.5 rounded text-slate-400 hover:text-teal-600 hover:bg-teal-50"
                            title="Edit"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleDuplicate(item)}
                            className="p-1.5 rounded text-slate-400 hover:text-blue-600 hover:bg-blue-50"
                            title="Duplicate"
                          >
                            <Copy className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleDelete(item.id, item.name)}
                            className="p-1.5 rounded text-slate-400 hover:text-red-500 hover:bg-red-50"
                            title="Delete"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr className="bg-slate-50 border-t-2 border-slate-200">
                  <td colSpan={5} className="px-4 py-3 text-xs text-slate-500 font-medium">
                    {filtered.length} item{filtered.length !== 1 ? 's' : ''}
                    {hasActiveFilters && ` (filtered from ${items.length})`}
                  </td>
                  <td className="px-4 py-3 text-right font-bold text-slate-800 text-sm">
                    {fmt(filteredValue)}
                  </td>
                  <td colSpan={3} />
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
