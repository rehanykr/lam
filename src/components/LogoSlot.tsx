import React from 'react';

interface LogoSlotProps {
  variant?: 'header' | 'footer';
}

/**
 * Brand logo slot rendering the exact cropped Lamdec logo (700x136, lossless WebP with PNG fallback)
 * at crisp 144x28 (header) / 148x29 (footer) dimensions without decoding a 4490x4490 bitmap.
 */
export const LogoSlot: React.FC<LogoSlotProps> = ({ variant = 'header' }) => {
  const isFooter = variant === 'footer';
  const width = isFooter ? 148 : 144;
  const height = isFooter ? 29 : 28;

  return (
    <span
      className={`inline-flex items-center select-none overflow-visible ${
        isFooter
          ? 'bg-[#FFFFFF] px-3 py-1.5 rounded-[8px] border border-[#D9D2C5]'
          : 'max-h-[28px] w-auto'
      }`}
    >
      <picture className="contents">
        <source srcSet="/images/lamdec-logo.webp" type="image/webp" />
        <img
          src="/images/lamdec-logo.png"
          alt="Lamdec Roofings"
          width={width}
          height={height}
          decoding="async"
          fetchPriority={isFooter ? undefined : 'high'}
          draggable={false}
          style={{
            maxHeight: isFooter ? '30px' : '28px',
            width: 'auto',
            overflow: 'visible',
          }}
          className="block shrink-0 max-h-[28px] h-[28px] w-auto overflow-visible"
        />
      </picture>
    </span>
  );
};
