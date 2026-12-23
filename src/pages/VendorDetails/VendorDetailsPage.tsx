import { useEffect, useState, type FormEvent } from 'react';
import { ArrowLeft, Heart, Mail, MapPin, Phone, Scale, Star } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  formatDate,
  formatINR,
  getAvailabilityColorClass,
  getAvailabilityLabel,
} from '../../lib/helpers';
import { MediaFrame } from '../../components/common/MediaFrame';
import { VendorCard } from '../../components/cards/VendorCard';
import { AvailabilityCalendar } from '../../components/common/AvailabilityCalendar';
import { BookingModal } from '../../components/modals/BookingModal';
import { LightboxModal } from '../../components/modals/LightboxModal';

interface VendorDetailsPageProps {
  vendorId: string;
}

export function VendorDetailsPage({ vendorId }: VendorDetailsPageProps) {
  const {
    db,
    currentUser,
    navigate,
    isFavorite,
    toggleFavorite,
    compareIds,
    toggleCompare,
    recordVendorView,
    addReview,
  } = useApp();

  const [bookingOpen, setBookingOpen] = useState(false);
  const [selectedPackageId, setSelectedPackageId] = useState<string | undefined>(undefined);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState(0);

  // Review form
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState('');
  const [reviewDesc, setReviewDesc] = useState('');
  const [reviewError, setReviewError] = useState('');

  const vendor = db.vendors.find((v) => v.id === vendorId);

  useEffect(() => {
    if (vendorId && vendor) {
      recordVendorView(vendorId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vendorId]);

  if (!vendor) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-20 text-center">
        <h1 className="font-display text-3xl font-semibold text-[#1F2937] dark:text-white">
          Vendor not found
        </h1>
        <p className="text-sm text-[#6B7280] dark:text-gray-400 mt-2">
          This listing may have been removed or the link is incorrect.
        </p>
        <button
          type="button"
          onClick={() => navigate({ page: 'vendors' })}
          className="mt-6 px-5 py-2.5 rounded-lg bg-[#7C3AED] text-white text-sm font-medium cursor-pointer"
        >
          Back to vendors
        </button>
      </div>
    );
  }

  const services = db.services.filter((s) => s.vendorId === vendor.id);
  const packages = db.packages.filter((p) => p.vendorId === vendor.id);
  const reviews = db.reviews.filter((r) => r.vendorId === vendor.id);
  const similar = db.vendors
    .filter(
      (v) =>
        v.id !== vendor.id &&
        v.categoryId === vendor.categoryId &&
        v.approvalStatus === 'approved' &&
        v.isActive
    )
    .slice(0, 3);

  const eligibleBooking = currentUser
    ? db.bookings.find(
        (b) =>
          b.userId === currentUser.id &&
          b.vendorId === vendor.id &&
          b.status === 'completed' &&
          !db.reviews.some((r) => r.bookingId === b.id)
      )
    : undefined;

  const ratingBreakdown = [5, 4, 3, 2, 1].map((stars) => {
    const count = reviews.filter((r) => r.rating === stars).length;
    const pct = reviews.length > 0 ? Math.round((count / reviews.length) * 100) : 0;
    return { stars, count, pct };
  });

  const fav = isFavorite(vendor.id);
  const inCompare = compareIds.includes(vendor.id);

  const handleBookClick = (pkgId?: string) => {
    setSelectedPackageId(pkgId);
    setBookingOpen(true);
  };

  const handleReviewSubmit = (e: FormEvent) => {
    e.preventDefault();
    setReviewError('');
    if (!eligibleBooking) return;
    const res = addReview({
      vendorId: vendor.id,
      bookingId: eligibleBooking.id,
      rating: reviewRating,
      title: reviewTitle,
      description: reviewDesc,
    });
    if (!res.ok) {
      setReviewError(res.error || 'Could not submit review.');
      return;
    }
    setReviewTitle('');
    setReviewDesc('');
    setReviewRating(5);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
      <button
        type="button"
        onClick={() => navigate({ page: 'vendors' })}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-[#6B7280] dark:text-gray-400 hover:text-[#1F2937] dark:hover:text-white mb-6 cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to all vendors
      </button>

      {/* Cover Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        <div
          className="lg:col-span-7 cursor-pointer"
          onClick={() => {
            setLightboxIndex(0);
            setLightboxOpen(true);
          }}
        >
          <MediaFrame
            imageKey={vendor.coverImageKey}
            alt={vendor.businessName}
            className="w-full h-72 sm:h-96 lg:h-full rounded-2xl"
          />
        </div>

        <div className="lg:col-span-5 bg-white dark:bg-[#161923] border border-gray-200 dark:border-white/10 rounded-2xl p-6 sm:p-8 flex flex-col justify-between">
          <div>
            <p className="text-xs text-[#6B7280] dark:text-gray-400">
              {vendor.categoryName} <span aria-hidden="true">·</span> {vendor.experienceYears} years experience
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#1F2937] dark:text-white mt-2 tracking-tight">
              {vendor.businessName}
            </h1>

            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 mt-4 text-sm text-[#6B7280] dark:text-gray-300 tabular-nums">
              <span className="inline-flex items-center gap-1 font-medium text-[#1F2937] dark:text-white">
                <Star className="w-4 h-4 text-[#F59E0B] fill-[#F59E0B]" />
                {vendor.rating > 0 ? vendor.rating.toFixed(1) : 'New'} ({vendor.reviewCount} reviews)
              </span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1">
                <MapPin className="w-4 h-4" />
                {vendor.area}, {vendor.city}
              </span>
            </div>

            <p className="text-sm text-[#6B7280] dark:text-gray-300 mt-5 leading-relaxed">
              {vendor.about}
            </p>

            <div className="mt-6 pt-5 border-t border-gray-100 dark:border-white/10 flex items-baseline justify-between gap-4">
              <div>
                <p className="text-xs text-[#6B7280] dark:text-gray-400">Starting price</p>
                <p className="text-2xl font-semibold text-[#1F2937] dark:text-white tabular-nums">
                  {formatINR(vendor.startingPrice)}
                </p>
              </div>
              <p className={`text-sm font-medium ${getAvailabilityColorClass(vendor.availabilityStatus)}`}>
                {getAvailabilityLabel(vendor.availabilityStatus)}
              </p>
            </div>
          </div>

          <div className="mt-6 space-y-3">
            <button
              type="button"
              onClick={() => handleBookClick()}
              className="w-full py-3 rounded-lg bg-[#7C3AED] hover:bg-[#6D28D9] text-white text-sm font-medium transition-colors cursor-pointer"
            >
              Book Now
            </button>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => toggleFavorite(vendor.id)}
                className={`py-2.5 rounded-lg border text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                  fav
                    ? 'border-[#8B5CF6] bg-[#EDE7FF] dark:bg-[#8B5CF6]/20 text-[#7C3AED] dark:text-[#C4B5FD]'
                    : 'border-gray-200 dark:border-white/15 text-[#1F2937] dark:text-gray-100 hover:border-[#7C3AED]'
                }`}
              >
                <Heart className={`w-4 h-4 ${fav ? 'fill-current' : ''}`} />
                {fav ? 'Saved' : 'Favorite'}
              </button>
              <button
                type="button"
                onClick={() => toggleCompare(vendor.id)}
                className={`py-2.5 rounded-lg border text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                  inCompare
                    ? 'border-[#8B5CF6] bg-[#EDE7FF] dark:bg-[#8B5CF6]/20 text-[#7C3AED] dark:text-[#C4B5FD]'
                    : 'border-gray-200 dark:border-white/15 text-[#1F2937] dark:text-gray-100 hover:border-[#7C3AED]'
                }`}
              >
                <Scale className="w-4 h-4" />
                {inCompare ? 'Comparing' : 'Compare'}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Detail Grid */}
      <div className="mt-14 grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-8 space-y-12">
          {/* Gallery */}
          <section>
            <h2 className="font-display text-2xl font-semibold text-[#1F2937] dark:text-white mb-5">
              Portfolio Gallery
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {vendor.galleryImageKeys.map((key, idx) => (
                <button
                  key={`${key}-${idx}`}
                  type="button"
                  onClick={() => {
                    setLightboxIndex(idx);
                    setLightboxOpen(true);
                  }}
                  className="group text-left rounded-xl overflow-hidden cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6]"
                >
                  <MediaFrame
                    imageKey={key}
                    alt={`${vendor.businessName} portfolio ${idx + 1}`}
                    className="aspect-[4/3] w-full"
                    imgClassName="transition-transform duration-300 group-hover:scale-[1.04]"
                  />
                </button>
              ))}
            </div>
          </section>

          {/* Services */}
          <section>
            <h2 className="font-display text-2xl font-semibold text-[#1F2937] dark:text-white mb-5">
              Services
            </h2>
            {services.length === 0 ? (
              <p className="text-sm text-[#6B7280] dark:text-gray-400">
                Contact the vendor directly for custom service estimates.
              </p>
            ) : (
              <div className="divide-y divide-gray-200 dark:divide-white/10 border-t border-b border-gray-200 dark:border-white/10">
                {services.map((srv) => (
                  <div key={srv.id} className="py-4 flex items-start justify-between gap-4">
                    <div>
                      <p className="text-sm font-semibold text-[#1F2937] dark:text-white">
                        {srv.name}
                      </p>
                      <p className="text-xs text-[#6B7280] dark:text-gray-400 mt-1">
                        {srv.description}
                        {srv.duration ? ` · ${srv.duration}` : ''}
                      </p>
                    </div>
                    <div className="text-right shrink-0 tabular-nums">
                      <p className="text-sm font-semibold text-[#1F2937] dark:text-white">
                        {formatINR(srv.price)}
                      </p>
                      {srv.unit && (
                        <p className="text-xs text-[#6B7280] dark:text-gray-400">{srv.unit}</p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Packages */}
          {packages.length > 0 && (
            <section>
              <h2 className="font-display text-2xl font-semibold text-[#1F2937] dark:text-white mb-5">
                Pricing Packages
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                {packages.map((pkg) => (
                  <div
                    key={pkg.id}
                    className={`bg-white dark:bg-[#161923] border rounded-xl p-6 flex flex-col justify-between ${
                      pkg.popular
                        ? 'border-[#7C3AED] dark:border-[#8B5CF6]'
                        : 'border-gray-200 dark:border-white/10'
                    }`}
                  >
                    <div>
                      <div className="flex items-baseline justify-between gap-2">
                        <p className="font-display text-xl font-semibold text-[#1F2937] dark:text-white">
                          {pkg.name}
                        </p>
                        {pkg.popular && (
                          <span className="text-xs font-medium text-[#7C3AED] dark:text-[#C4B5FD]">
                            Popular
                          </span>
                        )}
                      </div>
                      <p className="text-2xl font-semibold text-[#7C3AED] dark:text-[#C4B5FD] mt-2 tabular-nums">
                        {formatINR(pkg.price)}
                      </p>
                      <p className="text-xs text-[#6B7280] dark:text-gray-400 mt-2">
                        {pkg.description}
                      </p>
                      <p className="text-xs font-medium text-[#1F2937] dark:text-gray-200 mt-3">
                        {[pkg.guestCapacity, pkg.duration].filter(Boolean).join(' · ')}
                      </p>
                      <ul className="mt-4 pt-4 border-t border-gray-100 dark:border-white/10 space-y-1.5 text-xs text-[#6B7280] dark:text-gray-300">
                        {pkg.includedServices.map((inc) => (
                          <li key={inc}>• {inc}</li>
                        ))}
                      </ul>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleBookClick(pkg.id)}
                      className="mt-5 w-full py-2 rounded-lg border border-[#7C3AED] text-[#7C3AED] dark:text-[#C4B5FD] hover:bg-[#7C3AED] hover:text-white text-xs font-medium transition-colors cursor-pointer"
                    >
                      Book this package
                    </button>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Reviews & Rating Distribution */}
          <section>
            <h2 className="font-display text-2xl font-semibold text-[#1F2937] dark:text-white mb-5">
              Customer Reviews ({reviews.length})
            </h2>

            {reviews.length > 0 && (
              <div className="bg-white dark:bg-[#161923] border border-gray-200 dark:border-white/10 rounded-xl p-5 mb-6 grid grid-cols-1 sm:grid-cols-12 gap-6 items-center">
                <div className="sm:col-span-4 text-center sm:border-r border-gray-100 dark:border-white/10 pr-0 sm:pr-6">
                  <p className="font-display text-4xl font-semibold text-[#1F2937] dark:text-white tabular-nums">
                    {vendor.rating.toFixed(1)}
                  </p>
                  <p className="text-xs text-[#6B7280] dark:text-gray-400 mt-1 tabular-nums">
                    Based on {reviews.length} {reviews.length === 1 ? 'review' : 'reviews'}
                  </p>
                </div>
                <div className="sm:col-span-8 space-y-1.5">
                  {ratingBreakdown.map((row) => (
                    <div key={row.stars} className="flex items-center gap-3 text-xs tabular-nums">
                      <span className="w-12 text-[#6B7280] dark:text-gray-400">{row.stars} star</span>
                      <div className="flex-1 h-2 rounded-full bg-gray-100 dark:bg-white/10 overflow-hidden">
                        <div
                          className="h-full bg-[#F59E0B] rounded-full"
                          style={{ width: `${row.pct}%` }}
                        />
                      </div>
                      <span className="w-6 text-right text-[#6B7280] dark:text-gray-400">
                        {row.count}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {eligibleBooking && (
              <form
                onSubmit={handleReviewSubmit}
                className="bg-white dark:bg-[#161923] border border-[#8B5CF6]/40 rounded-xl p-5 mb-6 space-y-4"
              >
                <p className="text-sm font-semibold text-[#1F2937] dark:text-white">
                  Write a review for your completed booking ({eligibleBooking.id})
                </p>
                {reviewError && (
                  <p className="text-xs text-[#DC2626] dark:text-rose-400">{reviewError}</p>
                )}
                <div className="flex items-center gap-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setReviewRating(star)}
                      aria-label={`Rate ${star} stars`}
                      className="cursor-pointer"
                    >
                      <Star
                        className={`w-5 h-5 ${
                          star <= reviewRating
                            ? 'text-[#F59E0B] fill-[#F59E0B]'
                            : 'text-gray-300 dark:text-gray-600'
                        }`}
                      />
                    </button>
                  ))}
                  <span className="text-xs text-[#6B7280] dark:text-gray-400 ml-1 tabular-nums">
                    {reviewRating} / 5
                  </span>
                </div>
                <input
                  type="text"
                  required
                  value={reviewTitle}
                  onChange={(e) => setReviewTitle(e.target.value)}
                  placeholder="Summary title"
                  className="w-full px-3.5 py-2 rounded-lg border border-gray-200 dark:border-white/15 bg-[#F9FAFB] dark:bg-[#0E1017] text-sm text-[#1F2937] dark:text-white"
                />
                <textarea
                  rows={3}
                  required
                  value={reviewDesc}
                  onChange={(e) => setReviewDesc(e.target.value)}
                  placeholder="Share your experience with this vendor"
                  className="w-full px-3.5 py-2 rounded-lg border border-gray-200 dark:border-white/15 bg-[#F9FAFB] dark:bg-[#0E1017] text-sm text-[#1F2937] dark:text-white"
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-[#7C3AED] hover:bg-[#6D28D9] text-white text-xs font-medium cursor-pointer"
                >
                  Publish Review
                </button>
              </form>
            )}

            {reviews.length === 0 ? (
              <p className="text-sm text-[#6B7280] dark:text-gray-400">
                No reviews published yet for this vendor. Customers can publish a review after a completed booking.
              </p>
            ) : (
              <div className="space-y-4">
                {reviews.map((r) => (
                  <div
                    key={r.id}
                    className="bg-white dark:bg-[#161923] border border-gray-200 dark:border-white/10 rounded-xl p-5"
                  >
                    <div className="flex items-center justify-between gap-4">
                      <p className="text-sm font-semibold text-[#1F2937] dark:text-white">
                        {r.title}
                      </p>
                      <span className="text-xs text-[#6B7280] dark:text-gray-400 tabular-nums shrink-0">
                        {formatDate(r.createdAt)}
                      </span>
                    </div>
                    <p className="text-xs text-[#6B7280] dark:text-gray-400 mt-1 tabular-nums">
                      {r.customerName} · {r.rating}/5 stars
                    </p>
                    <p className="text-sm text-[#4B5563] dark:text-gray-300 mt-2.5 leading-relaxed">
                      {r.description}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Sidebar: Contact + Availability Calendar */}
        <aside className="lg:col-span-4 space-y-6">
          <div className="bg-white dark:bg-[#161923] border border-gray-200 dark:border-white/10 rounded-xl p-6 space-y-4">
            <h3 className="font-display text-xl font-semibold text-[#1F2937] dark:text-white">
              Contact Details
            </h3>
            <div className="space-y-3 text-sm text-[#4B5563] dark:text-gray-300">
              <p className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 text-[#7C3AED] dark:text-[#C4B5FD] shrink-0" />
                <span className="tabular-nums">{vendor.contactPhone}</span>
              </p>
              <p className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 text-[#7C3AED] dark:text-[#C4B5FD] shrink-0" />
                <span className="break-all">{vendor.contactEmail}</span>
              </p>
              <p className="flex items-center gap-2.5">
                <MapPin className="w-4 h-4 text-[#7C3AED] dark:text-[#C4B5FD] shrink-0" />
                <span>{vendor.area}, {vendor.city}</span>
              </p>
            </div>
            <div className="pt-4 border-t border-gray-100 dark:border-white/10 text-xs text-[#6B7280] dark:text-gray-400">
              Specialties: {vendor.subcategories.join(', ')}
            </div>
          </div>

          <div>
            <h3 className="font-display text-xl font-semibold text-[#1F2937] dark:text-white mb-3">
              Availability
            </h3>
            <AvailabilityCalendar
              vendorId={vendor.id}
              entries={db.availability}
              mode="view"
            />
          </div>
        </aside>
      </div>

      {/* Similar Vendors */}
      {similar.length > 0 && (
        <section className="mt-20">
          <h2 className="font-display text-2xl font-semibold text-[#1F2937] dark:text-white mb-6">
            Similar Vendors
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {similar.map((item) => (
              <VendorCard key={item.id} vendor={item} />
            ))}
          </div>
        </section>
      )}

      <BookingModal
        open={bookingOpen}
        vendor={vendor}
        initialPackageId={selectedPackageId}
        onClose={() => setBookingOpen(false)}
      />

      <LightboxModal
        open={lightboxOpen}
        images={vendor.galleryImageKeys}
        index={lightboxIndex}
        title={vendor.businessName}
        onClose={() => setLightboxOpen(false)}
        onIndexChange={setLightboxIndex}
      />
    </div>
  );
}
