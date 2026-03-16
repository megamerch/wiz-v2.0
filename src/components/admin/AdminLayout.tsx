import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Wand2, LayoutDashboard, Image, FileText, Briefcase, Settings, LogOut, Bug, ChevronRight, FolderOpen, Package, BookOpen, Code2, Map, ShoppingBag, ClipboardList } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import type { ReactNode } from 'react';

const sidebarLinks = [
  { to: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/admin/quotes', label: 'Quotes', icon: ClipboardList },
  { to: '/admin/sliders', label: 'Sliders', icon: Image },
  { to: '/admin/pages', label: 'Pages', icon: FileText },
  { to: '/admin/services', label: 'Services', icon: Briefcase },
  { to: '/admin/catalogue', label: 'Catalogue', icon: BookOpen },
  { to: '/admin/full-catalogue', label: 'Full Collection', icon: ShoppingBag },
  { to: '/admin/resources', label: 'Resources', icon: FolderOpen },
  { to: '/admin/stock', label: 'Stock & Assets', icon: Package },
  { to: '/admin/settings', label: 'Settings', icon: Settings },
  { to: '/admin/head-scripts', label: 'Tags & Pixels', icon: Code2 },
  { to: '/admin/sitemap', label: 'Sitemap', icon: Map },
  { to: '/admin/debug', label: 'Debug', icon: Bug },
];

export default function AdminLayout({ children }: { children: ReactNode }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { signOut, user } = useAuth();

  async function handleSignOut() {
    await signOut();
    navigate('/admin');
  }

  return (
    <div className="min-h-screen bg-slate-100 flex">
      <aside className="w-64 bg-slate-800 text-slate-300 flex flex-col shrink-0">
        <div className="p-5 border-b border-slate-700">
          <Link to="/admin/dashboard" className="flex items-center gap-2.5">
            <div className="bg-teal-600 p-1.5 rounded-lg">
              <Wand2 className="w-5 h-5 text-white" />
            </div>
            <div>
              <span className="block text-sm font-bold text-white">Wizard Printers</span>
              <span className="block text-[10px] text-slate-500 uppercase tracking-wider">Admin Panel</span>
            </div>
          </Link>
        </div>

        <nav className="flex-1 p-3 space-y-0.5">
          {sidebarLinks.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              className={`flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                location.pathname === link.to
                  ? 'bg-teal-600 text-white'
                  : 'hover:bg-slate-700 hover:text-white'
              }`}
            >
              <link.icon className="w-4 h-4" />
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="p-3 border-t border-slate-700">
          <Link
            to="/"
            className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm hover:bg-slate-700 hover:text-white transition-colors mb-1"
          >
            <ChevronRight className="w-4 h-4" /> View Website
          </Link>
          <button
            onClick={handleSignOut}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm hover:bg-red-600/20 hover:text-red-400 transition-colors"
          >
            <LogOut className="w-4 h-4" /> Sign Out
          </button>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-slate-800">
            {sidebarLinks.find((l) => l.to === location.pathname)?.label || 'Admin'}
          </h2>
          <span className="text-sm text-slate-500">{user?.email}</span>
        </header>
        <main className="flex-1 p-6 overflow-auto">{children}</main>
      </div>
    </div>
  );
}
