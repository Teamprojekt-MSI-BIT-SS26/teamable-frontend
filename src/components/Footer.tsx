import React from "react"
import Link from "next/link"
import HtwgLogo from "@/components/HtwgLogo"
import { BRAND_PHOTO } from "@/lib/brand"

const Footer = () => {
  return (
    <footer className="border-t bg-background">
      <div className="container flex flex-wrap items-center justify-between gap-4 py-6 text-sm text-muted-foreground">
        <div className="flex items-center gap-4">
          <HtwgLogo className="h-8 opacity-80" />
          <p>Teamable, 2025</p>
        </div>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
          <a
            href={BRAND_PHOTO.creditUrl}
            target="_blank"
            rel="noreferrer"
            className="hover:text-foreground hover:underline original:hidden"
          >
            {BRAND_PHOTO.credit}
          </a>
          <Link href="/privacy" className="hover:text-foreground hover:underline">
            Privacy policy
          </Link>
        </div>
      </div>
    </footer>
  )
}

export default Footer
