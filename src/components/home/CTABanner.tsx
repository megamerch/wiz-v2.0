import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';

export default function CTABanner() {
  return (
    <section className="py-20 bg-gradient-to-br from-teal-700 to-slate-800 relative overflow-hidden">
      <div className="absolute inset-0 opacity-10">
        <div className="absolute top-0 left-0 w-96 h-96 bg-white rounded-full -translate-x-1/2 -translate-y-1/2" />
        <div className="absolute bottom-0 right-0 w-72 h-72 bg-white rounded-full translate-x-1/3 translate-y-1/3" />
      </div>
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10">
        <h2 className="text-3xl lg:text-4xl font-bold text-white mb-4">
          Ready to Brand Your Business?
        </h2>
        <p className="text-lg text-teal-100 mb-8 max-w-2xl mx-auto">
          Get in touch for a free, no-obligation quote. Whether you need 10 items or 10,000, we have you covered.
        </p>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
          <Link
            to="/contact"
            className="bg-white text-teal-700 px-8 py-3.5 rounded-lg font-semibold hover:bg-teal-50 transition-colors inline-flex items-center gap-2"
          >
            Get a Free Quote <ArrowRight className="w-4 h-4" />
          </Link>
          <Link
            to="/services"
            className="border-2 border-white/30 text-white px-8 py-3.5 rounded-lg font-semibold hover:bg-white/10 transition-colors"
          >
            View Our Services
          </Link>
        </div>
      </div>
    </section>
  );
}
