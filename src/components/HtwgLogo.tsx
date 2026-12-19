import { cn } from "@/lib/utils"

/** Logo of the HTWG Konstanz, as in the HTWG Moodle header. */
const HtwgLogo = ({
  inverted = false,
  className,
}: {
  // white version for dark or photo backgrounds
  inverted?: boolean;
  className?: string;
}) => (
  // a plain img: the logo is a static file and must not go through the SVG loader
  // eslint-disable-next-line @next/next/no-img-element
  <img
    src={inverted ? "/brand/htwg-logo-white.svg" : "/brand/htwg-logo.svg"}
    alt="HTWG Hochschule Konstanz"
    className={cn("h-10 w-auto", className, "original:!hidden")}
  />
)

export default HtwgLogo
