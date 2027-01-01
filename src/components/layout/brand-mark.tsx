import Image from "next/image";

const LOGOS = {
  /** Emblem above the name and tagline: the logo as supplied. */
  full: { src: "/brand/logo.svg", width: 436, height: 350 },
  /** The same for the burgundy footer, where burgundy letters would vanish. */
  light: { src: "/brand/logo-light.svg", width: 436, height: 350 },
  /** Emblem beside the name, for short bars where the stacked logo would be unreadable. */
  wide: { src: "/brand/logo-wide.svg", width: 440, height: 150 },
} as const;

/** The shop's logo. Set its height with `className`. The link around it carries the name. */
export function BrandMark({
  variant = "wide",
  className = "h-12",
}: {
  variant?: keyof typeof LOGOS;
  className?: string;
}) {
  const logo = LOGOS[variant];
  return (
    <Image
      src={logo.src}
      width={logo.width}
      height={logo.height}
      alt=""
      unoptimized
      loading={variant === "light" ? "lazy" : "eager"}
      className={`w-auto max-w-none ${className}`}
    />
  );
}
