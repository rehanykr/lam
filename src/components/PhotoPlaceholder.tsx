import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  PostLoadPreloadGroup,
  registerPostLoadImage,
  loadAndDecodeImage,
} from '../utils/imagePreloader';
import {
  markFrameMediaLoaded,
  resetFrameMediaLoaded,
} from '../utils/usePhotoEffects';

interface PhotoPlaceholderProps {
  label: string;
  alt: string;
  src?: string;
  webpSrcSet?: string;
  jpegSrcSet?: string;
  sizes?: string;
  width?: number;
  height?: number;
  objectPositionClass?: string;
  aspectRatio?: string;
  className?: string;
  preloadGroup?: PostLoadPreloadGroup;
  preloadSubPriority?: number;
  children?: React.ReactNode;
}

/**
 * Neutral warm-stone architectural photo slot with an embedded SVG <img> placeholder
 * when no real src is provided, or a full-bleed cover photo when src is supplied.
 * Supports responsive WebP + JPEG srcset hydration via imagePreloader.
 */
export const PhotoPlaceholder: React.FC<PhotoPlaceholderProps> = ({
  label,
  alt,
  src,
  webpSrcSet,
  jpegSrcSet,
  sizes,
  width = 1200,
  height = 750,
  objectPositionClass = 'object-center',
  aspectRatio = '16 / 10',
  className = '',
  preloadGroup,
  preloadSubPriority = 0,
  children,
}) => {
  const figureRef = useRef<HTMLElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [isLoaded, setIsLoaded] = useState<boolean>(false);

  const isRealImage = Boolean(src);

  const svgDataUri = `data:image/svg+xml;utf8,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="750" viewBox="0 0 1200 750">
      <rect width="1200" height="750" fill="#D9D2C5"/>
      <line x1="0" y1="750" x2="1200" y2="0" stroke="#C7BEB0" stroke-width="1"/>
      <line x1="0" y1="0" x2="1200" y2="750" stroke="#C7BEB0" stroke-width="1"/>
    </svg>`
  )}`;

  useLayoutEffect(() => {
    const figureEl = figureRef.current;
    const imgEl = imgRef.current;
    if (!figureEl || !imgEl) return;

    if (imgEl.complete && imgEl.naturalWidth > 0) {
      figureEl.dataset.photoLoaded = 'true';
      figureEl.dataset.photoSkeletonIdle = 'true';
      markFrameMediaLoaded(figureEl);
      setIsLoaded(true);
    } else {
      delete figureEl.dataset.photoLoaded;
      delete figureEl.dataset.photoSkeletonIdle;
      resetFrameMediaLoaded(figureEl);
      setIsLoaded(false);
    }
  }, [src, svgDataUri]);

  useEffect(() => {
    const figureEl = figureRef.current;
    const imgEl = imgRef.current;
    if (!figureEl || !imgEl) return;

    let cancelled = false;

    const markLoaded = () => {
      if (cancelled) return;
      figureEl.dataset.photoLoaded = 'true';
      figureEl.dataset.photoSkeletonIdle = 'true';
      markFrameMediaLoaded(figureEl);
      setIsLoaded(true);
    };

    if (imgEl.complete && imgEl.naturalWidth > 0) {
      markLoaded();
      void loadAndDecodeImage(imgEl);
      return () => {
        cancelled = true;
      };
    }

    if (src && preloadGroup) {
      const unregister = registerPostLoadImage(
        imgEl,
        preloadGroup,
        {
          src,
          webpSrcSet,
          jpegSrcSet,
          sizes,
          onDecoded: markLoaded,
          onError: markLoaded,
        },
        preloadSubPriority
      );

      return () => {
        cancelled = true;
        unregister();
      };
    }

    void loadAndDecodeImage(imgEl, {
      src: src ?? svgDataUri,
      webpSrcSet,
      jpegSrcSet,
      sizes,
      onDecoded: markLoaded,
      onError: markLoaded,
    });

    return () => {
      cancelled = true;
    };
  }, [jpegSrcSet, preloadGroup, preloadSubPriority, sizes, src, svgDataUri, webpSrcSet]);

  const shouldDeferSrc = Boolean(src && preloadGroup);
  const initialImgSrc = shouldDeferSrc ? undefined : (src ?? svgDataUri);

  return (
    <figure
      ref={figureRef}
      data-photo-managed="true"
      data-photo-frame="true"
      data-photo-loaded={isLoaded ? 'true' : 'false'}
      data-photo-skeleton-idle={isLoaded ? 'true' : undefined}
      className={`photo-placeholder-figure photo-skeleton-host relative overflow-hidden rounded-[24px] bg-[#D9D2C5] border border-[#C8BFB0] shadow-[0_8px_32px_rgba(43,39,36,0.10)] ${className}`}
      style={{ aspectRatio }}
    >
      <picture className="contents">
        {webpSrcSet && (
          <source
            type="image/webp"
            srcSet={shouldDeferSrc ? undefined : webpSrcSet}
            sizes={sizes}
          />
        )}
        {jpegSrcSet && (
          <source
            type="image/jpeg"
            srcSet={shouldDeferSrc ? undefined : jpegSrcSet}
            sizes={sizes}
          />
        )}
        <img
          ref={imgRef}
          src={initialImgSrc}
          srcSet={shouldDeferSrc ? undefined : jpegSrcSet}
          sizes={sizes}
          data-deferred-src={shouldDeferSrc ? 'true' : undefined}
          alt={alt}
          width={width}
          height={height}
          loading="eager"
          decoding="async"
          referrerPolicy="no-referrer"
          onLoad={(e) => {
            if (!e.currentTarget.getAttribute('src')) return;
            const figEl = figureRef.current;
            void loadAndDecodeImage(e.currentTarget).then(() => {
              if (figEl) {
                figEl.dataset.photoLoaded = 'true';
                figEl.dataset.photoSkeletonIdle = 'true';
                markFrameMediaLoaded(figEl);
              }
              setIsLoaded(true);
            });
          }}
          onError={() => {
            const figEl = figureRef.current;
            if (figEl) {
              figEl.dataset.photoLoaded = 'true';
              figEl.dataset.photoSkeletonIdle = 'true';
              markFrameMediaLoaded(figEl);
            }
            setIsLoaded(true);
          }}
          className={`photo-placeholder-img relative z-[2] w-full h-full object-cover block select-none ${
            isRealImage ? objectPositionClass : 'photo-placeholder-img--muted'
          }`}
        />
      </picture>
      <div className="absolute inset-0 z-[3] flex flex-col justify-between p-5 sm:p-6 pointer-events-none">
        {!isRealImage && (
          <div className="flex items-start justify-between gap-4">
            <span className="text-[11px] font-medium uppercase tracking-[0.12em] text-[#2B2724] bg-[#FFFFFF]/85 px-3 py-1 rounded-[16px] border border-[#FFFFFF]/60">
              {label}
            </span>
          </div>
        )}
        {children && <div className="pointer-events-auto mt-auto">{children}</div>}
      </div>
    </figure>
  );
};
