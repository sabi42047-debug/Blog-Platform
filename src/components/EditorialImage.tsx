import { BookOpen } from 'lucide-react';
import { useState } from 'react';

interface EditorialImageProps {
  src?: string;
  alt: string;
  titleFallback: string;
  category?: string;
  className?: string;
}

export function EditorialImage({
  src,
  alt,
  titleFallback,
  category,
  className = '',
}: EditorialImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col justify-between p-6 bg-gradient-to-br from-[#EFECE6] via-[#F5F2EC] to-[#E5E0D5] border border-stone-200/80 text-stone-700 ${className}`}
        role="img"
        aria-label={alt}
      >
        <div className="flex items-center justify-between text-xs tracking-wider uppercase text-stone-500">
          <span>{category || 'Folio Essay'}</span>
          <BookOpen className="w-4 h-4 text-stone-400" aria-hidden="true" />
        </div>
        <p className="font-editorial text-lg font-medium text-stone-800 line-clamp-3 leading-snug mt-4">
          {titleFallback}
        </p>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`object-cover w-full h-full ${className}`}
    />
  );
}
