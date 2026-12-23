import { useEffect, useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import { useApp, type VendorInput } from '../../context/AppContext';
import { INDIAN_CITIES, MEDIA_KEY_OPTIONS } from '../../lib/helpers';
import type { AvailabilityStatus, MediaKey, Vendor } from '../../types/marketplace';

interface VendorFormModalProps {
  open: boolean;
  editingVendor?: Vendor | null;
  onClose: () => void;
}

export function VendorFormModal({ open, editingVendor, onClose }: VendorFormModalProps) {
  const { db, currentUser, addVendor, updateVendor } = useApp();

  const [businessName, setBusinessName] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [categoryId, setCategoryId] = useState(db.categories[0]?.id ?? '');
  const [subcategoriesText, setSubcategoriesText] = useState('');
  const [city, setCity] = useState('Chennai');
  const [area, setArea] = useState('');
  const [shortDescription, setShortDescription] = useState('');
  const [about, setAbout] = useState('');
  const [startingPrice, setStartingPrice] = useState('50000');
  const [priceMax, setPriceMax] = useState('120000');
  const [availabilityStatus, setAvailabilityStatus] = useState<AvailabilityStatus>('available');
  const [coverImageKey, setCoverImageKey] = useState<MediaKey>('venue');
  const [galleryKeys, setGalleryKeys] = useState<MediaKey[]>(['venue', 'hero']);
  const [contactPhone, setContactPhone] = useState('+91 98400 00000');
  const [contactEmail, setContactEmail] = useState('');
  const [experienceYears, setExperienceYears] = useState('3');
  const [featured, setFeatured] = useState(false);
  const [isActive, setIsActive] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setBusinessName(editingVendor?.businessName ?? '');
    setOwnerName(editingVendor?.ownerName ?? currentUser?.name ?? '');
    setCategoryId(editingVendor?.categoryId ?? db.categories[0]?.id ?? '');
    setSubcategoriesText(editingVendor?.subcategories.join(', ') ?? '');
    setCity(editingVendor?.city ?? currentUser?.city ?? 'Chennai');
    setArea(editingVendor?.area ?? '');
    setShortDescription(editingVendor?.shortDescription ?? '');
    setAbout(editingVendor?.about ?? '');
    setStartingPrice(String(editingVendor?.startingPrice ?? 50000));
    setPriceMax(String(editingVendor?.priceMax ?? 120000));
    setAvailabilityStatus(editingVendor?.availabilityStatus ?? 'available');
    setCoverImageKey(editingVendor?.coverImageKey ?? 'venue');
    setGalleryKeys(editingVendor?.galleryImageKeys ?? ['venue', 'hero']);
    setContactPhone(editingVendor?.contactPhone ?? '+91 98400 00000');
    setContactEmail(editingVendor?.contactEmail ?? currentUser?.email ?? '');
    setExperienceYears(String(editingVendor?.experienceYears ?? 3));
    setFeatured(editingVendor?.featured ?? false);
    setIsActive(editingVendor?.isActive ?? true);
    setError('');
  }, [open, editingVendor, currentUser, db.categories]);

  if (!open) return null;

  const toggleGalleryKey = (key: MediaKey) => {
    setGalleryKeys((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError('');

    const startNum = Number(startingPrice);
    const maxNum = Number(priceMax);
    const expNum = Number(experienceYears);

    if (Number.isNaN(startNum) || startNum < 0) {
      setError('Starting price must be a non-negative number.');
      return;
    }

    const payload: VendorInput = {
      businessName,
      ownerName,
      categoryId,
      subcategories: subcategoriesText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      city,
      area,
      shortDescription,
      about: about || shortDescription,
      startingPrice: startNum,
      priceMax: Number.isNaN(maxNum) ? startNum : Math.max(startNum, maxNum),
      availabilityStatus,
      coverImageKey,
      galleryImageKeys: galleryKeys.length > 0 ? galleryKeys : [coverImageKey],
      contactPhone,
      contactEmail,
      experienceYears: Number.isNaN(expNum) ? 0 : Math.max(0, expNum),
      featured,
      isActive,
    };

    const res = editingVendor
      ? updateVendor(editingVendor.id, payload)
      : addVendor(payload);

    if (!res.ok) {
      setError(res.error || 'Could not save vendor.');
      return;
    }
    onClose();
  };

  const inputClass =
    'w-full px-3.5 py-2 rounded-lg border border-gray-200 dark:border-white/15 bg-[#F9FAFB] dark:bg-[#0E1017] text-sm text-[#1F2937] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#8B5CF6]';

  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="bg-white dark:bg-[#161923] border border-gray-200 dark:border-white/10 rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 sm:p-7 shadow-xl">
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-gray-100 dark:border-white/10">
          <h2 className="font-display text-2xl font-semibold text-[#1F2937] dark:text-white">
            {editingVendor ? 'Edit Vendor Listing' : 'Add New Vendor Listing'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-2 rounded-lg text-[#6B7280] hover:bg-gray-100 dark:hover:bg-white/10 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {error && (
          <div className="mt-4 p-3 rounded-lg bg-[#FEF2F2] dark:bg-rose-950/30 border border-[#DC2626]/30 text-xs text-[#DC2626] dark:text-rose-300">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#374151] dark:text-gray-300 mb-1">
                Business Name *
              </label>
              <input
                type="text"
                required
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#374151] dark:text-gray-300 mb-1">
                Owner Name *
              </label>
              <input
                type="text"
                required
                value={ownerName}
                onChange={(e) => setOwnerName(e.target.value)}
                className={inputClass}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#374151] dark:text-gray-300 mb-1">
                Category *
              </label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className={inputClass}
              >
                {db.categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#374151] dark:text-gray-300 mb-1">
                Subcategories (comma separated)
              </label>
              <input
                type="text"
                value={subcategoriesText}
                onChange={(e) => setSubcategoriesText(e.target.value)}
                placeholder="Candid Photography, Video Coverage"
                className={inputClass}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#374151] dark:text-gray-300 mb-1">
                City *
              </label>
              <select value={city} onChange={(e) => setCity(e.target.value)} className={inputClass}>
                {INDIAN_CITIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#374151] dark:text-gray-300 mb-1">
                Area / Neighbourhood
              </label>
              <input
                type="text"
                value={area}
                onChange={(e) => setArea(e.target.value)}
                placeholder="e.g. Indiranagar"
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#374151] dark:text-gray-300 mb-1">
                Experience (Years)
              </label>
              <input
                type="number"
                min={0}
                value={experienceYears}
                onChange={(e) => setExperienceYears(e.target.value)}
                className={inputClass}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#374151] dark:text-gray-300 mb-1">
                Starting Price (₹) *
              </label>
              <input
                type="number"
                min={0}
                required
                value={startingPrice}
                onChange={(e) => setStartingPrice(e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#374151] dark:text-gray-300 mb-1">
                Max Price Range (₹)
              </label>
              <input
                type="number"
                min={0}
                value={priceMax}
                onChange={(e) => setPriceMax(e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#374151] dark:text-gray-300 mb-1">
                Availability
              </label>
              <select
                value={availabilityStatus}
                onChange={(e) => setAvailabilityStatus(e.target.value as AvailabilityStatus)}
                className={inputClass}
              >
                <option value="available">Available</option>
                <option value="limited">Limited Dates</option>
                <option value="booked">Fully Booked</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#374151] dark:text-gray-300 mb-1">
              Short Description *
            </label>
            <input
              type="text"
              required
              value={shortDescription}
              onChange={(e) => setShortDescription(e.target.value)}
              placeholder="One-line summary shown on vendor cards"
              className={inputClass}
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#374151] dark:text-gray-300 mb-1">
              About the Business
            </label>
            <textarea
              rows={3}
              value={about}
              onChange={(e) => setAbout(e.target.value)}
              className={inputClass}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#374151] dark:text-gray-300 mb-1">
                Contact Phone *
              </label>
              <input
                type="tel"
                required
                value={contactPhone}
                onChange={(e) => setContactPhone(e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#374151] dark:text-gray-300 mb-1">
                Contact Email *
              </label>
              <input
                type="email"
                required
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
                className={inputClass}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#374151] dark:text-gray-300 mb-1">
              Cover Image
            </label>
            <select
              value={coverImageKey}
              onChange={(e) => setCoverImageKey(e.target.value as MediaKey)}
              className={inputClass}
            >
              {MEDIA_KEY_OPTIONS.map((opt) => (
                <option key={opt.key} value={opt.key}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <p className="text-xs font-medium text-[#374151] dark:text-gray-300 mb-2">
              Portfolio Gallery Images (select one or more)
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {MEDIA_KEY_OPTIONS.map((opt) => {
                const selected = galleryKeys.includes(opt.key as MediaKey);
                return (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => toggleGalleryKey(opt.key as MediaKey)}
                    className={`px-2.5 py-2 rounded-lg border text-[11px] font-medium text-left transition-colors cursor-pointer ${
                      selected
                        ? 'border-[#7C3AED] bg-[#EDE7FF] dark:bg-[#7C3AED]/20 text-[#5B21B6] dark:text-[#DDD6FE]'
                        : 'border-gray-200 dark:border-white/15 text-[#6B7280] dark:text-gray-400'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-6 pt-2">
            <label className="inline-flex items-center gap-2 text-xs text-[#374151] dark:text-gray-300 cursor-pointer">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="accent-[#7C3AED]"
              />
              Listing Active
            </label>
            {currentUser?.role === 'admin' && (
              <label className="inline-flex items-center gap-2 text-xs text-[#374151] dark:text-gray-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={featured}
                  onChange={(e) => setFeatured(e.target.checked)}
                  className="accent-[#7C3AED]"
                />
                Featured on Homepage
              </label>
            )}
          </div>

          <div className="pt-4 border-t border-gray-100 dark:border-white/10 flex justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-gray-200 dark:border-white/15 text-sm font-medium text-[#1F2937] dark:text-white cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-lg bg-[#7C3AED] hover:bg-[#6D28D9] text-white text-sm font-medium cursor-pointer"
            >
              {editingVendor ? 'Save Changes' : currentUser?.role === 'admin' ? 'Create Vendor' : 'Submit for Approval'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
