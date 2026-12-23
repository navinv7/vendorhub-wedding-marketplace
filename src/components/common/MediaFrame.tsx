import { useState } from 'react';
import { FALLBACK_LABELS, MEDIA_ASSETS } from '../../lib/media';
import type { MediaKey } from '../../types/marketplace';

interface MediaFrameProps {
  imageKey: MediaKey;
  alt: string;
  className?: string;
  imgClassName?: string;
}

export function MediaFrame({
  imageKey,
  alt,
  className = '',
  imgClassName = '',
}: MediaFrameProps) {
  const [failed, setFailed] = useState(false);
  const src = MEDIA_ASSETS[imageKey];
  const fallback = FALLBACK_LABELS[imageKey];

  if (!src || failed) {
    return (
      <div
        className={`relative overflow-hidden bg-gradient-to-br from-[#2E1A47] via-[#4C1D95] to-[#1E1B4B] flex items-center justify-center ${className}`}
        role="img"
        aria-label={alt}
      >
        <svg
          className="absolute inset-0 w-full h-full opacity-25"
          viewBox="0 0 400 300"
          fill="none"
          aria-hidden="true"
        >
          <circle cx="200" cy="150" r="120" stroke="#EDE7FF" strokeWidth="1" />
          <circle cx="200" cy="150" r="88" stroke="#C4B5FD" strokeWidth="1" />
          <circle cx="200" cy="150" r="56" stroke="#DDD6FE" strokeWidth="1" strokeDasharray="4 6" />
          <path d="M40 150 H110 M290 150 H360" stroke="#EDE7FF" strokeWidth="1" opacity="0.6" />
          <path d="M120 220 Q200 130 280 220" stroke="#C4B5FD" strokeWidth="1.2" opacity="0.7" />
        </svg>
        <div className="relative z-10 text-center px-6">
          <p className="font-display text-xl font-medium text-white tracking-tight">
            {fallback.title}
          </p>
          <p className="text-xs text-[#DDD6FE] mt-1 tracking-wide">
            {fallback.subtitle}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className={`relative overflow-hidden bg-[#EDE7FF] dark:bg-[#1E2230] ${className}`}>
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`w-full h-full object-cover ${imgClassName}`}
      />
    </div>
  );
}
