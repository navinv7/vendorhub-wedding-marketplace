import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import type { MediaKey } from '../../types/marketplace';
import { MediaFrame } from '../common/MediaFrame';

interface LightboxModalProps {
  open: boolean;
  images: MediaKey[];
  index: number;
  title: string;
  onClose: () => void;
  onIndexChange: (nextIndex: number) => void;
}

export function LightboxModal({
  open,
  images,
  index,
  title,
  onClose,
  onIndexChange,
}: LightboxModalProps) {
  if (!open || images.length === 0) return null;

  const safeIndex = ((index % images.length) + images.length) % images.length;
  const currentKey = images[safeIndex];

  return (
    <div
      className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`${title} portfolio gallery`}
      onClick={onClose}
    >
      <div
        className="relative max-w-4xl w-full"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between text-white mb-3">
          <p className="text-sm font-medium tabular-nums">
            {title} · {safeIndex + 1} / {images.length}
          </p>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close gallery"
            className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="relative">
          <MediaFrame
            imageKey={currentKey}
            alt={`${title} image ${safeIndex + 1}`}
            className="w-full aspect-[16/10] rounded-xl"
          />
          {images.length > 1 && (
            <>
              <button
                type="button"
                onClick={() => onIndexChange(safeIndex - 1)}
                aria-label="Previous image"
                className="absolute left-3 top-1/2 -translate-y-1/2 p-2.5 rounded-full bg-black/60 hover:bg-black/80 text-white cursor-pointer"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={() => onIndexChange(safeIndex + 1)}
                aria-label="Next image"
                className="absolute right-3 top-1/2 -translate-y-1/2 p-2.5 rounded-full bg-black/60 hover:bg-black/80 text-white cursor-pointer"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
