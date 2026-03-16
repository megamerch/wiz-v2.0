import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, CheckCircle, ChevronDown, ChevronUp } from 'lucide-react';
import { supabase } from '../lib/supabase';
import type { Service } from '../types';

function useSeoMeta(service: Service | null) {
  useEffect(() => {
    if (!service) return;

    const title = service.meta_title || service.title;
    const description = service.meta_description || service.short_description;
    const ogImage = service.og_image_url || service.image_url;
    const canonical = service.canonical_url || window.location.href;

    document.title = title;

    function setMeta(name: string, content: string, property = false) {
      const attr = property ? 'property' : 'name';
      let el = document.querySelector(`meta[${attr}="${name}"]`) as HTMLMetaElement | null;
      if (!el) {
        el = document.createElement('meta');
        el.setAttribute(attr, name);
        document.head.appendChild(el);
      }
      el.content = content;
    }

    function setLink(rel: string, href: string) {
      let el = document.querySelector(`link[rel="${rel}"]`) as HTMLLinkElement | null;
      if (!el) {
        el = document.createElement('link');
        el.rel = rel;
        document.head.appendChild(el);
      }
      el.href = href;
    }

    if (description) setMeta('description', description);
    if (service.meta_keywords) setMeta('keywords', service.meta_keywords);
    setLink('canonical', canonical);

    setMeta('og:title', title, true);
    if (description) setMeta('og:description', description, true);
    setMeta('og:type', 'website', true);
    setMeta('og:url', canonical, true);
    if (ogImage) setMeta('og:image', ogImage, true);

    setMeta('twitter:card', 'summary_large_image');
    setMeta('twitter:title', title);
    if (description) setMeta('twitter:description', description);
    if (ogImage) setMeta('twitter:image', ogImage);

    if (service.faqs && service.faqs.length > 0) {
      const faqSchema = {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: service.faqs.map((f) => ({
          '@type': 'Question',
          name: f.question,
          acceptedAnswer: { '@type': 'Answer', text: f.answer },
        })),
      };
      let el = document.getElementById('faq-schema') as HTMLScriptElement | null;
      if (!el) {
        el = document.createElement('script');
        el.id = 'faq-schema';
        el.type = 'application/ld+json';
        document.head.appendChild(el);
      }
      el.textContent = JSON.stringify(faqSchema);
    }

    const serviceSchema = {
      '@context': 'https://schema.org',
      '@type': 'Service',
      name: service.title,
      description: description || service.description,
      ...(ogImage ? { image: ogImage } : {}),
      url: canonical,
    };
    let schemaEl = document.getElementById('service-schema') as HTMLScriptElement | null;
    if (!schemaEl) {
      schemaEl = document.createElement('script');
      schemaEl.id = 'service-schema';
      schemaEl.type = 'application/ld+json';
      document.head.appendChild(schemaEl);
    }
    schemaEl.textContent = JSON.stringify(serviceSchema);

    return () => {
      document.getElementById('faq-schema')?.remove();
      document.getElementById('service-schema')?.remove();
    };
  }, [service]);
}

function FaqAccordion({ faqs }: { faqs: { question: string; answer: string }[] }) {
  const [open, setOpen] = useState<number | null>(null);
  return (
    <div className="space-y-2">
      {faqs.map((faq, i) => (
        <div key={i} className="border border-slate-200 rounded-xl overflow-hidden">
          <button
            onClick={() => setOpen(open === i ? null : i)}
            className="w-full flex items-center justify-between px-5 py-4 text-left bg-white hover:bg-slate-50 transition-colors"
          >
            <span className="font-medium text-slate-800 text-sm pr-4">{faq.question}</span>
            {open === i ? (
              <ChevronUp className="w-4 h-4 text-slate-400 shrink-0" />
            ) : (
              <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
            )}
          </button>
          {open === i && (
            <div className="px-5 pb-4 pt-3 text-sm text-slate-600 leading-relaxed border-t border-slate-100 bg-white">
              {faq.answer}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

export default function ServiceDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const [service, setService] = useState<Service | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!slug) return;
    supabase
      .from('services')
      .select('*')
      .eq('slug', slug)
      .eq('is_active', true)
      .maybeSingle()
      .then(({ data }) => {
        setService(data);
        setLoading(false);
      });
  }, [slug]);

  useSeoMeta(service);

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="animate-pulse space-y-6">
          <div className="h-8 w-48 bg-slate-200 rounded" />
          <div className="h-72 bg-slate-200 rounded-xl" />
          <div className="h-4 w-full bg-slate-200 rounded" />
          <div className="h-4 w-3/4 bg-slate-200 rounded" />
        </div>
      </div>
    );
  }

  if (!service) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 text-center">
        <h1 className="text-2xl font-bold text-slate-800 mb-4">Service Not Found</h1>
        <Link to="/services" className="text-teal-600 hover:underline inline-flex items-center gap-2">
          <ArrowLeft className="w-4 h-4" /> Back to Services
        </Link>
      </div>
    );
  }

  const hasFaqs = service.faqs && service.faqs.length > 0;

  return (
    <>
      <div className="relative h-72 lg:h-96 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-r from-black/70 via-black/40 to-transparent z-10" />
        <img src={service.image_url} alt={service.title} className="w-full h-full object-cover" />
        <div className="absolute inset-0 z-20 flex items-center">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
            <Link to="/services" className="text-teal-300 hover:text-white text-sm inline-flex items-center gap-1.5 mb-4 transition-colors">
              <ArrowLeft className="w-4 h-4" /> All Services
            </Link>
            <h1 className="text-3xl lg:text-5xl font-bold text-white">{service.title}</h1>
            {service.short_description && (
              <p className="text-white/80 text-base mt-2 max-w-xl">{service.short_description}</p>
            )}
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
          <div className="lg:col-span-2 space-y-10">
            <div className="prose prose-slate max-w-none text-slate-600 leading-relaxed text-lg">
              {service.description.split('. ').map((sentence, i) => (
                <p key={i}>{sentence.trim()}{!sentence.endsWith('.') ? '.' : ''}</p>
              ))}
            </div>

            {hasFaqs && (
              <div>
                <h2 className="text-xl font-bold text-slate-800 mb-4">Frequently Asked Questions</h2>
                <FaqAccordion faqs={service.faqs!} />
              </div>
            )}
          </div>

          <div className="space-y-6">
            <div className="bg-teal-50 rounded-xl p-6 border border-teal-100">
              <h3 className="font-semibold text-slate-800 mb-4">What We Offer</h3>
              <ul className="space-y-3">
                {['Premium quality results', 'Fast turnaround times', 'Competitive trade pricing', 'No minimum order', 'Free artwork setup', 'UK-wide delivery'].map((item) => (
                  <li key={item} className="flex items-start gap-2.5 text-sm text-slate-600">
                    <CheckCircle className="w-4 h-4 text-teal-600 mt-0.5 shrink-0" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>

            <Link
              to="/contact"
              className="block w-full bg-teal-600 text-white text-center py-3.5 rounded-lg font-semibold hover:bg-teal-700 transition-colors"
            >
              Get a Quote
            </Link>
          </div>
        </div>
      </div>
    </>
  );
}
