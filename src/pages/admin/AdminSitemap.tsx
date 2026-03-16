import { useEffect, useState } from 'react';
import { Map, RefreshCw, Copy, Check, ExternalLink, Globe, FileText, Briefcase, BookOpen } from 'lucide-react';
import { supabase } from '../../lib/supabase';

interface SitemapUrl {
  loc: string;
  lastmod: string;
  changefreq: string;
  priority: string;
  label: string;
  type: string;
}

const STATIC_PAGES: Omit<SitemapUrl, 'lastmod'>[] = [
  { loc: '/', changefreq: 'weekly', priority: '1.0', label: 'Home', type: 'static' },
  { loc: '/services', changefreq: 'weekly', priority: '0.9', label: 'Services', type: 'static' },
  { loc: '/catalogue', changefreq: 'daily', priority: '0.8', label: 'Catalogue', type: 'static' },
  { loc: '/about', changefreq: 'monthly', priority: '0.7', label: 'About', type: 'static' },
  { loc: '/contact', changefreq: 'monthly', priority: '0.8', label: 'Contact', type: 'static' },
];

export default function AdminSitemap() {
  const [baseUrl, setBaseUrl] = useState(window.location.origin);
  const [urls, setUrls] = useState<SitemapUrl[]>([]);
  const [xml, setXml] = useState('');
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  const [tab, setTab] = useState<'preview' | 'xml'>('preview');

  async function buildSitemap() {
    setLoading(true);
    const today = new Date().toISOString().split('T')[0];

    const allUrls: SitemapUrl[] = STATIC_PAGES.map((p) => ({ ...p, lastmod: today }));

    const [servicesRes, pagesRes] = await Promise.all([
      supabase.from('services').select('slug, created_at').eq('is_active', true).order('sort_order'),
      supabase.from('pages').select('slug, updated_at').eq('is_published', true).order('slug'),
    ]);

    (servicesRes.data ?? []).forEach((s) => {
      allUrls.push({
        loc: `/services/${s.slug}`,
        lastmod: s.created_at ? s.created_at.split('T')[0] : today,
        changefreq: 'monthly',
        priority: '0.8',
        label: `Service: ${s.slug}`,
        type: 'service',
      });
    });

    (pagesRes.data ?? []).forEach((p) => {
      allUrls.push({
        loc: `/page/${p.slug}`,
        lastmod: p.updated_at ? p.updated_at.split('T')[0] : today,
        changefreq: 'monthly',
        priority: '0.6',
        label: `Page: ${p.slug}`,
        type: 'page',
      });
    });

    setUrls(allUrls);

    const xmlLines = [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
      ...allUrls.map((u) =>
        [
          '  <url>',
          `    <loc>${baseUrl}${u.loc}</loc>`,
          `    <lastmod>${u.lastmod}</lastmod>`,
          `    <changefreq>${u.changefreq}</changefreq>`,
          `    <priority>${u.priority}</priority>`,
          '  </url>',
        ].join('\n')
      ),
      '</urlset>',
    ];
    setXml(xmlLines.join('\n'));
    setLoading(false);
  }

  useEffect(() => { buildSitemap(); }, []);
  useEffect(() => { buildSitemap(); }, [baseUrl]);

  function copyXml() {
    navigator.clipboard.writeText(xml);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  function downloadXml() {
    const blob = new Blob([xml], { type: 'application/xml' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'sitemap.xml';
    a.click();
    URL.revokeObjectURL(url);
  }

  const typeIcon: Record<string, React.ReactNode> = {
    static: <Globe className="w-3.5 h-3.5 text-slate-400" />,
    service: <Briefcase className="w-3.5 h-3.5 text-teal-500" />,
    page: <FileText className="w-3.5 h-3.5 text-blue-400" />,
    catalogue: <BookOpen className="w-3.5 h-3.5 text-amber-500" />,
  };

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Sitemap</h1>
          <p className="text-sm text-slate-500">Generate and download your sitemap.xml for Google Search Console</p>
        </div>
        <button
          onClick={buildSitemap}
          disabled={loading}
          className="bg-slate-100 border border-slate-300 text-slate-700 px-4 py-2 rounded-lg text-sm font-semibold hover:bg-slate-200 transition-colors flex items-center gap-2 disabled:opacity-50"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} /> Regenerate
        </button>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 bg-slate-50">
          <label className="block text-sm font-medium text-slate-700 mb-1">
            Site Base URL
            <span className="text-slate-400 font-normal ml-1 text-xs">— the root domain of your website (no trailing slash)</span>
          </label>
          <input
            type="url"
            value={baseUrl}
            onChange={(e) => setBaseUrl(e.target.value.replace(/\/$/, ''))}
            placeholder="https://yoursite.com"
            className="w-full max-w-lg px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-teal-500 focus:border-teal-500 outline-none"
          />
        </div>

        <div className="flex border-b border-slate-200">
          <button
            onClick={() => setTab('preview')}
            className={`px-6 py-3 text-sm font-medium transition-colors ${tab === 'preview' ? 'border-b-2 border-teal-600 text-teal-700' : 'text-slate-500 hover:text-slate-700'}`}
          >
            Preview ({urls.length} URLs)
          </button>
          <button
            onClick={() => setTab('xml')}
            className={`px-6 py-3 text-sm font-medium transition-colors ${tab === 'xml' ? 'border-b-2 border-teal-600 text-teal-700' : 'text-slate-500 hover:text-slate-700'}`}
          >
            XML Output
          </button>
        </div>

        {tab === 'preview' && (
          <div className="divide-y divide-slate-100">
            {loading ? (
              <div className="p-6 space-y-3">
                {[1, 2, 3, 4, 5].map((n) => <div key={n} className="h-10 bg-slate-100 rounded animate-pulse" />)}
              </div>
            ) : (
              urls.map((u, i) => (
                <div key={i} className="flex items-center gap-3 px-5 py-3 hover:bg-slate-50 transition-colors">
                  <div className="shrink-0">{typeIcon[u.type] ?? typeIcon.static}</div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-mono text-slate-800 truncate">{baseUrl}{u.loc}</p>
                    <p className="text-xs text-slate-400">{u.label}</p>
                  </div>
                  <div className="flex items-center gap-4 shrink-0 text-xs text-slate-500">
                    <span className="hidden sm:block">Last mod: <span className="font-medium text-slate-700">{u.lastmod}</span></span>
                    <span className="hidden sm:block">Priority: <span className="font-medium text-slate-700">{u.priority}</span></span>
                    <span>Freq: <span className="font-medium text-slate-700">{u.changefreq}</span></span>
                    <a href={`${baseUrl}${u.loc}`} target="_blank" rel="noopener noreferrer" className="text-slate-400 hover:text-teal-600 transition-colors">
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {tab === 'xml' && (
          <div className="p-5">
            <pre className="bg-slate-950 text-green-400 rounded-lg p-4 text-xs font-mono overflow-x-auto max-h-[500px] overflow-y-auto whitespace-pre">
              {xml}
            </pre>
          </div>
        )}
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <h3 className="font-semibold text-slate-800 mb-4 flex items-center gap-2">
          <Map className="w-4 h-4 text-teal-600" /> Submit to Search Engines
        </h3>
        <div className="space-y-4">
          <div className="flex items-start gap-3">
            <div className="flex gap-2 flex-wrap">
              <button
                onClick={copyXml}
                className="flex items-center gap-2 bg-teal-600 text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-teal-700 transition-colors"
              >
                {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                {copied ? 'Copied!' : 'Copy XML'}
              </button>
              <button
                onClick={downloadXml}
                className="flex items-center gap-2 bg-slate-100 border border-slate-300 text-slate-700 px-4 py-2 rounded-lg text-sm font-semibold hover:bg-slate-200 transition-colors"
              >
                Download sitemap.xml
              </button>
            </div>
          </div>

          <div className="border-t border-slate-100 pt-4 space-y-3 text-sm text-slate-600">
            <p className="font-medium text-slate-700">How to use:</p>
            <ol className="list-decimal list-inside space-y-2 text-sm">
              <li>Download the <code className="bg-slate-100 px-1 rounded text-xs">sitemap.xml</code> file above</li>
              <li>Upload it to the <strong>root</strong> of your website (e.g. <code className="bg-slate-100 px-1 rounded text-xs">{baseUrl}/sitemap.xml</code>)</li>
              <li>
                Submit the URL to{' '}
                <a href="https://search.google.com/search-console" target="_blank" rel="noopener noreferrer" className="text-teal-600 hover:underline">
                  Google Search Console
                </a>{' '}
                under <strong>Sitemaps</strong>
              </li>
              <li>
                Also submit to{' '}
                <a href="https://www.bing.com/webmasters" target="_blank" rel="noopener noreferrer" className="text-teal-600 hover:underline">
                  Bing Webmaster Tools
                </a>
              </li>
            </ol>
            <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 mt-3">
              <p className="text-xs font-medium text-slate-700 mb-1">Add to your robots.txt</p>
              <code className="text-xs font-mono text-slate-600">Sitemap: {baseUrl}/sitemap.xml</code>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
