import BrandPhoto from "@/components/BrandPhoto"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { Action } from "@/types"
import { ChevronRightIcon } from "@radix-ui/react-icons"
import Link from "next/link"
import React from "react"

type PageViewProps = {
  children: React.ReactNode;
  title: string;
  // one or two sentences telling the user what this page is for
  description?: React.ReactNode;
  // small line above the title, e.g. a greeting
  eyebrow?: React.ReactNode;
  breadcrumbs?: Array<{
    title: string;
    href: string;
  }>;
  actions?: Array<Action>;
  // a larger title, for the start page
  hero?: boolean;
  // classes for the white content area, e.g. to remove its padding
  contentClassName?: string;
};

const PageView = ({
  children,
  title,
  description,
  eyebrow,
  breadcrumbs,
  actions,
  hero = false,
  contentClassName,
}: PageViewProps) => {
  return (
    <div className="relative isolate">
      {/* the Konstanz photo behind the page header, fading out into the background */}
      <BrandPhoto
        className="-z-10 bottom-auto h-[clamp(26rem,40vw,40rem)]"
        showCredit={false}
      />
      <main className="container flex flex-col gap-8 pb-12">
        <header
          className={cn(
            "flex flex-col gap-3 pt-10 text-white lg:pt-14 original:min-h-0 original:pt-8 original:text-foreground",
            hero ? "min-h-[13rem] lg:min-h-[16rem]" : "min-h-[9rem] lg:min-h-[11rem]",
            "original:min-h-0",
          )}
        >
          {breadcrumbs && breadcrumbs.length > 0 && (
            <nav aria-label="Breadcrumb">
              <ol className="flex flex-wrap items-center gap-1 text-sm text-white/85 drop-shadow original:text-muted-foreground original:drop-shadow-none">
                {breadcrumbs.map((breadcrumb, index) => {
                  const isLast = index === breadcrumbs.length - 1
                  return (
                    <li key={index} className="flex items-center gap-1">
                      {isLast ? (
                        <span aria-current="page" className="font-semibold text-white original:text-foreground">
                          {breadcrumb.title}
                        </span>
                      ) : (
                        <Link href={breadcrumb.href} className="hover:text-white hover:underline original:hover:text-foreground">
                          {breadcrumb.title}
                        </Link>
                      )}
                      {!isLast && <ChevronRightIcon aria-hidden className="h-4 w-4" />}
                    </li>
                  )
                })}
              </ol>
            </nav>
          )}
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="flex flex-col gap-2 drop-shadow-md original:drop-shadow-none">
              {eyebrow && <p className="font-medium text-white/90 original:text-muted-foreground">{eyebrow}</p>}
              <h1
                className={cn(
                  "font-bold tracking-tight",
                  hero ? "text-3xl lg:text-5xl" : "text-2xl lg:text-4xl",
                )}
              >
                {title}
              </h1>
              {description && (
                <p className="max-w-[60ch] leading-relaxed text-white/90 original:text-muted-foreground">{description}</p>
              )}
            </div>
            {actions && actions.length > 0 && (
              <div className="flex shrink-0 flex-wrap gap-2">
                {actions.map((action, index) => (
                  // wrapper carries the tooltip, since disabled buttons ignore pointer events
                  <span
                    key={`action-${index}`}
                    title={action.disabled ? action.disabledReason : undefined}
                  >
                    <Button
                      onClick={action.onClick}
                      loading={action.loading}
                      disabled={action.disabled}
                      // the first action is the main one; the others are light, to stand out on the photo
                      variant={index === 0 ? "default" : "outline"}
                      className={cn("shadow-md", index > 0 && "border-white/70 bg-white/90")}
                    >
                      {action.content}
                    </Button>
                  </span>
                ))}
              </div>
            )}
          </div>
        </header>
        {/* no hard border: no border and only a faint shadow: the white starts frosted at the top and becomes solid, so it blends into the photo */}
        <div
          className={cn(
            "rounded-2xl bg-gradient-to-b from-card/45 via-card/85 via-[8rem] to-card to-[18rem] p-4 text-card-foreground shadow-[0_16px_40px_-28px_rgba(29,33,37,0.25)] backdrop-blur-md sm:p-6 lg:p-8 original:border original:bg-card original:bg-none original:shadow-sm original:backdrop-blur-none",
            contentClassName,
          )}
        >
          {children}
        </div>
      </main>
    </div>
  )
}

export default PageView
