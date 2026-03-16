import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle, Users, Zap, Shield } from 'lucide-react';
import { supabase } from '../lib/supabase';
import type { Page } from '../types';

export default function AboutPage() {
  const [page, setPage] = useState<Page | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase
      .from('pages')
      .select('*')
      .eq('slug', 'about')
      .eq('is_published', true)
      .maybeSingle()
      .then(({ data }) => {
        setPage(data);
        setLoading(false);
      });
  }, []);

  return (
    <>
      <div className="bg-gradient-to-br from-slate-800 to-slate-900 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h1 className="text-3xl lg:text-4xl font-bold text-white mb-3">About Us</h1>
          <p className="text-slate-300 text-lg max-w-2xl">
            Your trusted partner for professional printing, embroidery and promotional products.
          </p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-12">
          <div className="lg:col-span-3">
            {loading ? (
              <div className="animate-pulse space-y-4">
                {[1, 2, 3, 4, 5].map((n) => (
                  <div key={n} className="h-4 bg-slate-200 rounded w-full" />
                ))}
              </div>
            ) : page ? (
              <div
                className="prose prose-slate max-w-none prose-headings:text-slate-800 prose-p:text-slate-600 prose-p:leading-relaxed prose-li:text-slate-600"
                dangerouslySetInnerHTML={{ __html: page.content }}
              />
            ) : (
              <div className="space-y-4 text-slate-600">
                <p className="text-lg leading-relaxed">
                  Wizard Printers is a leading UK-based professional printing and embroidery business, servicing companies of all sizes with branded garments and promotional products.
                </p>
                <p className="leading-relaxed">
                  With years of industry experience, we deliver exceptional quality, fast turnaround times and competitive pricing on every order.
                </p>
              </div>
            )}
          </div>

          <div className="lg:col-span-2 space-y-6">
            <div className="bg-white rounded-xl p-6 border border-slate-200 shadow-sm">
              <div className="bg-teal-50 p-3 rounded-lg w-fit mb-4">
                <Users className="w-6 h-6 text-teal-600" />
              </div>
              <h3 className="font-semibold text-slate-800 mb-2">Dedicated Team</h3>
              <p className="text-sm text-slate-500 leading-relaxed">
                Every account gets a dedicated manager who understands your brand and requirements.
              </p>
            </div>

            <div className="bg-white rounded-xl p-6 border border-slate-200 shadow-sm">
              <div className="bg-teal-50 p-3 rounded-lg w-fit mb-4">
                <Zap className="w-6 h-6 text-teal-600" />
              </div>
              <h3 className="font-semibold text-slate-800 mb-2">Latest Technology</h3>
              <p className="text-sm text-slate-500 leading-relaxed">
                State-of-the-art printing and embroidery equipment for the best results every time.
              </p>
            </div>

            <div className="bg-white rounded-xl p-6 border border-slate-200 shadow-sm">
              <div className="bg-teal-50 p-3 rounded-lg w-fit mb-4">
                <Shield className="w-6 h-6 text-teal-600" />
              </div>
              <h3 className="font-semibold text-slate-800 mb-2">Quality Guaranteed</h3>
              <p className="text-sm text-slate-500 leading-relaxed">
                All our products are wash-tested and quality-checked before dispatch.
              </p>
            </div>

            <div className="bg-teal-50 rounded-xl p-6 border border-teal-100">
              <h3 className="font-semibold text-slate-800 mb-3">Why Businesses Choose Us</h3>
              <ul className="space-y-2.5">
                {['No minimum order quantities', 'Free artwork setup', 'Fast UK-wide delivery', 'Competitive trade pricing', 'Dedicated account management'].map((item) => (
                  <li key={item} className="flex items-center gap-2.5 text-sm text-slate-600">
                    <CheckCircle className="w-4 h-4 text-teal-600 shrink-0" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-16 bg-gradient-to-br from-teal-700 to-slate-800 rounded-2xl p-10 text-center">
          <h2 className="text-2xl font-bold text-white mb-3">Ready to get started?</h2>
          <p className="text-teal-100 mb-6">Get in touch for a free quote on your next project.</p>
          <Link
            to="/contact"
            className="inline-flex items-center gap-2 bg-white text-teal-700 px-7 py-3 rounded-lg font-semibold hover:bg-teal-50 transition-colors"
          >
            Contact Us <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </>
  );
}
