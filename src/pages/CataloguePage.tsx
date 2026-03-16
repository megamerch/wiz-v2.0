import { useEffect, useState, useCallback, useRef } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ChevronRight, Loader2, ArrowUpDown } from 'lucide-react';
import { supabase } from '../lib/supabase';
import type { PFModel, PFItem, PFCategory } from '../types';
import ProductCard from '../components/catalogue/ProductCard';
import ProductFilters from '../components/catalogue/ProductFilters';

const PAGE_SIZE = 24;

type SortOption = 'name_asc' | 'name_desc' | 'newest';

export default function CataloguePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [models, setModels] = useState<PFModel[]>([]);
  const [itemsByModel, setItemsByModel] = useState<Record<string, PFItem[]>>({});
  const [categories, setCategories] = useState<PFCategory[]>([]);
  const [brands, setBrands] = useState<string[]>([]);
  const [modelCounts, setModelCounts] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [totalCount, setTotalCount] = useState(0);
  const [page, setPage] = useState(0);
  const [sort, setSort] = useState<SortOption>('name_asc');

  const searchGroup = searchParams.get('group') || '';
  const searchCat = searchParams.get('cat') || '';
  const searchBrand = searchParams.get('brand') || '';
  const searchQuery = searchParams.get('q') || '';

  const searchTimerRef = useRef<ReturnType<typeof setTimeout>>();
  const [localSearch, setLocalSearch] = useState(searchQuery);

  useEffect(() => {
    loadCategories();
    loadBrands();
  }, []);

  useEffect(() => {
    setPage(0);
    setModels([]);
    loadModels(0);
  }, [searchGroup, searchCat, searchBrand, searchQuery, sort]);

  async function loadCategories() {
    const { data } = await supabase.from('pf_categories').select('*');
    setCategories(data ?? []);

    const { data: countData } = await supabase
      .from('pf_models')
      .select('category_group_code, category_cat_code');

    if (countData) {
      const counts: Record<string, number> = {};
      for (const m of countData) {
        const key = `${m.category_group_code}__${m.category_cat_code}`;
        counts[key] = (counts[key] || 0) + 1;
      }
      setModelCounts(counts);
    }
  }

  async function loadBrands() {
    const { data } = await supabase
      .from('pf_models')
      .select('brand')
      .neq('brand', '')
      .order('brand');

    if (data) {
      const unique = [...new Set(data.map((d) => d.brand))].filter(Boolean);
      setBrands(unique);
    }
  }

  const loadModels = useCallback(async (pageNum: number) => {
    if (pageNum === 0) setLoading(true);
    else setLoadingMore(true);

    const from = pageNum * PAGE_SIZE;
    const to = from + PAGE_SIZE - 1;

    let query = supabase
      .from('pf_models')
      .select('*', { count: 'exact' });

    if (searchGroup) {
      query = query.eq('category_group_code', searchGroup);
    }
    if (searchCat) {
      query = query.eq('category_cat_code', searchCat);
    }
    if (searchBrand) {
      query = query.eq('brand', searchBrand);
    }
    if (searchQuery) {
      query = query.ilike('model_name', `%${searchQuery}%`);
    }

    if (sort === 'name_asc') query = query.order('model_name', { ascending: true });
    else if (sort === 'name_desc') query = query.order('model_name', { ascending: false });
    else query = query.order('created_at', { ascending: false });

    query = query.range(from, to);

    const { data, count } = await query;
    const newModels = data ?? [];

    if (pageNum === 0) {
      setModels(newModels);
      setTotalCount(count ?? 0);
    } else {
      setModels((prev) => [...prev, ...newModels]);
    }

    if (newModels.length > 0) {
      const codes = newModels.map((m) => m.model_code);
      const { data: items } = await supabase
        .from('pf_items')
        .select('*')
        .in('model_code', codes);

      if (items) {
        const grouped: Record<string, PFItem[]> = {};
        for (const item of items) {
          if (!grouped[item.model_code]) grouped[item.model_code] = [];
          grouped[item.model_code].push(item);
        }
        setItemsByModel((prev) => (pageNum === 0 ? grouped : { ...prev, ...grouped }));
      }
    }

    setLoading(false);
    setLoadingMore(false);
  }, [searchGroup, searchCat, searchBrand, searchQuery, sort]);

  function handleCategoryChange(groupCode: string, catCode: string) {
    const params = new URLSearchParams(searchParams);
    if (groupCode) params.set('group', groupCode);
    else params.delete('group');
    if (catCode) params.set('cat', catCode);
    else params.delete('cat');
    setSearchParams(params);
  }

  function handleBrandChange(brand: string) {
    const params = new URLSearchParams(searchParams);
    if (brand) params.set('brand', brand);
    else params.delete('brand');
    setSearchParams(params);
  }

  function handleSearchChange(query: string) {
    setLocalSearch(query);
    clearTimeout(searchTimerRef.current);
    searchTimerRef.current = setTimeout(() => {
      const params = new URLSearchParams(searchParams);
      if (query) params.set('q', query);
      else params.delete('q');
      setSearchParams(params);
    }, 500);
  }

  function handleLoadMore() {
    const nextPage = page + 1;
    setPage(nextPage);
    loadModels(nextPage);
  }

  const hasMore = models.length < totalCount;

  return (
    <>
      <div className="bg-gradient-to-br from-slate-800 to-slate-900 py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2 text-sm text-slate-400 mb-3">
            <Link to="/" className="hover:text-white transition-colors">Home</Link>
            <ChevronRight className="w-3.5 h-3.5" />
            <span className="text-teal-400">Product Catalogue</span>
          </div>
          <h1 className="text-3xl lg:text-4xl font-bold text-white">Product Catalogue</h1>
          <p className="mt-3 text-slate-300 max-w-2xl text-lg">
            Browse our full range of promotional products. Select your items and get in touch for a personalised quote.
          </p>
        </div>
      </div>

      <div className="bg-slate-50 min-h-screen">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex gap-8">
            <ProductFilters
              categories={categories}
              brands={brands}
              selectedGroup={searchGroup}
              selectedCat={searchCat}
              selectedBrand={searchBrand}
              searchQuery={localSearch}
              onCategoryChange={handleCategoryChange}
              onBrandChange={handleBrandChange}
              onSearchChange={handleSearchChange}
              modelCounts={modelCounts}
              totalResults={totalCount}
            />

            <div className="flex-1 min-w-0">
              <div className="hidden lg:flex items-center justify-between mb-6">
                <p className="text-sm text-slate-500">
                  {totalCount.toLocaleString()} product{totalCount !== 1 ? 's' : ''}
                </p>
                <div className="flex items-center gap-2">
                  <ArrowUpDown className="w-4 h-4 text-slate-400" />
                  <select
                    value={sort}
                    onChange={(e) => setSort(e.target.value as SortOption)}
                    className="text-sm border border-slate-200 rounded-lg px-3 py-1.5 bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-teal-500"
                  >
                    <option value="name_asc">Name A-Z</option>
                    <option value="name_desc">Name Z-A</option>
                    <option value="newest">Newest First</option>
                  </select>
                </div>
              </div>

              {loading ? (
                <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4">
                  {[...Array(12)].map((_, i) => (
                    <div key={i} className="bg-white rounded-xl border border-slate-200 overflow-hidden animate-pulse">
                      <div className="aspect-square bg-slate-100" />
                      <div className="p-4 space-y-2">
                        <div className="h-3 bg-slate-100 rounded w-1/3" />
                        <div className="h-4 bg-slate-100 rounded w-2/3" />
                        <div className="h-3 bg-slate-100 rounded w-1/2" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : models.length === 0 ? (
                <div className="text-center py-20">
                  <div className="bg-slate-100 w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4">
                    <svg className="w-8 h-8 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                    </svg>
                  </div>
                  <h3 className="text-lg font-semibold text-slate-800 mb-1">No products found</h3>
                  <p className="text-slate-500 text-sm">
                    Try adjusting your filters or search terms.
                  </p>
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4">
                    {models.map((model) => (
                      <ProductCard
                        key={model.model_code}
                        model={model}
                        items={itemsByModel[model.model_code] ?? []}
                      />
                    ))}
                  </div>

                  {hasMore && (
                    <div className="mt-8 text-center">
                      <button
                        onClick={handleLoadMore}
                        disabled={loadingMore}
                        className="inline-flex items-center gap-2 bg-white border border-slate-200 px-8 py-3 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50 hover:border-slate-300 transition-colors disabled:opacity-50"
                      >
                        {loadingMore ? (
                          <>
                            <Loader2 className="w-4 h-4 animate-spin" />
                            Loading...
                          </>
                        ) : (
                          <>Load More Products</>
                        )}
                      </button>
                      <p className="text-xs text-slate-400 mt-2">
                        Showing {models.length} of {totalCount.toLocaleString()}
                      </p>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
