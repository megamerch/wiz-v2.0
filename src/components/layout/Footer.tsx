import { Link } from 'react-router-dom';
import { Wand2, Phone, Mail, MapPin, Facebook, Instagram, Linkedin, Lock } from 'lucide-react';
import { useSiteSettings } from '../../context/SiteSettingsContext';

export default function Footer() {
  const { settings } = useSiteSettings();

  const phoneDigits = settings.company_phone.replace(/\s+/g, '');

  return (
    <footer className="bg-slate-800 text-slate-300">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
          <div>
            <Link to="/" className="flex items-center gap-2.5 mb-4">
              {settings.company_logo ? (
                <img
                  src={settings.company_logo}
                  alt={settings.company_name}
                  className="h-9 w-auto object-contain brightness-0 invert"
                />
              ) : (
                <div className="bg-teal-600 p-2 rounded-lg">
                  <Wand2 className="w-5 h-5 text-white" />
                </div>
              )}
              <span className="text-lg font-bold text-white">{settings.company_name}</span>
            </Link>
            {settings.footer_text && (
              <p className="text-sm leading-relaxed text-slate-400">
                {settings.footer_text}
              </p>
            )}
            <div className="flex gap-3 mt-5">
              {settings.social_facebook && (
                <a href={settings.social_facebook} target="_blank" rel="noopener noreferrer" className="bg-slate-700 p-2 rounded-lg hover:bg-teal-600 transition-colors">
                  <Facebook className="w-4 h-4" />
                </a>
              )}
              {settings.social_instagram && (
                <a href={settings.social_instagram} target="_blank" rel="noopener noreferrer" className="bg-slate-700 p-2 rounded-lg hover:bg-teal-600 transition-colors">
                  <Instagram className="w-4 h-4" />
                </a>
              )}
              {settings.social_linkedin && (
                <a href={settings.social_linkedin} target="_blank" rel="noopener noreferrer" className="bg-slate-700 p-2 rounded-lg hover:bg-teal-600 transition-colors">
                  <Linkedin className="w-4 h-4" />
                </a>
              )}
            </div>
          </div>

          <div>
            <h3 className="text-white font-semibold mb-4">Services</h3>
            <ul className="space-y-2.5 text-sm">
              <li><Link to="/services/tshirt-printing" className="hover:text-teal-400 transition-colors">T-Shirt Printing</Link></li>
              <li><Link to="/services/embroidery" className="hover:text-teal-400 transition-colors">Embroidery</Link></li>
              <li><Link to="/services/promotional-products" className="hover:text-teal-400 transition-colors">Promotional Products</Link></li>
              <li><Link to="/services/workwear-uniforms" className="hover:text-teal-400 transition-colors">Workwear & Uniforms</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-white font-semibold mb-4">Quick Links</h3>
            <ul className="space-y-2.5 text-sm">
              <li><Link to="/about" className="hover:text-teal-400 transition-colors">About Us</Link></li>
              <li><Link to="/faq" className="hover:text-teal-400 transition-colors">FAQ</Link></li>
              <li><Link to="/contact" className="hover:text-teal-400 transition-colors">Contact</Link></li>
              <li><Link to="/page/terms" className="hover:text-teal-400 transition-colors">Terms & Conditions</Link></li>
              <li><Link to="/page/privacy" className="hover:text-teal-400 transition-colors">Privacy Policy</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-white font-semibold mb-4">Contact Us</h3>
            <ul className="space-y-3 text-sm">
              {settings.company_phone && (
                <li className="flex items-start gap-2.5">
                  <Phone className="w-4 h-4 mt-0.5 text-teal-400 shrink-0" />
                  <a href={`tel:${phoneDigits}`} className="hover:text-teal-400 transition-colors">{settings.company_phone}</a>
                </li>
              )}
              {settings.company_email && (
                <li className="flex items-start gap-2.5">
                  <Mail className="w-4 h-4 mt-0.5 text-teal-400 shrink-0" />
                  <a href={`mailto:${settings.company_email}`} className="hover:text-teal-400 transition-colors">{settings.company_email}</a>
                </li>
              )}
              {settings.company_address && (
                <li className="flex items-start gap-2.5">
                  <MapPin className="w-4 h-4 mt-0.5 text-teal-400 shrink-0" />
                  <span>{settings.company_address}</span>
                </li>
              )}
            </ul>
          </div>
        </div>
      </div>

      <div className="border-t border-slate-700">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <p>&copy; {new Date().getFullYear()} {settings.company_name}. All rights reserved.</p>
          <div className="flex items-center gap-4">
            <p>Professional Print &middot; Embroidery &middot; Promotional Products</p>
            <Link
              to="/admin"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-slate-700/50 hover:bg-slate-700 text-slate-400 hover:text-slate-200 transition-colors"
              title="Admin Login"
            >
              <Lock className="w-3 h-3" />
              <span className="text-xs">Admin</span>
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
