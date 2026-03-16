import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, X, Phone, Mail, Wand2 } from 'lucide-react';
import { useSiteSettings } from '../../context/SiteSettingsContext';

const navLinks = [
  { to: '/', label: 'Home' },
  { to: '/services', label: 'Services' },
  { to: '/services/tshirt-printing', label: 'T-Shirt Printing' },
  { to: '/services/embroidery', label: 'Embroidery' },
  { to: '/services/promotional-products', label: 'Promotional Products' },
  { to: '/catalogue', label: 'Catalogue' },
  { to: '/about', label: 'About' },
  { to: '/faq', label: 'FAQ' },
  { to: '/contact', label: 'Contact' },
];

export default function Header() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const { settings } = useSiteSettings();

  const phoneDigits = settings.company_phone.replace(/\s+/g, '');

  return (
    <header className="w-full sticky top-0 z-50">
      <div className="bg-slate-800 text-slate-200 text-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between h-10">
          <div className="flex items-center gap-6">
            {settings.company_phone && (
              <a href={`tel:${phoneDigits}`} className="flex items-center gap-1.5 hover:text-white transition-colors">
                <Phone className="w-3.5 h-3.5" />
                <span>{settings.company_phone}</span>
              </a>
            )}
            {settings.company_email && (
              <a href={`mailto:${settings.company_email}`} className="hidden sm:flex items-center gap-1.5 hover:text-white transition-colors">
                <Mail className="w-3.5 h-3.5" />
                <span>{settings.company_email}</span>
              </a>
            )}
          </div>
        </div>
      </div>

      <nav className="bg-white shadow-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16 lg:h-20">
            <Link to="/" className="flex items-center gap-2.5 group">
              {settings.company_logo ? (
                <img
                  src={settings.company_logo}
                  alt={settings.company_name}
                  className="h-10 lg:h-12 w-auto object-contain"
                />
              ) : (
                <div className="bg-teal-600 p-2 rounded-lg group-hover:bg-teal-700 transition-colors">
                  <Wand2 className="w-6 h-6 text-white" />
                </div>
              )}
              <div className="leading-tight">
                <span className="block text-xl font-bold text-slate-800 tracking-tight">{settings.company_name}</span>
                <span className="block text-[11px] text-slate-500 font-medium tracking-wider uppercase">Print &middot; Embroidery &middot; Promo</span>
              </div>
            </Link>

            <div className="hidden lg:flex items-center gap-1">
              {navLinks.map((link) => (
                <Link
                  key={link.to}
                  to={link.to}
                  className={`px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                    location.pathname === link.to
                      ? 'text-teal-600 bg-teal-50'
                      : 'text-slate-600 hover:text-teal-600 hover:bg-slate-50'
                  }`}
                >
                  {link.label}
                </Link>
              ))}
              <Link
                to="/contact"
                className="ml-3 bg-teal-600 text-white px-5 py-2.5 rounded-lg text-sm font-semibold hover:bg-teal-700 transition-colors"
              >
                Get a Quote
              </Link>
            </div>

            <button
              className="lg:hidden p-2 text-slate-600 hover:text-slate-800"
              onClick={() => setMobileOpen(!mobileOpen)}
            >
              {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>

        {mobileOpen && (
          <div className="lg:hidden border-t bg-white">
            <div className="px-4 py-3 space-y-1">
              {navLinks.map((link) => (
                <Link
                  key={link.to}
                  to={link.to}
                  className={`block px-3 py-2.5 rounded-md text-sm font-medium transition-colors ${
                    location.pathname === link.to
                      ? 'text-teal-600 bg-teal-50'
                      : 'text-slate-600 hover:text-teal-600 hover:bg-slate-50'
                  }`}
                  onClick={() => setMobileOpen(false)}
                >
                  {link.label}
                </Link>
              ))}
              <Link
                to="/contact"
                className="block mt-2 bg-teal-600 text-white text-center px-5 py-2.5 rounded-lg text-sm font-semibold hover:bg-teal-700 transition-colors"
                onClick={() => setMobileOpen(false)}
              >
                Get a Quote
              </Link>
            </div>
          </div>
        )}
      </nav>
    </header>
  );
}
