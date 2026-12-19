import BrandPhoto from "@/components/BrandPhoto"
import HtwgLogo from "@/components/HtwgLogo"
import Logo from "@/components/Logo"
import React from "react"

/**
 * Shared layout of the login and sign-up pages: a brand panel next to the form.
 */
export const AuthPageLayout = ({
  title,
  description,
  children,
  footer,
}: {
  title: string;
  description: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) => {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="relative isolate hidden flex-col justify-between p-10 text-white original:bg-zinc-900 lg:flex">
        <BrandPhoto className="-z-10" variant="panel" />
        <div className="flex items-center gap-4">
          <HtwgLogo inverted />
          <span aria-hidden className="h-8 w-px bg-white/50 original:hidden" />
          <span className="flex items-center gap-2 text-lg font-bold">
            <Logo />
            Teamable
          </span>
        </div>
        <div className="mb-6 flex max-w-md flex-col gap-3 drop-shadow-sm">
          <p className="text-2xl font-semibold leading-snug">
            Form balanced student teams in a few minutes.
          </p>
          <p className="opacity-90 leading-relaxed">
            Import the students of your course, choose how teams should be
            formed, and export the teams back to your course.
          </p>
        </div>
      </div>
      <div className="flex items-center justify-center bg-background px-6 py-12">
        <div className="flex w-full max-w-[360px] flex-col gap-6">
          <div className="flex items-center justify-center gap-4 lg:hidden">
            <HtwgLogo />
            <span aria-hidden className="h-8 w-px bg-border original:hidden" />
            <span className="flex items-center gap-2 text-lg font-bold text-primary">
              <Logo />
              <span className="text-foreground">Teamable</span>
            </span>
          </div>
          <div className="flex flex-col gap-2 text-center">
            <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
            <p className="text-sm text-muted-foreground">{description}</p>
          </div>
          {children}
          {footer && (
            <div className="text-center text-sm text-muted-foreground">{footer}</div>
          )}
        </div>
      </div>
    </div>
  )
}
