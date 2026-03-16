import { useEffect, useState } from 'react';
import { Save, RefreshCw } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useSiteSettings } from '../../context/SiteSettingsContext';
import type { SiteSetting } from '../../types';

const settingLabels: Record<string, string> = {
  company_name: 'Company Name',
  company_logo: 'Logo URL (paste a public URL from Resources)',
  company_phone: 'Phone Number',
  company_email: 'Email Address',
  company_address: 'Address',
  footer_text: 'Footer Text',
  social_facebook: 'Facebook URL',
  social_instagram: 'Instagram URL',
  social_linkedin: 'LinkedIn URL',
};

export default function AdminSettings() {
  const [settings, setSettings] = useState<SiteSetting[]>([]);
  const [values, setValues] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const { refetch: refetchSiteSettings } = useSiteSettings();

  async function loadSettings() {
    const { data } = await supabase.from('site_settings').select('*').order('key');
    const items = data ?? [];
    setSettings(items);
    const vals: Record<string, string> = {};
    items.forEach((s) => { vals[s.key] = s.value; });
    setValues(vals);
    setLoading(false);
  }

  useEffect(() => { loadSettings(); }, []);

  async function handleSave() {
    setSaving(true);
    setSaved(false);

    for (const setting of settings) {
      if (values[setting.key] !== setting.value) {
        await supabase
          .from('site_settings')
          .update({ value: values[setting.key], updated_at: new Date().toISOString() })
          .eq('id', setting.id);
      }
    }

    setSaving(false);
    setSaved(true);
    loadSettings();
    refetchSiteSettings();
    setTimeout(() => setSaved(false), 3000);
  }

  if (loading) {
    return <div className="animate-pulse space-y-4">{[1, 2, 3, 4].map((n) => <div key={n} className="h-12 bg-slate-200 rounded-lg" />)}</div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-800">Site Settings</h1>
        <p className="text-sm text-slate-500">Manage global website configuration</p>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
        <div className="space-y-5">
          {settings.map((setting) => (
            <div key={setting.id}>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                {settingLabels[setting.key] || setting.key}
              </label>
              <input
                type="text"
                value={values[setting.key] ?? ''}
                onChange={(e) => setValues({ ...values, [setting.key]: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-teal-500 focus:border-teal-500 outline-none"
              />
              {setting.key === 'company_logo' && values[setting.key] && (
                <div className="mt-2 flex items-center gap-3">
                  <img
                    src={values[setting.key]}
                    alt="Logo preview"
                    className="h-10 w-auto rounded border border-slate-200"
                    onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
                  />
                  <span className="text-xs text-slate-400">Preview</span>
                </div>
              )}
            </div>
          ))}
        </div>

        <div className="flex items-center gap-3 mt-6">
          <button
            onClick={handleSave}
            disabled={saving}
            className="bg-teal-600 text-white px-5 py-2 rounded-lg text-sm font-semibold hover:bg-teal-700 transition-colors flex items-center gap-2 disabled:opacity-50"
          >
            {saving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            {saving ? 'Saving...' : 'Save Settings'}
          </button>
          {saved && (
            <span className="text-sm text-green-600 font-medium">Settings saved successfully</span>
          )}
        </div>
      </div>
    </div>
  );
}
