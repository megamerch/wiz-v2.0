import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Image, FileText, Briefcase, ArrowRight, FolderOpen, Package, BookOpen } from 'lucide-react';
import { supabase } from '../../lib/supabase';

interface Counts {
  sliders: number;
  pages: number;
  services: number;
  resources: number;
  stock: number;
  catalogue: number;
}

export default function AdminDashboard() {
  const [counts, setCounts] = useState<Counts>({ sliders: 0, pages: 0, services: 0, resources: 0, stock: 0, catalogue: 0 });

  useEffect(() => {
    Promise.all([
      supabase.from('sliders').select('id', { count: 'exact', head: true }),
      supabase.from('pages').select('id', { count: 'exact', head: true }),
      supabase.from('services').select('id', { count: 'exact', head: true }),
      supabase.from('resources').select('id', { count: 'exact', head: true }),
      supabase.from('stock_items').select('id', { count: 'exact', head: true }),
      supabase.from('pf_models').select('id', { count: 'exact', head: true }),
    ]).then(([s, p, sv, r, st, cat]) => {
      setCounts({
        sliders: s.count ?? 0,
        pages: p.count ?? 0,
        services: sv.count ?? 0,
        resources: r.count ?? 0,
        stock: st.count ?? 0,
        catalogue: cat.count ?? 0,
      });
    });
  }, []);

  const cards = [
    { label: 'Sliders', count: counts.sliders, icon: Image, to: '/admin/sliders', color: 'bg-teal-50 text-teal-600' },
    { label: 'Pages', count: counts.pages, icon: FileText, to: '/admin/pages', color: 'bg-blue-50 text-blue-600' },
    { label: 'Services', count: counts.services, icon: Briefcase, to: '/admin/services', color: 'bg-amber-50 text-amber-600' },
    { label: 'Resources', count: counts.resources, icon: FolderOpen, to: '/admin/resources', color: 'bg-emerald-50 text-emerald-600' },
    { label: 'Catalogue', count: counts.catalogue, icon: BookOpen, to: '/admin/catalogue', color: 'bg-rose-50 text-rose-600' },
    { label: 'Stock Items', count: counts.stock, icon: Package, to: '/admin/stock', color: 'bg-sky-50 text-sky-600' },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-800 mb-1">Welcome Back</h1>
        <p className="text-slate-500">Here is an overview of your website content.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-6 gap-5">
        {cards.map((card) => (
          <Link
            key={card.label}
            to={card.to}
            className="bg-white rounded-xl border border-slate-200 p-5 hover:shadow-lg transition-all group"
          >
            <div className="flex items-center justify-between mb-3">
              <div className={`p-2.5 rounded-lg ${card.color}`}>
                <card.icon className="w-5 h-5" />
              </div>
              <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-teal-600 group-hover:translate-x-1 transition-all" />
            </div>
            <p className="text-2xl font-bold text-slate-800">{card.count}</p>
            <p className="text-sm text-slate-500 mt-0.5">{card.label}</p>
          </Link>
        ))}
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-6">
        <h2 className="text-lg font-semibold text-slate-800 mb-3">Quick Actions</h2>
        <div className="flex flex-wrap gap-3">
          <Link to="/admin/sliders" className="bg-teal-50 text-teal-700 px-4 py-2 rounded-lg text-sm font-medium hover:bg-teal-100 transition-colors">
            Manage Sliders
          </Link>
          <Link to="/admin/pages" className="bg-blue-50 text-blue-700 px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-100 transition-colors">
            Edit Pages
          </Link>
          <Link to="/admin/services" className="bg-amber-50 text-amber-700 px-4 py-2 rounded-lg text-sm font-medium hover:bg-amber-100 transition-colors">
            Manage Services
          </Link>
          <Link to="/admin/catalogue" className="bg-rose-50 text-rose-700 px-4 py-2 rounded-lg text-sm font-medium hover:bg-rose-100 transition-colors">
            Sync Catalogue
          </Link>
          <Link to="/admin/full-catalogue" className="bg-violet-50 text-violet-700 px-4 py-2 rounded-lg text-sm font-medium hover:bg-violet-100 transition-colors">
            Full Collection
          </Link>
          <Link to="/admin/resources" className="bg-emerald-50 text-emerald-700 px-4 py-2 rounded-lg text-sm font-medium hover:bg-emerald-100 transition-colors">
            Upload Resources
          </Link>
          <Link to="/admin/stock" className="bg-sky-50 text-sky-700 px-4 py-2 rounded-lg text-sm font-medium hover:bg-sky-100 transition-colors">
            Stock Management
          </Link>
          <Link to="/admin/debug" className="bg-slate-100 text-slate-700 px-4 py-2 rounded-lg text-sm font-medium hover:bg-slate-200 transition-colors">
            Debug Panel
          </Link>
        </div>
      </div>
    </div>
  );
}
