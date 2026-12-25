import Image from "next/image";

/**
 * Product image that fills its (sized, relative) parent. Remote https images are served
 * unoptimised because their hosts are not known at build time; local images are optimised.
 */
export function StoreImage({
  src,
  alt,
  sizes,
  priority = false,
}: {
  src: string;
  alt: string;
  sizes: string;
  priority?: boolean;
}) {
  return (
    <Image
      src={src}
      alt={alt}
      fill
      sizes={sizes}
      priority={priority}
      unoptimized={src.startsWith("https://")}
      className="object-cover"
    />
  );
}
