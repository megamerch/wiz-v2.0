import { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, Eye, EyeOff, Save, X, Code2, ChevronDown, ChevronUp } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import type { HeadScript } from '../../types';

const PRESETS = [
  {
    name: 'Google Analytics 4',
    position: 'head' as const,
    script: `<!-- Google Analytics 4 -->
<script async src="https://www.googletagmanager.com/gtag/js?id=G-XXXXXXXXXX"></script>
<script>
  window.dataLayer = window.dataLayer || [];
  function gtag(){dataLayer.push(arguments);}
  gtag('js', new Date());
  gtag('config', 'G-XXXXXXXXXX');
</script>`,
  },
  {
    name: 'Google Tag Manager',
    position: 'head' as const,
    script: `<!-- Google Tag Manager -->
<script>(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
})(window,document,'script','dataLayer','GTM-XXXXXXX');</script>`,
  },
  {
    name: 'Meta (Facebook) Pixel',
    position: 'head' as const,
    script: `<!-- Meta Pixel Code -->
<script>
!function(f,b,e,v,n,t,s)
{if(f.fbq)return;n=f.fbq=function(){n.callMethod?
n.callMethod.apply(n,arguments):n.queue.push(arguments)};
if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
n.queue=[];t=b.createElement(e);t.async=!0;
t.src=v;s=b.getElementsByTagName(e)[0];
s.parentNode.insertBefore(t,s)}(window, document,'script',
'https://connect.facebook.net/en_US/fbevents.js');
fbq('init', 'YOUR_PIXEL_ID');
fbq('track', 'PageView');
</script>`,
  },
  {
    name: 'Google Search Console Verification',
    position: 'head' as const,
    script: `<meta name="google-site-verification" content="YOUR_VERIFICATION_CODE" />`,
  },
  {
    name: 'Bing Webmaster Verification',
    position: 'head' as const,
    script: `<meta name="msvalidate.01" content="YOUR_BING_CODE" />`,
  },
  {
    name: 'LinkedIn Insight Tag',
    position: 'head' as const,
    script: `<!-- LinkedIn Insight Tag -->
<script type="text/javascript">
_linkedin_partner_id = "XXXXXXX";
window._linkedin_data_partner_ids = window._linkedin_data_partner_ids || [];
window._linkedin_data_partner_ids.push(_linkedin_partner_id);
</script>
<script type="text/javascript">
(function(l) {
if (!l){window.lintrk = function(a,b){window.lintrk.q.push([a,b])};
window.lintrk.q=[]}
var s = document.getElementsByTagName("script")[0];
var b = document.createElement("script");
b.type = "text/javascript";b.async = true;
b.src = "https://snap.licdn.com/li.lms-analytics/insight.min.js";
s.parentNode.insertBefore(b, s);})(window.lintrk);
</script>`,
  },
  {
    name: 'HotJar Tracking',
    position: 'head' as const,
    script: `<!-- Hotjar Tracking Code -->
<script>
    (function(h,o,t,j,a,r){
        h.hj=h.hj||function(){(h.hj.q=h.hj.q||[]).push(arguments)};
        h._hjSettings={hjid:XXXXXXX,hjsv:6};
        a=o.getElementsByTagName('head')[0];
        r=o.createElement('script');r.async=1;
        r.src=t+h._hjSettings.hjid+j+h._hjSettings.hjsv;
        a.appendChild(r);
    })(window,document,'https://static.hotjar.com/c/hotjar-','.js?sv=');
</script>`,
  },
  {
    name: 'Custom CSS',
    position: 'head' as const,
    script: `<style>
  /* Custom styles */
</style>`,
  },
];

const emptyScript: Omit<HeadScript, 'id' | 'created_at' | 'updated_at'> = {
  name: '',
  script: '',
  position: 'head',
  is_active: true,
  sort_order: 0,
};

export default function AdminHeadScripts() {
  const [scripts, setScripts] = useState<HeadScript[]>([]);
  const [editing, setEditing] = useState<Partial<HeadScript> | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showPresets, setShowPresets] = useState(false);
  const [tableExists, setTableExists] = useState(true);

  async function loadScripts() {
    const { data, error } = await supabase.from('head_scripts').select('*').order('sort_order');
    if (error?.code === 'PGRST205' || error?.message?.includes('head_scripts')) {
      setTableExists(false);
      setLoading(false);
      return;
    }
    setScripts(data ?? []);
    setLoading(false);
  }

  useEffect(() => { loadScripts(); }, []);

  async function handleSave() {
    if (!editing) return;
    setSaving(true);
    if (editing.id) {
      const { id, created_at, updated_at, ...rest } = editing as HeadScript;
      await supabase.from('head_scripts').update({ ...rest, updated_at: new Date().toISOString() }).eq('id', id);
    } else {
      await supabase.from('head_scripts').insert(editing);
    }
    setSaving(false);
    setEditing(null);
    loadScripts();
  }

  async function handleDelete(id: string) {
    if (!confirm('Delete this script?')) return;
    await supabase.from('head_scripts').delete().eq('id', id);
    loadScripts();
  }

  async function toggleActive(s: HeadScript) {
    await supabase.from('head_scripts').update({ is_active: !s.is_active }).eq('id', s.id);
    loadScripts();
  }

  function applyPreset(preset: typeof PRESETS[0]) {
    setEditing({ ...emptyScript, name: preset.name, script: preset.script, position: preset.position, sort_order: scripts.length + 1 });
    setShowPresets(false);
  }

  if (loading) {
    return <div className="animate-pulse space-y-4">{[1, 2, 3].map((n) => <div key={n} className="h-16 bg-slate-200 rounded-lg" />)}</div>;
  }

  if (!tableExists) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Tags &amp; Pixels</h1>
          <p className="text-sm text-slate-500">Inject tracking scripts, analytics pixels and meta tags into your site</p>
        </div>
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-6">
          <h3 className="font-semibold text-amber-800 mb-2">Database setup required</h3>
          <p className="text-sm text-amber-700 mb-4">Run the following SQL in your Supabase Dashboard SQL Editor to enable this feature:</p>
          <pre className="bg-white border border-amber-200 rounded-lg p-4 text-xs text-slate-700 overflow-x-auto whitespace-pre-wrap">{`CREATE TABLE IF NOT EXISTS head_scripts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL DEFAULT '',
  script text NOT NULL DEFAULT '',
  position text NOT NULL DEFAULT 'head',
  is_active boolean DEFAULT true,
  sort_order integer DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE head_scripts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view active head scripts"
  ON head_scripts FOR SELECT USING (is_active = true);

CREATE POLICY "Admins can insert head scripts"
  ON head_scripts FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM admin_profiles WHERE admin_profiles.id = auth.uid()));

CREATE POLICY "Admins can update head scripts"
  ON head_scripts FOR UPDATE TO authenticated
  USING (EXISTS (SELECT 1 FROM admin_profiles WHERE admin_profiles.id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM admin_profiles WHERE admin_profiles.id = auth.uid()));

CREATE POLICY "Admins can delete head scripts"
  ON head_scripts FOR DELETE TO authenticated
  USING (EXISTS (SELECT 1 FROM admin_profiles WHERE admin_profiles.id = auth.uid()));`}</pre>
          <button
            onClick={loadScripts}
            className="mt-4 bg-amber-600 text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-amber-700 transition-colors"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Tags &amp; Pixels</h1>
          <p className="text-sm text-slate-500">Inject tracking scripts, analytics pixels and meta tags into your site's &lt;head&gt;</p>
        </div>
        <div className="flex gap-2">
          <div className="relative">
            <button
              onClick={() => setShowPresets(!showPresets)}
              className="bg-slate-100 border border-slate-300 text-slate-700 px-4 py-2.5 rounded-lg text-sm font-semibold hover:bg-slate-200 transition-colors flex items-center gap-2"
            >
              Templates {showPresets ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>
            {showPresets && (
              <div className="absolute right-0 mt-1 w-64 bg-white border border-slate-200 rounded-xl shadow-lg z-20 overflow-hidden">
                {PRESETS.map((preset) => (
                  <button
                    key={preset.name}
                    onClick={() => applyPreset(preset)}
                    className="w-full text-left px-4 py-2.5 text-sm hover:bg-slate-50 transition-colors border-b border-slate-100 last:border-0"
                  >
                    <span className="font-medium text-slate-800">{preset.name}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
          <button
            onClick={() => setEditing({ ...emptyScript, sort_order: scripts.length + 1 })}
            className="bg-teal-600 text-white px-4 py-2.5 rounded-lg text-sm font-semibold hover:bg-teal-700 transition-colors flex items-center gap-2"
          >
            <Plus className="w-4 h-4" /> Add Script
          </button>
        </div>
      </div>

      <div className="bg-blue-50 border border-blue-100 rounded-xl px-5 py-4 text-sm text-blue-800 leading-relaxed">
        Scripts marked as <strong>Head</strong> are injected into <code className="bg-blue-100 px-1 rounded text-xs">&lt;head&gt;</code> on every page. Use this for analytics, tracking pixels, verification tags and custom meta tags. Active scripts are applied automatically — no code deployment needed.
      </div>

      {editing && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 bg-slate-50 flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-800">
              {editing.id ? 'Edit Script' : 'New Script'}
            </h2>
            <button onClick={() => setEditing(null)} className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-200 transition-colors">
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="p-6 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Name / Label</label>
                <input
                  type="text"
                  value={editing.name ?? ''}
                  onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                  placeholder="e.g. Google Analytics 4"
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
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                HTML / Script Code
                <span className="text-slate-400 font-normal ml-1 text-xs">— paste the full tag including &lt;script&gt; or &lt;meta&gt; wrappers</span>
              </label>
              <textarea
                rows={12}
                value={editing.script ?? ''}
                onChange={(e) => setEditing({ ...editing, script: e.target.value })}
                spellCheck={false}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs font-mono focus:ring-2 focus:ring-teal-500 focus:border-teal-500 outline-none resize-y bg-slate-950 text-green-400"
              />
            </div>

            <div className="flex items-center gap-6">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editing.is_active ?? true}
                  onChange={(e) => setEditing({ ...editing, is_active: e.target.checked })}
                  className="w-4 h-4 text-teal-600 rounded focus:ring-teal-500"
                />
                <span className="text-sm text-slate-700">Active (inject on all pages)</span>
              </label>
            </div>
          </div>
          <div className="px-6 py-4 border-t border-slate-100 bg-slate-50 flex gap-3">
            <button
              onClick={handleSave}
              disabled={saving || !editing.name?.trim() || !editing.script?.trim()}
              className="bg-teal-600 text-white px-5 py-2 rounded-lg text-sm font-semibold hover:bg-teal-700 transition-colors flex items-center gap-2 disabled:opacity-50"
            >
              <Save className="w-4 h-4" /> {saving ? 'Saving...' : 'Save Script'}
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
        {scripts.map((s) => (
          <div key={s.id} className={`bg-white rounded-xl border p-4 flex items-start gap-4 transition-opacity ${s.is_active ? 'border-slate-200' : 'border-slate-200 opacity-60'}`}>
            <div className="bg-slate-100 p-2.5 rounded-lg shrink-0 mt-0.5">
              <Code2 className="w-4 h-4 text-slate-500" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <p className="font-medium text-slate-800 text-sm">{s.name}</p>
                <span className="text-[10px] bg-slate-100 text-slate-600 border border-slate-200 px-1.5 py-0.5 rounded font-mono">
                  &lt;{s.position === 'head' ? 'head' : 'body'}&gt;
                </span>
              </div>
              <p className="text-xs text-slate-400 font-mono mt-1 truncate">{s.script.replace(/\s+/g, ' ').trim().slice(0, 100)}</p>
            </div>
            <span className={`text-xs px-2 py-1 rounded-full shrink-0 ${s.is_active ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-500'}`}>
              {s.is_active ? 'Active' : 'Inactive'}
            </span>
            <div className="flex items-center gap-1 shrink-0">
              <button onClick={() => toggleActive(s)} className="p-2 text-slate-400 hover:text-teal-600 transition-colors">
                {s.is_active ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
              <button onClick={() => setEditing(s)} className="p-2 text-slate-400 hover:text-teal-600 transition-colors">
                <Pencil className="w-4 h-4" />
              </button>
              <button onClick={() => handleDelete(s.id)} className="p-2 text-slate-400 hover:text-red-500 transition-colors">
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}

        {scripts.length === 0 && !editing && (
          <div className="text-center py-14 text-slate-500 bg-white rounded-xl border border-slate-200">
            <Code2 className="w-12 h-12 mx-auto mb-3 text-slate-300" />
            <p className="font-medium">No scripts yet</p>
            <p className="text-sm mt-1">Add a tracking pixel, analytics code or meta tag to get started.</p>
            <p className="text-sm mt-1">Use the <strong>Templates</strong> dropdown for common options.</p>
          </div>
        )}
      </div>
    </div>
  );
}
