import { useMemo, useState, type FormEvent } from 'react';
import { ArrowRight, CalendarCheck, MapPin, Search, ShieldCheck, SlidersHorizontal, Star } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatINR, INDIAN_CITIES } from '../../lib/helpers';
import { getRecommendedVendors } from '../../lib/recommendations';
import { MediaFrame } from '../../components/common/MediaFrame';
import { VendorCard } from '../../components/cards/VendorCard';

export function HomePage() {
  const { db, currentUser, viewedVendorIds, navigate } = useApp();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCity, setSelectedCity] = useState('');

  const approvedVendors = db.vendors.filter(
    (v) => v.approvalStatus === 'approved' && v.isActive
  );
  const featuredVendors = approvedVendors.filter((v) => v.featured).slice(0, 6);
  const recentVendors = approvedVendors.filter((v) => v.recentlyAdded).slice(0, 3);
  const trendingServices = db.services.slice(0, 4);

  const recommended = useMemo(
    () => getRecommendedVendors(db, currentUser, viewedVendorIds, 3),
    [db, currentUser, viewedVendorIds]
  );

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    navigate({
      page: 'vendors',
      query: searchQuery.trim() || undefined,
      city: selectedCity || undefined,
    });
  };

  return (
    <div>
      {/* Hero Banner */}
      <section className="relative overflow-hidden bg-[#191326]">
        <div className="absolute inset-0">
          <MediaFrame
            imageKey="hero"
            alt="Luxury Indian wedding courtyard mandap at twilight"
            className="w-full h-full"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#120D1D]/90 via-[#120D1D]/60 to-[#120D1D]/40" />
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 sm:py-28 lg:py-32">
          <div className="max-w-2xl">
            <p className="text-sm font-medium text-[#DDD6FE] tracking-wide">
              Curated wedding professionals across 7 Indian cities
            </p>
            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-semibold text-white mt-3 leading-[1.08] tracking-tight text-balance">
              Find the Perfect Wedding Vendors
            </h1>
            <p className="text-base sm:text-lg text-gray-200 mt-5 leading-relaxed max-w-xl">
              Discover trusted venues, photographers, caterers, florists, and bridal stylists—compare transparent INR packages and plan your celebration with confidence.
            </p>
          </div>

          <form
            onSubmit={handleSearch}
            className="mt-9 max-w-3xl bg-white dark:bg-[#161923] rounded-xl p-2 shadow-xl flex flex-col sm:flex-row gap-2"
          >
            <div className="flex-1 flex items-center gap-2.5 px-3 py-2.5">
              <Search className="w-4 h-4 text-[#6B7280] shrink-0" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search vendor name or category (e.g. photography)"
                aria-label="Search vendor name or category"
                className="w-full bg-transparent text-sm text-[#1F2937] dark:text-white placeholder:text-[#6B7280] focus:outline-none"
              />
            </div>

            <div className="sm:w-48 flex items-center gap-2 px-3 py-2.5 border-t sm:border-t-0 sm:border-l border-gray-200 dark:border-white/10">
              <MapPin className="w-4 h-4 text-[#6B7280] shrink-0" />
              <select
                value={selectedCity}
                onChange={(e) => setSelectedCity(e.target.value)}
                aria-label="Select wedding city"
                className="w-full bg-transparent text-sm text-[#1F2937] dark:text-white focus:outline-none cursor-pointer"
              >
                <option value="" className="dark:bg-[#161923]">All Cities</option>
                {INDIAN_CITIES.map((city) => (
                  <option key={city} value={city} className="dark:bg-[#161923]">
                    {city}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="submit"
              className="px-6 py-3 rounded-lg bg-[#7C3AED] hover:bg-[#6D28D9] text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Search Vendors
            </button>
          </form>

          <div className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-2 text-xs sm:text-sm text-gray-200 tabular-nums">
            <span>{approvedVendors.length} curated vendors</span>
            <span aria-hidden="true" className="text-white/40">·</span>
            <span>{db.categories.length} wedding categories</span>
            <span aria-hidden="true" className="text-white/40">·</span>
            <span>{INDIAN_CITIES.length} major destinations</span>
          </div>
        </div>
      </section>

      {/* Browse by Category */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-20">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#1F2937] dark:text-white tracking-tight">
              Browse by Category
            </h2>
            <p className="text-sm sm:text-base text-[#6B7280] dark:text-gray-400 mt-2">
              Every discipline you need to bring your wedding days together.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate({ page: 'vendors' })}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#7C3AED] dark:text-[#C4B5FD] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            View all vendors
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {db.categories.map((cat) => {
            const count = approvedVendors.filter((v) => v.categoryId === cat.id).length;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => navigate({ page: 'vendors', category: cat.slug })}
                className="group text-left bg-white dark:bg-[#161923] border border-gray-200 dark:border-white/10 rounded-xl overflow-hidden transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-md cursor-pointer flex flex-col"
              >
                <MediaFrame
                  imageKey={cat.imageKey}
                  alt={cat.name}
                  className="aspect-[4/3] w-full"
                  imgClassName="transition-transform duration-300 group-hover:scale-[1.03]"
                />
                <div className="p-4 flex-1 flex flex-col">
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="font-display text-lg font-semibold text-[#1F2937] dark:text-white group-hover:text-[#7C3AED] dark:group-hover:text-[#C4B5FD] transition-colors">
                      {cat.shortName}
                    </h3>
                    <span className="text-xs text-[#6B7280] dark:text-gray-400 tabular-nums shrink-0">
                      {count} {count === 1 ? 'vendor' : 'vendors'}
                    </span>
                  </div>
                  <p className="text-xs text-[#6B7280] dark:text-gray-400 mt-1.5 leading-relaxed line-clamp-2">
                    {cat.description}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Recommended Vendors */}
      {recommended.vendors.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-20">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#1F2937] dark:text-white tracking-tight">
                Recommended for You
              </h2>
              <p className="text-sm sm:text-base text-[#6B7280] dark:text-gray-400 mt-2">
                {recommended.reason}
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate({ page: 'vendors' })}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#7C3AED] dark:text-[#C4B5FD] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              See full catalog
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {recommended.vendors.map((vendor) => (
              <VendorCard key={vendor.id} vendor={vendor} />
            ))}
          </div>
        </section>
      )}

      {/* Featured Vendors */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-20">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#1F2937] dark:text-white tracking-tight">
              Featured Vendors
            </h2>
            <p className="text-sm sm:text-base text-[#6B7280] dark:text-gray-400 mt-2">
              Highly rated studios, venues, and hospitality teams across India.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate({ page: 'vendors' })}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#7C3AED] dark:text-[#C4B5FD] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            Explore directory
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {featuredVendors.map((vendor) => (
            <VendorCard key={vendor.id} vendor={vendor} />
          ))}
        </div>
      </section>

      {/* Trending Services & Popular Destinations Split */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-20">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16 items-start">
          <div>
            <h2 className="font-display text-3xl font-semibold text-[#1F2937] dark:text-white tracking-tight">
              Trending Services
            </h2>
            <p className="text-sm text-[#6B7280] dark:text-gray-400 mt-2 mb-6">
              Frequently booked wedding services with transparent starting rates.
            </p>
            <div className="divide-y divide-gray-200 dark:divide-white/10 border-t border-b border-gray-200 dark:border-white/10">
              {trendingServices.map((srv) => {
                const vendor = db.vendors.find((v) => v.id === srv.vendorId);
                return (
                  <button
                    key={srv.id}
                    type="button"
                    onClick={() =>
                      vendor && navigate({ page: 'vendor-details', vendorId: vendor.id })
                    }
                    className="w-full py-4 text-left flex items-start justify-between gap-4 hover:bg-white dark:hover:bg-white/5 px-2 -mx-2 rounded-lg transition-colors cursor-pointer"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#1F2937] dark:text-white">
                        {srv.name}
                      </p>
                      <p className="text-xs text-[#6B7280] dark:text-gray-400 mt-1">
                        {vendor?.businessName ?? 'VendorHub Partner'}
                        {vendor ? ` · ${vendor.city}` : ''}
                      </p>
                    </div>
                    <div className="text-right shrink-0 tabular-nums">
                      <p className="text-sm font-semibold text-[#7C3AED] dark:text-[#C4B5FD]">
                        {formatINR(srv.price)}
                      </p>
                      {srv.unit && (
                        <p className="text-xs text-[#6B7280] dark:text-gray-400">{srv.unit}</p>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <h2 className="font-display text-3xl font-semibold text-[#1F2937] dark:text-white tracking-tight">
              Popular Destinations
            </h2>
            <p className="text-sm text-[#6B7280] dark:text-gray-400 mt-2 mb-6">
              Filter vendors directly by your celebration city.
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {INDIAN_CITIES.map((city) => {
                const count = approvedVendors.filter((v) => v.city === city).length;
                return (
                  <button
                    key={city}
                    type="button"
                    onClick={() => navigate({ page: 'vendors', city })}
                    className="text-left p-4 rounded-xl bg-white dark:bg-[#161923] border border-gray-200 dark:border-white/10 hover:border-[#7C3AED] transition-colors cursor-pointer"
                  >
                    <p className="font-display text-lg font-medium text-[#1F2937] dark:text-white">
                      {city}
                    </p>
                    <p className="text-xs text-[#6B7280] dark:text-gray-400 mt-1 tabular-nums">
                      {count} {count === 1 ? 'listing' : 'listings'}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Recently Added */}
      {recentVendors.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-20">
          <div className="mb-10">
            <h2 className="font-display text-3xl font-semibold text-[#1F2937] dark:text-white tracking-tight">
              Recently Added
            </h2>
            <p className="text-sm text-[#6B7280] dark:text-gray-400 mt-2">
              Fresh talent and venues newly published on VendorHub.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {recentVendors.map((vendor) => (
              <VendorCard key={vendor.id} vendor={vendor} />
            ))}
          </div>
        </section>
      )}

      {/* Why Choose VendorHub & Testimonials */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-20">
        <div className="border-t border-gray-200 dark:border-white/10 pt-16 grid grid-cols-1 md:grid-cols-3 gap-10">
          <div>
            <SlidersHorizontal className="w-5 h-5 text-[#7C3AED] dark:text-[#C4B5FD] mb-4" />
            <h3 className="font-display text-xl font-semibold text-[#1F2937] dark:text-white">
              Transparent Comparison
            </h3>
            <p className="text-sm text-[#6B7280] dark:text-gray-400 mt-2 leading-relaxed">
              Review Indian Rupee starting rates, services, ratings, and availability side by side before reaching out.
            </p>
          </div>
          <div>
            <CalendarCheck className="w-5 h-5 text-[#7C3AED] dark:text-[#C4B5FD] mb-4" />
            <h3 className="font-display text-xl font-semibold text-[#1F2937] dark:text-white">
              Organized Planning
            </h3>
            <p className="text-sm text-[#6B7280] dark:text-gray-400 mt-2 leading-relaxed">
              Keep your shortlisted vendors, simulated bookings, and role-based workflows saved locally in one place.
            </p>
          </div>
          <div>
            <ShieldCheck className="w-5 h-5 text-[#7C3AED] dark:text-[#C4B5FD] mb-4" />
            <h3 className="font-display text-xl font-semibold text-[#1F2937] dark:text-white">
              Curated Reviews
            </h3>
            <p className="text-sm text-[#6B7280] dark:text-gray-400 mt-2 leading-relaxed">
              Explore honest feedback from couples across Chennai, Bengaluru, Mumbai, Hyderabad, and beyond.
            </p>
          </div>
        </div>

        <div className="mt-20 grid grid-cols-1 md:grid-cols-3 gap-6">
          {db.reviews.slice(0, 3).map((review) => {
            const vendor = db.vendors.find((v) => v.id === review.vendorId);
            return (
              <figure
                key={review.id}
                className="bg-white dark:bg-[#161923] border border-gray-200 dark:border-white/10 rounded-xl p-6 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center gap-0.5 text-[#F59E0B] mb-3" aria-label={`${review.rating} out of 5 stars`}>
                    {Array.from({ length: review.rating }).map((_, idx) => (
                      <Star key={idx} className="w-3.5 h-3.5 fill-current" />
                    ))}
                  </div>
                  <p className="text-sm font-semibold text-[#1F2937] dark:text-white">
                    {review.title}
                  </p>
                  <p className="text-sm text-[#6B7280] dark:text-gray-300 mt-2 leading-relaxed">
                    “{review.description}”
                  </p>
                </div>
                <figcaption className="mt-5 pt-4 border-t border-gray-100 dark:border-white/10 text-xs text-[#6B7280] dark:text-gray-400">
                  <span className="font-semibold text-[#1F2937] dark:text-gray-100">
                    {review.customerName}
                  </span>
                  {vendor && (
                    <>
                      <span aria-hidden="true"> · </span>
                      <span>{vendor.businessName}</span>
                    </>
                  )}
                </figcaption>
              </figure>
            );
          })}
        </div>
      </section>

      {/* CTA Banner */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-20">
        <div className="rounded-2xl bg-[#EDE7FF] dark:bg-[#1D1633] px-6 py-12 sm:px-12 sm:py-16 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
          <div className="max-w-xl">
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#1F2937] dark:text-white tracking-tight text-balance">
              Ready to plan your celebration or list your business?
            </h2>
            <p className="text-sm sm:text-base text-[#4B5563] dark:text-gray-300 mt-3 leading-relaxed">
              Create a free customer account to save favorites, or register as a vendor to showcase your wedding services.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <button
              type="button"
              onClick={() => navigate({ page: 'vendors' })}
              className="px-6 py-3 rounded-lg bg-[#7C3AED] hover:bg-[#6D28D9] text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Browse Vendors
            </button>
            <button
              type="button"
              onClick={() => navigate({ page: 'register' })}
              className="px-6 py-3 rounded-lg bg-white dark:bg-[#161923] border border-gray-200 dark:border-white/15 text-[#1F2937] dark:text-white hover:border-[#7C3AED] text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Create Account
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
