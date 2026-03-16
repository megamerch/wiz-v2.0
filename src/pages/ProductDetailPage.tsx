import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ChevronRight, Loader2, MessageSquare, Globe, Package, Palette } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { getProductImageUrl, resolveColorHex } from '../lib/pfconcept';
import type { PFModel, PFItem } from '../types';
import ImageGallery from '../components/catalogue/ImageGallery';
import ColorSwatch from '../components/catalogue/ColorSwatch';

export default function ProductDetailPage() {
  const { modelCode } = useParams<{ modelCode: string }>();
  const [model, setModel] = useState<PFModel | null>(null);
  const [items, setItems] = useState<PFItem[]>([]);
  const [selectedItem, setSelectedItem] = useState<PFItem | null>(null);
  const [related, setRelated] = useState<PFModel[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!modelCode) return;
    loadProduct(modelCode);
  }, [modelCode]);

  async function loadProduct(code: string) {
    setLoading(true);
    const [modelRes, itemsRes] = await Promise.all([
      supabase.from('pf_models').select('*').eq('model_code', code).maybeSingle(),
      supabase.from('pf_items').select('*').eq('model_code', code),
    ]);

    const m = modelRes.data;
    const its = itemsRes.data ?? [];

    setModel(m);
    setItems(its);
    setSelectedItem(its[0] ?? null);

    if (m?.category_cat_code) {
      const { data: relatedModels } = await supabase
        .from('pf_models')
        .select('*')
        .eq('category_cat_code', m.category_cat_code)
        .neq('model_code', code)
        .limit(4);
      setRelated(relatedModels ?? []);
    }

    setLoading(false);
    window.scrollTo(0, 0);
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <Loader2 className="w-8 h-8 text-teal-600 animate-spin" />
      </div>
    );
  }

  if (!model) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-xl font-bold text-slate-800 mb-2">Product Not Found</h2>
          <p className="text-slate-500 mb-6">The product you are looking for does not exist.</p>
          <Link
            to="/catalogue"
            className="inline-flex items-center gap-2 bg-teal-600 text-white px-6 py-2.5 rounded-lg font-medium hover:bg-teal-700 transition-colors"
          >
            Back to Catalogue
          </Link>
        </div>
      </div>
    );
  }

  const currentImages = selectedItem?.images ?? [model.main_image].filter(Boolean);

  return (
    <>
      <div className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center gap-2 text-sm text-slate-400">
            <Link to="/" className="hover:text-slate-600 transition-colors">Home</Link>
            <ChevronRight className="w-3.5 h-3.5" />
            <Link to="/catalogue" className="hover:text-slate-600 transition-colors">Catalogue</Link>
            {model.category_cat_desc && (
              <>
                <ChevronRight className="w-3.5 h-3.5" />
                <Link
                  to={`/catalogue?group=${model.category_group_code}&cat=${model.category_cat_code}`}
                  className="hover:text-slate-600 transition-colors"
                >
                  {model.category_cat_desc}
                </Link>
              </>
            )}
            <ChevronRight className="w-3.5 h-3.5" />
            <span className="text-slate-700 font-medium truncate">{model.model_name}</span>
          </div>
        </div>
      </div>

      <div className="bg-slate-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
            <ImageGallery images={currentImages} alt={model.model_name} />

            <div>
              {model.brand && (
                <span className="inline-block bg-slate-100 text-slate-600 text-xs font-semibold px-3 py-1 rounded-full mb-3">
                  {model.brand}
                </span>
              )}
              <h1 className="text-2xl lg:text-3xl font-bold text-slate-800 leading-tight">
                {model.model_name}
              </h1>
              <p className="text-sm text-slate-400 mt-1">{model.model_code}</p>

              {model.ext_description && (
                <div className="mt-6 text-slate-600 leading-relaxed text-sm whitespace-pre-line">
                  {model.ext_description}
                </div>
              )}

              {items.length > 1 && (
                <div className="mt-8">
                  <h3 className="text-sm font-semibold text-slate-700 mb-3 flex items-center gap-2">
                    <Palette className="w-4 h-4" />
                    Available Colours ({items.length})
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {items.map((item) => (
                      <div key={item.item_code} className="flex flex-col items-center gap-1">
                        <ColorSwatch
                          hex={resolveColorHex(item.color_desc, item.color_hex)}
                          label={item.color_desc}
                          size="lg"
                          selected={selectedItem?.item_code === item.item_code}
                          onClick={() => setSelectedItem(item)}
                        />
                        <span className="text-[10px] text-slate-400 max-w-[48px] text-center truncate">
                          {item.color_desc}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {selectedItem && (
                <div className="mt-8 bg-white rounded-xl border border-slate-200 p-5 space-y-3">
                  <h3 className="text-sm font-semibold text-slate-700 mb-2">Product Details</h3>
                  {selectedItem.color_desc && (
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-slate-500 flex items-center gap-2">
                        <Palette className="w-3.5 h-3.5" /> Colour
                      </span>
                      <span className="text-slate-700 font-medium">{selectedItem.color_desc}</span>
                    </div>
                  )}
                  {selectedItem.material && (
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-slate-500 flex items-center gap-2">
                        <Package className="w-3.5 h-3.5" /> Material
                      </span>
                      <span className="text-slate-700 font-medium">{selectedItem.material}</span>
                    </div>
                  )}
                  {selectedItem.country_of_origin && (
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-slate-500 flex items-center gap-2">
                        <Globe className="w-3.5 h-3.5" /> Origin
                      </span>
                      <span className="text-slate-700 font-medium">{selectedItem.country_of_origin}</span>
                    </div>
                  )}
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-slate-500">Item Code</span>
                    <span className="text-slate-700 font-mono text-xs">{selectedItem.item_code}</span>
                  </div>
                </div>
              )}

              {model.category_cat_desc && (
                <div className="mt-4">
                  <span className="text-xs text-slate-400">Category: </span>
                  <Link
                    to={`/catalogue?group=${model.category_group_code}&cat=${model.category_cat_code}`}
                    className="text-xs text-teal-600 font-medium hover:underline"
                  >
                    {model.category_group_desc} / {model.category_cat_desc}
                  </Link>
                </div>
              )}

              <div className="mt-8">
                <Link
                  to={`/contact?product=${encodeURIComponent(model.model_name)}&code=${encodeURIComponent(model.model_code)}`}
                  className="inline-flex items-center gap-2 bg-teal-600 text-white px-8 py-3.5 rounded-lg font-semibold hover:bg-teal-700 transition-colors shadow-lg shadow-teal-600/20"
                >
                  <MessageSquare className="w-5 h-5" />
                  Request a Quote
                </Link>
                <p className="text-xs text-slate-400 mt-2">
                  Get a personalised price for this product with your branding.
                </p>
              </div>
            </div>
          </div>

          {related.length > 0 && (
            <div className="mt-16 pt-10 border-t border-slate-200">
              <h2 className="text-xl font-bold text-slate-800 mb-6">Related Products</h2>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {related.map((rel) => (
                  <Link
                    key={rel.model_code}
                    to={`/catalogue/${rel.model_code}`}
                    className="group bg-white rounded-xl border border-slate-200 overflow-hidden hover:shadow-lg hover:-translate-y-1 transition-all duration-300"
                  >
                    <div className="aspect-square bg-slate-50">
                      {rel.main_image ? (
                        <img
                          src={getProductImageUrl(rel.main_image, '500x500')}
                          alt={rel.model_name}
                          loading="lazy"
                          className="w-full h-full object-contain p-4 group-hover:scale-105 transition-transform duration-500"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-slate-200">
                          <Package className="w-12 h-12" />
                        </div>
                      )}
                    </div>
                    <div className="p-3">
                      <p className="text-xs text-slate-400">{rel.model_code}</p>
                      <h3 className="text-sm font-medium text-slate-800 line-clamp-2 mt-0.5 group-hover:text-teal-600 transition-colors">
                        {rel.model_name}
                      </h3>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
