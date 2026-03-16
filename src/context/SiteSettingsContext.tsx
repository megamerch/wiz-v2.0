import { createContext, useContext, useEffect, useState, useCallback, type ReactNode } from 'react';
import { supabase } from '../lib/supabase';

interface SiteSettings {
  company_name: string;
  company_phone: string;
  company_email: string;
  company_address: string;
  company_logo: string;
  footer_text: string;
  social_facebook: string;
  social_instagram: string;
  social_linkedin: string;
  [key: string]: string;
}

const defaults: SiteSettings = {
  company_name: 'Wizard Printers',
  company_phone: '',
  company_email: '',
  company_address: '',
  company_logo: '',
  footer_text: '',
  social_facebook: '',
  social_instagram: '',
  social_linkedin: '',
};

interface SiteSettingsContextType {
  settings: SiteSettings;
  loading: boolean;
  refetch: () => Promise<void>;
}

const SiteSettingsContext = createContext<SiteSettingsContextType>({
  settings: defaults,
  loading: true,
  refetch: async () => {},
});

export function SiteSettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<SiteSettings>(defaults);
  const [loading, setLoading] = useState(true);

  const fetchSettings = useCallback(async () => {
    const { data } = await supabase.from('site_settings').select('key, value');
    if (data) {
      const merged = { ...defaults };
      data.forEach((row) => {
        merged[row.key] = row.value;
      });
      setSettings(merged);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchSettings();
  }, [fetchSettings]);

  return (
    <SiteSettingsContext.Provider value={{ settings, loading, refetch: fetchSettings }}>
      {children}
    </SiteSettingsContext.Provider>
  );
}

export function useSiteSettings() {
  return useContext(SiteSettingsContext);
}
