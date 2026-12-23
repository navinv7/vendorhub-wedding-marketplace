import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Download, Printer, Star, Trash2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  exportToCsv,
  formatDate,
  formatINR,
  getAvailabilityLabel,
  getBookingStatusColorClass,
  getBookingStatusLabel,
  getPaymentStatusColorClass,
  getPaymentStatusLabel,
  INDIAN_CITIES,
  printElement,
  todayISO,
} from '../../lib/helpers';
import { getRecommendedVendors } from '../../lib/recommendations';
import { VendorCard } from '../../components/cards/VendorCard';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { BookingModal } from '../../components/modals/BookingModal';
import { MediaFrame } from '../../components/common/MediaFrame';
import type { Booking, Review } from '../../types/marketplace';

type CustomerTab =
  | 'overview'
  | 'bookings'
  | 'favorites'
  | 'compare'
  | 'reviews'
  | 'reports'
  | 'settings';

const VALID_TABS: CustomerTab[] = [
  'overview',
  'bookings',
  'favorites',
  'compare',
  'reviews',
  'reports',
  'settings',
];

export function UserDashboardPage({ initialTab }: { initialTab?: string }) {
  const {
    db,
    currentUser,
    viewedVendorIds,
    navigate,
    compareIds,
    toggleCompare,
    clearCompare,
    updateProfile,
    cancelBooking,
    addReview,
    updateReview,
    deleteReview,
  } = useApp();

  const [tab, setTab] = useState<CustomerTab>(
    initialTab && VALID_TABS.includes(initialTab as CustomerTab)
      ? (initialTab as CustomerTab)
      : 'overview'
  );

  useEffect(() => {
    if (initialTab && VALID_TABS.includes(initialTab as CustomerTab)) {
      setTab(initialTab as CustomerTab);
    }
  }, [initialTab]);

  // Profile state
  const [name, setName] = useState(currentUser?.name ?? '');
  const [phone, setPhone] = useState(currentUser?.phone ?? '');
  const [city, setCity] = useState(currentUser?.city ?? 'Chennai');

  useEffect(() => {
    if (currentUser) {
      setName(currentUser.name);
      setPhone(currentUser.phone ?? '');
      setCity(currentUser.city ?? 'Chennai');
    }
  }, [currentUser]);

  // Modals
  const [cancelTarget, setCancelTarget] = useState<string | null>(null);
  const [payBooking, setPayBooking] = useState<Booking | null>(null);
  const [reviewBooking, setReviewBooking] = useState<Booking | null>(null);
  const [editingReview, setEditingReview] = useState<Review | null>(null);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState('');
  const [reviewDesc, setReviewDesc] = useState('');
  const [reviewError, setReviewError] = useState('');
  const [deleteReviewTarget, setDeleteReviewTarget] = useState<string | null>(null);

  const recommended = useMemo(
    () => getRecommendedVendors(db, currentUser, viewedVendorIds, 3),
    [db, currentUser, viewedVendorIds]
  );

  if (!currentUser) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center">
        <h1 className="font-display text-3xl font-semibold text-[#1F2937] dark:text-white">
          Sign in to view your dashboard
        </h1>
        <p className="text-sm text-[#6B7280] dark:text-gray-400 mt-2">
          Track bookings, saved vendors, comparisons, and reviews in one place.
        </p>
        <button
          type="button"
          onClick={() => navigate({ page: 'login' })}
          className="mt-6 px-5 py-2.5 rounded-lg bg-[#7C3AED] text-white text-sm font-medium cursor-pointer"
        >
          Go to sign in
        </button>
      </div>
    );
  }

  const myBookings = db.bookings.filter((b) => b.userId === currentUser.id);
  const pendingCount = myBookings.filter((b) => b.status === 'pending').length;
  const confirmedCount = myBookings.filter((b) => b.status === 'confirmed').length;
  const completedCount = myBookings.filter((b) => b.status === 'completed').length;
  const cancelledCount = myBookings.filter((b) => b.status === 'cancelled').length;
  const upcomingEvents = myBookings
    .filter((b) => (b.status === 'pending' || b.status === 'confirmed') && b.weddingDate >= todayISO())
    .sort((a, b) => a.weddingDate.localeCompare(b.weddingDate));

  const myFavoriteIds = db.favorites
    .filter((f) => f.userId === currentUser.id)
    .map((f) => f.vendorId);
  const favoriteVendors = db.vendors.filter((v) => myFavoriteIds.includes(v.id));
  const comparedVendors = db.vendors.filter((v) => compareIds.includes(v.id));
  const myReviews = db.reviews.filter((r) => r.userId === currentUser.id);

  const lowestPrice =
    comparedVendors.length > 1
      ? Math.min(...comparedVendors.map((v) => v.startingPrice))
      : null;
  const highestRating =
    comparedVendors.length > 1
      ? Math.max(...comparedVendors.map((v) => v.rating))
      : null;

  const totalSpent = myBookings
    .filter((b) => b.paymentStatus === 'paid')
    .reduce((sum, b) => sum + b.totalEstimatedPrice, 0);
  const totalEstimated = myBookings
    .filter((b) => b.status !== 'cancelled')
    .reduce((sum, b) => sum + b.totalEstimatedPrice, 0);

  const openNewReview = (booking: Booking) => {
    setReviewBooking(booking);
    setEditingReview(null);
    setReviewRating(5);
    setReviewTitle('');
    setReviewDesc('');
    setReviewError('');
  };

  const openEditReview = (review: Review) => {
    setEditingReview(review);
    setReviewBooking(null);
    setReviewRating(review.rating);
    setReviewTitle(review.title);
    setReviewDesc(review.description);
    setReviewError('');
  };

  const handleReviewSubmit = (e: FormEvent) => {
    e.preventDefault();
    setReviewError('');
    if (editingReview) {
      const res = updateReview(editingReview.id, {
        rating: reviewRating,
        title: reviewTitle,
        description: reviewDesc,
      });
      if (!res.ok) {
        setReviewError(res.error || 'Could not update review.');
        return;
      }
      setEditingReview(null);
    } else if (reviewBooking) {
      const res = addReview({
        vendorId: reviewBooking.vendorId,
        bookingId: reviewBooking.id,
        rating: reviewRating,
        title: reviewTitle,
        description: reviewDesc,
      });
      if (!res.ok) {
        setReviewError(res.error || 'Could not submit review.');
        return;
      }
      setReviewBooking(null);
    }
  };

  const handleExportBookings = () => {
    exportToCsv(
      'vendorhub-my-bookings.csv',
      ['Booking ID', 'Vendor', 'Service', 'Package', 'Wedding Date', 'Location', 'Guests', 'Amount INR', 'Booking Status', 'Payment Status'],
      myBookings.map((b) => [
        b.id,
        b.vendorName,
        b.service,
        b.packageName,
        b.weddingDate,
        b.eventLocation,
        b.guestCount,
        b.totalEstimatedPrice,
        b.status,
        b.paymentStatus,
      ])
    );
  };

  const payVendor = payBooking
    ? db.vendors.find((v) => v.id === payBooking.vendorId) ?? null
    : null;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
        <div>
          <p className="text-xs text-[#6B7280] dark:text-gray-400">
            Customer Dashboard · {currentUser.city || 'India'}
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#1F2937] dark:text-white mt-1">
            Welcome, {currentUser.name}
          </h1>
        </div>
        <button
          type="button"
          onClick={() => navigate({ page: 'vendors' })}
          className="px-4 py-2 rounded-lg bg-[#7C3AED] hover:bg-[#6D28D9] text-white text-sm font-medium whitespace-nowrap shrink-0 cursor-pointer print:hidden"
        >
          Explore Vendors
        </button>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1 p-1 rounded-lg bg-[#F3F4F6] dark:bg-[#161923] border border-gray-200 dark:border-white/10 overflow-x-auto mb-8 w-fit max-w-full print:hidden">
        {(
          [
            { id: 'overview', label: 'Overview' },
            { id: 'bookings', label: `Bookings (${myBookings.length})` },
            { id: 'favorites', label: `Favorites (${favoriteVendors.length})` },
            { id: 'compare', label: `Compare (${comparedVendors.length})` },
            { id: 'reviews', label: `Reviews (${myReviews.length})` },
            { id: 'reports', label: 'Reports' },
            { id: 'settings', label: 'Settings' },
          ] as Array<{ id: CustomerTab; label: string }>
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`px-3.5 py-1.5 text-xs sm:text-sm font-medium rounded-md whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              tab === item.id
                ? 'bg-white dark:bg-[#232838] text-[#1F2937] dark:text-white shadow-sm'
                : 'text-[#6B7280] dark:text-gray-400 hover:text-[#1F2937] dark:hover:text-white'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Overview */}
      {tab === 'overview' && (
        <div className="space-y-10">
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
            {[
              { label: 'Total Bookings', value: myBookings.length },
              { label: 'Pending', value: pendingCount },
              { label: 'Confirmed', value: confirmedCount },
              { label: 'Completed', value: completedCount },
              { label: 'Cancelled', value: cancelledCount },
            ].map((stat) => (
              <div
                key={stat.label}
                className="bg-white dark:bg-[#161923] border border-gray-200 dark:border-white/10 rounded-xl p-5"
              >
                <p className="text-xs text-[#6B7280] dark:text-gray-400">{stat.label}</p>
                <p className="font-display text-3xl font-semibold text-[#1F2937] dark:text-white mt-2 tabular-nums">
                  {stat.value}
                </p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <section className="bg-white dark:bg-[#161923] border border-gray-200 dark:border-white/10 rounded-xl p-6">
              <h2 className="font-display text-xl font-semibold text-[#1F2937] dark:text-white mb-4">
                Upcoming Events
              </h2>
              {upcomingEvents.length === 0 ? (
                <p className="text-sm text-[#6B7280] dark:text-gray-400">
                  No upcoming bookings scheduled yet.
                </p>
              ) : (
                <ul className="divide-y divide-gray-100 dark:divide-white/5">
                  {upcomingEvents.slice(0, 4).map((b) => (
                    <li key={b.id} className="py-3 flex items-center justify-between gap-4">
                      <div>
                        <p className="text-sm font-medium text-[#1F2937] dark:text-white">
                          {b.vendorName}
                        </p>
                        <p className="text-xs text-[#6B7280] dark:text-gray-400 tabular-nums">
                          {formatDate(b.weddingDate)} · {b.packageName}
                        </p>
                      </div>
                      <span className={`text-xs font-medium shrink-0 ${getBookingStatusColorClass(b.status)}`}>
                        {getBookingStatusLabel(b.status)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="bg-white dark:bg-[#161923] border border-gray-200 dark:border-white/10 rounded-xl p-6">
              <h2 className="font-display text-xl font-semibold text-[#1F2937] dark:text-white mb-4">
                Profile Summary
              </h2>
              <div className="space-y-2.5 text-sm text-[#4B5563] dark:text-gray-300">
                <p><span className="text-[#6B7280] dark:text-gray-400">Name:</span> {currentUser.name}</p>
                <p><span className="text-[#6B7280] dark:text-gray-400">Email:</span> {currentUser.email}</p>
                <p><span className="text-[#6B7280] dark:text-gray-400">City:</span> {currentUser.city || 'Not set'}</p>
                <p><span className="text-[#6B7280] dark:text-gray-400">Favorites:</span> {favoriteVendors.length} vendors</p>
                <p className="tabular-nums">
                  <span className="text-[#6B7280] dark:text-gray-400">Paid (Demo):</span> {formatINR(totalSpent)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setTab('settings')}
                className="mt-4 text-xs font-medium text-[#7C3AED] dark:text-[#C4B5FD] hover:underline cursor-pointer"
              >
                Edit profile settings
              </button>
            </section>
          </div>

          <div>
            <h2 className="font-display text-2xl font-semibold text-[#1F2937] dark:text-white mb-1">
              Recommended for You
            </h2>
            <p className="text-xs text-[#6B7280] dark:text-gray-400 mb-5">{recommended.reason}</p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {recommended.vendors.map((vendor) => (
                <VendorCard key={vendor.id} vendor={vendor} />
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Bookings */}
      {tab === 'bookings' && (
        <div className="bg-white dark:bg-[#161923] border border-gray-200 dark:border-white/10 rounded-xl overflow-hidden">
          {myBookings.length === 0 ? (
            <div className="p-10 text-center">
              <p className="text-sm text-[#6B7280] dark:text-gray-400">
                You have no bookings yet. Explore vendors to plan your wedding.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-gray-200 dark:border-white/10 text-xs text-[#6B7280] dark:text-gray-400">
                  <tr>
                    <th className="py-3 px-4 font-medium">Booking</th>
                    <th className="py-3 px-4 font-medium">Vendor / Package</th>
                    <th className="py-3 px-4 font-medium">Event Date</th>
                    <th className="py-3 px-4 font-medium text-right">Amount</th>
                    <th className="py-3 px-4 font-medium">Status</th>
                    <th className="py-3 px-4 font-medium">Payment</th>
                    <th className="py-3 px-4 font-medium text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-white/5 tabular-nums">
                  {myBookings.map((b) => {
                    const alreadyReviewed = db.reviews.some((r) => r.bookingId === b.id);
                    const canPay =
                      b.paymentStatus !== 'paid' &&
                      (b.status === 'pending' || b.status === 'confirmed');
                    const canCancel = b.status === 'pending' || b.status === 'confirmed';
                    const canReview = b.status === 'completed' && !alreadyReviewed;

                    return (
                      <tr key={b.id} className="hover:bg-gray-50 dark:hover:bg-white/5">
                        <td className="py-3.5 px-4 font-medium text-[#1F2937] dark:text-white whitespace-nowrap">
                          {b.id}
                        </td>
                        <td className="py-3.5 px-4">
                          <button
                            type="button"
                            onClick={() => navigate({ page: 'vendor-details', vendorId: b.vendorId })}
                            className="font-medium text-[#1F2937] dark:text-gray-100 hover:text-[#7C3AED] dark:hover:text-[#C4B5FD] cursor-pointer text-left"
                          >
                            {b.vendorName}
                          </button>
                          <p className="text-xs text-[#6B7280] dark:text-gray-400">{b.packageName}</p>
                        </td>
                        <td className="py-3.5 px-4 text-[#6B7280] dark:text-gray-400 whitespace-nowrap">
                          {formatDate(b.weddingDate)}
                        </td>
                        <td className="py-3.5 px-4 text-right font-medium text-[#1F2937] dark:text-white whitespace-nowrap">
                          {formatINR(b.totalEstimatedPrice)}
                        </td>
                        <td className={`py-3.5 px-4 font-medium whitespace-nowrap ${getBookingStatusColorClass(b.status)}`}>
                          {getBookingStatusLabel(b.status)}
                        </td>
                        <td className={`py-3.5 px-4 font-medium whitespace-nowrap ${getPaymentStatusColorClass(b.paymentStatus)}`}>
                          {getPaymentStatusLabel(b.paymentStatus)}
                        </td>
                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-3 text-xs font-medium">
                            {canPay && (
                              <button
                                type="button"
                                onClick={() => setPayBooking(b)}
                                className="text-[#7C3AED] dark:text-[#C4B5FD] hover:underline cursor-pointer"
                              >
                                Pay (Demo)
                              </button>
                            )}
                            {canReview && (
                              <button
                                type="button"
                                onClick={() => openNewReview(b)}
                                className="text-[#16A34A] dark:text-emerald-400 hover:underline cursor-pointer"
                              >
                                Review
                              </button>
                            )}
                            {canCancel && (
                              <button
                                type="button"
                                onClick={() => setCancelTarget(b.id)}
                                className="text-[#DC2626] dark:text-rose-400 hover:underline cursor-pointer"
                              >
                                Cancel
                              </button>
                            )}
                            {!canPay && !canCancel && !canReview && (
                              <span className="text-[#6B7280] dark:text-gray-500">
                                {alreadyReviewed ? 'Reviewed' : '—'}
                              </span>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Favorites */}
      {tab === 'favorites' && (
        <div>
          {favoriteVendors.length === 0 ? (
            <div className="bg-white dark:bg-[#161923] border border-gray-200 dark:border-white/10 rounded-xl p-10 text-center">
              <p className="text-sm text-[#6B7280] dark:text-gray-400">
                No saved vendors yet. Click the heart icon on any vendor to shortlist them here.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {favoriteVendors.map((v) => (
                <VendorCard key={v.id} vendor={v} />
              ))}
            </div>
          )}
        </div>
      )}

      {/* Compare */}
      {tab === 'compare' && (
        <div className="space-y-4">
          {comparedVendors.length > 0 && (
            <div className="flex items-center justify-between gap-4">
              <p className="text-xs text-[#6B7280] dark:text-gray-400 tabular-nums">
                Comparing {comparedVendors.length} vendor{comparedVendors.length === 1 ? '' : 's'} (select 2–4 to highlight differences).
              </p>
              <button
                type="button"
                onClick={clearCompare}
                className="text-xs font-medium text-[#DC2626] hover:underline cursor-pointer"
              >
                Clear comparison
              </button>
            </div>
          )}
          {comparedVendors.length === 0 ? (
            <div className="bg-white dark:bg-[#161923] border border-gray-200 dark:border-white/10 rounded-xl p-10 text-center">
              <p className="text-sm text-[#6B7280] dark:text-gray-400">
                Click the Compare icon on any vendor card to compare up to 4 vendors side by side.
              </p>
            </div>
          ) : (
            <div className="bg-white dark:bg-[#161923] border border-gray-200 dark:border-white/10 rounded-xl overflow-x-auto">
              <table className="w-full text-left text-sm min-w-[640px]">
                <thead className="border-b border-gray-200 dark:border-white/10 text-xs text-[#6B7280] dark:text-gray-400">
                  <tr>
                    <th className="py-3 px-4 font-medium w-40">Attribute</th>
                    {comparedVendors.map((v) => (
                      <th key={v.id} className="py-3 px-4 font-medium">
                        <div className="space-y-2">
                          <MediaFrame
                            imageKey={v.coverImageKey}
                            alt={v.businessName}
                            className="aspect-[16/10] w-full max-w-[180px] rounded-lg"
                          />
                          <div className="flex items-center justify-between gap-2">
                            <button
                              type="button"
                              onClick={() => navigate({ page: 'vendor-details', vendorId: v.id })}
                              className="font-display text-base font-semibold text-[#1F2937] dark:text-white hover:text-[#7C3AED] text-left cursor-pointer"
                            >
                              {v.businessName}
                            </button>
                            <button
                              type="button"
                              onClick={() => toggleCompare(v.id)}
                              className="text-[11px] text-[#DC2626] hover:underline cursor-pointer shrink-0"
                            >
                              Remove
                            </button>
                          </div>
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-white/5 tabular-nums">
                  <tr>
                    <td className="py-3 px-4 text-xs text-[#6B7280] dark:text-gray-400">Category</td>
                    {comparedVendors.map((v) => (
                      <td key={v.id} className="py-3 px-4">{v.categoryName}</td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 px-4 text-xs text-[#6B7280] dark:text-gray-400">Location</td>
                    {comparedVendors.map((v) => (
                      <td key={v.id} className="py-3 px-4">{v.area}, {v.city}</td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 px-4 text-xs text-[#6B7280] dark:text-gray-400">Starting Price</td>
                    {comparedVendors.map((v) => {
                      const isBest = lowestPrice !== null && v.startingPrice === lowestPrice;
                      return (
                        <td
                          key={v.id}
                          className={`py-3 px-4 font-semibold ${
                            isBest ? 'text-[#16A34A] dark:text-emerald-400' : ''
                          }`}
                        >
                          {formatINR(v.startingPrice)}
                          {isBest ? ' (Lowest)' : ''}
                        </td>
                      );
                    })}
                  </tr>
                  <tr>
                    <td className="py-3 px-4 text-xs text-[#6B7280] dark:text-gray-400">Rating</td>
                    {comparedVendors.map((v) => {
                      const isBest = highestRating !== null && v.rating === highestRating && v.rating > 0;
                      return (
                        <td
                          key={v.id}
                          className={`py-3 px-4 font-medium ${
                            isBest ? 'text-[#16A34A] dark:text-emerald-400' : ''
                          }`}
                        >
                          {v.rating > 0 ? `${v.rating.toFixed(1)} (${v.reviewCount})` : 'New'}
                          {isBest ? ' (Highest)' : ''}
                        </td>
                      );
                    })}
                  </tr>
                  <tr>
                    <td className="py-3 px-4 text-xs text-[#6B7280] dark:text-gray-400">Availability</td>
                    {comparedVendors.map((v) => (
                      <td key={v.id} className="py-3 px-4">
                        {getAvailabilityLabel(v.availabilityStatus)}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 px-4 text-xs text-[#6B7280] dark:text-gray-400">Services</td>
                    {comparedVendors.map((v) => {
                      const sCount = db.services.filter((s) => s.vendorId === v.id).length;
                      const pCount = db.packages.filter((p) => p.vendorId === v.id).length;
                      return (
                        <td key={v.id} className="py-3 px-4 text-xs text-[#6B7280] dark:text-gray-300">
                          {sCount} services · {pCount} packages
                        </td>
                      );
                    })}
                  </tr>
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Reviews */}
      {tab === 'reviews' && (
        <div className="space-y-4">
          {myReviews.length === 0 ? (
            <div className="bg-white dark:bg-[#161923] border border-gray-200 dark:border-white/10 rounded-xl p-10 text-center">
              <p className="text-sm text-[#6B7280] dark:text-gray-400">
                You have not submitted any reviews yet. Once a booking is marked Completed, click Review in My Bookings.
              </p>
            </div>
          ) : (
            myReviews.map((r) => {
              const vendor = db.vendors.find((v) => v.id === r.vendorId);
              return (
                <div
                  key={r.id}
                  className="bg-white dark:bg-[#161923] border border-gray-200 dark:border-white/10 rounded-xl p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4"
                >
                  <div>
                    <p className="text-xs text-[#6B7280] dark:text-gray-400 tabular-nums">
                      {vendor?.businessName ?? r.vendorId} · {r.rating}/5 stars · {formatDate(r.createdAt)}
                    </p>
                    <p className="text-sm font-semibold text-[#1F2937] dark:text-white mt-1">
                      {r.title}
                    </p>
                    <p className="text-sm text-[#4B5563] dark:text-gray-300 mt-1.5">
                      {r.description}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0 text-xs font-medium">
                    <button
                      type="button"
                      onClick={() => openEditReview(r)}
                      className="text-[#7C3AED] dark:text-[#C4B5FD] hover:underline cursor-pointer"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteReviewTarget(r.id)}
                      className="inline-flex items-center gap-1 text-[#DC2626] hover:underline cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Delete
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Reports */}
      {tab === 'reports' && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
            <h2 className="font-display text-2xl font-semibold text-[#1F2937] dark:text-white">
              Booking & Spending Summary
            </h2>
            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={handleExportBookings}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-gray-200 dark:border-white/15 bg-white dark:bg-[#161923] text-xs font-medium cursor-pointer"
              >
                <Download className="w-4 h-4" />
                Export CSV
              </button>
              <button
                type="button"
                onClick={() => printElement('VendorHub-Customer-Report')}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#7C3AED] text-white text-xs font-medium cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                Print Report
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 tabular-nums">
            <div className="bg-white dark:bg-[#161923] border border-gray-200 dark:border-white/10 rounded-xl p-5">
              <p className="text-xs text-[#6B7280] dark:text-gray-400">Active Booking Value</p>
              <p className="font-display text-2xl font-semibold mt-1">{formatINR(totalEstimated)}</p>
            </div>
            <div className="bg-white dark:bg-[#161923] border border-gray-200 dark:border-white/10 rounded-xl p-5">
              <p className="text-xs text-[#6B7280] dark:text-gray-400">Simulated Amount Paid</p>
              <p className="font-display text-2xl font-semibold text-[#16A34A] dark:text-emerald-400 mt-1">
                {formatINR(totalSpent)}
              </p>
            </div>
            <div className="bg-white dark:bg-[#161923] border border-gray-200 dark:border-white/10 rounded-xl p-5">
              <p className="text-xs text-[#6B7280] dark:text-gray-400">Total Bookings</p>
              <p className="font-display text-2xl font-semibold mt-1">{myBookings.length}</p>
            </div>
          </div>
        </div>
      )}

      {/* Profile Settings */}
      {tab === 'settings' && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            updateProfile({ name, phone, city });
          }}
          className="max-w-lg bg-white dark:bg-[#161923] border border-gray-200 dark:border-white/10 rounded-xl p-6 space-y-4"
        >
          <h2 className="font-display text-xl font-semibold text-[#1F2937] dark:text-white">
            Profile Settings
          </h2>
          <div>
            <label className="block text-xs font-medium text-[#374151] dark:text-gray-300 mb-1.5">
              Full Name
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-gray-200 dark:border-white/15 bg-[#F9FAFB] dark:bg-[#0E1017] text-sm text-[#1F2937] dark:text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#374151] dark:text-gray-300 mb-1.5">
              Phone
            </label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-gray-200 dark:border-white/15 bg-[#F9FAFB] dark:bg-[#0E1017] text-sm text-[#1F2937] dark:text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#374151] dark:text-gray-300 mb-1.5">
              Preferred City
            </label>
            <select
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-gray-200 dark:border-white/15 bg-[#F9FAFB] dark:bg-[#0E1017] text-sm text-[#1F2937] dark:text-white"
            >
              {INDIAN_CITIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <button
            type="submit"
            className="px-5 py-2.5 rounded-lg bg-[#7C3AED] hover:bg-[#6D28D9] text-white text-sm font-medium cursor-pointer"
          >
            Save changes
          </button>
        </form>
      )}

      {/* Modals */}
      <ConfirmDialog
        open={Boolean(cancelTarget)}
        title="Cancel booking request?"
        description="This will cancel your booking and free the reserved date on the vendor calendar."
        confirmLabel="Cancel booking"
        onCancel={() => setCancelTarget(null)}
        onConfirm={() => {
          if (cancelTarget) cancelBooking(cancelTarget);
          setCancelTarget(null);
        }}
      />

      <ConfirmDialog
        open={Boolean(deleteReviewTarget)}
        title="Delete review?"
        description="Your rating and comment will be permanently removed and the vendor's average rating will update."
        confirmLabel="Delete review"
        onCancel={() => setDeleteReviewTarget(null)}
        onConfirm={() => {
          if (deleteReviewTarget) deleteReview(deleteReviewTarget);
          setDeleteReviewTarget(null);
        }}
      />

      {payBooking && payVendor && (
        <BookingModal
          open={true}
          vendor={payVendor}
          initialBookingForPayment={payBooking}
          onClose={() => setPayBooking(null)}
        />
      )}

      {(reviewBooking || editingReview) && (
        <div
          className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleReviewSubmit}
            className="bg-white dark:bg-[#161923] border border-gray-200 dark:border-white/10 rounded-xl max-w-md w-full p-6 space-y-4 shadow-xl"
          >
            <h2 className="font-display text-xl font-semibold text-[#1F2937] dark:text-white">
              {editingReview ? 'Edit Your Review' : `Review ${reviewBooking?.vendorName}`}
            </h2>
            {reviewError && <p className="text-xs text-[#DC2626]">{reviewError}</p>}
            <div className="flex items-center gap-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setReviewRating(star)}
                  className="cursor-pointer"
                >
                  <Star
                    className={`w-6 h-6 ${
                      star <= reviewRating
                        ? 'text-[#F59E0B] fill-[#F59E0B]'
                        : 'text-gray-300 dark:text-gray-600'
                    }`}
                  />
                </button>
              ))}
            </div>
            <input
              type="text"
              required
              value={reviewTitle}
              onChange={(e) => setReviewTitle(e.target.value)}
              placeholder="Review headline"
              className="w-full px-3.5 py-2 rounded-lg border border-gray-200 dark:border-white/15 bg-[#F9FAFB] dark:bg-[#0E1017] text-sm"
            />
            <textarea
              rows={3}
              required
              value={reviewDesc}
              onChange={(e) => setReviewDesc(e.target.value)}
              placeholder="Share details of your experience"
              className="w-full px-3.5 py-2 rounded-lg border border-gray-200 dark:border-white/15 bg-[#F9FAFB] dark:bg-[#0E1017] text-sm"
            />
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  setReviewBooking(null);
                  setEditingReview(null);
                }}
                className="px-4 py-2 rounded-lg border border-gray-200 dark:border-white/15 text-sm cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-[#7C3AED] text-white text-sm font-medium cursor-pointer"
              >
                {editingReview ? 'Update Review' : 'Submit Review'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
