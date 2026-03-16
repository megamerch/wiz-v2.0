import { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, Eye, EyeOff, Save, X, FileText, AlertCircle, ChevronDown, ChevronUp } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import type { Page } from '../../types';

const emptyPage: Omit<Page, 'id' | 'created_at' | 'updated_at'> = {
  title: '',
  slug: '',
  content: '',
  meta_description: '',
  meta_title: '',
  meta_keywords: '',
  og_image_url: '',
  canonical_url: '',
  focus_keyword: '',
  structured_data: null,
  is_published: true,
};

function CharCount({ value, max }: { value: string | undefined; max: number }) {
  const len = (value ?? '').length;
  return (
    <span className={`text-[11px] ${len > max ? 'text-red-500 font-semibold' : 'text-slate-400'}`}>
      {len}/{max}
    </span>
  );
}

export default function AdminPages() {
  const [pages, setPages] = useState<Page[]>([]);
  const [editing, setEditing] = useState<Partial<Page> | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [seoOpen, setSeoOpen] = useState(false);

  async function loadPages() {
    const { data } = await supabase.from('pages').select('*').order('title');
    setPages(data ?? []);
    setLoading(false);
  }

  useEffect(() => { loadPages(); }, []);

  function openEdit(page?: Partial<Page>) {
    setSeoOpen(false);
    setSaveError(null);
    setEditing(page ?? { ...emptyPage });
  }

  async function handleSave() {
    if (!editing) return;
    setSaving(true);
    setSaveError(null);

    let error;
    if (editing.id) {
      const { id, created_at, ...rest } = editing as Page;
      ({ error } = await supabase.from('pages').update({ ...rest, updated_at: new Date().toISOString() }).eq('id', id));
    } else {
      ({ error } = await supabase.from('pages').insert(editing));
    }

    setSaving(false);
    if (error) { setSaveError(error.message); return; }
    setEditing(null);
    loadPages();
  }

  async function handleDelete(id: string) {
    if (!confirm('Delete this page?')) return;
    await supabase.from('pages').delete().eq('id', id);
    loadPages();
  }

  async function togglePublished(page: Page) {
    await supabase.from('pages').update({ is_published: !page.is_published, updated_at: new Date().toISOString() }).eq('id', page.id);
    loadPages();
  }

  if (loading) {
    return <div className="animate-pulse space-y-4">{[1, 2, 3].map((n) => <div key={n} className="h-16 bg-slate-200 rounded-lg" />)}</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Pages</h1>
          <p className="text-sm text-slate-500">Manage website content pages and their SEO settings</p>
        </div>
        <button
          onClick={() => openEdit()}
          className="bg-teal-600 text-white px-4 py-2.5 rounded-lg text-sm font-semibold hover:bg-teal-700 transition-colors flex items-center gap-2"
        >
          <Plus className="w-4 h-4" /> Add Page
        </button>
      </div>

      {editing && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 bg-slate-50 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-slate-800">
              {editing.id ? 'Edit Page' : 'New Page'}
            </h2>
            <button
              onClick={() => setEditing(null)}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-200 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-6 space-y-6">
            <div>
              <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-widest mb-4">Page Content</h3>
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Title</label>
                    <input
                      type="text"
                      value={editing.title ?? ''}
                      onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-teal-500 focus:border-teal-500 outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Slug</label>
                    <input
                      type="text"
                      value={editing.slug ?? ''}
                      onChange={(e) => setEditing({ ...editing, slug: e.target.value })}
                      placeholder="my-page-url"
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-teal-500 focus:border-teal-500 outline-none"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Content (HTML)</label>
                  <textarea
                    rows={12}
                    value={editing.content ?? ''}
                    onChange={(e) => setEditing({ ...editing, content: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-teal-500 focus:border-teal-500 outline-none font-mono resize-y"
                  />
                </div>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editing.is_published ?? true}
                    onChange={(e) => setEditing({ ...editing, is_published: e.target.checked })}
                    className="w-4 h-4 text-teal-600 rounded focus:ring-teal-500"
                  />
                  <span className="text-sm text-slate-700">Published</span>
                </label>
              </div>
            </div>

            <div className="border border-slate-200 rounded-xl overflow-hidden">
              <button
                type="button"
                onClick={() => setSeoOpen(!seoOpen)}
                className="w-full flex items-center justify-between px-5 py-4 bg-slate-50 hover:bg-slate-100 transition-colors text-left"
              >
                <div className="flex items-center gap-2.5">
                  <div className="w-2 h-2 rounded-full bg-teal-500" />
                  <span className="font-semibold text-slate-700 text-sm">SEO &amp; Meta Settings</span>
                  <span className="text-xs text-slate-400 bg-white border border-slate-200 px-2 py-0.5 rounded-full">
                    Improves search rankings
                  </span>
                  {(editing.meta_description || editing.meta_title || editing.focus_keyword) && (
                    <span className="text-[10px] bg-green-100 text-green-700 border border-green-200 px-1.5 py-0.5 rounded-full font-medium">
                      Configured
                    </span>
                  )}
                </div>
                {seoOpen ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
              </button>

              {seoOpen && (
                <div className="p-5 space-y-5 border-t border-slate-200">
                  <div className="bg-blue-50 border border-blue-100 rounded-lg px-4 py-3 text-xs text-blue-700 leading-relaxed">
                    These fields control how this page appears in Google and other search engines, and when shared on social media.
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="sm:col-span-2">
                      <label className="flex items-center gap-1.5 text-sm font-medium text-slate-700 mb-1">
                        Focus Keyword
                        <span className="text-slate-400 font-normal text-xs">— the main search term this page targets</span>
                      </label>
                      <input
                        type="text"
                        value={editing.focus_keyword ?? ''}
                        onChange={(e) => setEditing({ ...editing, focus_keyword: e.target.value })}
                        placeholder="e.g. custom printing services UK"
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-teal-500 focus:border-teal-500 outline-none"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="flex items-center gap-1.5 text-sm font-medium text-slate-700 mb-1">
                        SEO Title
                        <CharCount value={editing.meta_title} max={60} />
                        <span className="text-slate-400 font-normal text-xs">— clickable headline in Google (max 60 chars)</span>
                      </label>
                      <input
                        type="text"
                        value={editing.meta_title ?? ''}
                        onChange={(e) => setEditing({ ...editing, meta_title: e.target.value })}
                        placeholder={editing.title || 'Leave blank to use the page title'}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-teal-500 focus:border-teal-500 outline-none"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="flex items-center gap-1.5 text-sm font-medium text-slate-700 mb-1">
                        Meta Description
                        <CharCount value={editing.meta_description} max={160} />
                        <span className="text-slate-400 font-normal text-xs">— shown in search results (max 160 chars)</span>
                      </label>
                      <textarea
                        rows={3}
                        value={editing.meta_description ?? ''}
                        onChange={(e) => setEditing({ ...editing, meta_description: e.target.value })}
                        placeholder="A compelling summary that encourages users to click through..."
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-teal-500 focus:border-teal-500 outline-none resize-none"
                      />
                      {editing.meta_description && (
                        <div className="mt-2 bg-white border border-slate-200 rounded-lg p-3">
                          <p className="text-xs font-semibold text-blue-600 truncate">{editing.meta_title || editing.title || 'Page Title'}</p>
                          <p className="text-xs text-green-700 truncate">yoursite.com/page/{editing.slug || 'page-slug'}</p>
                          <p className="text-xs text-slate-600 mt-0.5 line-clamp-2">{editing.meta_description}</p>
                        </div>
                      )}
                    </div>

                    <div className="sm:col-span-2">
                      <label className="flex items-center gap-1.5 text-sm font-medium text-slate-700 mb-1">
                        Keywords
                        <span className="text-slate-400 font-normal text-xs">— comma-separated list</span>
                      </label>
                      <input
                        type="text"
                        value={editing.meta_keywords ?? ''}
                        onChange={(e) => setEditing({ ...editing, meta_keywords: e.target.value })}
                        placeholder="printing, custom apparel, workwear UK"
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-teal-500 focus:border-teal-500 outline-none"
                      />
                    </div>

                    <div>
                      <label className="flex items-center gap-1.5 text-sm font-medium text-slate-700 mb-1">
                        OG / Social Image URL
                        <span className="text-slate-400 font-normal text-xs">— image when shared on social</span>
                      </label>
                      <input
                        type="url"
                        value={editing.og_image_url ?? ''}
                        onChange={(e) => setEditing({ ...editing, og_image_url: e.target.value })}
                        placeholder="https://..."
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-teal-500 focus:border-teal-500 outline-none"
                      />
                    </div>

                    <div>
                      <label className="flex items-center gap-1.5 text-sm font-medium text-slate-700 mb-1">
                        Canonical URL
                        <span className="text-slate-400 font-normal text-xs">— prevent duplicate content</span>
                      </label>
                      <input
                        type="url"
                        value={editing.canonical_url ?? ''}
                        onChange={(e) => setEditing({ ...editing, canonical_url: e.target.value })}
                        placeholder="Leave blank for default page URL"
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-teal-500 focus:border-teal-500 outline-none"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="flex items-center gap-1.5 text-sm font-medium text-slate-700 mb-1">
                        Custom Schema / JSON-LD
                        <span className="text-slate-400 font-normal text-xs">— advanced: paste raw JSON-LD structured data</span>
                      </label>
                      <textarea
                        rows={5}
                        spellCheck={false}
                        value={editing.structured_data ? JSON.stringify(editing.structured_data, null, 2) : ''}
                        onChange={(e) => {
                          try {
                            const parsed = e.target.value.trim() ? JSON.parse(e.target.value) : null;
                            setEditing({ ...editing, structured_data: parsed });
                          } catch {
                            setEditing({ ...editing, structured_data: null });
                          }
                        }}
                        placeholder={'{\n  "@context": "https://schema.org",\n  "@type": "WebPage"\n}'}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs font-mono focus:ring-2 focus:ring-teal-500 focus:border-teal-500 outline-none resize-y bg-slate-950 text-green-400"
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {saveError && (
            <div className="mx-6 mb-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg flex items-start gap-2.5 text-sm">
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
              {saveError}
            </div>
          )}

          <div className="px-6 py-4 border-t border-slate-100 bg-slate-50 flex gap-3">
            <button
              onClick={handleSave}
              disabled={saving}
              className="bg-teal-600 text-white px-5 py-2 rounded-lg text-sm font-semibold hover:bg-teal-700 transition-colors flex items-center gap-2 disabled:opacity-50"
            >
              <Save className="w-4 h-4" /> {saving ? 'Saving...' : 'Save Page'}
            </button>
            <button
              onClick={() => { setEditing(null); setSaveError(null); }}
              className="bg-white border border-slate-300 text-slate-700 px-5 py-2 rounded-lg text-sm font-semibold hover:bg-slate-50 transition-colors flex items-center gap-2"
            >
              <X className="w-4 h-4" /> Cancel
            </button>
          </div>
        </div>
      )}

      <div className="space-y-3">
        {pages.map((page) => (
          <div key={page.id} className="bg-white rounded-xl border border-slate-200 p-4 flex items-center gap-4">
            <div className="bg-blue-50 p-2 rounded-lg shrink-0">
              <FileText className="w-4 h-4 text-blue-600" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <p className="font-medium text-slate-800">{page.title}</p>
                {page.focus_keyword && (
                  <span className="text-[10px] bg-teal-50 text-teal-700 border border-teal-200 px-1.5 py-0.5 rounded font-medium">
                    {page.focus_keyword}
                  </span>
                )}
                {page.meta_description && (
                  <span className="text-[10px] bg-green-50 text-green-700 border border-green-200 px-1.5 py-0.5 rounded font-medium">
                    SEO
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500">/page/{page.slug}</p>
            </div>
            <span className={`text-xs px-2 py-1 rounded-full shrink-0 ${page.is_published ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-500'}`}>
              {page.is_published ? 'Published' : 'Draft'}
            </span>
            <div className="flex items-center gap-1 shrink-0">
              <button onClick={() => togglePublished(page)} className="p-2 text-slate-400 hover:text-teal-600 transition-colors">
                {page.is_published ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
              <button onClick={() => openEdit(page)} className="p-2 text-slate-400 hover:text-teal-600 transition-colors">
                <Pencil className="w-4 h-4" />
              </button>
              <button onClick={() => handleDelete(page.id)} className="p-2 text-slate-400 hover:text-red-500 transition-colors">
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}

        {pages.length === 0 && (
          <div className="text-center py-12 text-slate-500">
            <FileText className="w-12 h-12 mx-auto mb-3 text-slate-300" />
            <p className="font-medium">No pages yet</p>
            <p className="text-sm">Create your first content page.</p>
          </div>
        )}
      </div>
    </div>
  );
}
