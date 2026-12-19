import HtwgLogo from "@/components/HtwgLogo"
import Logo from "@/components/Logo"
import Link from "next/link"

const NavbarPlain = () => {
  return (
    <header className="sticky top-0 z-40 border-b bg-background shadow-sm">
      <div className="container flex h-[4.5rem] items-center">
        <Link href="/" className="flex items-center gap-4" aria-label="Teamable, go to my course">
          <HtwgLogo className="hidden sm:block" />
          <span aria-hidden className="hidden h-8 w-px bg-border sm:block original:!hidden" />
          <span className="flex items-center gap-2 text-primary">
            <Logo />
            <span className="text-lg font-bold text-foreground">Teamable</span>
          </span>
        </Link>
      </div>
    </header>
  )
}

export default NavbarPlain
