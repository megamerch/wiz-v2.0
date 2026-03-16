import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Shirt, Scissors, Gift, HardHat } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import type { Service } from '../../types';

const iconMap: Record<string, React.ComponentType<{ className?: string }>> = {
  shirt: Shirt,
  scissors: Scissors,
  gift: Gift,
  'hard-hat': HardHat,
};

export default function ServiceGrid() {
  const [services, setServices] = useState<Service[]>([]);

  useEffect(() => {
    supabase
      .from('services')
      .select('*')
      .eq('is_active', true)
      .order('sort_order')
      .then(({ data }) => setServices(data ?? []));
  }, []);

  if (services.length === 0) return null;

  return (
    <section className="py-20 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-14">
          <h2 className="text-3xl lg:text-4xl font-bold text-slate-800 mb-3">Our Services</h2>
          <p className="text-slate-500 max-w-2xl mx-auto text-lg">
            Everything you need to brand your business. From printed garments to promotional merchandise.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {services.map((service) => {
            const Icon = iconMap[service.icon_name] || Shirt;
            return (
              <Link
                key={service.id}
                to={`/services/${service.slug}`}
                className="group bg-white border border-slate-200 rounded-xl overflow-hidden hover:shadow-xl hover:-translate-y-1 transition-all duration-300"
              >
                <div className="relative h-48 overflow-hidden">
                  <img
                    src={service.image_url}
                    alt={service.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent" />
                  <div className="absolute bottom-3 left-3 bg-teal-600 p-2 rounded-lg">
                    <Icon className="w-5 h-5 text-white" />
                  </div>
                </div>
                <div className="p-5">
                  <h3 className="text-lg font-semibold text-slate-800 mb-2 group-hover:text-teal-600 transition-colors">
                    {service.title}
                  </h3>
                  <p className="text-sm text-slate-500 mb-4 line-clamp-2">
                    {service.short_description}
                  </p>
                  <span className="inline-flex items-center gap-1.5 text-sm font-medium text-teal-600 group-hover:gap-2.5 transition-all">
                    Learn More <ArrowRight className="w-4 h-4" />
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
