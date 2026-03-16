import { Link } from 'react-router-dom';
import { getProductImageUrl, resolveColorHex } from '../../lib/pfconcept';
import type { PFModel, PFItem } from '../../types';
import ColorSwatch from './ColorSwatch';

interface ProductCardProps {
  model: PFModel;
  items?: PFItem[];
}

export default function ProductCard({ model, items = [] }: ProductCardProps) {
  const imageUrl = getProductImageUrl(model.main_image, '500x500');
  const uniqueColors = items.slice(0, 6);
  const hasMoreColors = items.length > 6;

  return (
    <Link
      to={`/catalogue/${model.model_code}`}
      className="group bg-white rounded-xl border border-slate-200 overflow-hidden hover:shadow-xl hover:-translate-y-1 transition-all duration-300"
    >
      <div className="aspect-square bg-slate-50 relative overflow-hidden">
        {imageUrl ? (
          <img
            src={imageUrl}
            alt={model.model_name}
            loading="lazy"
            className="w-full h-full object-contain p-4 group-hover:scale-105 transition-transform duration-500"
            onError={(e) => {
              (e.target as HTMLImageElement).style.display = 'none';
            }}
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-slate-300">
            <svg className="w-16 h-16" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
          </div>
        )}
        {model.brand && (
          <span className="absolute top-3 left-3 bg-white/90 backdrop-blur-sm text-xs font-semibold text-slate-700 px-2.5 py-1 rounded-full shadow-sm">
            {model.brand}
          </span>
        )}
      </div>
      <div className="p-4">
        <p className="text-xs text-slate-400 mb-1">{model.model_code}</p>
        <h3 className="font-semibold text-slate-800 text-sm leading-snug line-clamp-2 group-hover:text-teal-600 transition-colors">
          {model.model_name}
        </h3>
        {model.category_cat_desc && (
          <p className="text-xs text-slate-500 mt-1.5">{model.category_cat_desc}</p>
        )}
        {uniqueColors.length > 0 && (
          <div className="flex items-center gap-1 mt-3">
            {uniqueColors.map((item) => (
              <ColorSwatch
                key={item.item_code}
                hex={resolveColorHex(item.color_desc, item.color_hex)}
                label={item.color_desc}
                size="sm"
              />
            ))}
            {hasMoreColors && (
              <span className="text-xs text-slate-400 ml-1">+{items.length - 6}</span>
            )}
          </div>
        )}
      </div>
    </Link>
  );
}
