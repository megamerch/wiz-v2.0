import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, Printer, Layers, Truck, ArrowRight, FileImage, PoundSterling, Clock } from 'lucide-react';

interface FAQItem {
  question: string;
  answer: React.ReactNode;
}

interface FAQSection {
  id: string;
  title: string;
  icon: React.ReactNode;
  description: string;
  items: FAQItem[];
}

function Accordion({ item, isOpen, onToggle }: { item: FAQItem; isOpen: boolean; onToggle: () => void }) {
  return (
    <div className="border border-slate-200 rounded-lg overflow-hidden transition-all duration-200 hover:border-slate-300">
      <button
        onClick={onToggle}
        className="w-full flex items-center justify-between px-5 py-4 text-left bg-white hover:bg-slate-50 transition-colors"
      >
        <span className="font-medium text-slate-800 pr-4">{item.question}</span>
        <ChevronDown
          className={`w-5 h-5 text-slate-400 shrink-0 transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`}
        />
      </button>
      <div
        className={`overflow-hidden transition-all duration-300 ${isOpen ? 'max-h-[600px] opacity-100' : 'max-h-0 opacity-0'}`}
      >
        <div className="px-5 pb-5 text-slate-600 text-[15px] leading-relaxed border-t border-slate-100 pt-4">
          {item.answer}
        </div>
      </div>
    </div>
  );
}

const sections: FAQSection[] = [
  {
    id: 'printing',
    title: 'Printing Methods',
    icon: <Printer className="w-6 h-6" />,
    description: 'Everything you need to know about our DTF and screen printing services.',
    items: [
      {
        question: 'What is DTF (Direct-to-Film) printing?',
        answer: (
          <div className="space-y-3">
            <p>
              DTF (Direct-to-Film) is a modern digital printing method where your design is first printed onto a
              special PET film using specialist CMYK + white inks, then coated with a hot-melt adhesive powder.
              The transfer is heat-pressed directly onto the garment, bonding permanently to the fabric.
            </p>
            <p>
              DTF is extremely versatile — it works on cotton, polyester, blends, nylon and more, including dark
              and light fabrics alike. Because the white ink layer sits beneath the colour, your designs stay
              vibrant regardless of the garment colour.
            </p>
          </div>
        ),
      },
      {
        question: 'What are the advantages of DTF printing?',
        answer: (
          <ul className="space-y-2">
            <li className="flex items-start gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-teal-500 mt-2 shrink-0" />
              <span><strong>No minimum order</strong> — ideal for single items, samples, or small runs.</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-teal-500 mt-2 shrink-0" />
              <span><strong>Full-colour detail</strong> — photographic images, gradients and fine detail reproduce beautifully.</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-teal-500 mt-2 shrink-0" />
              <span><strong>Works on any fabric colour</strong> — the white under-base ensures colours pop on dark garments.</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-teal-500 mt-2 shrink-0" />
              <span><strong>Soft hand feel</strong> — the print sits flat against the garment with a smooth, flexible finish.</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-teal-500 mt-2 shrink-0" />
              <span><strong>Durable and wash-resistant</strong> — with proper care, DTF prints hold up well through repeated washes.</span>
            </li>
          </ul>
        ),
      },
      {
        question: 'What is screen printing?',
        answer: (
          <div className="space-y-3">
            <p>
              Screen printing (also called silk screen printing) is a traditional, industry-standard method used
              for high-volume garment decoration. A fine mesh screen is created for each colour in your design,
              and ink is pushed through the screen onto the fabric using a squeegee.
            </p>
            <p>
              Each colour requires its own screen, so the process is most cost-effective for larger quantities
              where the setup cost is spread across many units. Screen printing produces bold, opaque colours
              with exceptional durability — it is the go-to method for bulk orders such as event t-shirts,
              staff uniforms and promotional runs.
            </p>
          </div>
        ),
      },
      {
        question: 'When should I choose screen printing over DTF?',
        answer: (
          <div className="space-y-3">
            <p>
              Screen printing is typically the better choice when you have <strong>larger quantities</strong> (usually
              25+ units or more) and your design uses a <strong>limited number of solid colours</strong> (1 to 4 colours
              is most economical). The per-unit cost drops significantly on bigger runs.
            </p>
            <p>
              For small orders, complex multi-colour designs, photographic artwork, or when you need a quick
              turnaround without screen setup, DTF is usually the more practical and cost-effective option. We are
              happy to advise on the best method for your project — just get in touch.
            </p>
          </div>
        ),
      },
      {
        question: 'What artwork files do you need for printing?',
        answer: (
          <div className="space-y-3">
            <p>
              For the best results, we recommend supplying your artwork in a <strong>vector format</strong> such
              as <strong>EPS, AI, or SVG</strong>. These formats scale to any size without losing quality and give
              us the cleanest output.
            </p>
            <p>
              If vector files are not available, high-resolution <strong>PNG</strong> files (300 dpi or above, with
              a transparent background) or <strong>PDF</strong> files also work well. Please avoid low-resolution
              images taken from websites, as these do not reproduce well in print.
            </p>
          </div>
        ),
      },
      {
        question: 'How durable are your prints? Will they survive washing?',
        answer: (
          <p>
            Both DTF and screen prints are highly durable when cared for correctly. We recommend washing garments
            inside-out on a cool cycle (30 degrees) and avoiding tumble drying where possible. With proper care,
            prints will maintain their colour and adhesion through many washes.
          </p>
        ),
      },
    ],
  },
  {
    id: 'embroidery',
    title: 'Embroidery',
    icon: <Layers className="w-6 h-6" />,
    description: 'Digitising, setup fees, and what to expect from our embroidery service.',
    items: [
      {
        question: 'What is embroidery digitising?',
        answer: (
          <p>
            Embroidery digitising is the process of converting your logo or artwork into a stitch file that our
            embroidery machines can read. A skilled digitiser maps out every stitch — type, direction, density
            and colour sequence — to ensure your design reproduces cleanly on fabric. This is a one-time process;
            once your digitised file is created, it is stored on our system and reused for all future orders.
          </p>
        ),
      },
      {
        question: 'How much does digitising cost?',
        answer: (
          <div className="space-y-4">
            <p>Digitising is a one-off setup fee based on the size and complexity of the design:</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="bg-slate-50 rounded-lg p-4 border border-slate-200">
                <div className="flex items-center gap-2 mb-1">
                  <PoundSterling className="w-4 h-4 text-teal-600" />
                  <span className="font-semibold text-slate-800">15.00</span>
                </div>
                <p className="text-sm text-slate-500">Small designs — breast/chest logos</p>
              </div>
              <div className="bg-slate-50 rounded-lg p-4 border border-slate-200">
                <div className="flex items-center gap-2 mb-1">
                  <PoundSterling className="w-4 h-4 text-teal-600" />
                  <span className="font-semibold text-slate-800">25.00</span>
                </div>
                <p className="text-sm text-slate-500">Large designs — full back pieces</p>
              </div>
            </div>
            <p className="text-sm text-slate-500">
              This is a one-time charge. Once digitised, your file is saved and there are no further setup fees
              for repeat orders.
            </p>
          </div>
        ),
      },
      {
        question: 'How long does digitising take?',
        answer: (
          <div className="flex items-start gap-3">
            <div className="bg-teal-50 p-2 rounded-lg shrink-0 mt-0.5">
              <Clock className="w-5 h-5 text-teal-600" />
            </div>
            <p>
              Digitising typically takes <strong>24 to 48 hours</strong> to complete. Once the file is ready,
              we will send you a digital proof for approval before any stitching begins.
            </p>
          </div>
        ),
      },
      {
        question: 'What artwork files do you need for embroidery?',
        answer: (
          <div className="space-y-3">
            <div className="flex items-start gap-3">
              <div className="bg-teal-50 p-2 rounded-lg shrink-0 mt-0.5">
                <FileImage className="w-5 h-5 text-teal-600" />
              </div>
              <p>
                We recommend sending your logo or design in a <strong>vector format</strong> — <strong>EPS, AI,
                or SVG</strong> — as these give us the cleanest reference to digitise from. High-resolution
                <strong> PNG</strong> or <strong>PDF</strong> files are also acceptable.
              </p>
            </div>
            <p>
              If you only have a low-resolution file, send it over anyway — our team can usually work with it
              or advise on the best approach.
            </p>
          </div>
        ),
      },
      {
        question: 'What garments can be embroidered?',
        answer: (
          <p>
            We can embroider on a wide range of garments including polo shirts, hoodies, jackets, beanies, caps,
            fleeces, workwear, bags and towels. If you are unsure whether a particular item can be embroidered,
            just ask and we will let you know.
          </p>
        ),
      },
      {
        question: 'Is embroidery better than printing?',
        answer: (
          <p>
            Neither is "better" — they serve different purposes. Embroidery gives a premium, textured, professional
            finish that is ideal for workwear, uniforms, polo shirts and corporate branding. Printing is better
            suited to full-colour designs, photographic images, and large print areas. Many of our customers use
            both methods across different garments in the same order.
          </p>
        ),
      },
    ],
  },
  {
    id: 'shipping',
    title: 'Shipping & Delivery',
    icon: <Truck className="w-6 h-6" />,
    description: 'Delivery times, carriers, and what to expect when your order ships.',
    items: [
      {
        question: 'Who is your delivery carrier?',
        answer: (
          <p>
            We use <strong>DPD</strong> for all of our deliveries. DPD provide full tracking, delivery
            notifications, and a one-hour delivery window so you know exactly when to expect your parcel.
          </p>
        ),
      },
      {
        question: 'What is your standard delivery service?',
        answer: (
          <p>
            Our standard service is <strong>DPD Next Day Delivery</strong>. Orders that are completed and
            dispatched will typically arrive with you the following working day. You will receive tracking
            information by email or text once your parcel has been collected.
          </p>
        ),
      },
      {
        question: 'Do you offer Saturday delivery?',
        answer: (
          <div className="space-y-3">
            <p>
              Yes, <strong>Saturday delivery is available by request only</strong>. Please let us know at the
              time of ordering if you require a Saturday delivery so we can arrange this with DPD.
            </p>
            <p>
              Please note that Saturday delivery prices vary depending on the weight of the goods. We will
              confirm the additional cost before dispatching.
            </p>
          </div>
        ),
      },
      {
        question: 'How much does delivery cost?',
        answer: (
          <p>
            Delivery costs depend on the size and weight of your order. Standard next day delivery rates are
            competitive and we will always confirm shipping costs as part of your quote. For larger or heavier
            orders, we will provide a specific delivery price.
          </p>
        ),
      },
      {
        question: 'Can I track my order?',
        answer: (
          <p>
            Yes. Once your order has been dispatched, DPD will send you tracking information directly. You can
            track your parcel in real time through the DPD app or website, and you will receive a one-hour
            delivery window on the day of delivery.
          </p>
        ),
      },
      {
        question: 'Do you deliver across the whole of the UK?',
        answer: (
          <p>
            Yes, we deliver across the whole of the UK mainland. Deliveries to the Scottish Highlands, Northern
            Ireland, Channel Islands, and other remote areas may take an additional working day and may incur
            a surcharge. Please check with us if you are unsure.
          </p>
        ),
      },
    ],
  },
];

export default function FAQPage() {
  const [openItems, setOpenItems] = useState<Record<string, number | null>>({});
  const [activeSection, setActiveSection] = useState('printing');

  const toggleItem = (sectionId: string, index: number) => {
    setOpenItems((prev) => ({
      ...prev,
      [sectionId]: prev[sectionId] === index ? null : index,
    }));
  };

  return (
    <>
      <div className="bg-gradient-to-br from-slate-800 to-slate-900 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h1 className="text-3xl lg:text-4xl font-bold text-white mb-3">Frequently Asked Questions</h1>
          <p className="text-slate-300 text-lg max-w-2xl">
            Everything you need to know about our printing, embroidery and delivery services.
          </p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
        <div className="flex flex-col lg:flex-row gap-10">
          <aside className="lg:w-72 shrink-0">
            <nav className="lg:sticky lg:top-36 space-y-1.5">
              {sections.map((section) => (
                <button
                  key={section.id}
                  onClick={() => {
                    setActiveSection(section.id);
                    document.getElementById(`faq-${section.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  }}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-left text-sm font-medium transition-all duration-200 ${
                    activeSection === section.id
                      ? 'bg-teal-50 text-teal-700 border border-teal-200'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-800 border border-transparent'
                  }`}
                >
                  <div className={`p-1.5 rounded-md ${activeSection === section.id ? 'bg-teal-100 text-teal-600' : 'bg-slate-100 text-slate-400'}`}>
                    {section.icon}
                  </div>
                  <div>
                    <span className="block">{section.title}</span>
                    <span className={`block text-xs mt-0.5 ${activeSection === section.id ? 'text-teal-500' : 'text-slate-400'}`}>
                      {section.items.length} questions
                    </span>
                  </div>
                </button>
              ))}

              <div className="mt-6 p-4 bg-slate-50 rounded-lg border border-slate-200">
                <p className="text-sm font-medium text-slate-700 mb-1">Still have questions?</p>
                <p className="text-xs text-slate-500 mb-3">Our team is happy to help with anything not covered here.</p>
                <Link
                  to="/contact"
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-teal-600 hover:text-teal-700 transition-colors"
                >
                  Get in touch <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </nav>
          </aside>

          <div className="flex-1 min-w-0 space-y-14">
            {sections.map((section) => (
              <section key={section.id} id={`faq-${section.id}`} className="scroll-mt-36">
                <div className="mb-6">
                  <div className="flex items-center gap-3 mb-2">
                    <div className="bg-teal-50 p-2.5 rounded-lg text-teal-600">
                      {section.icon}
                    </div>
                    <div>
                      <h2 className="text-xl font-bold text-slate-800">{section.title}</h2>
                      <p className="text-sm text-slate-500">{section.description}</p>
                    </div>
                  </div>
                </div>
                <div className="space-y-3">
                  {section.items.map((item, idx) => (
                    <Accordion
                      key={idx}
                      item={item}
                      isOpen={openItems[section.id] === idx}
                      onToggle={() => toggleItem(section.id, idx)}
                    />
                  ))}
                </div>
              </section>
            ))}
          </div>
        </div>

        <div className="mt-16 bg-gradient-to-br from-teal-700 to-slate-800 rounded-2xl p-10 text-center">
          <h2 className="text-2xl font-bold text-white mb-3">Ready to get started?</h2>
          <p className="text-teal-100 mb-6">Request a free, no-obligation quote for your next project.</p>
          <Link
            to="/contact"
            className="inline-flex items-center gap-2 bg-white text-teal-700 px-7 py-3 rounded-lg font-semibold hover:bg-teal-50 transition-colors"
          >
            Get a Quote <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </>
  );
}
