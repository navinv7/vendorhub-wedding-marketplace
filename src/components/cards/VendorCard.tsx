import { Heart, Scale, Star } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  formatINR,
  getAvailabilityColorClass,
  getAvailabilityLabel,
} from '../../lib/helpers';
import type { Vendor } from '../../types/marketplace';
import { MediaFrame } from '../common/MediaFrame';

interface VendorCardProps {
  vendor: Vendor;
  layout?: 'grid' | 'list';
}

export function VendorCard({ vendor, layout = 'grid' }: VendorCardProps) {
  const { navigate, isFavorite, toggleFavorite, compareIds, toggleCompare } = useApp();
  const fav = isFavorite(vendor.id);
  const inCompare = compareIds.includes(vendor.id);

  const openDetails = () => navigate({ page: 'vendor-details', vendorId: vendor.id });

  if (layout === 'list') {
    return (
      <article className="group flex flex-col sm:flex-row bg-white dark:bg-[#161923] border border-gray-200 dark:border-white/10 rounded-xl overflow-hidden transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-md">
        <div onClick={openDetails} className="sm:w-72 shrink-0 cursor-pointer">
          <MediaFrame
            imageKey={vendor.coverImageKey}
            alt={vendor.businessName}
            className="w-full h-52 sm:h-full"
            imgClassName="transition-transform duration-300 group-hover:scale-[1.03]"
          />
        </div>

        <div className="flex-1 p-5 sm:p-6 flex flex-col justify-between gap-4">
          <div>
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                <p className="text-xs text-[#6B7280] dark:text-gray-400">
                  {vendor.categoryName} <span aria-hidden="true">·</span> {vendor.city}
                  {vendor.featured && (
                    <>
                      <span aria-hidden="true"> · </span>
                      <span className="text-[#7C3AED] dark:text-[#C4B5FD] font-medium">Featured</span>
                    </>
                  )}
                </p>
                <h3
                  onClick={openDetails}
                  className="font-display text-xl font-semibold text-[#1F2937] dark:text-white mt-1 cursor-pointer hover:text-[#7C3AED] dark:hover:text-[#C4B5FD] transition-colors"
                >
                  {vendor.businessName}
                </h3>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => toggleCompare(vendor.id)}
                  aria-label={inCompare ? 'Remove from comparison' : 'Add to comparison'}
                  title={inCompare ? 'Remove from comparison' : 'Compare vendor'}
                  className={`p-2 rounded-lg border transition-colors cursor-pointer ${
                    inCompare
                      ? 'border-[#8B5CF6] bg-[#EDE7FF] dark:bg-[#8B5CF6]/20 text-[#7C3AED] dark:text-[#C4B5FD]'
                      : 'border-gray-200 dark:border-white/15 text-[#6B7280] dark:text-gray-400 hover:text-[#7C3AED]'
                  }`}
                >
                  <Scale className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => toggleFavorite(vendor.id)}
                  aria-label={fav ? 'Remove from favorites' : 'Save to favorites'}
                  className={`p-2 rounded-lg border transition-colors cursor-pointer ${
                    fav
                      ? 'border-[#8B5CF6] bg-[#EDE7FF] dark:bg-[#8B5CF6]/20 text-[#7C3AED] dark:text-[#C4B5FD]'
                      : 'border-gray-200 dark:border-white/15 text-[#6B7280] dark:text-gray-400 hover:text-[#7C3AED]'
                  }`}
                >
                  <Heart className={`w-4 h-4 ${fav ? 'fill-current' : ''}`} />
                </button>
              </div>
            </div>

            <p className="text-sm text-[#6B7280] dark:text-gray-300 mt-2.5 leading-relaxed line-clamp-2">
              {vendor.shortDescription}
            </p>

            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#6B7280] dark:text-gray-400 mt-3 tabular-nums">
              <span className="inline-flex items-center gap-1 font-medium text-[#1F2937] dark:text-gray-100">
                <Star className="w-3.5 h-3.5 text-[#F59E0B] fill-[#F59E0B]" />
                {vendor.rating > 0 ? vendor.rating.toFixed(1) : 'New'}
              </span>
              <span>({vendor.reviewCount} reviews)</span>
              <span aria-hidden="true">·</span>
              <span className={getAvailabilityColorClass(vendor.availabilityStatus)}>
                {getAvailabilityLabel(vendor.availabilityStatus)}
              </span>
            </div>
          </div>

          <div className="flex items-center justify-between gap-4 pt-4 border-t border-gray-100 dark:border-white/10">
            <div>
              <p className="text-xs text-[#6B7280] dark:text-gray-400">Starting from</p>
              <p className="text-lg font-semibold text-[#1F2937] dark:text-white tabular-nums">
                {formatINR(vendor.startingPrice)}
              </p>
            </div>
            <button
              type="button"
              onClick={openDetails}
              className="px-4 py-2 text-sm font-medium rounded-lg bg-[#7C3AED] hover:bg-[#6D28D9] text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              View details
            </button>
          </div>
        </div>
      </article>
    );
  }

  return (
    <article className="group flex flex-col bg-white dark:bg-[#161923] border border-gray-200 dark:border-white/10 rounded-xl overflow-hidden transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-md">
      <div className="relative cursor-pointer" onClick={openDetails}>
        <MediaFrame
          imageKey={vendor.coverImageKey}
          alt={vendor.businessName}
          className="aspect-[4/3] w-full"
          imgClassName="transition-transform duration-300 group-hover:scale-[1.03]"
        />
        <div className="absolute top-3 right-3 flex items-center gap-1.5">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              toggleCompare(vendor.id);
            }}
            aria-label={inCompare ? 'Remove from comparison' : 'Add to comparison'}
            title={inCompare ? 'Remove from comparison' : 'Compare vendor'}
            className={`p-2 rounded-lg backdrop-blur-sm transition-colors cursor-pointer ${
              inCompare
                ? 'bg-[#7C3AED] text-white'
                : 'bg-white/90 dark:bg-black/60 text-[#1F2937] dark:text-white hover:bg-white'
            }`}
          >
            <Scale className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              toggleFavorite(vendor.id);
            }}
            aria-label={fav ? 'Remove from favorites' : 'Save to favorites'}
            className={`p-2 rounded-lg backdrop-blur-sm transition-colors cursor-pointer ${
              fav
                ? 'bg-[#7C3AED] text-white'
                : 'bg-white/90 dark:bg-black/60 text-[#1F2937] dark:text-white hover:bg-white'
            }`}
          >
            <Heart className={`w-4 h-4 ${fav ? 'fill-current' : ''}`} />
          </button>
        </div>
      </div>

      <div className="flex-1 p-5 flex flex-col">
        <div className="text-xs text-[#6B7280] dark:text-gray-400 flex items-center justify-between gap-2">
          <span className="truncate">
            {vendor.categoryName} <span aria-hidden="true">·</span> {vendor.city}
          </span>
          <span className={`shrink-0 font-medium ${getAvailabilityColorClass(vendor.availabilityStatus)}`}>
            {getAvailabilityLabel(vendor.availabilityStatus)}
          </span>
        </div>

        <h3
          onClick={openDetails}
          className="font-display text-lg font-semibold text-[#1F2937] dark:text-white mt-1.5 cursor-pointer hover:text-[#7C3AED] dark:hover:text-[#C4B5FD] transition-colors line-clamp-1"
        >
          {vendor.businessName}
        </h3>

        <p className="text-sm text-[#6B7280] dark:text-gray-300 mt-1.5 line-clamp-2 leading-relaxed">
          {vendor.shortDescription}
        </p>

        <div className="flex items-center gap-1.5 text-xs text-[#6B7280] dark:text-gray-400 mt-3 tabular-nums">
          <Star className="w-3.5 h-3.5 text-[#F59E0B] fill-[#F59E0B]" />
          <span className="font-medium text-[#1F2937] dark:text-gray-100">
            {vendor.rating > 0 ? vendor.rating.toFixed(1) : 'New'}
          </span>
          <span>({vendor.reviewCount})</span>
          {vendor.featured && (
            <>
              <span aria-hidden="true">·</span>
              <span className="text-[#7C3AED] dark:text-[#C4B5FD]">Featured</span>
            </>
          )}
        </div>

        <div className="mt-auto pt-4 flex items-center justify-between gap-3 border-t border-gray-100 dark:border-white/10">
          <div className="min-w-0">
            <p className="text-xs text-[#6B7280] dark:text-gray-400">From</p>
            <p className="text-base font-semibold text-[#1F2937] dark:text-white tabular-nums truncate">
              {formatINR(vendor.startingPrice)}
            </p>
          </div>
          <button
            type="button"
            onClick={openDetails}
            className="px-3.5 py-2 text-xs font-medium rounded-lg border border-gray-200 dark:border-white/15 text-[#1F2937] dark:text-white hover:border-[#7C3AED] hover:text-[#7C3AED] dark:hover:text-[#C4B5FD] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            View details
          </button>
        </div>
      </div>
    </article>
  );
}
