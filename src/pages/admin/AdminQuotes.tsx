import { useEffect, useState, useMemo, useCallback, useRef } from 'react';
import {
  Search, Filter, X, ChevronDown, ChevronUp, Mail, Phone, Building2,
  Calendar, Zap, ExternalLink, FileText, Clock, CheckCircle2, AlertCircle,
} from 'lucide-react';
import { supabase } from '../../lib/supabase';

interface QuoteRequest {
  id: string;
  created_at: string;
  name: string;
  email: string;
  phone: string | null;
  company: string | null;
  service: string | null;
  message: string;
  product_lines: any[];
  required_by: string | null;
  delivery_terms_accepted: boolean;
  status: string;
  admin_notes: string | null;
  quote_number: number | null;
  dn_quote_sent: boolean;
  dn_number: string;
}

function formatQuoteRef(num: number | null): string {
  if (!num) return '-';
  return `WP-Web:${String(num).padStart(5, '0')}`;
}

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatRequiredBy(dateStr: string): string {
  const d = new Date(dateStr + 'T00:00:00');
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

function isRushOrder(dateStr: string): boolean {
  const target = new Date(dateStr + 'T00:00:00');
  const now = new Date();
  let workingDays = 0;
  const check = new Date(now);
  while (check < target) {
    check.setDate(check.getDate() + 1);
    const day = check.getDay();
    if (day !== 0 && day !== 6) workingDays++;
  }
  return workingDays < 10;
}

const statusOptions = [
  { value: 'new', label: 'New', color: 'bg-blue-100 text-blue-700' },
  { value: 'in_progress', label: 'In Progress', color: 'bg-amber-100 text-amber-700' },
  { value: 'quoted', label: 'Quoted', color: 'bg-teal-100 text-teal-700' },
  { value: 'completed', label: 'Completed', color: 'bg-green-100 text-green-700' },
];

function getStatusStyle(status: string): string {
  return statusOptions.find((s) => s.value === status)?.color ?? 'bg-slate-100 text-slate-700';
}

function getStatusLabel(status: string): string {
  return statusOptions.find((s) => s.value === status)?.label ?? status;
}

export default function AdminQuotes() {
  const [quotes, setQuotes] = useState<QuoteRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterDn, setFilterDn] = useState<'all' | 'sent' | 'pending'>('all');
  const [filterFastTrack, setFilterFastTrack] = useState(false);
  const [sortField, setSortField] = useState<'created_at' | 'quote_number'>('created_at');
  const [sortAsc, setSortAsc] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [savingId, setSavingId] = useState<string | null>(null);
  const quotesRef = useRef<QuoteRequest[]>([]);
  quotesRef.current = quotes;

  const loadQuotes = useCallback(async () => {
    const { data } = await supabase
      .from('quote_requests')
      .select('*')
      .order('created_at', { ascending: false });
    setQuotes(data ?? []);
    setLoading(false);
  }, []);

  useEffect(() => {
    loadQuotes();
  }, [loadQuotes]);

  async function handleDnToggle(quote: QuoteRequest) {
    const newVal = !quote.dn_quote_sent;
    setSavingId(quote.id);
    setQuotes((prev) =>
      prev.map((q) => (q.id === quote.id ? { ...q, dn_quote_sent: newVal } : q))
    );
    await supabase
      .from('quote_requests')
      .update({ dn_quote_sent: newVal })
      .eq('id', quote.id);
    setSavingId(null);
  }

  function handleDnNumberChange(id: string, value: string) {
    setQuotes((prev) =>
      prev.map((q) => (q.id === id ? { ...q, dn_number: value } : q))
    );
  }

  async function handleDnNumberSave(id: string) {
    setSavingId(id);
    const current = quotesRef.current.find((q) => q.id === id);
    if (current) {
      await supabase
        .from('quote_requests')
        .update({ dn_number: current.dn_number })
        .eq('id', id);
    }
    setSavingId(null);
  }

  async function handleStatusChange(quote: QuoteRequest, newStatus: string) {
    setSavingId(quote.id);
    setQuotes((prev) =>
      prev.map((q) => (q.id === quote.id ? { ...q, status: newStatus } : q))
    );
    await supabase
      .from('quote_requests')
      .update({ status: newStatus })
      .eq('id', quote.id);
    setSavingId(null);
  }

  function handleNotesChange(id: string, value: string) {
    setQuotes((prev) =>
      prev.map((q) => (q.id === id ? { ...q, admin_notes: value } : q))
    );
  }

  async function handleNotesSave(id: string) {
    setSavingId(id);
    const current = quotesRef.current.find((q) => q.id === id);
    if (current) {
      await supabase
        .from('quote_requests')
        .update({ admin_notes: current.admin_notes })
        .eq('id', id);
    }
    setSavingId(null);
  }

  function toggleSort(field: 'created_at' | 'quote_number') {
    if (sortField === field) {
      setSortAsc(!sortAsc);
    } else {
      setSortField(field);
      setSortAsc(field === 'quote_number');
    }
  }

  const filtered = useMemo(() => {
    return quotes
      .filter((q) => {
        const matchesSearch =
          !search ||
          q.name.toLowerCase().includes(search.toLowerCase()) ||
          q.email.toLowerCase().includes(search.toLowerCase()) ||
          (q.company ?? '').toLowerCase().includes(search.toLowerCase()) ||
          formatQuoteRef(q.quote_number).toLowerCase().includes(search.toLowerCase()) ||
          (q.dn_number ?? '').toLowerCase().includes(search.toLowerCase());
        const matchesStatus = filterStatus === 'all' || q.status === filterStatus;
        const matchesDn =
          filterDn === 'all' ||
          (filterDn === 'sent' && q.dn_quote_sent) ||
          (filterDn === 'pending' && !q.dn_quote_sent);
        const matchesFastTrack = !filterFastTrack || (q.required_by && isRushOrder(q.required_by));
        return matchesSearch && matchesStatus && matchesDn && matchesFastTrack;
      })
      .sort((a, b) => {
        const dir = sortAsc ? 1 : -1;
        if (sortField === 'quote_number') {
          return ((a.quote_number ?? 0) - (b.quote_number ?? 0)) * dir;
        }
        return (new Date(a.created_at).getTime() - new Date(b.created_at).getTime()) * dir;
      });
  }, [quotes, search, filterStatus, filterDn, filterFastTrack, sortField, sortAsc]);

  const stats = useMemo(() => {
    const total = quotes.length;
    const newCount = quotes.filter((q) => q.status === 'new').length;
    const fastTrackCount = quotes.filter((q) => q.required_by && isRushOrder(q.required_by)).length;
    const dnPending = quotes.filter((q) => !q.dn_quote_sent && q.status !== 'completed').length;
    return { total, newCount, fastTrackCount, dnPending };
  }, [quotes]);

  const hasActiveFilters = filterStatus !== 'all' || filterDn !== 'all' || filterFastTrack || search;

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
      <div>
        <h1 className="text-2xl font-bold text-slate-800">Quotes</h1>
        <p className="text-sm text-slate-500">Manage quote requests and DecoNetwork tracking</p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <p className="text-xs text-slate-500 mb-1">Total Quotes</p>
          <p className="text-2xl font-bold text-slate-800">{stats.total}</p>
        </div>
        <div className={`rounded-xl border p-4 ${stats.newCount > 0 ? 'bg-blue-50 border-blue-200' : 'bg-white border-slate-200'}`}>
          <p className="text-xs text-slate-500 mb-1">New / Unread</p>
          <p className={`text-2xl font-bold ${stats.newCount > 0 ? 'text-blue-600' : 'text-slate-800'}`}>{stats.newCount}</p>
        </div>
        <div className={`rounded-xl border p-4 ${stats.fastTrackCount > 0 ? 'bg-red-50 border-red-200' : 'bg-white border-slate-200'}`}>
          <p className="text-xs text-slate-500 mb-1">Fast Track</p>
          <p className={`text-2xl font-bold ${stats.fastTrackCount > 0 ? 'text-red-600' : 'text-slate-800'}`}>{stats.fastTrackCount}</p>
        </div>
        <div className={`rounded-xl border p-4 ${stats.dnPending > 0 ? 'bg-amber-50 border-amber-200' : 'bg-white border-slate-200'}`}>
          <p className="text-xs text-slate-500 mb-1">DN Quote Pending</p>
          <p className={`text-2xl font-bold ${stats.dnPending > 0 ? 'text-amber-600' : 'text-slate-800'}`}>{stats.dnPending}</p>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search by name, email, company, quote ref, or DN number..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-teal-500 focus:border-teal-500 outline-none"
          />
        </div>
        <div className="flex gap-2 flex-wrap">
          <div className="relative">
            <Filter className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="pl-10 pr-8 py-2.5 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-teal-500 focus:border-teal-500 outline-none bg-white appearance-none"
            >
              <option value="all">All Status</option>
              {statusOptions.map((s) => (
                <option key={s.value} value={s.value}>{s.label}</option>
              ))}
            </select>
          </div>
          <select
            value={filterDn}
            onChange={(e) => setFilterDn(e.target.value as typeof filterDn)}
            className="px-4 py-2.5 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-teal-500 focus:border-teal-500 outline-none bg-white"
          >
            <option value="all">All DN Status</option>
            <option value="sent">DN Sent</option>
            <option value="pending">DN Pending</option>
          </select>
          <button
            onClick={() => setFilterFastTrack(!filterFastTrack)}
            className={`px-4 py-2.5 rounded-lg text-sm font-medium border transition-colors flex items-center gap-2 ${
              filterFastTrack
                ? 'bg-red-600 border-red-600 text-white'
                : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
            }`}
          >
            <Zap className="w-4 h-4" /> Fast Track
          </button>
          {hasActiveFilters && (
            <button
              onClick={() => {
                setSearch('');
                setFilterStatus('all');
                setFilterDn('all');
                setFilterFastTrack(false);
              }}
              className="flex items-center gap-1 px-3 py-2.5 rounded-lg text-xs text-red-600 bg-red-50 border border-red-200 hover:bg-red-100 transition-colors"
            >
              <X className="w-3 h-3" /> Clear
            </button>
          )}
        </div>
      </div>

      {hasActiveFilters && (
        <div className="text-xs text-slate-500 bg-slate-50 rounded-lg px-3 py-2">
          Showing <strong className="text-slate-700">{filtered.length}</strong> of {quotes.length} quotes
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-12 text-center">
          <div className="bg-slate-100 p-4 rounded-full w-fit mx-auto mb-4">
            <FileText className="w-8 h-8 text-slate-400" />
          </div>
          <h3 className="font-semibold text-slate-700 mb-1">No quotes found</h3>
          <p className="text-sm text-slate-500">
            {hasActiveFilters ? 'Try adjusting your filters.' : 'Quote requests will appear here as they come in.'}
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200">
                  <th className="text-left px-4 py-3 font-medium text-slate-600">
                    <button onClick={() => toggleSort('quote_number')} className="flex items-center gap-1 hover:text-teal-600">
                      Quote #
                      {sortField === 'quote_number' && (sortAsc ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />)}
                    </button>
                  </th>
                  <th className="text-left px-4 py-3 font-medium text-slate-600">
                    <button onClick={() => toggleSort('created_at')} className="flex items-center gap-1 hover:text-teal-600">
                      Date
                      {sortField === 'created_at' && (sortAsc ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />)}
                    </button>
                  </th>
                  <th className="text-left px-4 py-3 font-medium text-slate-600">Customer</th>
                  <th className="text-left px-4 py-3 font-medium text-slate-600">Service</th>
                  <th className="text-center px-4 py-3 font-medium text-slate-600">Status</th>
                  <th className="text-center px-4 py-3 font-medium text-slate-600">Lead Time</th>
                  <th className="text-center px-4 py-3 font-medium text-slate-600">DN Sent</th>
                  <th className="text-left px-4 py-3 font-medium text-slate-600">DN Number</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((quote) => {
                  const isExpanded = expandedId === quote.id;
                  const isFastTrack = quote.required_by && isRushOrder(quote.required_by);
                  const isSaving = savingId === quote.id;

                  return (
                    <tr
                      key={quote.id}
                      className={`border-b border-slate-100 last:border-0 group ${isFastTrack ? 'bg-red-50/40' : ''}`}
                    >
                      <td className="px-4 py-3">
                        <button
                          onClick={() => setExpandedId(isExpanded ? null : quote.id)}
                          className="font-mono text-xs font-semibold text-teal-700 hover:text-teal-900 whitespace-nowrap"
                        >
                          {formatQuoteRef(quote.quote_number)}
                        </button>
                        {isExpanded && <QuoteExpandedDetail quote={quote} onStatusChange={handleStatusChange} onNotesChange={handleNotesChange} onNotesSave={handleNotesSave} />}
                      </td>
                      <td className="px-4 py-3 text-slate-500 text-xs whitespace-nowrap">
                        {formatDate(quote.created_at)}
                      </td>
                      <td className="px-4 py-3">
                        <div className="space-y-0.5">
                          <p className="font-medium text-slate-800 text-sm">{quote.name}</p>
                          <div className="flex items-center gap-3 text-xs text-slate-500">
                            <a href={`mailto:${quote.email}`} className="flex items-center gap-1 hover:text-teal-600">
                              <Mail className="w-3 h-3" /> {quote.email}
                            </a>
                            {quote.phone && (
                              <a href={`tel:${quote.phone}`} className="flex items-center gap-1 hover:text-teal-600">
                                <Phone className="w-3 h-3" /> {quote.phone}
                              </a>
                            )}
                          </div>
                          {quote.company && (
                            <p className="flex items-center gap-1 text-xs text-slate-400">
                              <Building2 className="w-3 h-3" /> {quote.company}
                            </p>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-slate-600 text-xs">{quote.service || '-'}</td>
                      <td className="px-4 py-3 text-center">
                        <span className={`inline-block text-xs px-2.5 py-1 rounded-full font-medium ${getStatusStyle(quote.status)}`}>
                          {getStatusLabel(quote.status)}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center">
                        {quote.required_by ? (
                          <div className="flex items-center justify-center gap-1.5">
                            {isFastTrack ? (
                              <span className="inline-flex items-center gap-1 text-xs font-semibold text-red-700 bg-red-100 px-2.5 py-1 rounded-full">
                                <Zap className="w-3 h-3" /> {formatRequiredBy(quote.required_by)}
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-xs text-slate-600">
                                <Calendar className="w-3 h-3" /> {formatRequiredBy(quote.required_by)}
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className="text-xs text-slate-400">-</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <button
                          onClick={() => handleDnToggle(quote)}
                          disabled={isSaving}
                          className={`w-7 h-7 rounded-lg border-2 flex items-center justify-center transition-all ${
                            quote.dn_quote_sent
                              ? 'bg-teal-600 border-teal-600 text-white'
                              : 'bg-white border-slate-300 hover:border-teal-400'
                          } ${isSaving ? 'opacity-50' : ''}`}
                        >
                          {quote.dn_quote_sent && <CheckCircle2 className="w-4 h-4" />}
                        </button>
                      </td>
                      <td className="px-4 py-3">
                        <input
                          type="text"
                          value={quote.dn_number ?? ''}
                          onChange={(e) => handleDnNumberChange(quote.id, e.target.value)}
                          onBlur={() => handleDnNumberSave(quote.id)}
                          onKeyDown={(e) => e.key === 'Enter' && handleDnNumberSave(quote.id)}
                          placeholder="DN-..."
                          className="w-28 px-2 py-1.5 border border-slate-200 rounded text-xs focus:ring-1 focus:ring-teal-500 focus:border-teal-500 outline-none"
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr className="bg-slate-50 border-t-2 border-slate-200">
                  <td colSpan={8} className="px-4 py-3 text-xs text-slate-500 font-medium">
                    {filtered.length} quote{filtered.length !== 1 ? 's' : ''}
                    {hasActiveFilters && ` (filtered from ${quotes.length})`}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

function QuoteExpandedDetail({
  quote,
  onStatusChange,
  onNotesChange,
  onNotesSave,
}: {
  quote: QuoteRequest;
  onStatusChange: (quote: QuoteRequest, status: string) => void;
  onNotesChange: (id: string, value: string) => void;
  onNotesSave: (id: string) => void;
}) {
  return (
    <div className="mt-3 space-y-4 text-xs border-t border-slate-200 pt-3">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div>
          <p className="text-slate-500 font-medium mb-1">Message</p>
          <p className="text-slate-700 whitespace-pre-wrap bg-slate-50 rounded-lg p-3 text-xs leading-relaxed">
            {quote.message}
          </p>
        </div>
        <div className="space-y-3">
          <div>
            <label className="block text-slate-500 font-medium mb-1">Status</label>
            <select
              value={quote.status}
              onChange={(e) => onStatusChange(quote, e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:ring-1 focus:ring-teal-500 outline-none bg-white"
            >
              {statusOptions.map((s) => (
                <option key={s.value} value={s.value}>{s.label}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-slate-500 font-medium mb-1">Admin Notes</label>
            <textarea
              rows={3}
              value={quote.admin_notes ?? ''}
              onChange={(e) => onNotesChange(quote.id, e.target.value)}
              onBlur={() => onNotesSave(quote.id)}
              placeholder="Internal notes..."
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:ring-1 focus:ring-teal-500 outline-none resize-none"
            />
          </div>
        </div>
      </div>

      {quote.product_lines && quote.product_lines.length > 0 && (
        <div>
          <p className="text-slate-500 font-medium mb-2">Product Lines</p>
          <div className="space-y-2">
            {quote.product_lines.map((line: any, i: number) => (
              <div key={i} className="bg-slate-50 rounded-lg p-3 border border-slate-100">
                <p className="font-medium text-slate-700 mb-1">Line {i + 1}</p>
                <div className="flex flex-wrap gap-x-4 gap-y-0.5 text-slate-600">
                  {line.productName && <span>Product: <strong>{line.productName}</strong></span>}
                  {line.productCode && <span>Code: <strong>{line.productCode}</strong></span>}
                  {line.colour && <span>Colour: <strong>{line.colour}</strong></span>}
                  {line.quantity && <span>Qty: <strong>{line.quantity}</strong></span>}
                  {line.size && <span>Sizes: <strong>{line.size}</strong></span>}
                </div>
                {line.decorations && line.decorations.length > 0 && (
                  <div className="mt-2 space-y-1">
                    {line.decorations.map((dec: any, j: number) => (
                      <div key={j} className="border-l-2 border-teal-400 pl-2 text-slate-600">
                        <span className="font-medium">Dec {j + 1}:</span>
                        {dec.type && <span> {dec.type}</span>}
                        {dec.position && <span> - {dec.position}</span>}
                        {dec.variation && <span> ({dec.variation})</span>}
                        {dec.colors && <span> - {dec.colors} colours</span>}
                        {dec.artworkUrl && (
                          <a
                            href={dec.artworkUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-0.5 ml-2 text-teal-600 hover:text-teal-800"
                          >
                            <ExternalLink className="w-3 h-3" /> Artwork
                          </a>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="flex items-center gap-4 text-[11px] text-slate-400 pt-1">
        <span>ID: {quote.id}</span>
        {quote.delivery_terms_accepted && (
          <span className="flex items-center gap-1 text-green-600">
            <CheckCircle2 className="w-3 h-3" /> Delivery terms accepted
          </span>
        )}
      </div>
    </div>
  );
}
