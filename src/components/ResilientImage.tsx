import { useState } from 'react';
import { KAWANTRA_LOGO_IMAGE } from '../data/defaultShowcase';

interface ResilientImageProps {
  src?: string;
  alt: string;
  className?: string;
  aspectClassName?: string;
  fallbackLabel?: string;
  fallbackLogoSrc?: string;
}

export function ResilientImage({
  src,
  alt,
  className = 'w-full h-full object-cover',
  aspectClassName = 'aspect-[4/3]',
  fallbackLabel,
  fallbackLogoSrc,
}: ResilientImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`${aspectClassName} w-full bg-[#EFECE5] border border-stone-200/80 flex flex-col items-center justify-center p-6 text-center`}
        role="img"
        aria-label={alt}
      >
        <img
          src={fallbackLogoSrc || KAWANTRA_LOGO_IMAGE}
          alt="Logo KAWANTRA"
          referrerPolicy="no-referrer"
          className="w-16 h-16 object-contain opacity-80 mb-3"
        />
        <span className="font-serif text-lg text-[#171614] max-w-xs line-clamp-2">
          {fallbackLabel || alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
