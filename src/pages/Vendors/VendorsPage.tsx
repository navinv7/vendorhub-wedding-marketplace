import { useEffect, useMemo, useState } from 'react';
import { LayoutGrid, List, Search, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatINR, INDIAN_CITIES } from '../../lib/helpers';
import { VendorCard } from '../../components/cards/VendorCard';

type SortOption = 'recommended' | 'popularity' | 'rating' | 'price-asc' | 'price-desc' | 'newest';

interface VendorsPageProps {
  initialCategory?: string;
  initialCity?: string;
  initialQuery?: string;
}

export function VendorsPage({
  initialCategory,
  initialCity,
  initialQuery,
}: VendorsPageProps) {
  const { db } = useApp();
  const [query, setQuery] = useState(initialQuery ?? '');
  const [categorySlug, setCategorySlug] = useState(initialCategory ?? '');
  const [subcategory, setSubcategory] = useState('');
  const [city, setCity] = useState(initialCity ?? '');
  const [minRating, setMinRating] = useState(0);
  const [minPrice, setMinPrice] = useState(0);
  const [maxPrice, setMaxPrice] = useState<number>(600000);
  const [availability, setAvailability] = useState('');
  const [featuredOnly, setFeaturedOnly] = useState(false);
  const [sortBy, setSortBy] = useState<SortOption>('recommended');
  const [layout, setLayout] = useState<'grid' | 'list'>('grid');
  const [visibleCount, setVisibleCount] = useState(6);

  useEffect(() => {
    setCategorySlug(initialCategory ?? '');
    setSubcategory('');
    setCity(initialCity ?? '');
    setQuery(initialQuery ?? '');
  }, [initialCategory, initialCity, initialQuery]);

  const activeCategory = useMemo(
    () => db.categories.find((c) => c.slug === categorySlug),
    [db.categories, categorySlug]
  );

  const availableSubcategories = useMemo(() => {
    if (activeCategory) return activeCategory.subcategories;
    return Array.from(new Set(db.categories.flatMap((c) => c.subcategories)));
  }, [activeCategory, db.categories]);

  const filteredVendors = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = db.vendors.filter((v) => {
      if (v.approvalStatus !== 'approved' || !v.isActive) return false;
      if (activeCategory && v.categoryId !== activeCategory.id) return false;
      if (subcategory && !v.subcategories.includes(subcategory)) return false;
      if (city && v.city !== city) return false;
      if (minRating > 0 && v.rating < minRating) return false;
      if (v.startingPrice < minPrice || v.startingPrice > maxPrice) return false;
      if (availability && v.availabilityStatus !== availability) return false;
      if (featuredOnly && !v.featured) return false;
      if (q) {
        const vendorServices = db.services
          .filter((s) => s.vendorId === v.id)
          .map((s) => s.name);
        const haystack = [
          v.businessName,
          v.categoryName,
          v.city,
          v.area,
          v.shortDescription,
          ...v.subcategories,
          ...vendorServices,
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      switch (sortBy) {
        case 'popularity':
          return b.profileViews - a.profileViews || b.reviewCount - a.reviewCount;
        case 'rating':
          return b.rating - a.rating || b.reviewCount - a.reviewCount;
        case 'price-asc':
          return a.startingPrice - b.startingPrice;
        case 'price-desc':
          return b.startingPrice - a.startingPrice;
        case 'newest':
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        default:
          return Number(b.featured) - Number(a.featured) || b.rating - a.rating;
      }
    });
  }, [
    db.vendors,
    db.services,
    activeCategory,
    subcategory,
    query,
    city,
    minRating,
    minPrice,
    maxPrice,
    availability,
    featuredOnly,
    sortBy,
  ]);

  const hasFilters = Boolean(
    query ||
      categorySlug ||
      subcategory ||
      city ||
      minRating > 0 ||
      minPrice > 0 ||
      maxPrice < 600000 ||
      availability ||
      featuredOnly
  );

  const clearFilters = () => {
    setQuery('');
    setCategorySlug('');
    setSubcategory('');
    setCity('');
    setMinRating(0);
    setMinPrice(0);
    setMaxPrice(600000);
    setAvailability('');
    setFeaturedOnly(false);
    setSortBy('recommended');
    setVisibleCount(6);
  };

  const displayed = filteredVendors.slice(0, visibleCount);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="mb-8">
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#1F2937] dark:text-white tracking-tight">
          Wedding Vendors
        </h1>
        <p className="text-sm sm:text-base text-[#6B7280] dark:text-gray-400 mt-2">
          Search by name, service, category, or city. Filter prices and compare up to 4 vendors.
        </p>
      </div>

      {/* Filters Toolbar */}
      <div className="bg-white dark:bg-[#161923] border border-gray-200 dark:border-white/10 rounded-xl p-4 sm:p-5 mb-8 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
          <div className="lg:col-span-2 flex items-center gap-2 px-3 py-2.5 rounded-lg border border-gray-200 dark:border-white/15 bg-[#F9FAFB] dark:bg-[#0E1017]">
            <Search className="w-4 h-4 text-[#6B7280] shrink-0" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search name, service, category, or city"
              aria-label="Search vendors"
              className="w-full bg-transparent text-sm text-[#1F2937] dark:text-white placeholder:text-[#6B7280] focus:outline-none"
            />
          </div>

          <select
            value={categorySlug}
            onChange={(e) => {
              setCategorySlug(e.target.value);
              setSubcategory('');
            }}
            aria-label="Filter by category"
            className="px-3 py-2.5 rounded-lg border border-gray-200 dark:border-white/15 bg-[#F9FAFB] dark:bg-[#0E1017] text-sm text-[#1F2937] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#8B5CF6] cursor-pointer"
          >
            <option value="">All Categories</option>
            {db.categories.map((cat) => (
              <option key={cat.id} value={cat.slug}>
                {cat.shortName}
              </option>
            ))}
          </select>

          <select
            value={subcategory}
            onChange={(e) => setSubcategory(e.target.value)}
            aria-label="Filter by subcategory"
            className="px-3 py-2.5 rounded-lg border border-gray-200 dark:border-white/15 bg-[#F9FAFB] dark:bg-[#0E1017] text-sm text-[#1F2937] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#8B5CF6] cursor-pointer"
          >
            <option value="">All Subcategories</option>
            {availableSubcategories.map((sub) => (
              <option key={sub} value={sub}>
                {sub}
              </option>
            ))}
          </select>

          <select
            value={city}
            onChange={(e) => setCity(e.target.value)}
            aria-label="Filter by city"
            className="px-3 py-2.5 rounded-lg border border-gray-200 dark:border-white/15 bg-[#F9FAFB] dark:bg-[#0E1017] text-sm text-[#1F2937] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#8B5CF6] cursor-pointer"
          >
            <option value="">All Cities</option>
            {INDIAN_CITIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <select
            value={availability}
            onChange={(e) => setAvailability(e.target.value)}
            aria-label="Availability status"
            className="px-3 py-2.5 rounded-lg border border-gray-200 dark:border-white/15 bg-[#F9FAFB] dark:bg-[#0E1017] text-sm text-[#1F2937] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#8B5CF6] cursor-pointer"
          >
            <option value="">Any Availability</option>
            <option value="available">Available</option>
            <option value="limited">Limited Dates</option>
            <option value="booked">Fully Booked</option>
          </select>
        </div>

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pt-3 border-t border-gray-100 dark:border-white/10">
          <div className="flex flex-wrap items-center gap-4 text-xs text-[#6B7280] dark:text-gray-400">
            <label className="inline-flex items-center gap-1.5">
              <span>Min ₹</span>
              <input
                type="number"
                min={0}
                step={5000}
                value={minPrice}
                onChange={(e) => setMinPrice(Math.max(0, Number(e.target.value) || 0))}
                className="w-24 px-2 py-1 rounded border border-gray-200 dark:border-white/15 bg-[#F9FAFB] dark:bg-[#0E1017] text-[#1F2937] dark:text-white tabular-nums"
              />
            </label>
            <label className="inline-flex items-center gap-1.5">
              <span>Max ₹</span>
              <input
                type="number"
                min={0}
                step={10000}
                value={maxPrice}
                onChange={(e) => setMaxPrice(Math.max(0, Number(e.target.value) || 0))}
                className="w-24 px-2 py-1 rounded border border-gray-200 dark:border-white/15 bg-[#F9FAFB] dark:bg-[#0E1017] text-[#1F2937] dark:text-white tabular-nums"
              />
            </label>
            <select
              value={minRating}
              onChange={(e) => setMinRating(Number(e.target.value))}
              aria-label="Minimum rating"
              className="px-2.5 py-1 rounded border border-gray-200 dark:border-white/15 bg-[#F9FAFB] dark:bg-[#0E1017] text-[#1F2937] dark:text-white cursor-pointer"
            >
              <option value={0}>Any Rating</option>
              <option value={4}>4.0+ Stars</option>
              <option value={4.5}>4.5+ Stars</option>
              <option value={4.8}>4.8+ Stars</option>
            </select>
            <label className="inline-flex items-center gap-1.5 cursor-pointer text-[#1F2937] dark:text-gray-200">
              <input
                type="checkbox"
                checked={featuredOnly}
                onChange={(e) => setFeaturedOnly(e.target.checked)}
                className="accent-[#7C3AED]"
              />
              Featured only
            </label>
            {hasFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex items-center gap-1 text-[#7C3AED] dark:text-[#C4B5FD] font-medium hover:underline cursor-pointer whitespace-nowrap"
              >
                <X className="w-3.5 h-3.5" />
                Clear all
              </button>
            )}
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              aria-label="Sort vendors"
              className="px-3 py-1.5 rounded-lg border border-gray-200 dark:border-white/15 bg-[#F9FAFB] dark:bg-[#0E1017] text-xs font-medium text-[#1F2937] dark:text-white cursor-pointer"
            >
              <option value="recommended">Sort: Recommended</option>
              <option value="popularity">Most Popular</option>
              <option value="rating">Highest Rated</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
              <option value="newest">Newest Vendors</option>
            </select>

            <div className="flex items-center p-1 rounded-lg bg-[#F3F4F6] dark:bg-[#0E1017] border border-gray-200 dark:border-white/10">
              <button
                type="button"
                onClick={() => setLayout('grid')}
                aria-label="Grid view"
                className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                  layout === 'grid'
                    ? 'bg-white dark:bg-[#1E2230] text-[#7C3AED] dark:text-[#C4B5FD] shadow-sm'
                    : 'text-[#6B7280] dark:text-gray-400'
                }`}
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setLayout('list')}
                aria-label="List view"
                className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                  layout === 'list'
                    ? 'bg-white dark:bg-[#1E2230] text-[#7C3AED] dark:text-[#C4B5FD] shadow-sm'
                    : 'text-[#6B7280] dark:text-gray-400'
                }`}
              >
                <List className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Results Count */}
      <p className="text-sm text-[#6B7280] dark:text-gray-400 mb-6 tabular-nums">
        Showing <span className="font-semibold text-[#1F2937] dark:text-white">{displayed.length}</span> of{' '}
        <span className="font-semibold text-[#1F2937] dark:text-white">{filteredVendors.length}</span> vendors
        {minPrice > 0 || maxPrice < 600000
          ? ` (${formatINR(minPrice)} – ${formatINR(maxPrice)})`
          : ''}
      </p>

      {/* Results */}
      {filteredVendors.length === 0 ? (
        <div className="bg-white dark:bg-[#161923] border border-gray-200 dark:border-white/10 rounded-xl p-12 text-center">
          <h2 className="font-display text-2xl font-semibold text-[#1F2937] dark:text-white">
            No matching vendors found
          </h2>
          <p className="text-sm text-[#6B7280] dark:text-gray-400 mt-2 max-w-md mx-auto">
            Try removing the subcategory or featured filter, expanding your price range, or searching in all cities.
          </p>
          <button
            type="button"
            onClick={clearFilters}
            className="mt-6 px-5 py-2.5 rounded-lg bg-[#7C3AED] hover:bg-[#6D28D9] text-white text-sm font-medium transition-colors cursor-pointer"
          >
            Reset all filters
          </button>
        </div>
      ) : layout === 'grid' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {displayed.map((vendor) => (
            <VendorCard key={vendor.id} vendor={vendor} layout="grid" />
          ))}
        </div>
      ) : (
        <div className="space-y-4">
          {displayed.map((vendor) => (
            <VendorCard key={vendor.id} vendor={vendor} layout="list" />
          ))}
        </div>
      )}

      {visibleCount < filteredVendors.length && (
        <div className="mt-10 text-center">
          <button
            type="button"
            onClick={() => setVisibleCount((prev) => prev + 6)}
            className="px-6 py-2.5 rounded-lg border border-gray-300 dark:border-white/20 bg-white dark:bg-[#161923] text-sm font-medium text-[#1F2937] dark:text-white hover:border-[#7C3AED] transition-colors cursor-pointer"
          >
            Load more vendors ({filteredVendors.length - visibleCount} remaining)
          </button>
        </div>
      )}
    </div>
  );
}
