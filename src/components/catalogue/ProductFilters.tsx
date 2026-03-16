import { useState } from 'react';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import type { PFCategory } from '../../types';
import CategoryTree from './CategoryTree';

interface ProductFiltersProps {
  categories: PFCategory[];
  brands: string[];
  selectedGroup: string;
  selectedCat: string;
  selectedBrand: string;
  searchQuery: string;
  onCategoryChange: (groupCode: string, catCode: string) => void;
  onBrandChange: (brand: string) => void;
  onSearchChange: (query: string) => void;
  modelCounts?: Record<string, number>;
  totalResults: number;
}

export default function ProductFilters({
  categories,
  brands,
  selectedGroup,
  selectedCat,
  selectedBrand,
  searchQuery,
  onCategoryChange,
  onBrandChange,
  onSearchChange,
  modelCounts = {},
  totalResults,
}: ProductFiltersProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const hasActiveFilters = selectedGroup || selectedCat || selectedBrand || searchQuery;

  function clearAll() {
    onCategoryChange('', '');
    onBrandChange('');
    onSearchChange('');
  }

  const filterContent = (
    <div className="space-y-6">
      <div>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search products..."
            className="w-full pl-9 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent"
          />
          {searchQuery && (
            <button
              onClick={() => onSearchChange('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {hasActiveFilters && (
        <button
          onClick={clearAll}
          className="w-full text-sm text-teal-600 font-medium hover:text-teal-700 transition-colors"
        >
          Clear all filters
        </button>
      )}

      <div>
        <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Categories</h3>
        <CategoryTree
          categories={categories}
          selectedGroup={selectedGroup}
          selectedCat={selectedCat}
          onSelect={onCategoryChange}
          modelCounts={modelCounts}
        />
      </div>

      {brands.length > 0 && (
        <div>
          <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Brands</h3>
          <div className="space-y-1">
            <button
              onClick={() => onBrandChange('')}
              className={`w-full text-left px-3 py-1.5 rounded-lg text-sm transition-colors ${
                !selectedBrand ? 'bg-teal-50 text-teal-700 font-medium' : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              All Brands
            </button>
            {brands.map((brand) => (
              <button
                key={brand}
                onClick={() => onBrandChange(brand)}
                className={`w-full text-left px-3 py-1.5 rounded-lg text-sm transition-colors ${
                  selectedBrand === brand ? 'bg-teal-50 text-teal-700 font-medium' : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                {brand}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );

  return (
    <>
      <div className="lg:hidden mb-4 flex items-center gap-3">
        <button
          onClick={() => setMobileOpen(true)}
          className="flex items-center gap-2 bg-white border border-slate-200 px-4 py-2.5 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
        >
          <SlidersHorizontal className="w-4 h-4" />
          Filters
          {hasActiveFilters && (
            <span className="bg-teal-600 text-white text-xs px-1.5 py-0.5 rounded-full">!</span>
          )}
        </button>
        <span className="text-sm text-slate-500">{totalResults.toLocaleString()} products</span>
      </div>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/50" onClick={() => setMobileOpen(false)} />
          <div className="absolute right-0 top-0 bottom-0 w-80 bg-white shadow-xl overflow-y-auto">
            <div className="flex items-center justify-between p-4 border-b border-slate-200">
              <h2 className="font-semibold text-slate-800">Filters</h2>
              <button onClick={() => setMobileOpen(false)} className="p-1 hover:bg-slate-100 rounded-lg">
                <X className="w-5 h-5 text-slate-600" />
              </button>
            </div>
            <div className="p-4">{filterContent}</div>
          </div>
        </div>
      )}

      <aside className="hidden lg:block w-64 shrink-0">
        <div className="sticky top-24 bg-white rounded-xl border border-slate-200 p-4 max-h-[calc(100vh-8rem)] overflow-y-auto">
          <p className="text-sm text-slate-500 mb-4">{totalResults.toLocaleString()} products</p>
          {filterContent}
        </div>
      </aside>
    </>
  );
}
