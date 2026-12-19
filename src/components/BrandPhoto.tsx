import { BRAND_PHOTO } from "@/lib/brand"
import { cn } from "@/lib/utils"
import Image from "next/image"

/**
 * The Konstanz photo as a background. How it is coloured depends on the
 * colour variant (teal: colour film, slate: natural), see globals.css.
 *
 * - "page": behind the page header; darker on the left for white text and fading
 *   out into the page background at the bottom, so it has no hard edge.
 * - "panel": fills a panel (login and sign-up page); darker at the bottom for the text.
 */
const BrandPhoto = ({
  className,
  showCredit = true,
  variant = "page",
}: {
  className?: string;
  showCredit?: boolean;
  variant?: "page" | "panel";
}) => (
  <div className={cn("absolute inset-0 overflow-hidden original:hidden", className)}>
    <Image
      src={BRAND_PHOTO.src}
      alt=""
      fill
      priority
      sizes="100vw"
      // keep the Rheintor tower (right) and the bridge in view. In the photo the bridge sits at
      // ~41 % of the height; at 48 % it stays in the upper, unfaded part of the header on
      // wide windows too (at 12 % it slid down behind the fade and the content card)
      className={cn(
        "object-cover",
        "brand-photo-image",
        variant === "page" ? "object-[center_48%]" : "object-[82%_center]",
      )}
    />
    {variant === "page" ? (
      <>
        <div
          aria-hidden
          className="brand-photo-shade absolute inset-0"
        />
        <div
          aria-hidden
          className="absolute inset-0 bg-gradient-to-b from-page/0 from-45% via-page/70 via-75% to-page"
        />
      </>
    ) : (
      <div
        aria-hidden
        className="brand-photo-panel-shade absolute inset-0"
      />
    )}
    {showCredit && (
      <a
        href={BRAND_PHOTO.creditUrl}
        target="_blank"
        rel="noreferrer"
        className="absolute bottom-2 right-3 text-[0.7rem] text-white/80 drop-shadow hover:text-white hover:underline"
      >
        {BRAND_PHOTO.credit}
      </a>
    )}
  </div>
)

export default BrandPhoto
