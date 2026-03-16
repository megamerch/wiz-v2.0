import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import type { Slider } from '../../types';

export default function HeroSlider() {
  const [slides, setSlides] = useState<Slider[]>([]);
  const [current, setCurrent] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase
      .from('sliders')
      .select('*')
      .eq('is_active', true)
      .order('sort_order')
      .then(({ data }) => {
        setSlides(data ?? []);
        setLoading(false);
      });
  }, []);

  const next = useCallback(() => {
    setCurrent((c) => (c + 1) % slides.length);
  }, [slides.length]);

  const prev = useCallback(() => {
    setCurrent((c) => (c - 1 + slides.length) % slides.length);
  }, [slides.length]);

  useEffect(() => {
    if (slides.length < 2) return;
    const timer = setInterval(next, 6000);
    return () => clearInterval(timer);
  }, [slides.length, next]);

  if (loading) {
    return (
      <div className="relative w-full h-[500px] lg:h-[600px] bg-slate-200 animate-pulse" />
    );
  }

  if (slides.length === 0) {
    return (
      <div className="relative w-full h-[500px] lg:h-[600px] bg-gradient-to-br from-slate-700 to-slate-900 flex items-center justify-center">
        <div className="text-center text-white px-4">
          <h1 className="text-4xl lg:text-6xl font-bold mb-4">Wizard Printers</h1>
          <p className="text-xl text-slate-300">Professional T-Shirt Printing, Embroidery & Promotional Products</p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative w-full h-[500px] lg:h-[600px] overflow-hidden group">
      {slides.map((slide, i) => (
        <div
          key={slide.id}
          className={`absolute inset-0 transition-opacity duration-700 ease-in-out ${
            i === current ? 'opacity-100 z-10' : 'opacity-0 z-0'
          }`}
        >
          <div className="absolute inset-0 bg-gradient-to-r from-black/70 via-black/40 to-transparent z-10" />
          <img
            src={slide.image_url}
            alt={slide.title}
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 z-20 flex items-center">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
              <div className="max-w-xl">
                <h1
                  className={`text-3xl sm:text-4xl lg:text-5xl font-bold text-white mb-4 leading-tight transition-all duration-700 ${
                    i === current ? 'translate-y-0 opacity-100' : 'translate-y-8 opacity-0'
                  }`}
                >
                  {slide.title}
                </h1>
                <p
                  className={`text-base sm:text-lg text-slate-200 mb-8 leading-relaxed transition-all duration-700 delay-150 ${
                    i === current ? 'translate-y-0 opacity-100' : 'translate-y-8 opacity-0'
                  }`}
                >
                  {slide.subtitle}
                </p>
                {slide.button_text && (
                  <Link
                    to={slide.button_link || '/contact'}
                    className={`inline-block bg-teal-600 text-white px-7 py-3.5 rounded-lg font-semibold hover:bg-teal-700 transition-all duration-700 delay-300 ${
                      i === current ? 'translate-y-0 opacity-100' : 'translate-y-8 opacity-0'
                    }`}
                  >
                    {slide.button_text}
                  </Link>
                )}
              </div>
            </div>
          </div>
        </div>
      ))}

      {slides.length > 1 && (
        <>
          <button
            onClick={prev}
            className="absolute left-4 top-1/2 -translate-y-1/2 z-30 bg-white/20 backdrop-blur-sm text-white p-2.5 rounded-full opacity-0 group-hover:opacity-100 transition-opacity hover:bg-white/30"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button
            onClick={next}
            className="absolute right-4 top-1/2 -translate-y-1/2 z-30 bg-white/20 backdrop-blur-sm text-white p-2.5 rounded-full opacity-0 group-hover:opacity-100 transition-opacity hover:bg-white/30"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
          <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-30 flex gap-2.5">
            {slides.map((_, i) => (
              <button
                key={i}
                onClick={() => setCurrent(i)}
                className={`w-2.5 h-2.5 rounded-full transition-all ${
                  i === current ? 'bg-white w-8' : 'bg-white/50 hover:bg-white/80'
                }`}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
