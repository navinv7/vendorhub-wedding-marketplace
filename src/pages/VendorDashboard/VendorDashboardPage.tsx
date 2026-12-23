import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Download, Plus, Printer, Trash2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  exportToCsv,
  formatDate,
  formatINR,
  getApprovalStatusColorClass,
  getApprovalStatusLabel,
  getBookingStatusColorClass,
  getBookingStatusLabel,
  printElement,
} from '../../lib/helpers';
import { AvailabilityCalendar } from '../../components/common/AvailabilityCalendar';
import { HorizontalBarChart } from '../../components/common/AnalyticsCharts';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { VendorFormModal } from '../../components/modals/VendorFormModal';
import type { PricingPackage, ServiceItem, Vendor } from '../../types/marketplace';

type VendorTab =
  | 'overview'
  | 'listings'
  | 'services'
  | 'packages'
  | 'availability'
  | 'bookings'
  | 'reviews'
  | 'reports';

const VALID_TABS: VendorTab[] = [
  'overview',
  'listings',
  'services',
  'packages',
  'availability',
  'bookings',
  'reviews',
  'reports',
];

export function VendorDashboardPage({ initialTab }: { initialTab?: string }) {
  const {
    db,
    currentUser,
    navigate,
    deleteVendor,
    toggleVendorActive,
    addService,
    updateService,
    deleteService,
    addPackage,
    updatePackage,
    deletePackage,
    setDateAvailability,
    updateBookingStatus,
  } = useApp();

  const [tab, setTab] = useState<VendorTab>(
    initialTab && VALID_TABS.includes(initialTab as VendorTab)
      ? (initialTab as VendorTab)
      : 'overview'
  );

  useEffect(() => {
    if (initialTab && VALID_TABS.includes(initialTab as VendorTab)) {
      setTab(initialTab as VendorTab);
    }
  }, [initialTab]);

  const myVendors = useMemo(
    () =>
      currentUser
        ? db.vendors.filter((v) => v.ownerUserId === currentUser.id)
        : [],
    [currentUser, db.vendors]
  );

  const [selectedVendorId, setSelectedVendorId] = useState<string>('');
  useEffect(() => {
    if (!selectedVendorId && myVendors.length > 0) {
      setSelectedVendorId(myVendors[0].id);
    } else if (
      selectedVendorId &&
      !myVendors.some((v) => v.id === selectedVendorId) &&
      myVendors.length > 0
    ) {
      setSelectedVendorId(myVendors[0].id);
    }
  }, [myVendors, selectedVendorId]);

  // Modals
  const [vendorModalOpen, setVendorModalOpen] = useState(false);
  const [editingVendor, setEditingVendor] = useState<Vendor | null>(null);
  const [deleteVendorTarget, setDeleteVendorTarget] = useState<string | null>(null);

  // Service form state
  const [editingService, setEditingService] = useState<ServiceItem | null>(null);
  const [srvName, setSrvName] = useState('');
  const [srvDesc, setSrvDesc] = useState('');
  const [srvPrice, setSrvPrice] = useState('');
  const [srvUnit, setSrvUnit] = useState('per day');
  const [srvDuration, setSrvDuration] = useState('');

  // Package form state
  const [editingPackage, setEditingPackage] = useState<PricingPackage | null>(null);
  const [pkgName, setPkgName] = useState('');
  const [pkgDesc, setPkgDesc] = useState('');
  const [pkgPrice, setPkgPrice] = useState('');
  const [pkgIncluded, setPkgIncluded] = useState('');
  const [pkgCapacity, setPkgCapacity] = useState('');
  const [pkgDuration, setPkgDuration] = useState('');
  const [pkgPopular, setPkgPopular] = useState(false);

  if (!currentUser || currentUser.role !== 'vendor') {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center">
        <h1 className="font-display text-3xl font-semibold text-[#1F2937] dark:text-white">
          Vendor access required
        </h1>
        <p className="text-sm text-[#6B7280] dark:text-gray-400 mt-2">
          Sign in with a vendor account (e.g. vendor@vendorhub.com) to manage your listings.
        </p>
        <button
          type="button"
          onClick={() => navigate({ page: 'login' })}
          className="mt-6 px-5 py-2.5 rounded-lg bg-[#7C3AED] text-white text-sm font-medium cursor-pointer"
        >
          Sign in as Vendor
        </button>
      </div>
    );
  }

  const myVendorIds = myVendors.map((v) => v.id);
  const myBookings = db.bookings.filter((b) => myVendorIds.includes(b.vendorId));
  const myReviews = db.reviews.filter((r) => myVendorIds.includes(r.vendorId));
  const myServices = db.services.filter((s) => myVendorIds.includes(s.vendorId));
  const myPackages = db.packages.filter((p) => myVendorIds.includes(p.vendorId));

  const activeListings = myVendors.filter((v) => v.isActive && v.approvalStatus === 'approved').length;
  const pendingBookings = myBookings.filter((b) => b.status === 'pending').length;
  const confirmedBookings = myBookings.filter((b) => b.status === 'confirmed').length;
  const completedBookings = myBookings.filter((b) => b.status === 'completed').length;
  const simulatedRevenue = myBookings
    .filter((b) => b.paymentStatus === 'paid' && b.status !== 'cancelled')
    .reduce((sum, b) => sum + b.totalEstimatedPrice, 0);

  const ratedVendors = myVendors.filter((v) => v.rating > 0);
  const avgRating =
    ratedVendors.length > 0
      ? ratedVendors.reduce((sum, v) => sum + v.rating, 0) / ratedVendors.length
      : 0;

  const activeVendorId = selectedVendorId || myVendors[0]?.id || '';

  const resetServiceForm = () => {
    setEditingService(null);
    setSrvName('');
    setSrvDesc('');
    setSrvPrice('');
    setSrvUnit('per day');
    setSrvDuration('');
  };

  const handleSaveService = (e: FormEvent) => {
    e.preventDefault();
    if (!activeVendorId) return;
    const price = Number(srvPrice);
    if (editingService) {
      const res = updateService(editingService.id, {
        name: srvName,
        description: srvDesc,
        price,
        unit: srvUnit,
        duration: srvDuration,
      });
      if (res.ok) resetServiceForm();
    } else {
      const res = addService({
        vendorId: activeVendorId,
        name: srvName,
        description: srvDesc,
        price,
        unit: srvUnit,
        duration: srvDuration,
      });
      if (res.ok) resetServiceForm();
    }
  };

  const resetPackageForm = () => {
    setEditingPackage(null);
    setPkgName('');
    setPkgDesc('');
    setPkgPrice('');
    setPkgIncluded('');
    setPkgCapacity('');
    setPkgDuration('');
    setPkgPopular(false);
  };

  const handleSavePackage = (e: FormEvent) => {
    e.preventDefault();
    if (!activeVendorId) return;
    const price = Number(pkgPrice);
    const includedServices = pkgIncluded
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (editingPackage) {
      const res = updatePackage(editingPackage.id, {
        name: pkgName,
        description: pkgDesc,
        price,
        includedServices,
        guestCapacity: pkgCapacity,
        duration: pkgDuration,
        popular: pkgPopular,
      });
      if (res.ok) resetPackageForm();
    } else {
      const res = addPackage({
        vendorId: activeVendorId,
        name: pkgName,
        description: pkgDesc,
        price,
        includedServices,
        guestCapacity: pkgCapacity,
        duration: pkgDuration,
        popular: pkgPopular,
      });
      if (res.ok) resetPackageForm();
    }
  };

  const handleExportReport = () => {
    exportToCsv(
      'vendorhub-vendor-bookings.csv',
      ['Booking ID', 'Vendor', 'Customer', 'Package', 'Date', 'Guests', 'Amount INR', 'Status', 'Payment'],
      myBookings.map((b) => [
        b.id,
        b.vendorName,
        b.customerName,
        b.packageName,
        b.weddingDate,
        b.guestCount,
        b.totalEstimatedPrice,
        b.status,
        b.paymentStatus,
      ])
    );
  };

  const inputClass =
    'w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-white/15 bg-[#F9FAFB] dark:bg-[#0E1017] text-sm text-[#1F2937] dark:text-white';

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs text-[#6B7280] dark:text-gray-400">
            Vendor Dashboard · {currentUser.name}
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#1F2937] dark:text-white mt-1">
            Business Console
          </h1>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditingVendor(null);
            setVendorModalOpen(true);
          }}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#7C3AED] hover:bg-[#6D28D9] text-white text-sm font-medium whitespace-nowrap shrink-0 cursor-pointer print:hidden"
        >
          <Plus className="w-4 h-4" />
          Add Listing
        </button>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1 p-1 rounded-lg bg-[#F3F4F6] dark:bg-[#161923] border border-gray-200 dark:border-white/10 overflow-x-auto w-fit max-w-full print:hidden">
        {(
          [
            { id: 'overview', label: 'Overview' },
            { id: 'listings', label: `Listings (${myVendors.length})` },
            { id: 'services', label: `Services (${myServices.length})` },
            { id: 'packages', label: `Packages (${myPackages.length})` },
            { id: 'availability', label: 'Availability' },
            { id: 'bookings', label: `Bookings (${myBookings.length})` },
            { id: 'reviews', label: `Reviews (${myReviews.length})` },
            { id: 'reports', label: 'Reports' },
          ] as Array<{ id: VendorTab; label: string }>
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
        <div className="space-y-8">
          <div className="grid grid-cols-2 lg:grid-cols-6 gap-4">
            {[
              { label: 'Total Listings', value: myVendors.length },
              { label: 'Active Live', value: activeListings },
              { label: 'Pending Bookings', value: pendingBookings },
              { label: 'Confirmed', value: confirmedBookings },
              { label: 'Avg Rating', value: avgRating ? avgRating.toFixed(1) : '—' },
              { label: 'Simulated Revenue', value: formatINR(simulatedRevenue) },
            ].map((stat) => (
              <div
                key={stat.label}
                className="bg-white dark:bg-[#161923] border border-gray-200 dark:border-white/10 rounded-xl p-4"
              >
                <p className="text-xs text-[#6B7280] dark:text-gray-400">{stat.label}</p>
                <p className="font-display text-2xl font-semibold text-[#1F2937] dark:text-white mt-1.5 tabular-nums truncate">
                  {stat.value}
                </p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <HorizontalBarChart
              title="Bookings by Status"
              subtitle="Across your registered listings"
              data={[
                { label: 'Pending', value: pendingBookings },
                { label: 'Confirmed', value: confirmedBookings },
                { label: 'Completed', value: completedBookings },
                {
                  label: 'Cancelled',
                  value: myBookings.filter((b) => b.status === 'cancelled').length,
                },
              ]}
            />
            <HorizontalBarChart
              title="Profile Views"
              subtitle="Simulated listing impressions"
              data={myVendors.map((v) => ({ label: v.businessName, value: v.profileViews }))}
            />
          </div>
        </div>
      )}

      {/* Listings */}
      {tab === 'listings' && (
        <div className="bg-white dark:bg-[#161923] border border-gray-200 dark:border-white/10 rounded-xl overflow-x-auto">
          {myVendors.length === 0 ? (
            <div className="p-10 text-center">
              <p className="text-sm text-[#6B7280] dark:text-gray-400">
                No listings yet. Click Add Listing to submit your business for admin approval.
              </p>
            </div>
          ) : (
            <table className="w-full text-left text-sm min-w-[700px]">
              <thead className="border-b border-gray-200 dark:border-white/10 text-xs text-[#6B7280] dark:text-gray-400">
                <tr>
                  <th className="py-3 px-5 font-medium">Business</th>
                  <th className="py-3 px-4 font-medium">Category</th>
                  <th className="py-3 px-4 font-medium">City</th>
                  <th className="py-3 px-4 font-medium text-right">Starting Price</th>
                  <th className="py-3 px-4 font-medium">Approval</th>
                  <th className="py-3 px-4 font-medium">Active</th>
                  <th className="py-3 px-5 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-white/5 tabular-nums">
                {myVendors.map((v) => (
                  <tr key={v.id}>
                    <td className="py-3.5 px-5 font-medium text-[#1F2937] dark:text-white">
                      <button
                        type="button"
                        onClick={() => navigate({ page: 'vendor-details', vendorId: v.id })}
                        className="hover:text-[#7C3AED] cursor-pointer"
                      >
                        {v.businessName}
                      </button>
                    </td>
                    <td className="py-3.5 px-4 text-[#6B7280] dark:text-gray-400">{v.categoryName}</td>
                    <td className="py-3.5 px-4 text-[#6B7280] dark:text-gray-400">{v.city}</td>
                    <td className="py-3.5 px-4 text-right font-medium">{formatINR(v.startingPrice)}</td>
                    <td className={`py-3.5 px-4 font-medium ${getApprovalStatusColorClass(v.approvalStatus)}`}>
                      {getApprovalStatusLabel(v.approvalStatus)}
                    </td>
                    <td className="py-3.5 px-4">
                      <button
                        type="button"
                        onClick={() => toggleVendorActive(v.id)}
                        className="text-xs font-medium text-[#7C3AED] dark:text-[#C4B5FD] hover:underline cursor-pointer"
                      >
                        {v.isActive ? 'Active' : 'Inactive'}
                      </button>
                    </td>
                    <td className="py-3.5 px-5 text-right space-x-3 text-xs font-medium">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingVendor(v);
                          setVendorModalOpen(true);
                        }}
                        className="text-[#7C3AED] dark:text-[#C4B5FD] hover:underline cursor-pointer"
                      >
                        Edit / Portfolio
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteVendorTarget(v.id)}
                        className="text-[#DC2626] hover:underline cursor-pointer"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* Services CRUD */}
      {tab === 'services' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleSaveService}
            className="lg:col-span-5 bg-white dark:bg-[#161923] border border-gray-200 dark:border-white/10 rounded-xl p-6 space-y-3 h-fit"
          >
            <h2 className="font-display text-xl font-semibold text-[#1F2937] dark:text-white">
              {editingService ? 'Edit Service' : 'Add Service'}
            </h2>
            {myVendors.length > 0 && (
              <select
                value={activeVendorId}
                onChange={(e) => setSelectedVendorId(e.target.value)}
                disabled={Boolean(editingService)}
                className={inputClass}
              >
                {myVendors.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.businessName}
                  </option>
                ))}
              </select>
            )}
            <input
              type="text"
              required
              placeholder="Service name"
              value={srvName}
              onChange={(e) => setSrvName(e.target.value)}
              className={inputClass}
            />
            <textarea
              rows={2}
              required
              placeholder="Service description"
              value={srvDesc}
              onChange={(e) => setSrvDesc(e.target.value)}
              className={inputClass}
            />
            <div className="grid grid-cols-3 gap-2">
              <input
                type="number"
                min={0}
                required
                placeholder="Price ₹"
                value={srvPrice}
                onChange={(e) => setSrvPrice(e.target.value)}
                className={inputClass}
              />
              <input
                type="text"
                placeholder="Unit"
                value={srvUnit}
                onChange={(e) => setSrvUnit(e.target.value)}
                className={inputClass}
              />
              <input
                type="text"
                placeholder="Duration"
                value={srvDuration}
                onChange={(e) => setSrvDuration(e.target.value)}
                className={inputClass}
              />
            </div>
            <div className="flex gap-2 pt-2">
              <button
                type="submit"
                disabled={!activeVendorId}
                className="px-4 py-2 rounded-lg bg-[#7C3AED] text-white text-sm font-medium cursor-pointer disabled:opacity-50"
              >
                {editingService ? 'Update Service' : 'Add Service'}
              </button>
              {editingService && (
                <button
                  type="button"
                  onClick={resetServiceForm}
                  className="px-4 py-2 rounded-lg border border-gray-200 dark:border-white/15 text-sm cursor-pointer"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>

          <div className="lg:col-span-7 bg-white dark:bg-[#161923] border border-gray-200 dark:border-white/10 rounded-xl divide-y divide-gray-100 dark:divide-white/5 h-fit">
            {myServices.length === 0 ? (
              <p className="p-6 text-sm text-[#6B7280] dark:text-gray-400">No services added yet.</p>
            ) : (
              myServices.map((s) => (
                <div key={s.id} className="p-5 flex items-start justify-between gap-4">
                  <div>
                    <p className="text-sm font-semibold text-[#1F2937] dark:text-white">{s.name}</p>
                    <p className="text-xs text-[#6B7280] dark:text-gray-400 mt-0.5">
                      {db.vendors.find((v) => v.id === s.vendorId)?.businessName}
                      {s.duration ? ` · ${s.duration}` : ''}
                    </p>
                    <p className="text-xs text-[#6B7280] dark:text-gray-300 mt-1">{s.description}</p>
                  </div>
                  <div className="text-right shrink-0 space-y-1 tabular-nums">
                    <p className="text-sm font-semibold text-[#1F2937] dark:text-white">
                      {formatINR(s.price)}
                    </p>
                    <div className="flex items-center justify-end gap-3 text-xs font-medium">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingService(s);
                          setSelectedVendorId(s.vendorId);
                          setSrvName(s.name);
                          setSrvDesc(s.description);
                          setSrvPrice(String(s.price));
                          setSrvUnit(s.unit ?? '');
                          setSrvDuration(s.duration ?? '');
                        }}
                        className="text-[#7C3AED] dark:text-[#C4B5FD] hover:underline cursor-pointer"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteService(s.id)}
                        className="text-[#DC2626] hover:underline cursor-pointer"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Packages CRUD */}
      {tab === 'packages' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleSavePackage}
            className="lg:col-span-5 bg-white dark:bg-[#161923] border border-gray-200 dark:border-white/10 rounded-xl p-6 space-y-3 h-fit"
          >
            <h2 className="font-display text-xl font-semibold text-[#1F2937] dark:text-white">
              {editingPackage ? 'Edit Package' : 'Add Pricing Package'}
            </h2>
            {myVendors.length > 0 && (
              <select
                value={activeVendorId}
                onChange={(e) => setSelectedVendorId(e.target.value)}
                disabled={Boolean(editingPackage)}
                className={inputClass}
              >
                {myVendors.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.businessName}
                  </option>
                ))}
              </select>
            )}
            <input
              type="text"
              required
              placeholder="Package name (e.g. Premium)"
              value={pkgName}
              onChange={(e) => setPkgName(e.target.value)}
              className={inputClass}
            />
            <textarea
              rows={2}
              required
              placeholder="Short description"
              value={pkgDesc}
              onChange={(e) => setPkgDesc(e.target.value)}
              className={inputClass}
            />
            <div className="grid grid-cols-3 gap-2">
              <input
                type="number"
                min={0}
                required
                placeholder="Price ₹"
                value={pkgPrice}
                onChange={(e) => setPkgPrice(e.target.value)}
                className={inputClass}
              />
              <input
                type="text"
                placeholder="Capacity"
                value={pkgCapacity}
                onChange={(e) => setPkgCapacity(e.target.value)}
                className={inputClass}
              />
              <input
                type="text"
                placeholder="Duration"
                value={pkgDuration}
                onChange={(e) => setPkgDuration(e.target.value)}
                className={inputClass}
              />
            </div>
            <textarea
              rows={2}
              placeholder="Included services (comma separated)"
              value={pkgIncluded}
              onChange={(e) => setPkgIncluded(e.target.value)}
              className={inputClass}
            />
            <label className="inline-flex items-center gap-2 text-xs text-[#374151] dark:text-gray-300 cursor-pointer">
              <input
                type="checkbox"
                checked={pkgPopular}
                onChange={(e) => setPkgPopular(e.target.checked)}
                className="accent-[#7C3AED]"
              />
              Mark as Popular package
            </label>
            <div className="flex gap-2 pt-2">
              <button
                type="submit"
                disabled={!activeVendorId}
                className="px-4 py-2 rounded-lg bg-[#7C3AED] text-white text-sm font-medium cursor-pointer disabled:opacity-50"
              >
                {editingPackage ? 'Update Package' : 'Add Package'}
              </button>
              {editingPackage && (
                <button
                  type="button"
                  onClick={resetPackageForm}
                  className="px-4 py-2 rounded-lg border border-gray-200 dark:border-white/15 text-sm cursor-pointer"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>

          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4 h-fit">
            {myPackages.length === 0 ? (
              <p className="text-sm text-[#6B7280] dark:text-gray-400">No packages created yet.</p>
            ) : (
              myPackages.map((p) => (
                <div
                  key={p.id}
                  className="bg-white dark:bg-[#161923] border border-gray-200 dark:border-white/10 rounded-xl p-5 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-baseline justify-between gap-2">
                      <p className="font-display text-lg font-semibold text-[#1F2937] dark:text-white">
                        {p.name}
                      </p>
                      {p.popular && (
                        <span className="text-[11px] font-medium text-[#7C3AED] dark:text-[#C4B5FD]">
                          Popular
                        </span>
                      )}
                    </div>
                    <p className="text-xl font-semibold text-[#7C3AED] dark:text-[#C4B5FD] tabular-nums mt-1">
                      {formatINR(p.price)}
                    </p>
                    <p className="text-xs text-[#6B7280] dark:text-gray-400 mt-1">{p.description}</p>
                    <ul className="mt-3 space-y-1 text-xs text-[#6B7280] dark:text-gray-300">
                      {p.includedServices.map((inc) => (
                        <li key={inc}>• {inc}</li>
                      ))}
                    </ul>
                  </div>
                  <div className="mt-4 pt-3 border-t border-gray-100 dark:border-white/10 flex justify-end gap-3 text-xs font-medium">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingPackage(p);
                        setSelectedVendorId(p.vendorId);
                        setPkgName(p.name);
                        setPkgDesc(p.description);
                        setPkgPrice(String(p.price));
                        setPkgIncluded(p.includedServices.join(', '));
                        setPkgCapacity(p.guestCapacity ?? '');
                        setPkgDuration(p.duration ?? '');
                        setPkgPopular(Boolean(p.popular));
                      }}
                      className="text-[#7C3AED] dark:text-[#C4B5FD] hover:underline cursor-pointer"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => deletePackage(p.id)}
                      className="inline-flex items-center gap-1 text-[#DC2626] hover:underline cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Delete
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Availability */}
      {tab === 'availability' && (
        <div className="max-w-xl space-y-4">
          {myVendors.length === 0 ? (
            <p className="text-sm text-[#6B7280] dark:text-gray-400">
              Create a listing first to manage its calendar.
            </p>
          ) : (
            <>
              <div className="flex items-center justify-between gap-4">
                <label className="text-xs font-medium text-[#6B7280] dark:text-gray-400">
                  Managing calendar for:
                </label>
                <select
                  value={activeVendorId}
                  onChange={(e) => setSelectedVendorId(e.target.value)}
                  className="px-3 py-2 rounded-lg border border-gray-200 dark:border-white/15 bg-white dark:bg-[#161923] text-sm"
                >
                  {myVendors.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.businessName}
                    </option>
                  ))}
                </select>
              </div>
              <p className="text-xs text-[#6B7280] dark:text-gray-400">
                Click any upcoming date to toggle between Available and Unavailable. Confirmed bookings stay locked as Booked.
              </p>
              <AvailabilityCalendar
                vendorId={activeVendorId}
                entries={db.availability}
                mode="manage"
                onToggleDate={(dateISO, status) => {
                  if (status === 'booked') return;
                  setDateAvailability(
                    activeVendorId,
                    dateISO,
                    status === 'unavailable' ? 'available' : 'unavailable'
                  );
                }}
              />
            </>
          )}
        </div>
      )}

      {/* Bookings Management */}
      {tab === 'bookings' && (
        <div className="bg-white dark:bg-[#161923] border border-gray-200 dark:border-white/10 rounded-xl overflow-x-auto">
          {myBookings.length === 0 ? (
            <p className="p-8 text-center text-sm text-[#6B7280] dark:text-gray-400">
              No booking requests yet.
            </p>
          ) : (
            <table className="w-full text-left text-sm min-w-[720px]">
              <thead className="border-b border-gray-200 dark:border-white/10 text-xs text-[#6B7280] dark:text-gray-400">
                <tr>
                  <th className="py-3 px-5 font-medium">Booking</th>
                  <th className="py-3 px-4 font-medium">Customer</th>
                  <th className="py-3 px-4 font-medium">Date</th>
                  <th className="py-3 px-4 font-medium text-right">Amount</th>
                  <th className="py-3 px-4 font-medium">Status</th>
                  <th className="py-3 px-5 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-white/5 tabular-nums">
                {myBookings.map((b) => (
                  <tr key={b.id}>
                    <td className="py-3.5 px-5 font-medium">
                      {b.id}
                      <p className="text-xs text-[#6B7280] dark:text-gray-400 font-normal">
                        {b.vendorName} · {b.packageName}
                      </p>
                    </td>
                    <td className="py-3.5 px-4">{b.customerName}</td>
                    <td className="py-3.5 px-4 text-[#6B7280] dark:text-gray-400">
                      {formatDate(b.weddingDate)}
                    </td>
                    <td className="py-3.5 px-4 text-right font-medium">
                      {formatINR(b.totalEstimatedPrice)}
                    </td>
                    <td className={`py-3.5 px-4 font-medium ${getBookingStatusColorClass(b.status)}`}>
                      {getBookingStatusLabel(b.status)}
                    </td>
                    <td className="py-3.5 px-5 text-right space-x-2 text-xs font-medium whitespace-nowrap">
                      {b.status === 'pending' && (
                        <>
                          <button
                            type="button"
                            onClick={() => updateBookingStatus(b.id, 'confirmed')}
                            className="text-[#16A34A] dark:text-emerald-400 hover:underline cursor-pointer"
                          >
                            Confirm
                          </button>
                          <button
                            type="button"
                            onClick={() => updateBookingStatus(b.id, 'cancelled')}
                            className="text-[#DC2626] hover:underline cursor-pointer"
                          >
                            Reject
                          </button>
                        </>
                      )}
                      {b.status === 'confirmed' && (
                        <button
                          type="button"
                          onClick={() => updateBookingStatus(b.id, 'completed')}
                          className="text-[#7C3AED] dark:text-[#C4B5FD] hover:underline cursor-pointer"
                        >
                          Mark Completed
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* Reviews */}
      {tab === 'reviews' && (
        <div className="space-y-4">
          {myReviews.length === 0 ? (
            <p className="text-sm text-[#6B7280] dark:text-gray-400">No customer reviews yet.</p>
          ) : (
            myReviews.map((r) => (
              <div
                key={r.id}
                className="bg-white dark:bg-[#161923] border border-gray-200 dark:border-white/10 rounded-xl p-5"
              >
                <div className="flex justify-between gap-4">
                  <p className="text-sm font-semibold text-[#1F2937] dark:text-white">{r.title}</p>
                  <span className="text-xs text-[#6B7280] dark:text-gray-400 tabular-nums">
                    {r.rating}/5 · {formatDate(r.createdAt)}
                  </span>
                </div>
                <p className="text-xs text-[#6B7280] dark:text-gray-400 mt-1">{r.customerName}</p>
                <p className="text-sm text-[#4B5563] dark:text-gray-300 mt-2">{r.description}</p>
              </div>
            ))
          )}
        </div>
      )}

      {/* Reports */}
      {tab === 'reports' && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
            <h2 className="font-display text-2xl font-semibold text-[#1F2937] dark:text-white">
              Vendor Performance Report
            </h2>
            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={handleExportReport}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-gray-200 dark:border-white/15 bg-white dark:bg-[#161923] text-xs font-medium cursor-pointer"
              >
                <Download className="w-4 h-4" />
                Export CSV
              </button>
              <button
                type="button"
                onClick={() => printElement('VendorHub-Vendor-Report')}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#7C3AED] text-white text-xs font-medium cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                Print Report
              </button>
            </div>
          </div>

          <HorizontalBarChart
            title="Simulated Revenue by Listing"
            subtitle="Paid demo bookings only"
            data={myVendors.map((v) => ({
              label: v.businessName,
              value: myBookings
                .filter((b) => b.vendorId === v.id && b.paymentStatus === 'paid' && b.status !== 'cancelled')
                .reduce((sum, b) => sum + b.totalEstimatedPrice, 0),
            }))}
            formatValue={formatINR}
          />
        </div>
      )}

      <VendorFormModal
        open={vendorModalOpen}
        editingVendor={editingVendor}
        onClose={() => {
          setVendorModalOpen(false);
          setEditingVendor(null);
        }}
      />

      <ConfirmDialog
        open={Boolean(deleteVendorTarget)}
        title="Delete vendor listing?"
        description="This will remove the vendor listing along with its services, packages, and availability rules."
        confirmLabel="Delete listing"
        onCancel={() => setDeleteVendorTarget(null)}
        onConfirm={() => {
          if (deleteVendorTarget) deleteVendor(deleteVendorTarget);
          setDeleteVendorTarget(null);
        }}
      />
    </div>
  );
}
