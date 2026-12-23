import type { MarketplaceDatabase, User, Vendor } from '../types/marketplace';

/**
 * Simple rule-based recommendation engine (no external AI APIs).
 * Scores active, approved vendors using favorite categories, viewed history,
 * booking history, preferred location, rating, and popularity.
 */
export function getRecommendedVendors(
  db: MarketplaceDatabase,
  user: User | null,
  viewedVendorIds: string[],
  limit = 3
): { vendors: Vendor[]; reason: string } {
  const candidates = db.vendors.filter(
    (v) => v.approvalStatus === 'approved' && v.isActive
  );

  if (candidates.length === 0) {
    return { vendors: [], reason: 'No vendors available yet.' };
  }

  const favoriteVendorIds = new Set(
    user ? db.favorites.filter((f) => f.userId === user.id).map((f) => f.vendorId) : []
  );
  const bookedVendorIds = new Set(
    user ? db.bookings.filter((b) => b.userId === user.id).map((b) => b.vendorId) : []
  );

  const preferredCategories = new Set<string>();
  favoriteVendorIds.forEach((id) => {
    const v = db.vendors.find((x) => x.id === id);
    if (v) preferredCategories.add(v.categoryId);
  });
  bookedVendorIds.forEach((id) => {
    const v = db.vendors.find((x) => x.id === id);
    if (v) preferredCategories.add(v.categoryId);
  });
  viewedVendorIds.forEach((id) => {
    const v = db.vendors.find((x) => x.id === id);
    if (v) preferredCategories.add(v.categoryId);
  });

  const preferredCity = user?.city?.toLowerCase() ?? '';
  const hasPersonalSignals =
    preferredCategories.size > 0 || Boolean(preferredCity) || viewedVendorIds.length > 0;

  const scored = candidates
    .map((vendor) => {
      let score = vendor.rating * 10 + Math.min(vendor.reviewCount, 100) * 0.15;
      if (vendor.featured) score += 6;
      if (vendor.trending) score += 4;
      if (preferredCategories.has(vendor.categoryId)) score += 14;
      if (preferredCity && vendor.city.toLowerCase() === preferredCity) score += 12;
      if (favoriteVendorIds.has(vendor.id)) score -= 8; // Prefer fresh discoveries
      if (bookedVendorIds.has(vendor.id)) score -= 10;
      if (vendor.availabilityStatus === 'booked') score -= 6;
      return { vendor, score };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((entry) => entry.vendor);

  let reason = 'Top-rated and popular vendors across India.';
  if (hasPersonalSignals && preferredCity && preferredCategories.size > 0) {
    reason = `Matched to your interest categories and ${user?.city ?? 'preferred city'}.`;
  } else if (preferredCity) {
    reason = `Popular and highly rated vendors near ${user?.city}.`;
  } else if (preferredCategories.size > 0) {
    reason = 'Based on categories you have explored or saved.';
  }

  return { vendors: scored, reason };
}
