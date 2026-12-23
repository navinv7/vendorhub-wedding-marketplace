import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Printer, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  formatDate,
  formatINR,
  getPaymentMethodLabel,
  printElement,
} from '../../lib/helpers';
import type { Booking, PaymentMethod, PaymentRecord, Vendor } from '../../types/marketplace';
import { AvailabilityCalendar } from '../common/AvailabilityCalendar';

interface BookingModalProps {
  open: boolean;
  vendor: Vendor;
  initialPackageId?: string;
  initialBookingForPayment?: Booking | null;
  onClose: () => void;
}

type Step = 'details' | 'summary' | 'payment' | 'receipt';

export function BookingModal({
  open,
  vendor,
  initialPackageId,
  initialBookingForPayment,
  onClose,
}: BookingModalProps) {
  const { db, currentUser, navigate, createBooking, simulatePayment } = useApp();

  const services = useMemo(
    () => db.services.filter((s) => s.vendorId === vendor.id),
    [db.services, vendor.id]
  );
  const packages = useMemo(
    () => db.packages.filter((p) => p.vendorId === vendor.id),
    [db.packages, vendor.id]
  );

  const [step, setStep] = useState<Step>(initialBookingForPayment ? 'payment' : 'details');
  const [selectedServiceId, setSelectedServiceId] = useState(services[0]?.id ?? '');
  const [selectedPackageId, setSelectedPackageId] = useState(
    initialPackageId || packages[0]?.id || ''
  );
  const [weddingDate, setWeddingDate] = useState('');
  const [eventLocation, setEventLocation] = useState(`${vendor.area}, ${vendor.city}`);
  const [guestCount, setGuestCount] = useState('250');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');

  const [createdBooking, setCreatedBooking] = useState<Booking | null>(
    initialBookingForPayment ?? null
  );
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('upi');
  const [paymentResult, setPaymentResult] = useState<PaymentRecord | null>(null);

  useEffect(() => {
    if (!open) return;
    setStep(initialBookingForPayment ? 'payment' : 'details');
    setSelectedServiceId(services[0]?.id ?? '');
    setSelectedPackageId(initialPackageId || packages[0]?.id || '');
    setWeddingDate('');
    setEventLocation(`${vendor.area}, ${vendor.city}`);
    setGuestCount('250');
    setNotes('');
    setError('');
    setCreatedBooking(initialBookingForPayment ?? null);
    setPaymentMethod('upi');
    setPaymentResult(null);
  }, [open, initialBookingForPayment, initialPackageId, vendor.id, vendor.area, vendor.city, services, packages]);

  if (!open) return null;

  const chosenService = services.find((s) => s.id === selectedServiceId);
  const chosenPackage = packages.find((p) => p.id === selectedPackageId);

  const estimatedTotal = chosenPackage
    ? chosenPackage.price
    : chosenService
    ? chosenService.price
    : vendor.startingPrice;

  const handleGoToSummary = () => {
    setError('');
    if (!currentUser) {
      onClose();
      navigate({ page: 'login' });
      return;
    }
    if (!weddingDate) {
      setError('Please select an available wedding date on the calendar.');
      return;
    }
    if (!eventLocation.trim()) {
      setError('Please enter the event location.');
      return;
    }
    const guests = Number(guestCount);
    if (Number.isNaN(guests) || guests < 1) {
      setError('Guest count must be at least 1.');
      return;
    }
    setStep('summary');
  };

  const handleConfirmBooking = () => {
    setError('');
    const res = createBooking({
      vendorId: vendor.id,
      serviceId: chosenService?.id,
      service: chosenService?.name ?? `${vendor.categoryName} Service`,
      packageId: chosenPackage?.id,
      packageName: chosenPackage?.name ?? 'Standard Package',
      weddingDate,
      eventLocation,
      guestCount: Number(guestCount),
      additionalRequirements: notes,
      totalEstimatedPrice: estimatedTotal,
    });
    if (!res.ok || !res.data) {
      setError(res.error || 'Unable to confirm booking.');
      return;
    }
    setCreatedBooking(res.data);
    setStep('payment');
  };

  const handlePayment = (outcome: 'success' | 'failed') => {
    if (!createdBooking) return;
    setError('');
    const res = simulatePayment(createdBooking.id, paymentMethod, outcome);
    if (!res.ok || !res.data) {
      setError(res.error || 'Unable to process simulation.');
      return;
    }
    setPaymentResult(res.data);
    if (outcome === 'success') {
      setCreatedBooking({
        ...createdBooking,
        paymentStatus: 'paid',
        paymentId: res.data.id,
      });
      setStep('receipt');
    } else {
      setCreatedBooking({
        ...createdBooking,
        paymentStatus: 'failed',
        paymentId: res.data.id,
      });
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="bg-white dark:bg-[#161923] border border-gray-200 dark:border-white/10 rounded-2xl max-w-2xl w-full max-h-[92vh] overflow-y-auto p-6 sm:p-7 shadow-xl">
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-gray-100 dark:border-white/10">
          <div>
            <p className="text-xs text-[#6B7280] dark:text-gray-400">
              {vendor.businessName} · {vendor.city}
            </p>
            <h2 className="font-display text-2xl font-semibold text-[#1F2937] dark:text-white mt-0.5">
              {step === 'details' && 'Request Booking'}
              {step === 'summary' && 'Review Booking Summary'}
              {step === 'payment' && 'Payment Simulation (Demo)'}
              {step === 'receipt' && 'Booking & Payment Receipt'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close booking dialog"
            className="p-2 rounded-lg text-[#6B7280] hover:bg-gray-100 dark:hover:bg-white/10 cursor-pointer print:hidden"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Step Indicator */}
        <div className="flex items-center gap-2 text-xs text-[#6B7280] dark:text-gray-400 my-4 print:hidden">
          {(['details', 'summary', 'payment', 'receipt'] as Step[]).map((s, idx) => (
            <span
              key={s}
              className={`capitalize ${
                step === s ? 'font-semibold text-[#7C3AED] dark:text-[#C4B5FD]' : ''
              }`}
            >
              {idx + 1}. {s}
              {idx < 3 && <span className="ml-2 text-gray-300 dark:text-gray-600">/</span>}
            </span>
          ))}
        </div>

        {error && (
          <div
            role="alert"
            className="mb-4 p-3 rounded-lg bg-[#FEF2F2] dark:bg-rose-950/30 border border-[#DC2626]/30 text-xs text-[#DC2626] dark:text-rose-300"
          >
            {error}
          </div>
        )}

        {/* Step 1: Details */}
        {step === 'details' && (
          <div className="space-y-5">
            {services.length > 0 && (
              <div>
                <label className="block text-xs font-medium text-[#374151] dark:text-gray-300 mb-1.5">
                  Select Service
                </label>
                <select
                  value={selectedServiceId}
                  onChange={(e) => setSelectedServiceId(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-gray-200 dark:border-white/15 bg-[#F9FAFB] dark:bg-[#0E1017] text-sm text-[#1F2937] dark:text-white"
                >
                  {services.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({formatINR(s.price)})
                    </option>
                  ))}
                </select>
              </div>
            )}

            {packages.length > 0 && (
              <div>
                <label className="block text-xs font-medium text-[#374151] dark:text-gray-300 mb-1.5">
                  Select Pricing Package
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {packages.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setSelectedPackageId(p.id)}
                      className={`text-left p-3.5 rounded-xl border transition-colors cursor-pointer ${
                        selectedPackageId === p.id
                          ? 'border-[#7C3AED] bg-[#EDE7FF]/50 dark:bg-[#7C3AED]/15'
                          : 'border-gray-200 dark:border-white/15 hover:border-[#7C3AED]/50'
                      }`}
                    >
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="text-sm font-semibold text-[#1F2937] dark:text-white">
                          {p.name}
                        </span>
                        <span className="text-sm font-semibold text-[#7C3AED] dark:text-[#C4B5FD] tabular-nums">
                          {formatINR(p.price)}
                        </span>
                      </div>
                      <p className="text-xs text-[#6B7280] dark:text-gray-400 mt-1 line-clamp-2">
                        {p.description}
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-[#374151] dark:text-gray-300 mb-1.5">
                Select Event Date (Unavailable &amp; booked dates are disabled)
              </label>
              <AvailabilityCalendar
                vendorId={vendor.id}
                entries={db.availability}
                mode="select"
                selectedDate={weddingDate}
                onSelectDate={(d) => {
                  setWeddingDate(d);
                  setError('');
                }}
              />
              {weddingDate && (
                <p className="text-xs text-[#16A34A] dark:text-emerald-400 mt-2 font-medium">
                  Selected date: {formatDate(weddingDate)}
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#374151] dark:text-gray-300 mb-1.5">
                  Event Location *
                </label>
                <input
                  type="text"
                  value={eventLocation}
                  onChange={(e) => setEventLocation(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-gray-200 dark:border-white/15 bg-[#F9FAFB] dark:bg-[#0E1017] text-sm text-[#1F2937] dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#374151] dark:text-gray-300 mb-1.5">
                  Guest Count *
                </label>
                <input
                  type="number"
                  min={1}
                  value={guestCount}
                  onChange={(e) => setGuestCount(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-gray-200 dark:border-white/15 bg-[#F9FAFB] dark:bg-[#0E1017] text-sm text-[#1F2937] dark:text-white tabular-nums"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#374151] dark:text-gray-300 mb-1.5">
                Additional Requirements (Optional)
              </label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Share timings, color themes, dietary notes, or setup requests"
                className="w-full px-3.5 py-2.5 rounded-lg border border-gray-200 dark:border-white/15 bg-[#F9FAFB] dark:bg-[#0E1017] text-sm text-[#1F2937] dark:text-white"
              />
            </div>

            <div className="pt-4 border-t border-gray-100 dark:border-white/10 flex items-center justify-between gap-4">
              <div>
                <p className="text-xs text-[#6B7280] dark:text-gray-400">Estimated total</p>
                <p className="text-xl font-semibold text-[#1F2937] dark:text-white tabular-nums">
                  {formatINR(estimatedTotal)}
                </p>
              </div>
              <button
                type="button"
                onClick={handleGoToSummary}
                className="px-5 py-2.5 rounded-lg bg-[#7C3AED] hover:bg-[#6D28D9] text-white text-sm font-medium cursor-pointer"
              >
                {currentUser ? 'Review Summary' : 'Sign in to Book'}
              </button>
            </div>
          </div>
        )}

        {/* Step 2: Summary */}
        {step === 'summary' && (
          <div className="space-y-5">
            <div className="bg-[#F9FAFB] dark:bg-[#0E1017] border border-gray-200 dark:border-white/10 rounded-xl p-5 space-y-3 text-sm tabular-nums">
              <div className="flex justify-between gap-4">
                <span className="text-[#6B7280] dark:text-gray-400">Vendor</span>
                <span className="font-medium text-[#1F2937] dark:text-white">{vendor.businessName}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-[#6B7280] dark:text-gray-400">Service</span>
                <span className="font-medium text-[#1F2937] dark:text-white text-right">
                  {chosenService?.name ?? `${vendor.categoryName} Service`}
                </span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-[#6B7280] dark:text-gray-400">Package</span>
                <span className="font-medium text-[#1F2937] dark:text-white">
                  {chosenPackage?.name ?? 'Standard Package'}
                </span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-[#6B7280] dark:text-gray-400">Wedding Date</span>
                <span className="font-medium text-[#1F2937] dark:text-white">
                  {formatDate(weddingDate)}
                </span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-[#6B7280] dark:text-gray-400">Event Location</span>
                <span className="font-medium text-[#1F2937] dark:text-white text-right">
                  {eventLocation}
                </span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-[#6B7280] dark:text-gray-400">Guests</span>
                <span className="font-medium text-[#1F2937] dark:text-white">{guestCount}</span>
              </div>
              {notes && (
                <div className="pt-2 border-t border-gray-200 dark:border-white/10">
                  <p className="text-xs text-[#6B7280] dark:text-gray-400">Additional notes</p>
                  <p className="text-xs text-[#1F2937] dark:text-gray-200 mt-1">{notes}</p>
                </div>
              )}
              <div className="pt-3 border-t border-gray-200 dark:border-white/10 flex justify-between items-baseline">
                <span className="font-semibold text-[#1F2937] dark:text-white">Estimated Total</span>
                <span className="text-xl font-semibold text-[#7C3AED] dark:text-[#C4B5FD]">
                  {formatINR(estimatedTotal)}
                </span>
              </div>
            </div>

            <div className="flex justify-between gap-3">
              <button
                type="button"
                onClick={() => setStep('details')}
                className="px-4 py-2.5 rounded-lg border border-gray-200 dark:border-white/15 text-sm font-medium text-[#1F2937] dark:text-white cursor-pointer"
              >
                Edit Details
              </button>
              <button
                type="button"
                onClick={handleConfirmBooking}
                className="px-5 py-2.5 rounded-lg bg-[#7C3AED] hover:bg-[#6D28D9] text-white text-sm font-medium cursor-pointer"
              >
                Confirm Booking Request
              </button>
            </div>
          </div>
        )}

        {/* Step 3: Payment Simulation */}
        {step === 'payment' && createdBooking && (
          <div className="space-y-5">
            <div className="p-4 rounded-xl bg-[#EDE7FF]/60 dark:bg-[#7C3AED]/15 border border-[#8B5CF6]/30 text-xs text-[#4C1D95] dark:text-[#DDD6FE] leading-relaxed">
              <strong>Demo Payment Simulation:</strong> No real money is charged. We never ask for card numbers, CVVs, UPI PINs, OTPs, or banking passwords.
            </div>

            <div className="bg-[#F9FAFB] dark:bg-[#0E1017] border border-gray-200 dark:border-white/10 rounded-xl p-4 flex items-center justify-between gap-4 tabular-nums">
              <div>
                <p className="text-xs text-[#6B7280] dark:text-gray-400">
                  Booking {createdBooking.id}
                </p>
                <p className="text-sm font-medium text-[#1F2937] dark:text-white mt-0.5">
                  {createdBooking.packageName}
                </p>
              </div>
              <p className="text-xl font-semibold text-[#1F2937] dark:text-white">
                {formatINR(createdBooking.totalEstimatedPrice)}
              </p>
            </div>

            <div>
              <p className="text-xs font-medium text-[#374151] dark:text-gray-300 mb-2">
                Choose a Demo Payment Method
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {(['upi', 'card', 'netbanking'] as PaymentMethod[]).map((method) => (
                  <button
                    key={method}
                    type="button"
                    onClick={() => setPaymentMethod(method)}
                    className={`py-3 px-3 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                      paymentMethod === method
                        ? 'border-[#7C3AED] bg-[#EDE7FF]/60 dark:bg-[#7C3AED]/20 text-[#5B21B6] dark:text-[#DDD6FE]'
                        : 'border-gray-200 dark:border-white/15 text-[#1F2937] dark:text-gray-200'
                    }`}
                  >
                    {getPaymentMethodLabel(method)}
                  </button>
                ))}
              </div>
            </div>

            {paymentResult?.status === 'failed' && (
              <div className="p-3 rounded-lg bg-[#FEF2F2] dark:bg-rose-950/30 border border-[#DC2626]/30 text-xs text-[#DC2626] dark:text-rose-300">
                Simulated failure recorded ({paymentResult.transactionId}). Retry with success simulation or pay later from your dashboard.
              </div>
            )}

            <div className="pt-2 flex flex-col sm:flex-row justify-between gap-3">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 rounded-lg border border-gray-200 dark:border-white/15 text-sm font-medium text-[#1F2937] dark:text-white cursor-pointer"
              >
                Pay Later
              </button>
              <div className="flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={() => handlePayment('failed')}
                  className="px-4 py-2.5 rounded-lg border border-[#DC2626]/40 text-[#DC2626] dark:text-rose-300 text-sm font-medium hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer"
                >
                  Simulate Failure
                </button>
                <button
                  type="button"
                  onClick={() => handlePayment('success')}
                  className="px-5 py-2.5 rounded-lg bg-[#16A34A] hover:bg-emerald-700 text-white text-sm font-medium cursor-pointer"
                >
                  Simulate Success
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Step 4: Printable Receipt */}
        {step === 'receipt' && createdBooking && paymentResult && (
          <div className="space-y-5">
            <div className="flex items-center gap-3 text-[#16A34A] dark:text-emerald-400">
              <CheckCircle2 className="w-6 h-6 shrink-0" />
              <div>
                <p className="text-sm font-semibold">Demo payment recorded</p>
                <p className="text-xs text-[#6B7280] dark:text-gray-400">
                  Simulated receipt — no real transaction occurred.
                </p>
              </div>
            </div>

            <div className="border border-gray-200 dark:border-white/10 rounded-xl p-5 space-y-2.5 text-sm tabular-nums bg-[#F9FAFB] dark:bg-[#0E1017]">
              <div className="flex justify-between gap-4">
                <span className="text-[#6B7280] dark:text-gray-400">Transaction ID</span>
                <span className="font-mono font-medium text-[#1F2937] dark:text-white">
                  {paymentResult.transactionId}
                </span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-[#6B7280] dark:text-gray-400">Booking ID</span>
                <span className="font-medium text-[#1F2937] dark:text-white">
                  {createdBooking.id}
                </span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-[#6B7280] dark:text-gray-400">Vendor</span>
                <span className="font-medium text-[#1F2937] dark:text-white">
                  {createdBooking.vendorName}
                </span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-[#6B7280] dark:text-gray-400">Event Date</span>
                <span className="font-medium text-[#1F2937] dark:text-white">
                  {formatDate(createdBooking.weddingDate)}
                </span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-[#6B7280] dark:text-gray-400">Payment Method</span>
                <span className="font-medium text-[#1F2937] dark:text-white">
                  {getPaymentMethodLabel(paymentResult.method)}
                </span>
              </div>
              <div className="flex justify-between gap-4 pt-3 border-t border-gray-200 dark:border-white/10">
                <span className="font-semibold text-[#1F2937] dark:text-white">Amount (Simulated)</span>
                <span className="text-lg font-semibold text-[#16A34A] dark:text-emerald-400">
                  {formatINR(paymentResult.amount)}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap justify-between gap-3 print:hidden">
              <button
                type="button"
                onClick={() => printElement(`VendorHub-Receipt-${createdBooking.id}`)}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-gray-200 dark:border-white/15 text-sm font-medium text-[#1F2937] dark:text-white cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                Print Receipt
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  navigate({ page: 'dashboard', tab: 'bookings' });
                }}
                className="px-5 py-2.5 rounded-lg bg-[#7C3AED] hover:bg-[#6D28D9] text-white text-sm font-medium cursor-pointer"
              >
                View My Bookings
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
