import { useState, useMemo } from 'react';
import { Phone, Mail, MapPin, Clock, Send, CheckCircle, ChevronDown, X, AlertCircle, Loader2, Calendar, Info } from 'lucide-react';
import { useSiteSettings } from '../context/SiteSettingsContext';
import { supabase } from '../lib/supabase';
import ProductLineManager from '../components/quote/ProductLineManager';

export default function ContactPage() {
  const [form, setForm] = useState({ name: '', email: '', phone: '', company: '', service: '', message: '', requiredBy: '' });
  const [deliveryTermsAccepted, setDeliveryTermsAccepted] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [productLines, setProductLines] = useState<any[]>([]);
  const [showSidebar, setShowSidebar] = useState(false);
  const { settings } = useSiteSettings();

  const phoneDigits = settings.company_phone.replace(/\s+/g, '');

  const { minDate, standardDate } = useMemo(() => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);

    const std = new Date();
    let workingDays = 0;
    while (workingDays < 10) {
      std.setDate(std.getDate() + 1);
      const day = std.getDay();
      if (day !== 0 && day !== 6) workingDays++;
    }

    const fmt = (d: Date) => d.toISOString().split('T')[0];
    return { minDate: fmt(tomorrow), standardDate: fmt(std) };
  }, []);

  const isRushOrder = form.requiredBy && form.requiredBy < standardDate;

  async function uploadArtworkFiles(lines: any[], quoteId: string): Promise<any[]> {
    const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
    const processedLines = [];

    for (const line of lines) {
      const processedDecorations = [];
      for (const dec of (line.decorations || [])) {
        if (dec.artwork instanceof File) {
          const ext = dec.artwork.name.split('.').pop() || 'png';
          const filePath = `${quoteId}/${dec.id}.${ext}`;
          const { error: uploadError } = await supabase.storage
            .from('quote-artwork')
            .upload(filePath, dec.artwork);

          if (uploadError) {
            console.error('Artwork upload failed:', uploadError);
          }

          const publicUrl = `${supabaseUrl}/storage/v1/object/public/quote-artwork/${filePath}`;

          processedDecorations.push({
            id: dec.id,
            type: dec.type,
            variation: dec.variation,
            artworkUrl: publicUrl,
            artworkName: dec.artworkName || dec.artwork.name,
            artworkSize: dec.artwork.size,
          });
        } else {
          processedDecorations.push({
            id: dec.id,
            type: dec.type,
            variation: dec.variation,
          });
        }
      }
      processedLines.push({
        ...line,
        decorations: processedDecorations,
        artwork: undefined,
        artworkPreview: undefined,
      });
    }
    return processedLines;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setIsSubmitting(true);
    setError(null);

    try {
      const quoteId = crypto.randomUUID();

      const processedLines = productLines.length > 0
        ? await uploadArtworkFiles(productLines, quoteId)
        : [];

      const quoteData = {
        name: form.name,
        email: form.email,
        phone: form.phone || null,
        company: form.company || null,
        service: form.service || null,
        message: form.message,
        product_lines: processedLines,
        required_by: form.requiredBy || null,
        delivery_terms_accepted: deliveryTermsAccepted,
      };

      const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/submit-quote`;
      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(quoteData),
      });

      const result = await response.json();

      if (!response.ok || result.error) {
        throw new Error(result.error || 'Failed to submit quote request');
      }

      setSubmitted(true);
      setForm({ name: '', email: '', phone: '', company: '', service: '', message: '', requiredBy: '' });
      setDeliveryTermsAccepted(false);
      setProductLines([]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to submit quote request. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <>
      <div className="bg-gradient-to-br from-slate-800 to-slate-900 py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl lg:text-4xl font-bold text-white mb-2">Get a Quote</h1>
              <p className="text-slate-300 text-base">
                Complete the form below for a free, no-obligation quote
              </p>
            </div>
            <button
              onClick={() => setShowSidebar(true)}
              className="bg-white text-slate-800 px-4 py-2 rounded-lg font-semibold hover:bg-slate-100 transition-colors text-sm inline-flex items-center gap-2"
            >
              <Phone className="w-4 h-4" />
              Contact Info
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {submitted ? (
          <div className="bg-teal-50 border border-teal-200 rounded-xl p-10 text-center">
            {settings.company_logo && (
              <img
                src={settings.company_logo}
                alt={settings.company_name}
                className="h-16 mx-auto mb-6 object-contain"
              />
            )}
            <div className="bg-teal-100 p-4 rounded-full w-fit mx-auto mb-4">
              <CheckCircle className="w-10 h-10 text-teal-600" />
            </div>
            <h2 className="text-2xl font-bold text-slate-800 mb-3">Thank You for Your Enquiry!</h2>
            <p className="text-slate-600 mb-2 max-w-lg mx-auto">
              We appreciate you getting in touch. A copy of your request has been sent to your email for your records.
            </p>
            <p className="text-slate-600 mb-6 max-w-lg mx-auto">
              Our team will review your requirements and be in touch shortly with a quote. If we need any further information, we will reach out to you directly.
            </p>
            <button
              onClick={() => setSubmitted(false)}
              className="text-teal-600 hover:text-teal-700 font-semibold text-sm"
            >
              Send Another Quote Request
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="bg-white rounded-lg border border-slate-200 p-6 shadow-sm">
                {settings.company_logo && (
                  <div className="flex justify-center mb-6">
                    <img
                      src={settings.company_logo}
                      alt={settings.company_name}
                      className="h-14 object-contain"
                    />
                  </div>
                )}
                {error && (
                  <div className="mb-5 bg-red-50 border border-red-200 rounded-lg p-4 flex items-start gap-3">
                    <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
                    <div>
                      <h3 className="text-sm font-semibold text-red-800 mb-1">Error Submitting Quote</h3>
                      <p className="text-sm text-red-700">{error}</p>
                    </div>
                  </div>
                )}
                <h2 className="text-lg font-semibold text-slate-800 mb-5">Basic Information</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Full Name *</label>
                    <input
                      type="text"
                      required
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-300 rounded text-sm focus:ring-1 focus:ring-teal-500 focus:border-teal-500 outline-none"
                      placeholder="John Smith"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Email *</label>
                    <input
                      type="email"
                      required
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-300 rounded text-sm focus:ring-1 focus:ring-teal-500 focus:border-teal-500 outline-none"
                      placeholder="john@company.co.uk"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Phone</label>
                    <input
                      type="tel"
                      value={form.phone}
                      onChange={(e) => setForm({ ...form, phone: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-300 rounded text-sm focus:ring-1 focus:ring-teal-500 focus:border-teal-500 outline-none"
                      placeholder="01234 567 890"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Company</label>
                    <input
                      type="text"
                      value={form.company}
                      onChange={(e) => setForm({ ...form, company: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-300 rounded text-sm focus:ring-1 focus:ring-teal-500 focus:border-teal-500 outline-none"
                      placeholder="Your Company Ltd"
                    />
                  </div>
                  <div className="lg:col-span-2">
                    <label className="block text-xs font-medium text-slate-700 mb-1">Service Required</label>
                    <select
                      value={form.service}
                      onChange={(e) => setForm({ ...form, service: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-300 rounded text-sm focus:ring-1 focus:ring-teal-500 focus:border-teal-500 outline-none bg-white"
                    >
                      <option value="">Select a service...</option>
                      <option value="tshirt-printing">T-Shirt Printing</option>
                      <option value="embroidery">Embroidery</option>
                      <option value="promotional-products">Promotional Products</option>
                      <option value="workwear">Workwear & Uniforms</option>
                      <option value="other">Other</option>
                    </select>
                  </div>
                  <div className="lg:col-span-4">
                    <label className="block text-xs font-medium text-slate-700 mb-1">Message *</label>
                    <textarea
                      required
                      rows={3}
                      value={form.message}
                      onChange={(e) => setForm({ ...form, message: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-300 rounded text-sm focus:ring-1 focus:ring-teal-500 focus:border-teal-500 outline-none resize-none"
                      placeholder="Tell us about your project, quantities needed, etc."
                    />
                  </div>
                </div>

                <div className="mt-5 border-t border-slate-200 pt-5">
                  <h2 className="text-lg font-semibold text-slate-800 mb-4">Delivery Requirements</h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5" />
                          Order Required By
                        </span>
                      </label>
                      <input
                        type="date"
                        value={form.requiredBy}
                        min={minDate}
                        onChange={(e) => setForm({ ...form, requiredBy: e.target.value })}
                        className="w-full px-3 py-2 border border-slate-300 rounded text-sm focus:ring-1 focus:ring-teal-500 focus:border-teal-500 outline-none"
                      />
                      <p className="text-[11px] text-slate-400 mt-1">Standard lead time is 10-14 working days</p>
                    </div>
                    <div className="flex items-center">
                      {isRushOrder && (
                        <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 w-full">
                          <div className="flex items-start gap-2">
                            <Info className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                            <p className="text-xs text-amber-800 leading-relaxed">
                              Your selected date is within our standard 10-day lead time. This will be treated as a rush order and is subject to office approval, stock availability, and may incur additional charges.
                            </p>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {form.requiredBy && (
                    <div className="mt-4">
                      <label className="flex items-start gap-3 cursor-pointer group">
                        <input
                          type="checkbox"
                          checked={deliveryTermsAccepted}
                          onChange={(e) => setDeliveryTermsAccepted(e.target.checked)}
                          className="mt-0.5 w-4 h-4 rounded border-slate-300 text-teal-600 focus:ring-teal-500"
                          required
                        />
                        <span className="text-xs text-slate-600 leading-relaxed group-hover:text-slate-800 transition-colors">
                          I understand that the standard production lead time is <strong>10-14 working days</strong> from artwork approval.
                          {isRushOrder
                            ? ' I acknowledge that my requested date falls within this period and is subject to confirmation by the Wizard Printers team based on availability and production capacity.'
                            : ' I acknowledge that the requested delivery date is an estimate and may be subject to change based on artwork approval and stock availability.'
                          }
                        </span>
                      </label>
                    </div>
                  )}
                </div>

                <div className="mt-5 border-t border-slate-200 pt-5">
                  <button
                    type="button"
                    onClick={() => setShowAdvanced(!showAdvanced)}
                    className="w-full flex items-center justify-between px-3 py-2.5 bg-blue-50 hover:bg-blue-100 rounded transition-colors text-left border border-blue-200"
                  >
                    <div>
                      <h3 className="text-sm font-semibold text-slate-800">Advanced Quote Builder</h3>
                      <p className="text-xs text-slate-500 mt-0.5">Add detailed decoration specs and product lines</p>
                    </div>
                    <ChevronDown className={`w-5 h-5 text-slate-500 transition-transform ${showAdvanced ? 'rotate-180' : ''}`} />
                  </button>

                  {showAdvanced && (
                    <div className="mt-5">
                      <div className="bg-white rounded border border-slate-200 p-5">
                        <ProductLineManager onChange={setProductLines} />
                      </div>
                    </div>
                  )}
                </div>

                <div className="mt-5 flex items-center justify-end gap-3">
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="bg-teal-600 text-white px-6 py-2.5 rounded font-semibold hover:bg-teal-700 transition-colors inline-flex items-center gap-2 disabled:bg-slate-400 disabled:cursor-not-allowed"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" /> Sending...
                      </>
                    ) : (
                      <>
                        <Send className="w-4 h-4" /> Send Quote Request
                      </>
                    )}
                  </button>
                </div>
              </form>
            )}
      </div>

      <div
        className={`fixed inset-y-0 right-0 w-96 bg-white shadow-2xl transform transition-transform duration-300 ease-in-out z-50 ${
          showSidebar ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        <div className="h-full flex flex-col">
          <div className="bg-gradient-to-br from-teal-600 to-teal-700 px-6 py-5 flex items-center justify-between">
            <h3 className="text-lg font-bold text-white">Get In Touch</h3>
            <button
              onClick={() => setShowSidebar(false)}
              className="p-1.5 hover:bg-teal-500 rounded-lg text-white transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-6">
            <ul className="space-y-5">
              {settings.company_phone && (
                <li className="flex items-start gap-3">
                  <div className="bg-teal-50 p-2.5 rounded-lg shrink-0">
                    <Phone className="w-5 h-5 text-teal-600" />
                  </div>
                  <div>
                    <p className="text-xs text-slate-500 mb-1 font-medium">Phone</p>
                    <a href={`tel:${phoneDigits}`} className="text-base font-semibold text-slate-800 hover:text-teal-600 transition-colors">
                      {settings.company_phone}
                    </a>
                  </div>
                </li>
              )}
              {settings.company_email && (
                <li className="flex items-start gap-3">
                  <div className="bg-teal-50 p-2.5 rounded-lg shrink-0">
                    <Mail className="w-5 h-5 text-teal-600" />
                  </div>
                  <div>
                    <p className="text-xs text-slate-500 mb-1 font-medium">Email</p>
                    <a href={`mailto:${settings.company_email}`} className="text-base font-semibold text-slate-800 hover:text-teal-600 transition-colors break-all">
                      {settings.company_email}
                    </a>
                  </div>
                </li>
              )}
              {settings.company_address && (
                <li className="flex items-start gap-3">
                  <div className="bg-teal-50 p-2.5 rounded-lg shrink-0">
                    <MapPin className="w-5 h-5 text-teal-600" />
                  </div>
                  <div>
                    <p className="text-xs text-slate-500 mb-1 font-medium">Address</p>
                    <p className="text-base font-semibold text-slate-800">
                      {settings.company_address}
                    </p>
                  </div>
                </li>
              )}
              <li className="flex items-start gap-3">
                <div className="bg-teal-50 p-2.5 rounded-lg shrink-0">
                  <Clock className="w-5 h-5 text-teal-600" />
                </div>
                <div>
                  <p className="text-xs text-slate-500 mb-1 font-medium">Business Hours</p>
                  <p className="text-base font-semibold text-slate-800">
                    Mon-Fri: 8:30am - 5:30pm
                  </p>
                </div>
              </li>
            </ul>

            <div className="bg-teal-50 rounded-lg border border-teal-100 p-5 mt-8">
              <h4 className="font-semibold text-slate-800 mb-2 text-sm">Quick Response</h4>
              <p className="text-sm text-slate-600 leading-relaxed">
                We aim to respond to all enquiries within 24 hours. For urgent orders, call us directly.
              </p>
            </div>
          </div>
        </div>
      </div>

      {showSidebar && (
        <div
          className="fixed inset-0 bg-black bg-opacity-30 z-40 transition-opacity duration-300"
          onClick={() => setShowSidebar(false)}
        />
      )}
    </>
  );
}
