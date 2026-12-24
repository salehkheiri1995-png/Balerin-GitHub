"use client";
import Image, { getImageProps } from "next/image";

type ShopImageProps = {
  src?: string | null;
  alt: string;
  width: number;
  height: number;
  sizes?: string;
  quality?: number;
  priority?: boolean;
  className?: string;
};

export function ShopImage({
  src,
  alt,
  width,
  height,
  sizes,
  quality = 75,
  priority = false,
  className,
}: ShopImageProps) {
  const url = src || "/brand.webp";
  if (url.startsWith("/")) {
    return (
      <Image
        src={url}
        alt={alt}
        width={width}
        height={height}
        sizes={sizes}
        quality={quality}
        priority={priority}
        fetchPriority={priority ? "high" : undefined}
        className={className}
      />
    );
  }
  return (
    <img
      src={url}
      alt={alt}
      width={width}
      height={height}
      loading={priority ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : undefined}
      decoding="async"
      className={className}
    />
  );
}

export function ShopPicture({
  desktopSrc,
  mobileSrc,
  alt,
  desktopWidth = 1440,
  desktopHeight = 520,
  mobileWidth = 768,
  mobileHeight = 440,
  sizes = "(max-width: 740px) 100vw, 78vw",
  quality = 80,
  priority = false,
  className,
}: {
  desktopSrc: string;
  mobileSrc?: string;
  alt: string;
  desktopWidth?: number;
  desktopHeight?: number;
  mobileWidth?: number;
  mobileHeight?: number;
  sizes?: string;
  quality?: number;
  priority?: boolean;
  className?: string;
}) {
  const effectiveMobile = mobileSrc || desktopSrc;
  const bothLocal =
    desktopSrc.startsWith("/") && effectiveMobile.startsWith("/");

  if (!bothLocal) {
    return (
      <picture>
        {mobileSrc && (
          <source media="(max-width:740px)" srcSet={mobileSrc} />
        )}
        <img
          src={desktopSrc}
          alt={alt}
          width={desktopWidth}
          height={desktopHeight}
          loading={priority ? "eager" : "lazy"}
          fetchPriority={priority ? "high" : undefined}
          decoding="async"
          className={className}
        />
      </picture>
    );
  }

  if (effectiveMobile === desktopSrc) {
    return (
      <picture>
        <ShopImage
          src={desktopSrc}
          alt={alt}
          width={desktopWidth}
          height={desktopHeight}
          sizes={sizes}
          quality={quality}
          priority={priority}
          className={className}
        />
      </picture>
    );
  }

  const {
    props: { srcSet: mobileSet },
  } = getImageProps({
    alt,
    width: mobileWidth,
    height: mobileHeight,
    quality,
    priority,
    sizes: "100vw",
    src: effectiveMobile,
  });
  const { props: desktopProps } = getImageProps({
    alt,
    width: desktopWidth,
    height: desktopHeight,
    quality,
    priority,
    sizes,
    src: desktopSrc,
  });

  return (
    <picture>
      <source media="(max-width:740px)" srcSet={mobileSet} sizes="100vw" />
      <img
        {...desktopProps}
        fetchPriority={priority ? "high" : undefined}
        className={className}
      />
    </picture>
  );
}
