'use client';

import { useEffect, useState } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { MagnifyingGlassIcon, XMarkIcon, ChevronLeftIcon, ChevronRightIcon, FunnelIcon, AdjustmentsHorizontalIcon as SlidersHorizontalIcon } from '@heroicons/react/24/outline';
import { clsx } from 'clsx';
import { api } from '@/lib/api';
import { ProductCard, ProductCardSkeleton } from '@/components/product/ProductCard';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Input } from '@/components/ui/Input';
import { ProductListSkeleton } from '@/components/ui/Skeleton';

const SORT_OPTIONS = [
  { value: 'relevance', label: 'Relevance' },
  { value: 'price_asc', label: 'Price: Low to High' },
  { value: 'price_desc', label: 'Price: High to Low' },
  { value: 'rating_desc', label: 'Customer Rating' },
  { value: 'newest', label: 'Newest' },
];

const PRICE_RANGES = [
  { label: 'Under ₹500', min: 0, max: 500 },
  { label: '₹500 - ₹1,000', min: 500, max: 1000 },
  { label: '₹1,000 - ₹5,000', min: 1000, max: 5000 },
  { label: '₹5,000 - ₹10,000', min: 5000, max: 10000 },
  { label: '₹10,000 - ₹25,000', min: 10000, max: 25000 },
  { label: '₹25,000 - ₹50,000', min: 25000, max: 50000 },
  { label: 'Above ₹50,000', min: 50000, max: null },
];

export default function SearchPage() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const query = searchParams.get('q') || '';

  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [totalProducts, setTotalProducts] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState({
    sortBy: 'relevance',
    category: '',
    brand: '',
    minPrice: '',
    maxPrice: '',
    rating: '',
    discount: '',
    inStock: false,
  });
  const [categories, setCategories] = useState<any[]>([]);
  const [brands, setBrands] = useState<any[]>([]);
  const [suggestions, setSuggestions] = useState<any[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);

  useEffect(() => {
    fetchFilters();
    if (query.trim()) {
      fetchProducts();
    }
  }, [query, currentPage, filters]);

  const fetchFilters = async () => {
    try {
      const [catRes, brandRes] = await Promise.all([
        api.get('/categories'),
        api.get('/brands'),
      ]);
      setCategories(catRes.data.data.categories);
      setBrands(brandRes.data.data.brands);
    } catch (error) {
      console.error('Failed to fetch filters:', error);
    }
  };

  const fetchProducts = async () => {
    if (!query.trim()) return;

    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: currentPage.toString(),
        limit: '20',
        sortBy: filters.sortBy,
        search: query,
      });

      if (filters.category) params.append('category', filters.category);
      if (filters.brand) params.append('brand', filters.brand);
      if (filters.minPrice) params.append('minPrice', filters.minPrice);
      if (filters.maxPrice) params.append('maxPrice', filters.maxPrice);
      if (filters.rating) params.append('rating', filters.rating);
      if (filters.discount) params.append('discount', filters.discount);
      if (filters.inStock) params.append('inStock', 'true');

      const response = await api.get(`/products?${params.toString()}`);
      setProducts(response.data.data.products);
      setTotalProducts(response.data.meta.total);
      setTotalPages(response.data.meta.totalPages);
    } catch (error) {
      console.error('Failed to fetch products:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchSuggestions = async (value: string) => {
    if (value.length < 2) {
      setSuggestions([]);
      setShowSuggestions(false);
      return;
    }

    try {
      const response = await api.get(`/products/search/suggestions?q=${encodeURIComponent(value)}`);
      if (response.data.success) {
        setSuggestions(response.data.data.suggestions);
        setShowSuggestions(true);
      }
    } catch (error) {
      console.error('Failed to fetch suggestions:', error);
    }
  };

  const updateFilter = (key: string, value: any) => {
    setFilters(prev => ({ ...prev, [key]: value }));
    setCurrentPage(1);
  };

  const clearFilters = () => {
    setFilters({
      sortBy: 'relevance',
      category: '',
      brand: '',
      minPrice: '',
      maxPrice: '',
      rating: '',
      discount: '',
      inStock: false,
    });
    setCurrentPage(1);
  };

  const hasActiveFilters = Object.values(filters).some(v => v !== '' && v !== false && v !== 'relevance');

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget as HTMLFormElement);
    const newQuery = formData.get('q') as string;
    if (newQuery.trim()) {
      router.push(`/search?q=${encodeURIComponent(newQuery.trim())}`);
    }
  };

  const handleSuggestionClick = (suggestion: any) => {
    router.push(`/search?q=${encodeURIComponent(suggestion.value)}`);
    setShowSuggestions(false);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-4 py-8">
        <form onSubmit={handleSearchSubmit} className="relative max-w-3xl mx-auto mb-8">
          <MagnifyingGlassIcon className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
          <input
            type="search"
            name="q"
            defaultValue={query}
            onChange={(e) => fetchSuggestions(e.target.value)}
            onFocus={() => query.length >= 2 && setShowSuggestions(true)}
            placeholder="Search for products, brands and more"
            className="w-full pl-12 pr-4 py-3 rounded-lg bg-white border border-gray-200 text-gray-900 placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            autoComplete="off"
          />
          {showSuggestions && suggestions.length > 0 && (
            <div className="absolute top-full left-0 right-0 mt-2 bg-white rounded-lg shadow-lg border border-gray-200 py-2 max-h-60 overflow-y-auto z-50">
              {suggestions.map((suggestion, index) => (
                <button
                  key={index}
                  onClick={() => handleSuggestionClick(suggestion)}
                  className="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-2"
                >
                  {suggestion.type === 'product' && <span className="text-primary-600">📦</span>}
                  {suggestion.type === 'brand' && <span className="text-primary-600">🏷️</span>}
                  {suggestion.type === 'category' && <span className="text-primary-600">📂</span>}
                  <span>{suggestion.value}</span>
                  <span className="ml-auto text-xs text-gray-500 capitalize">{suggestion.type}</span>
                </button>
              ))}
            </div>
          )}
        </form>

        {query && (
          <div className="mb-6">
            <p className="text-gray-600">
              Showing <span className="font-semibold">{totalProducts.toLocaleString()}</span> results for{" "}
              <span className="font-semibold text-primary-600">"{query}"</span>
            </p>
          </div>
        )}

        <div className="flex flex-col lg:flex-row gap-8">
          <aside className="lg:w-64 flex-shrink-0">
            <div className="sticky top-24 space-y-6">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-semibold text-gray-900">Filters</h3>
                  {hasActiveFilters && (
                    <Button variant="ghost" size="sm" onClick={clearFilters} className="text-sm text-primary-600">
                      <XMarkIcon className="h-4 w-4" />
                      Clear All
                    </Button>
                  )}
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="label">Sort By</label>
                    <select
                      value={filters.sortBy}
                      onChange={(e) => updateFilter('sortBy', e.target.value)}
                      className="input appearance-none bg-white"
                    >
                      {SORT_OPTIONS.map(opt => (
                        <option key={opt.value} value={opt.value}>{opt.label}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="label">Category</label>
                    <select
                      value={filters.category}
                      onChange={(e) => updateFilter('category', e.target.value)}
                      className="input"
                    >
                      <option value="">All Categories</option>
                      {categories.map((cat: any) => (
                        <option key={cat.id} value={cat.id}>{cat.name}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="label">Brand</label>
                    <select
                      value={filters.brand}
                      onChange={(e) => updateFilter('brand', e.target.value)}
                      className="input"
                    >
                      <option value="">All Brands</option>
                      {brands.map((brand: any) => (
                        <option key={brand.id} value={brand.id}>{brand.name}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="label">Price Range</label>
                    <div className="grid grid-cols-2 gap-2">
                      {PRICE_RANGES.map((range) => (
                        <button
                          key={range.label}
                          onClick={() => {
                            updateFilter('minPrice', range.min.toString());
                            updateFilter('maxPrice', range.max?.toString() || '');
                          }}
                          className={clsx(
                            'px-3 py-2 text-xs rounded-lg border transition-colors',
                            (filters.minPrice === range.min.toString() && filters.maxPrice === (range.max?.toString() || ''))
                              ? 'bg-primary-600 border-primary-600 text-white'
                              : 'bg-white border-gray-300 text-gray-700 hover:border-primary-300'
                          )}
                        >
                          {range.label}
                        </button>
                      ))}
                    </div>
                    <div className="flex gap-2 mt-2">
                      <Input
                        type="number"
                        placeholder="Min"
                        value={filters.minPrice}
                        onChange={(e) => updateFilter('minPrice', e.target.value)}
                        className="w-1/2"
                      />
                      <Input
                        type="number"
                        placeholder="Max"
                        value={filters.maxPrice}
                        onChange={(e) => updateFilter('maxPrice', e.target.value)}
                        className="w-1/2"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="label">Rating & Above</label>
                    <div className="flex gap-2">
                      {[4, 3, 2, 1].map(rating => (
                        <button
                          key={rating}
                          onClick={() => updateFilter('rating', filters.rating === rating.toString() ? '' : rating.toString())}
                          className={clsx(
                            'flex-1 py-2 text-center rounded-lg border text-sm font-medium transition-colors',
                            filters.rating === rating.toString()
                              ? 'bg-primary-600 border-primary-600 text-white'
                              : 'bg-white border-gray-300 text-gray-700 hover:border-primary-300'
                          )}
                        >
                          {'★'.repeat(rating)}☆
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="label">Discount</label>
                    <div className="flex gap-2">
                      {[10, 20, 30, 40, 50].map(discount => (
                        <button
                          key={discount}
                          onClick={() => updateFilter('discount', filters.discount === discount.toString() ? '' : discount.toString())}
                          className={clsx(
                            'flex-1 py-2 text-center rounded-lg border text-sm font-medium transition-colors',
                            filters.discount === discount.toString()
                              ? 'bg-primary-600 border-primary-600 text-white'
                              : 'bg-white border-gray-300 text-gray-700 hover:border-primary-300'
                          )}
                        >
                          {discount}%+
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={filters.inStock}
                        onChange={(e) => updateFilter('inStock', e.target.checked)}
                        className="w-4 h-4 rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                      />
                      <span className="text-sm text-gray-700">In Stock Only</span>
                    </label>
                  </div>
                </div>
              </div>
            </div>
          </aside>

          <main className="flex-1">
            {query ? (
              <>
                <div className="mb-6 flex items-center justify-between">
                  <div>
                    <h1 className="text-2xl font-bold text-gray-900">Search Results</h1>
                    <p className="text-gray-500 mt-1">{totalProducts.toLocaleString()} products found</p>
                  </div>
                  <Button variant="outline" onClick={() => setShowFilters(!showFilters)} className="lg:hidden">
                    <FunnelIcon className="h-4 w-4" />
                    Filters {hasActiveFilters && <Badge variant="primary" className="ml-1">{Object.values(filters).filter(v => v !== '' && v !== false && v !== 'relevance').length}</Badge>}
                  </Button>
                </div>

                {showFilters && (
                  <div className="lg:hidden mb-6 p-4 bg-white rounded-lg border border-gray-200 animate-slide-down">
                    <div className="space-y-4">
                      <div>
                        <label className="label">Sort By</label>
                        <select value={filters.sortBy} onChange={(e) => updateFilter('sortBy', e.target.value)} className="input">
                          {SORT_OPTIONS.map(opt => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
                        </select>
                      </div>
                      <Button variant="outline" onClick={clearFilters} className="w-full" disabled={!hasActiveFilters}>
                        Clear All Filters
                      </Button>
                    </div>
                  </div>
                )}

                <div className={clsx('grid gap-6', loading ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4' : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4')}>
                  {loading ? (
                    <ProductListSkeleton count={8} />
                  ) : products.length > 0 ? (
                    products.map(product => (
                      <ProductCard
                        key={product.id}
                        id={product.id}
                        name={product.name}
                        slug={product.slug}
                        brand={product.brand}
                        price={product.variant.price}
                        compareAtPrice={product.variant.compareAtPrice}
                        discountPercent={product.discountPercent}
                        rating={product.rating}
                        reviewCount={product.reviewCount}
                        image={product.variant.images[0] || 'https://images.unsplash.com/photo-1560472354-b33ff0c44a43?w=400'}
                        isFeatured={product.isFeatured}
                        isDealOfDay={product.isDealOfDay}
                        variantId={product.variant.id}
                        stock={product.variant.stock}
                        shortDescription={product.shortDescription}
                      />
                    ))
                  ) : (
                    <div className="col-span-full text-center py-16">
                      <div className="text-6xl mb-4">🔍</div>
                      <h3 className="text-xl font-medium text-gray-900 mb-2">No products found</h3>
                      <p className="text-gray-500 mb-6">Try adjusting your filters or search for something else.</p>
                      <Button onClick={clearFilters}>Clear Filters</Button>
                    </div>
                  )}
                </div>

                {!loading && totalPages > 1 && (
                  <nav className="mt-8 flex items-center justify-center gap-2" aria-label="Pagination">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                      disabled={currentPage === 1}
                      aria-label="Previous page"
                    >
                      <ChevronLeftIcon className="h-4 w-4" />
                    </Button>
                    {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
                      let pageNum: number;
                      if (totalPages <= 5) {
                        pageNum = i + 1;
                      } else if (currentPage <= 3) {
                        pageNum = i + 1;
                      } else if (currentPage >= totalPages - 2) {
                        pageNum = totalPages - 4 + i;
                      } else {
                        pageNum = currentPage - 2 + i;
                      }
                      return (
                        <Button
                          key={pageNum}
                          variant={currentPage === pageNum ? 'primary' : 'outline'}
                          size="sm"
                          onClick={() => setCurrentPage(pageNum)}
                          aria-label={`Page ${pageNum}`}
                          aria-current={currentPage === pageNum ? 'page' : undefined}
                        >
                          {pageNum}
                        </Button>
                      );
                    })}
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                      disabled={currentPage === totalPages}
                      aria-label="Next page"
                    >
                      <ChevronRightIcon className="h-4 w-4" />
                    </Button>
                  </nav>
                )}
              </>
            ) : (
              <div className="text-center py-16">
                <MagnifyingGlassIcon className="h-16 w-16 mx-auto text-gray-300 mb-4" />
                <h2 className="text-2xl font-bold text-gray-900 mb-2">Search for Products</h2>
                <p className="text-gray-500 mb-6">Enter a keyword above to find what you're looking for.</p>
                <div className="flex flex-wrap justify-center gap-2">
                  {['Mobiles', 'Laptops', 'Headphones', 'Shoes', 'Watches', 'Books'].map(term => (
                    <Button key={term} variant="outline" onClick={() => router.push(`/search?q=${term}`)} className="text-sm">
                      {term}
                    </Button>
                  ))}
                </div>
              </div>
            )}
          </main>
        </div>
      </div>
    </div>
  );
}