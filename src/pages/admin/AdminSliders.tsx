import { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, GripVertical, Eye, EyeOff, Save, X, Image as ImageIcon, AlertCircle, ChevronDown, ChevronUp } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import type { Slider } from '../../types';

const emptySlider: Omit<Slider, 'id' | 'created_at'> = {
  title: '',
  subtitle: '',
  image_url: '',
  image_alt: '',
  button_text: '',
  button_link: '',
  sort_order: 0,
  is_active: true,
  meta_title: '',
  og_image_url: '',
};

function CharCount({ value, max }: { value: string | undefined; max: number }) {
  const len = (value ?? '').length;
  return (
    <span className={`text-[11px] ${len > max ? 'text-red-500 font-semibold' : 'text-slate-400'}`}>
      {len}/{max}
    </span>
  );
}

export default function AdminSliders() {
  const [sliders, setSliders] = useState<Slider[]>([]);
  const [editing, setEditing] = useState<Partial<Slider> | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [seoOpen, setSeoOpen] = useState(false);

  async function loadSliders() {
    const { data } = await supabase.from('sliders').select('*').order('sort_order');
    setSliders(data ?? []);
    setLoading(false);
  }

  useEffect(() => { loadSliders(); }, []);

  function openEdit(slider?: Partial<Slider>) {
    setSeoOpen(false);
    setSaveError(null);
    setEditing(slider ?? { ...emptySlider, sort_order: sliders.length + 1 });
  }

  async function handleSave() {
    if (!editing) return;
    setSaving(true);
    setSaveError(null);

    let error;
    if (editing.id) {
      const { id, created_at, ...rest } = editing as Slider;
      ({ error } = await supabase.from('sliders').update(rest).eq('id', id));
    } else {
      ({ error } = await supabase.from('sliders').insert(editing));
    }

    setSaving(false);
    if (error) { setSaveError(error.message); return; }
    setEditing(null);
    loadSliders();
  }

  async function handleDelete(id: string) {
    if (!confirm('Delete this slider?')) return;
    await supabase.from('sliders').delete().eq('id', id);
    loadSliders();
  }

  async function toggleActive(slider: Slider) {
    await supabase.from('sliders').update({ is_active: !slider.is_active }).eq('id', slider.id);
    loadSliders();
  }

  if (loading) {
    return <div className="animate-pulse space-y-4">{[1, 2, 3].map((n) => <div key={n} className="h-20 bg-slate-200 rounded-lg" />)}</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Sliders</h1>
          <p className="text-sm text-slate-500">Manage homepage hero slider images and SEO settings</p>
        </div>
        <button
          onClick={() => openEdit()}
          className="bg-teal-600 text-white px-4 py-2.5 rounded-lg text-sm font-semibold hover:bg-teal-700 transition-colors flex items-center gap-2"
        >
          <Plus className="w-4 h-4" /> Add Slider
        </button>
      </div>

      {editing && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 bg-slate-50 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-slate-800">
              {editing.id ? 'Edit Slider' : 'New Slider'}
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
              <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-widest mb-4">Slide Content</h3>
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
                  <label className="block text-sm font-medium text-slate-700 mb-1">Subtitle</label>
                  <input
                    type="text"
                    value={editing.subtitle ?? ''}
                    onChange={(e) => setEditing({ ...editing, subtitle: e.target.value })}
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
                    placeholder="https://images.pexels.com/..."
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="flex items-center gap-1.5 text-sm font-medium text-slate-700 mb-1">
                    Image Alt Text
                    <span className="text-slate-400 font-normal text-xs">— describes the image for accessibility and SEO</span>
                  </label>
                  <input
                    type="text"
                    value={editing.image_alt ?? ''}
                    onChange={(e) => setEditing({ ...editing, image_alt: e.target.value })}
                    placeholder="e.g. Custom printed workwear for a construction team"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-teal-500 focus:border-teal-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Button Text</label>
                  <input
                    type="text"
                    value={editing.button_text ?? ''}
                    onChange={(e) => setEditing({ ...editing, button_text: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-teal-500 focus:border-teal-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Button Link</label>
                  <input
                    type="text"
                    value={editing.button_link ?? ''}
                    onChange={(e) => setEditing({ ...editing, button_link: e.target.value })}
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
                <div className="flex items-end">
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

              {editing.image_url && (
                <div className="mt-4">
                  <img
                    src={editing.image_url}
                    alt={editing.image_alt || 'Preview'}
                    className="w-full max-w-md h-32 object-cover rounded-lg"
                    onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
                  />
                </div>
              )}
            </div>

            <div className="border border-slate-200 rounded-xl overflow-hidden">
              <button
                type="button"
                onClick={() => setSeoOpen(!seoOpen)}
                className="w-full flex items-center justify-between px-5 py-4 bg-slate-50 hover:bg-slate-100 transition-colors text-left"
              >
                <div className="flex items-center gap-2.5">
                  <div className="w-2 h-2 rounded-full bg-teal-500" />
                  <span className="font-semibold text-slate-700 text-sm">SEO &amp; Social Sharing</span>
                  <span className="text-xs text-slate-400 bg-white border border-slate-200 px-2 py-0.5 rounded-full">
                    Open Graph &amp; structured data
                  </span>
                  {(editing.meta_title || editing.og_image_url || editing.image_alt) && (
                    <span className="text-[10px] bg-green-100 text-green-700 border border-green-200 px-1.5 py-0.5 rounded-full font-medium">
                      Configured
                    </span>
                  )}
                </div>
                {seoOpen ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
              </button>

              {seoOpen && (
                <div className="p-5 space-y-4 border-t border-slate-200">
                  <div className="bg-blue-50 border border-blue-100 rounded-lg px-4 py-3 text-xs text-blue-700 leading-relaxed">
                    These fields improve how this slide's content is understood by search engines and how it appears when the home page is shared on social media.
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="sm:col-span-2">
                      <label className="flex items-center gap-1.5 text-sm font-medium text-slate-700 mb-1">
                        OG / Meta Title
                        <CharCount value={editing.meta_title} max={60} />
                        <span className="text-slate-400 font-normal text-xs">— used for structured data and social sharing (max 60 chars)</span>
                      </label>
                      <input
                        type="text"
                        value={editing.meta_title ?? ''}
                        onChange={(e) => setEditing({ ...editing, meta_title: e.target.value })}
                        placeholder={editing.title || 'Leave blank to use the slide title'}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-teal-500 focus:border-teal-500 outline-none"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="flex items-center gap-1.5 text-sm font-medium text-slate-700 mb-1">
                        OG / Social Image URL
                        <span className="text-slate-400 font-normal text-xs">— image shown when the page is shared on social media (1200×630px ideal)</span>
                      </label>
                      <input
                        type="url"
                        value={editing.og_image_url ?? ''}
                        onChange={(e) => setEditing({ ...editing, og_image_url: e.target.value })}
                        placeholder="Leave blank to use the slide image"
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-teal-500 focus:border-teal-500 outline-none"
                      />
                      {(editing.og_image_url || editing.image_url) && (
                        <div className="mt-2">
                          <img
                            src={editing.og_image_url || editing.image_url}
                            alt="OG preview"
                            className="h-16 w-auto rounded border border-slate-200 object-cover"
                            onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
                          />
                        </div>
                      )}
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
              <Save className="w-4 h-4" /> {saving ? 'Saving...' : 'Save Slider'}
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
        {sliders.map((slider) => (
          <div key={slider.id} className="bg-white rounded-xl border border-slate-200 p-4 flex items-center gap-4">
            <GripVertical className="w-4 h-4 text-slate-400 shrink-0" />
            {slider.image_url && (
              <img
                src={slider.image_url}
                alt={slider.image_alt || slider.title}
                className="w-20 h-14 object-cover rounded-lg shrink-0"
              />
            )}
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <p className="font-medium text-slate-800 truncate">{slider.title || '(No title)'}</p>
                {slider.image_alt && (
                  <span className="text-[10px] bg-green-50 text-green-700 border border-green-200 px-1.5 py-0.5 rounded font-medium shrink-0">
                    Alt
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 truncate">{slider.subtitle}</p>
            </div>
            <span className={`text-xs px-2 py-1 rounded-full shrink-0 ${slider.is_active ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-500'}`}>
              {slider.is_active ? 'Active' : 'Inactive'}
            </span>
            <div className="flex items-center gap-1 shrink-0">
              <button onClick={() => toggleActive(slider)} className="p-2 text-slate-400 hover:text-teal-600 transition-colors" title="Toggle active">
                {slider.is_active ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
              <button onClick={() => openEdit(slider)} className="p-2 text-slate-400 hover:text-teal-600 transition-colors" title="Edit">
                <Pencil className="w-4 h-4" />
              </button>
              <button onClick={() => handleDelete(slider.id)} className="p-2 text-slate-400 hover:text-red-500 transition-colors" title="Delete">
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}

        {sliders.length === 0 && (
          <div className="text-center py-12 text-slate-500">
            <ImageIcon className="w-12 h-12 mx-auto mb-3 text-slate-300" />
            <p className="font-medium">No sliders yet</p>
            <p className="text-sm">Add your first slider to get started.</p>
          </div>
        )}
      </div>
    </div>
  );
}
