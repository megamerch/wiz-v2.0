import { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, Eye, EyeOff, Save, X, Briefcase, ChevronDown, ChevronUp, HelpCircle } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import type { Service } from '../../types';

const emptyService: Omit<Service, 'id' | 'created_at'> = {
  title: '',
  description: '',
  short_description: '',
  icon_name: 'printer',
  image_url: '',
  slug: '',
  sort_order: 0,
  is_active: true,
  meta_title: '',
  meta_description: '',
  meta_keywords: '',
  og_image_url: '',
  canonical_url: '',
  focus_keyword: '',
  faqs: [],
};

function CharCount({ value, max }: { value: string | undefined; max: number }) {
  const len = (value ?? '').length;
  return (
    <span className={`text-[11px] ${len > max ? 'text-red-500 font-semibold' : 'text-slate-400'}`}>
      {len}/{max}
    </span>
  );
}

export default function AdminServices() {
  const [services, setServices] = useState<Service[]>([]);
  const [editing, setEditing] = useState<Partial<Service> | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [seoOpen, setSeoOpen] = useState(false);
  const [faqInput, setFaqInput] = useState({ question: '', answer: '' });

  async function loadServices() {
    const { data } = await supabase.from('services').select('*').order('sort_order');
    setServices(data ?? []);
    setLoading(false);
  }

  useEffect(() => { loadServices(); }, []);

  function openEdit(service?: Partial<Service>) {
    setSeoOpen(false);
    setFaqInput({ question: '', answer: '' });
    setEditing(service ?? { ...emptyService, sort_order: services.length + 1 });
  }

  async function handleSave() {
    if (!editing) return;
    setSaving(true);

    if (editing.id) {
      const { id, created_at, ...rest } = editing as Service;
      await supabase.from('services').update(rest).eq('id', id);
    } else {
      await supabase.from('services').insert(editing);
    }

    setSaving(false);
    setEditing(null);
    loadServices();
  }

  async function handleDelete(id: string) {
    if (!confirm('Delete this service?')) return;
    await supabase.from('services').delete().eq('id', id);
    loadServices();
  }

  async function toggleActive(service: Service) {
    await supabase.from('services').update({ is_active: !service.is_active }).eq('id', service.id);
    loadServices();
  }

  function addFaq() {
    if (!faqInput.question.trim() || !faqInput.answer.trim()) return;
    const current = editing?.faqs ?? [];
    setEditing({ ...editing, faqs: [...current, { ...faqInput }] });
    setFaqInput({ question: '', answer: '' });
  }

  function removeFaq(index: number) {
    const current = editing?.faqs ?? [];
    setEditing({ ...editing, faqs: current.filter((_, i) => i !== index) });
  }

  if (loading) {
    return <div className="animate-pulse space-y-4">{[1, 2, 3].map((n) => <div key={n} className="h-16 bg-slate-200 rounded-lg" />)}</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Services</h1>
          <p className="text-sm text-slate-500">Manage your business services and their SEO settings</p>
        </div>
        <button
          onClick={() => openEdit()}
          className="bg-teal-600 text-white px-4 py-2.5 rounded-lg text-sm font-semibold hover:bg-teal-700 transition-colors flex items-center gap-2"
        >
          <Plus className="w-4 h-4" /> Add Service
        </button>
      </div>

      {editing && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 bg-slate-50 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-slate-800">
              {editing.id ? 'Edit Service' : 'New Service'}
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
              <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-widest mb-4">Basic Information</h3>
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
                    placeholder="e.g. t-shirt-printing"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-teal-500 focus:border-teal-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Icon Name</label>
                  <input
                    type="text"
                    value={editing.icon_name ?? ''}
                    onChange={(e) => setEditing({ ...editing, icon_name: e.target.value })}
                    placeholder="shirt, scissors, gift, hard-hat"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-teal-500 focus:border-teal-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Sort Order</label>
                  <input
                    type="number"
                    value={editing.sort_order ?? 0}
                    onChange={(e) => setEditing({ ...editing, sort_order: parseInt(e.target.value) || 0 })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-teal-500 focus:border-teal-500 outline-none"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-sm font-medium text-slate-700 mb-1">Image URL</label>
                  <input
                    type="url"
                    value={editing.image_url ?? ''}
                    onChange={(e) => setEditing({ ...editing, image_url: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-teal-500 focus:border-teal-500 outline-none"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-sm font-medium text-slate-700 mb-1">Short Description</label>
                  <input
                    type="text"
                    value={editing.short_description ?? ''}
                    onChange={(e) => setEditing({ ...editing, short_description: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-teal-500 focus:border-teal-500 outline-none"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-sm font-medium text-slate-700 mb-1">Full Description</label>
                  <textarea
                    rows={6}
                    value={editing.description ?? ''}
                    onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-teal-500 focus:border-teal-500 outline-none resize-y"
                  />
                </div>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editing.is_active ?? true}
                    onChange={(e) => setEditing({ ...editing, is_active: e.target.checked })}
                    className="w-4 h-4 text-teal-600 rounded focus:ring-teal-500"
                  />
                  <span className="text-sm text-slate-700">Active</span>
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
                        placeholder="e.g. custom t-shirt printing UK"
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-teal-500 focus:border-teal-500 outline-none"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="flex items-center gap-1.5 text-sm font-medium text-slate-700 mb-1">
                        SEO Title
                        <CharCount value={editing.meta_title} max={60} />
                        <span className="text-slate-400 font-normal text-xs">— the clickable headline in Google (max 60 chars)</span>
                      </label>
                      <input
                        type="text"
                        value={editing.meta_title ?? ''}
                        onChange={(e) => setEditing({ ...editing, meta_title: e.target.value })}
                        placeholder={editing.title || 'Leave blank to use the service title'}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-teal-500 focus:border-teal-500 outline-none"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="flex items-center gap-1.5 text-sm font-medium text-slate-700 mb-1">
                        Meta Description
                        <CharCount value={editing.meta_description} max={160} />
                        <span className="text-slate-400 font-normal text-xs">— shown beneath the title in search results (max 160 chars)</span>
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
                          <p className="text-xs font-semibold text-blue-600 truncate">{editing.meta_title || editing.title || 'Service Title'}</p>
                          <p className="text-xs text-green-700 truncate">yoursite.com/services/{editing.slug || 'service-slug'}</p>
                          <p className="text-xs text-slate-600 mt-0.5 line-clamp-2">{editing.meta_description}</p>
                        </div>
                      )}
                    </div>

                    <div className="sm:col-span-2">
                      <label className="flex items-center gap-1.5 text-sm font-medium text-slate-700 mb-1">
                        Keywords
                        <span className="text-slate-400 font-normal text-xs">— comma-separated list of related keywords</span>
                      </label>
                      <input
                        type="text"
                        value={editing.meta_keywords ?? ''}
                        onChange={(e) => setEditing({ ...editing, meta_keywords: e.target.value })}
                        placeholder="t-shirt printing, custom apparel, workwear UK"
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
                        placeholder="Leave blank to use the main image"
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
                  </div>

                  <div>
                    <div className="flex items-center gap-2 mb-3">
                      <HelpCircle className="w-4 h-4 text-teal-600" />
                      <span className="text-sm font-semibold text-slate-700">FAQs</span>
                      <span className="text-xs text-slate-400">— displayed on the page and added as FAQ schema markup</span>
                    </div>

                    {(editing.faqs ?? []).length > 0 && (
                      <div className="space-y-2 mb-3">
                        {(editing.faqs ?? []).map((faq, i) => (
                          <div key={i} className="flex gap-3 items-start bg-slate-50 border border-slate-200 rounded-lg p-3">
                            <div className="flex-1 min-w-0">
                              <p className="text-xs font-semibold text-slate-700">{faq.question}</p>
                              <p className="text-xs text-slate-500 mt-0.5 line-clamp-2">{faq.answer}</p>
                            </div>
                            <button
                              type="button"
                              onClick={() => removeFaq(i)}
                              className="p-1 rounded text-slate-400 hover:text-red-500 transition-colors shrink-0"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="border border-slate-200 rounded-lg p-3 space-y-2 bg-white">
                      <input
                        type="text"
                        placeholder="Question"
                        value={faqInput.question}
                        onChange={(e) => setFaqInput({ ...faqInput, question: e.target.value })}
                        className="w-full px-3 py-2 border border-slate-300 rounded text-sm focus:ring-2 focus:ring-teal-500 focus:border-teal-500 outline-none"
                      />
                      <textarea
                        rows={2}
                        placeholder="Answer"
                        value={faqInput.answer}
                        onChange={(e) => setFaqInput({ ...faqInput, answer: e.target.value })}
                        className="w-full px-3 py-2 border border-slate-300 rounded text-sm focus:ring-2 focus:ring-teal-500 focus:border-teal-500 outline-none resize-none"
                      />
                      <button
                        type="button"
                        onClick={addFaq}
                        disabled={!faqInput.question.trim() || !faqInput.answer.trim()}
                        className="bg-teal-50 border border-teal-200 text-teal-700 text-xs font-semibold px-3 py-1.5 rounded hover:bg-teal-100 transition-colors disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1.5"
                      >
                        <Plus className="w-3.5 h-3.5" /> Add FAQ
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="px-6 py-4 border-t border-slate-100 bg-slate-50 flex gap-3">
            <button
              onClick={handleSave}
              disabled={saving}
              className="bg-teal-600 text-white px-5 py-2 rounded-lg text-sm font-semibold hover:bg-teal-700 transition-colors flex items-center gap-2 disabled:opacity-50"
            >
              <Save className="w-4 h-4" /> {saving ? 'Saving...' : 'Save Service'}
            </button>
            <button
              onClick={() => setEditing(null)}
              className="bg-white border border-slate-300 text-slate-700 px-5 py-2 rounded-lg text-sm font-semibold hover:bg-slate-50 transition-colors flex items-center gap-2"
            >
              <X className="w-4 h-4" /> Cancel
            </button>
          </div>
        </div>
      )}

      <div className="space-y-3">
        {services.map((service) => (
          <div key={service.id} className="bg-white rounded-xl border border-slate-200 p-4 flex items-center gap-4">
            {service.image_url && (
              <img src={service.image_url} alt={service.title} className="w-16 h-12 object-cover rounded-lg shrink-0" />
            )}
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <p className="font-medium text-slate-800">{service.title}</p>
                {service.focus_keyword && (
                  <span className="text-[10px] bg-teal-50 text-teal-700 border border-teal-200 px-1.5 py-0.5 rounded font-medium">
                    {service.focus_keyword}
                  </span>
                )}
                {service.meta_description && (
                  <span className="text-[10px] bg-green-50 text-green-700 border border-green-200 px-1.5 py-0.5 rounded font-medium">
                    SEO
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 truncate">{service.short_description}</p>
            </div>
            <span className={`text-xs px-2 py-1 rounded-full shrink-0 ${service.is_active ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-500'}`}>
              {service.is_active ? 'Active' : 'Inactive'}
            </span>
            <div className="flex items-center gap-1 shrink-0">
              <button onClick={() => toggleActive(service)} className="p-2 text-slate-400 hover:text-teal-600 transition-colors">
                {service.is_active ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
              <button onClick={() => openEdit(service)} className="p-2 text-slate-400 hover:text-teal-600 transition-colors">
                <Pencil className="w-4 h-4" />
              </button>
              <button onClick={() => handleDelete(service.id)} className="p-2 text-slate-400 hover:text-red-500 transition-colors">
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}

        {services.length === 0 && (
          <div className="text-center py-12 text-slate-500">
            <Briefcase className="w-12 h-12 mx-auto mb-3 text-slate-300" />
            <p className="font-medium">No services yet</p>
            <p className="text-sm">Add your first service to get started.</p>
          </div>
        )}
      </div>
    </div>
  );
}
