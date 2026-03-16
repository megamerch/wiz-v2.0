import { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { getProductImageUrl } from '../../lib/pfconcept';

interface ImageGalleryProps {
  images: string[];
  alt: string;
}

export default function ImageGallery({ images, alt }: ImageGalleryProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const validImages = images.filter(Boolean);

  if (validImages.length === 0) {
    return (
      <div className="aspect-square bg-slate-50 rounded-xl flex items-center justify-center">
        <svg className="w-24 h-24 text-slate-200" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
        </svg>
      </div>
    );
  }

  const mainImageUrl = getProductImageUrl(validImages[activeIndex], '1000x1000');

  return (
    <div className="space-y-3">
      <div className="aspect-square bg-slate-50 rounded-xl relative overflow-hidden group">
        <img
          src={mainImageUrl}
          alt={alt}
          className="w-full h-full object-contain p-6"
          onError={(e) => {
            (e.target as HTMLImageElement).src = getProductImageUrl(validImages[activeIndex], '500x500');
          }}
        />
        {validImages.length > 1 && (
          <>
            <button
              onClick={() => setActiveIndex((prev) => (prev === 0 ? validImages.length - 1 : prev - 1))}
              className="absolute left-2 top-1/2 -translate-y-1/2 w-10 h-10 bg-white/90 backdrop-blur-sm rounded-full flex items-center justify-center shadow-md opacity-0 group-hover:opacity-100 transition-opacity hover:bg-white"
            >
              <ChevronLeft className="w-5 h-5 text-slate-700" />
            </button>
            <button
              onClick={() => setActiveIndex((prev) => (prev === validImages.length - 1 ? 0 : prev + 1))}
              className="absolute right-2 top-1/2 -translate-y-1/2 w-10 h-10 bg-white/90 backdrop-blur-sm rounded-full flex items-center justify-center shadow-md opacity-0 group-hover:opacity-100 transition-opacity hover:bg-white"
            >
              <ChevronRight className="w-5 h-5 text-slate-700" />
            </button>
          </>
        )}
      </div>

      {validImages.length > 1 && (
        <div className="flex gap-2 overflow-x-auto pb-1">
          {validImages.map((img, idx) => (
            <button
              key={idx}
              onClick={() => setActiveIndex(idx)}
              className={`w-16 h-16 shrink-0 rounded-lg overflow-hidden border-2 transition-colors ${
                idx === activeIndex ? 'border-teal-600' : 'border-slate-200 hover:border-slate-400'
              }`}
            >
              <img
                src={getProductImageUrl(img, '500x500')}
                alt={`${alt} view ${idx + 1}`}
                className="w-full h-full object-contain p-1"
                loading="lazy"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
