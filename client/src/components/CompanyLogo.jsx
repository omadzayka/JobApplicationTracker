import { useState } from 'react';
import { guessDomain, logoUrl, initials } from '../utils/logo';

const SIZES = { sm: 'h-8 w-8 text-xs', md: 'h-10 w-10 text-sm', lg: 'h-16 w-16 text-lg' };

/** Company logo with a graceful fallback to initials if the image fails. */
export default function CompanyLogo({ companyName, jobUrl, size = 'md' }) {
  const src = logoUrl(guessDomain(jobUrl, companyName));
  const [failedSrc, setFailedSrc] = useState(null);
  const failed = !src || failedSrc === src;

  return (
    <div
      className={`${SIZES[size]} flex shrink-0 items-center justify-center overflow-hidden rounded-lg border border-line bg-white font-semibold text-ink`}
    >
      {failed ? (
        <span aria-hidden="true">{initials(companyName)}</span>
      ) : (
        <img
          src={src}
          alt=""
          loading="lazy"
          className="h-full w-full object-contain p-1"
          onError={() => setFailedSrc(src)}
        />
      )}
    </div>
  );
}
