import { Clock, PoundSterling, Award, Truck, Users, Palette } from 'lucide-react';

const features = [
  { icon: Clock, title: 'Fast Turnaround', desc: 'Quick production and delivery to meet your deadlines' },
  { icon: PoundSterling, title: 'Competitive Pricing', desc: 'Trade prices that help your business stay profitable' },
  { icon: Award, title: 'Premium Quality', desc: 'Top-grade materials and the latest printing technology' },
  { icon: Truck, title: 'UK-Wide Delivery', desc: 'Reliable nationwide shipping on every order' },
  { icon: Users, title: 'Dedicated Support', desc: 'A personal account manager for your business' },
  { icon: Palette, title: 'Free Artwork Setup', desc: 'Our designers prepare your artwork at no extra cost' },
];

export default function WhyChooseUs() {
  return (
    <section className="py-20 bg-slate-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-14">
          <h2 className="text-3xl lg:text-4xl font-bold text-slate-800 mb-3">Why Choose Wizard Printers?</h2>
          <p className="text-slate-500 max-w-2xl mx-auto text-lg">
            Trusted by businesses across the UK for quality, reliability and value.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
          {features.map((f) => (
            <div
              key={f.title}
              className="flex gap-4 p-6 bg-white rounded-xl border border-slate-100 hover:shadow-lg hover:border-teal-100 transition-all duration-300"
            >
              <div className="shrink-0 bg-teal-50 p-3 rounded-lg h-fit">
                <f.icon className="w-6 h-6 text-teal-600" />
              </div>
              <div>
                <h3 className="font-semibold text-slate-800 mb-1">{f.title}</h3>
                <p className="text-sm text-slate-500 leading-relaxed">{f.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
