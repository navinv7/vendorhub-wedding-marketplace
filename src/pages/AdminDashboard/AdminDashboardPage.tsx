import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Download, Plus, Printer, RotateCcw, Trash2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  exportToCsv,
  formatDate,
  formatINR,
  formatMonthShort,
  getApprovalStatusColorClass,
  getApprovalStatusLabel,
  getBookingStatusColorClass,
  getBookingStatusLabel,
  MEDIA_KEY_OPTIONS,
  printElement,
} from '../../lib/helpers';
import { HorizontalBarChart, VerticalColumnChart } from '../../components/common/AnalyticsCharts';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { VendorFormModal } from '../../components/modals/VendorFormModal';
import type { BookingStatus, Category, MediaKey, Vendor } from '../../types/marketplace';

type AdminTab =
  | 'overview'
  | 'approvals'
  | 'vendors'
  | 'users'
  | 'categories'
  | 'bookings'
  | 'reviews'
  | 'reports';

const VALID_TABS: AdminTab[] = [
  'overview',
  'approvals',
  'vendors',
  'users',
  'categories',
  'bookings',
  'reviews',
  'reports',
];

export function AdminDashboardPage({ initialTab }: { initialTab?: string }) {
  const {
    db,
    currentUser,
    navigate,
    resetDemoData,
    setVendorApproval,
    toggleVendorActive,
    toggleVendorFeatured,
    deleteVendor,
    updateBookingStatus,
    deleteReview,
    addCategory,
    updateCategory,
    deleteCategory,
  } = useApp();

  const [tab, setTab] = useState<AdminTab>(
    initialTab && VALID_TABS.includes(initialTab as AdminTab)
      ? (initialTab as AdminTab)
      : 'overview'
  );

  useEffect(() => {
    if (initialTab && VALID_TABS.includes(initialTab as AdminTab)) {
      setTab(initialTab as AdminTab);
    }
  }, [initialTab]);

  const [confirmReset, setConfirmReset] = useState(false);
  const [vendorModalOpen, setVendorModalOpen] = useState(false);
  const [editingVendor, setEditingVendor] = useState<Vendor | null>(null);
  const [deleteVendorTarget, setDeleteVendorTarget] = useState<string | null>(null);
  const [deleteReviewTarget, setDeleteReviewTarget] = useState<string | null>(null);
  const [reportStartDate, setReportStartDate] = useState('');
  const [reportEndDate, setReportEndDate] = useState('');

  // Category form
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [catName, setCatName] = useState('');
  const [catShortName, setCatShortName] = useState('');
  const [catDesc, setCatDesc] = useState('');
  const [catSubs, setCatSubs] = useState('');
  const [catImage, setCatImage] = useState<MediaKey>('venue');

  const monthlyBookings = useMemo(() => {
    const map = new Map<string, number>();
    db.bookings.forEach((b) => {
      const key = formatMonthShort(b.createdAt) || 'Other';
      map.set(key, (map.get(key) ?? 0) + 1);
    });
    return Array.from(map.entries()).map(([label, value]) => ({ label, value }));
  }, [db.bookings]);

  if (!currentUser || currentUser.role !== 'admin') {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center">
        <h1 className="font-display text-3xl font-semibold text-[#1F2937] dark:text-white">
          Administrator access required
        </h1>
        <p className="text-sm text-[#6B7280] dark:text-gray-400 mt-2">
          Sign in with the admin account (admin@vendorhub.com) to manage the marketplace.
        </p>
        <button
          type="button"
          onClick={() => navigate({ page: 'login' })}
          className="mt-6 px-5 py-2.5 rounded-lg bg-[#7C3AED] text-white text-sm font-medium cursor-pointer"
        >
          Sign in as Admin
        </button>
      </div>
    );
  }

  const pendingVendors = db.vendors.filter((v) => v.approvalStatus === 'pending');
  const customers = db.users.filter((u) => u.role === 'customer');
  const confirmedBookings = db.bookings.filter((b) => b.status === 'confirmed').length;
  const completedBookings = db.bookings.filter((b) => b.status === 'completed').length;
  const pendingBookings = db.bookings.filter((b) => b.status === 'pending').length;
  const simulatedRevenue = db.payments
    .filter((p) => p.status === 'success')
    .reduce((sum, p) => sum + p.amount, 0);

  const filteredReportBookings = db.bookings.filter((b) => {
    const datePart = b.createdAt.slice(0, 10);
    if (reportStartDate && datePart < reportStartDate) return false;
    if (reportEndDate && datePart > reportEndDate) return false;
    return true;
  });

  const resetCategoryForm = () => {
    setEditingCategory(null);
    setCatName('');
    setCatShortName('');
    setCatDesc('');
    setCatSubs('');
    setCatImage('venue');
  };

  const handleSaveCategory = (e: FormEvent) => {
    e.preventDefault();
    const payload = {
      name: catName,
      shortName: catShortName || catName,
      description: catDesc,
      subcategories: catSubs
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      imageKey: catImage,
    };
    const res = editingCategory
      ? updateCategory(editingCategory.id, payload)
      : addCategory(payload);
    if (res.ok) resetCategoryForm();
  };

  const exportVendorsCsv = () => {
    exportToCsv(
      'vendorhub-vendors-report.csv',
      ['Vendor ID', 'Business Name', 'Category', 'City', 'Starting Price INR', 'Rating', 'Reviews', 'Approval', 'Active'],
      db.vendors.map((v) => [
        v.id,
        v.businessName,
        v.categoryName,
        v.city,
        v.startingPrice,
        v.rating,
        v.reviewCount,
        v.approvalStatus,
        v.isActive ? 'Yes' : 'No',
      ])
    );
  };

  const exportBookingsCsv = () => {
    exportToCsv(
      'vendorhub-bookings-report.csv',
      ['Booking ID', 'Vendor', 'Customer', 'Date', 'Amount INR', 'Booking Status', 'Payment Status'],
      filteredReportBookings.map((b) => [
        b.id,
        b.vendorName,
        b.customerName,
        b.weddingDate,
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
            Admin Console · {currentUser.name}
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#1F2937] dark:text-white mt-1">
            Marketplace Governance
          </h1>
        </div>
        <div className="flex flex-wrap gap-2.5 print:hidden">
          <button
            type="button"
            onClick={() => {
              setEditingVendor(null);
              setVendorModalOpen(true);
            }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#7C3AED] hover:bg-[#6D28D9] text-white text-sm font-medium whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Add Vendor
          </button>
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-gray-300 dark:border-white/20 text-sm font-medium text-[#1F2937] dark:text-white hover:border-[#DC2626] hover:text-[#DC2626] whitespace-nowrap cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            Reset demo data
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1 p-1 rounded-lg bg-[#F3F4F6] dark:bg-[#161923] border border-gray-200 dark:border-white/10 overflow-x-auto w-fit max-w-full print:hidden">
        {(
          [
            { id: 'overview', label: 'Overview' },
            { id: 'approvals', label: `Approvals (${pendingVendors.length})` },
            { id: 'vendors', label: `Vendors (${db.vendors.length})` },
            { id: 'users', label: `Users (${db.users.length})` },
            { id: 'categories', label: `Categories (${db.categories.length})` },
            { id: 'bookings', label: `Bookings (${db.bookings.length})` },
            { id: 'reviews', label: `Reviews (${db.reviews.length})` },
            { id: 'reports', label: 'Reports' },
          ] as Array<{ id: AdminTab; label: string }>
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
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: 'Total Users', value: db.users.length },
              { label: 'Customers', value: customers.length },
              { label: 'Total Vendors', value: db.vendors.length },
              { label: 'Pending Approvals', value: pendingVendors.length },
              { label: 'Pending Bookings', value: pendingBookings },
              { label: 'Confirmed Bookings', value: confirmedBookings },
              { label: 'Completed Bookings', value: completedBookings },
              { label: 'Simulated Revenue', value: formatINR(simulatedRevenue) },
            ].map((stat) => (
              <div
                key={stat.label}
                className="bg-white dark:bg-[#161923] border border-gray-200 dark:border-white/10 rounded-xl p-4"
              >
                <p className="text-xs text-[#6B7280] dark:text-gray-400">{stat.label}</p>
                <p className="font-display text-2xl font-semibold text-[#1F2937] dark:text-white mt-1.5 tabular-nums">
                  {stat.value}
                </p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <HorizontalBarChart
              title="Vendors by Category"
              subtitle="Distribution across marketplace categories"
              data={db.categories.map((c) => ({
                label: c.shortName,
                value: db.vendors.filter((v) => v.categoryId === c.id).length,
              }))}
            />
            <VerticalColumnChart
              title="Monthly Bookings"
              subtitle="Booking requests grouped by creation month"
              data={monthlyBookings}
            />
          </div>

          <section className="bg-white dark:bg-[#161923] border border-gray-200 dark:border-white/10 rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-200 dark:border-white/10">
              <h2 className="font-display text-xl font-semibold text-[#1F2937] dark:text-white">
                Platform Activity
              </h2>
            </div>
            <ul className="divide-y divide-gray-100 dark:divide-white/5">
              {db.activities.slice(0, 8).map((act) => (
                <li key={act.id} className="px-6 py-3.5 text-sm">
                  <span className="font-medium text-[#1F2937] dark:text-white">{act.actorName}</span>{' '}
                  <span className="text-[#6B7280] dark:text-gray-400">({act.actorRole})</span> — {act.action}{' '}
                  <span className="font-medium text-[#7C3AED] dark:text-[#C4B5FD]">{act.target}</span>
                  <span className="text-xs text-[#6B7280] dark:text-gray-500 ml-2 tabular-nums">
                    {formatDate(act.createdAt)}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        </div>
      )}

      {/* Approvals */}
      {tab === 'approvals' && (
        <div className="space-y-4">
          {pendingVendors.length === 0 ? (
            <div className="bg-white dark:bg-[#161923] border border-gray-200 dark:border-white/10 rounded-xl p-10 text-center">
              <p className="text-sm text-[#6B7280] dark:text-gray-400">
                No pending vendor approval requests right now.
              </p>
            </div>
          ) : (
            pendingVendors.map((v) => (
              <div
                key={v.id}
                className="bg-white dark:bg-[#161923] border border-gray-200 dark:border-white/10 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div>
                  <p className="text-xs text-[#6B7280] dark:text-gray-400">
                    {v.categoryName} · {v.city} · Owner: {v.ownerName}
                  </p>
                  <h3 className="font-display text-xl font-semibold text-[#1F2937] dark:text-white mt-1">
                    {v.businessName}
                  </h3>
                  <p className="text-sm text-[#6B7280] dark:text-gray-300 mt-1">{v.shortDescription}</p>
                  <p className="text-xs text-[#6B7280] dark:text-gray-400 mt-2 tabular-nums">
                    Starting price: {formatINR(v.startingPrice)} · {v.contactEmail}
                  </p>
                </div>
                <div className="flex gap-2.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setVendorApproval(v.id, 'approved')}
                    className="px-4 py-2 rounded-lg bg-[#16A34A] hover:bg-emerald-700 text-white text-xs font-medium cursor-pointer"
                  >
                    Approve
                  </button>
                  <button
                    type="button"
                    onClick={() => setVendorApproval(v.id, 'rejected')}
                    className="px-4 py-2 rounded-lg border border-[#DC2626]/40 text-[#DC2626] dark:text-rose-300 text-xs font-medium hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer"
                  >
                    Reject
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Vendors Management */}
      {tab === 'vendors' && (
        <div className="bg-white dark:bg-[#161923] border border-gray-200 dark:border-white/10 rounded-xl overflow-x-auto">
          <table className="w-full text-left text-sm min-w-[820px]">
            <thead className="border-b border-gray-200 dark:border-white/10 text-xs text-[#6B7280] dark:text-gray-400">
              <tr>
                <th className="py-3 px-5 font-medium">Vendor</th>
                <th className="py-3 px-4 font-medium">Category</th>
                <th className="py-3 px-4 font-medium">City</th>
                <th className="py-3 px-4 font-medium text-right">Price</th>
                <th className="py-3 px-4 font-medium">Approval</th>
                <th className="py-3 px-4 font-medium">State</th>
                <th className="py-3 px-5 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-white/5 tabular-nums">
              {db.vendors.map((v) => (
                <tr key={v.id}>
                  <td className="py-3 px-5 font-medium text-[#1F2937] dark:text-white">
                    <button
                      type="button"
                      onClick={() => navigate({ page: 'vendor-details', vendorId: v.id })}
                      className="hover:text-[#7C3AED] cursor-pointer text-left"
                    >
                      {v.businessName}
                    </button>
                  </td>
                  <td className="py-3 px-4 text-[#6B7280] dark:text-gray-400">{v.categoryName}</td>
                  <td className="py-3 px-4 text-[#6B7280] dark:text-gray-400">{v.city}</td>
                  <td className="py-3 px-4 text-right font-medium">{formatINR(v.startingPrice)}</td>
                  <td className={`py-3 px-4 font-medium ${getApprovalStatusColorClass(v.approvalStatus)}`}>
                    {getApprovalStatusLabel(v.approvalStatus)}
                  </td>
                  <td className="py-3 px-4 text-xs">
                    {v.isActive ? 'Active' : 'Inactive'} · {v.featured ? 'Featured' : 'Standard'}
                  </td>
                  <td className="py-3 px-5 text-right whitespace-nowrap space-x-2.5 text-xs font-medium">
                    <button
                      type="button"
                      onClick={() => toggleVendorFeatured(v.id)}
                      className="text-[#7C3AED] dark:text-[#C4B5FD] hover:underline cursor-pointer"
                    >
                      {v.featured ? 'Unfeature' : 'Feature'}
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleVendorActive(v.id)}
                      className="text-[#4B5563] dark:text-gray-300 hover:underline cursor-pointer"
                    >
                      {v.isActive ? 'Deactivate' : 'Activate'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingVendor(v);
                        setVendorModalOpen(true);
                      }}
                      className="text-[#7C3AED] dark:text-[#C4B5FD] hover:underline cursor-pointer"
                    >
                      Edit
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
        </div>
      )}

      {/* Users Directory (No passwords displayed) */}
      {tab === 'users' && (
        <div className="bg-white dark:bg-[#161923] border border-gray-200 dark:border-white/10 rounded-xl overflow-x-auto">
          <table className="w-full text-left text-sm min-w-[640px]">
            <thead className="border-b border-gray-200 dark:border-white/10 text-xs text-[#6B7280] dark:text-gray-400">
              <tr>
                <th className="py-3 px-5 font-medium">Name</th>
                <th className="py-3 px-4 font-medium">Email</th>
                <th className="py-3 px-4 font-medium">Role</th>
                <th className="py-3 px-4 font-medium">City</th>
                <th className="py-3 px-5 font-medium">Joined</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-white/5 tabular-nums">
              {db.users.map((u) => (
                <tr key={u.id}>
                  <td className="py-3.5 px-5 font-medium text-[#1F2937] dark:text-white">{u.name}</td>
                  <td className="py-3.5 px-4 text-[#6B7280] dark:text-gray-400">{u.email}</td>
                  <td className="py-3.5 px-4 capitalize font-medium text-[#7C3AED] dark:text-[#C4B5FD]">
                    {u.role}
                  </td>
                  <td className="py-3.5 px-4 text-[#6B7280] dark:text-gray-400">{u.city || '—'}</td>
                  <td className="py-3.5 px-5 text-[#6B7280] dark:text-gray-400">{formatDate(u.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Categories CRUD */}
      {tab === 'categories' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleSaveCategory}
            className="lg:col-span-5 bg-white dark:bg-[#161923] border border-gray-200 dark:border-white/10 rounded-xl p-6 space-y-3 h-fit"
          >
            <h2 className="font-display text-xl font-semibold text-[#1F2937] dark:text-white">
              {editingCategory ? 'Edit Category' : 'Add Category'}
            </h2>
            <input
              type="text"
              required
              placeholder="Category name"
              value={catName}
              onChange={(e) => setCatName(e.target.value)}
              className={inputClass}
            />
            <input
              type="text"
              placeholder="Short display label"
              value={catShortName}
              onChange={(e) => setCatShortName(e.target.value)}
              className={inputClass}
            />
            <textarea
              rows={2}
              required
              placeholder="Category description"
              value={catDesc}
              onChange={(e) => setCatDesc(e.target.value)}
              className={inputClass}
            />
            <input
              type="text"
              placeholder="Subcategories (comma separated)"
              value={catSubs}
              onChange={(e) => setCatSubs(e.target.value)}
              className={inputClass}
            />
            <select
              value={catImage}
              onChange={(e) => setCatImage(e.target.value as MediaKey)}
              className={inputClass}
            >
              {MEDIA_KEY_OPTIONS.map((opt) => (
                <option key={opt.key} value={opt.key}>
                  {opt.label}
                </option>
              ))}
            </select>
            <div className="flex gap-2 pt-2">
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-[#7C3AED] text-white text-sm font-medium cursor-pointer"
              >
                {editingCategory ? 'Update Category' : 'Add Category'}
              </button>
              {editingCategory && (
                <button
                  type="button"
                  onClick={resetCategoryForm}
                  className="px-4 py-2 rounded-lg border border-gray-200 dark:border-white/15 text-sm cursor-pointer"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>

          <div className="lg:col-span-7 bg-white dark:bg-[#161923] border border-gray-200 dark:border-white/10 rounded-xl divide-y divide-gray-100 dark:divide-white/5 h-fit">
            {db.categories.map((c) => {
              const vendorCount = db.vendors.filter((v) => v.categoryId === c.id).length;
              return (
                <div key={c.id} className="p-5 flex items-start justify-between gap-4">
                  <div>
                    <p className="font-display text-lg font-semibold text-[#1F2937] dark:text-white">
                      {c.name} <span className="text-xs font-sans text-[#6B7280] font-normal">({vendorCount} vendors)</span>
                    </p>
                    <p className="text-xs text-[#6B7280] dark:text-gray-400 mt-1">{c.description}</p>
                  </div>
                  <div className="flex gap-3 text-xs font-medium shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingCategory(c);
                        setCatName(c.name);
                        setCatShortName(c.shortName);
                        setCatDesc(c.description);
                        setCatSubs(c.subcategories.join(', '));
                        setCatImage(c.imageKey);
                      }}
                      className="text-[#7C3AED] dark:text-[#C4B5FD] hover:underline cursor-pointer"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteCategory(c.id)}
                      className="text-[#DC2626] hover:underline cursor-pointer"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Bookings Management */}
      {tab === 'bookings' && (
        <div className="bg-white dark:bg-[#161923] border border-gray-200 dark:border-white/10 rounded-xl overflow-x-auto">
          <table className="w-full text-left text-sm min-w-[780px]">
            <thead className="border-b border-gray-200 dark:border-white/10 text-xs text-[#6B7280] dark:text-gray-400">
              <tr>
                <th className="py-3 px-5 font-medium">ID</th>
                <th className="py-3 px-4 font-medium">Vendor</th>
                <th className="py-3 px-4 font-medium">Customer</th>
                <th className="py-3 px-4 font-medium">Date</th>
                <th className="py-3 px-4 font-medium text-right">Amount</th>
                <th className="py-3 px-4 font-medium">Status</th>
                <th className="py-3 px-5 font-medium text-right">Update</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-white/5 tabular-nums">
              {db.bookings.map((b) => (
                <tr key={b.id}>
                  <td className="py-3 px-5 font-medium">{b.id}</td>
                  <td className="py-3 px-4">{b.vendorName}</td>
                  <td className="py-3 px-4 text-[#6B7280] dark:text-gray-400">{b.customerName}</td>
                  <td className="py-3 px-4 text-[#6B7280] dark:text-gray-400">{formatDate(b.weddingDate)}</td>
                  <td className="py-3 px-4 text-right font-medium">{formatINR(b.totalEstimatedPrice)}</td>
                  <td className={`py-3 px-4 font-medium ${getBookingStatusColorClass(b.status)}`}>
                    {getBookingStatusLabel(b.status)}
                  </td>
                  <td className="py-3 px-5 text-right">
                    <select
                      value={b.status}
                      onChange={(e) => updateBookingStatus(b.id, e.target.value as BookingStatus)}
                      className="px-2 py-1 rounded border border-gray-200 dark:border-white/15 bg-[#F9FAFB] dark:bg-[#0E1017] text-xs"
                    >
                      <option value="pending">Pending</option>
                      <option value="confirmed">Confirmed</option>
                      <option value="completed">Completed</option>
                      <option value="cancelled">Cancelled</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Review Moderation */}
      {tab === 'reviews' && (
        <div className="space-y-4">
          {db.reviews.length === 0 ? (
            <p className="text-sm text-[#6B7280] dark:text-gray-400">No reviews to moderate.</p>
          ) : (
            db.reviews.map((r) => (
              <div
                key={r.id}
                className="bg-white dark:bg-[#161923] border border-gray-200 dark:border-white/10 rounded-xl p-5 flex items-start justify-between gap-4"
              >
                <div>
                  <p className="text-xs text-[#6B7280] dark:text-gray-400 tabular-nums">
                    {db.vendors.find((v) => v.id === r.vendorId)?.businessName ?? r.vendorId} ·{' '}
                    {r.customerName} · {r.rating}/5 · {formatDate(r.createdAt)}
                  </p>
                  <p className="text-sm font-semibold text-[#1F2937] dark:text-white mt-1">{r.title}</p>
                  <p className="text-sm text-[#4B5563] dark:text-gray-300 mt-1">{r.description}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setDeleteReviewTarget(r.id)}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#DC2626] hover:underline shrink-0 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Remove
                </button>
              </div>
            ))
          )}
        </div>
      )}

      {/* Reports */}
      {tab === 'reports' && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 print:hidden">
            <div className="flex flex-wrap items-center gap-3 text-xs">
              <label className="inline-flex items-center gap-1.5">
                <span className="text-[#6B7280]">From</span>
                <input
                  type="date"
                  value={reportStartDate}
                  onChange={(e) => setReportStartDate(e.target.value)}
                  className="px-2.5 py-1.5 rounded-lg border border-gray-200 dark:border-white/15 bg-white dark:bg-[#161923]"
                />
              </label>
              <label className="inline-flex items-center gap-1.5">
                <span className="text-[#6B7280]">To</span>
                <input
                  type="date"
                  value={reportEndDate}
                  onChange={(e) => setReportEndDate(e.target.value)}
                  className="px-2.5 py-1.5 rounded-lg border border-gray-200 dark:border-white/15 bg-white dark:bg-[#161923]"
                />
              </label>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={exportVendorsCsv}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-gray-200 dark:border-white/15 bg-white dark:bg-[#161923] text-xs font-medium cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Vendors CSV
              </button>
              <button
                type="button"
                onClick={exportBookingsCsv}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-gray-200 dark:border-white/15 bg-white dark:bg-[#161923] text-xs font-medium cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Bookings CSV
              </button>
              <button
                type="button"
                onClick={() => printElement('VendorHub-Admin-Report')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#7C3AED] text-white text-xs font-medium cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                Print Report
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <HorizontalBarChart
              title="Top-Rated Vendors"
              subtitle="Highest rated active listings"
              data={[...db.vendors]
                .filter((v) => v.rating > 0)
                .sort((a, b) => b.rating - a.rating)
                .slice(0, 6)
                .map((v) => ({ label: v.businessName, value: v.rating, sublabel: `${v.reviewCount} rev` }))}
              formatValue={(val) => `${val.toFixed(1)} ★`}
            />
            <HorizontalBarChart
              title="Bookings by Status"
              subtitle={`Filtered bookings: ${filteredReportBookings.length}`}
              data={[
                { label: 'Pending', value: filteredReportBookings.filter((b) => b.status === 'pending').length },
                { label: 'Confirmed', value: filteredReportBookings.filter((b) => b.status === 'confirmed').length },
                { label: 'Completed', value: filteredReportBookings.filter((b) => b.status === 'completed').length },
                { label: 'Cancelled', value: filteredReportBookings.filter((b) => b.status === 'cancelled').length },
              ]}
            />
          </div>
        </div>
      )}

      {/* Modals */}
      <VendorFormModal
        open={vendorModalOpen}
        editingVendor={editingVendor}
        onClose={() => {
          setVendorModalOpen(false);
          setEditingVendor(null);
        }}
      />

      <ConfirmDialog
        open={confirmReset}
        title="Reset demo data?"
        description="This restores all LocalStorage collections (vendors, users, bookings, reviews, payments, availability, and favorites) back to the initial sample dataset."
        confirmLabel="Reset data"
        onCancel={() => setConfirmReset(false)}
        onConfirm={() => {
          resetDemoData();
          setConfirmReset(false);
        }}
      />

      <ConfirmDialog
        open={Boolean(deleteVendorTarget)}
        title="Delete vendor record?"
        description="Removing this vendor also clears its services, packages, favorites, and availability rules."
        confirmLabel="Delete vendor"
        onCancel={() => setDeleteVendorTarget(null)}
        onConfirm={() => {
          if (deleteVendorTarget) deleteVendor(deleteVendorTarget);
          setDeleteVendorTarget(null);
        }}
      />

      <ConfirmDialog
        open={Boolean(deleteReviewTarget)}
        title="Remove inappropriate review?"
        description="This permanently deletes the review and recalculates the vendor rating."
        confirmLabel="Remove review"
        onCancel={() => setDeleteReviewTarget(null)}
        onConfirm={() => {
          if (deleteReviewTarget) deleteReview(deleteReviewTarget);
          setDeleteReviewTarget(null);
        }}
      />
    </div>
  );
}
