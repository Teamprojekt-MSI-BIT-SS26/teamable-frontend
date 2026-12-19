"use client"

import { useCourse } from "@/app/(app)/course/[courseId]/(hooks)/useCourse"
import { useAuthUser } from "@/app/(providers)/auth-user-provider"
import Logo from "@/components/Logo"
import HtwgLogo from "@/components/HtwgLogo"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { useLogout } from "@/hooks/use-logout"
import { cn } from "@/lib/utils"
import { HamburgerMenuIcon } from "@radix-ui/react-icons"
import Link from "next/link"
import { usePathname } from "next/navigation"

export const getCourseNavItems = (courseId: number) => [
  { title: "Setup", href: `/course/${courseId}/setup` },
  { title: "Students", href: `/course/${courseId}/students` },
  { title: "Teams", href: `/course/${courseId}/team-sets` },
]

const Navbar = () => {
  const { authUser } = useAuthUser()
  const { logoutSync } = useLogout()
  const { courseId, courseName } = useCourse()
  const pathname = usePathname()
  const navItems = getCourseNavItems(courseId)
  const isActive = (href: string) => pathname.startsWith(href)

  const displayName = authUser
    ? [authUser.first_name, authUser.last_name].filter(Boolean).join(" ") ||
      authUser.username
    : ""

  return (
    <header className="sticky top-0 z-40 border-b bg-background shadow-sm">
      <div className="container flex h-[4.5rem] items-center gap-6">
        <Link
          href={navItems[0].href}
          className="flex shrink-0 items-center gap-4"
          aria-label="Teamable, go to setup"
        >
          <HtwgLogo className="hidden sm:block" />
          <span aria-hidden className="hidden h-8 w-px bg-border sm:block original:!hidden" />
          <span className="flex items-center gap-2 text-primary">
            <Logo />
            <span className="text-lg font-bold text-foreground">Teamable</span>
          </span>
        </Link>

        <nav aria-label="Main" className="hidden h-full md:flex">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isActive(item.href) ? "page" : undefined}
              className={cn(
                "flex h-full items-center border-b-[3px] px-4 pt-[3px] text-[0.95rem] transition-colors",
                isActive(item.href)
                  ? "border-highlight font-semibold text-foreground"
                  : "border-transparent text-muted-foreground hover:border-border hover:text-foreground",
              )}
            >
              {item.title}
            </Link>
          ))}
        </nav>

        <div className="ml-auto flex min-w-0 items-center gap-4">
          <span
            className="hidden max-w-[28ch] truncate text-sm text-muted-foreground lg:block"
            title={courseName}
          >
            {courseName}
          </span>

          <DropdownMenu>
            <DropdownMenuTrigger
              aria-label="Account menu"
              className="rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Avatar className={cn(!authUser && "animate-pulse")}>
                <AvatarFallback className="bg-secondary font-semibold text-secondary-foreground">
                  {authUser
                    ? (authUser.first_name || authUser.username)[0].toUpperCase()
                    : ""}
                </AvatarFallback>
              </Avatar>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" sideOffset={8}>
              {displayName && (
                <>
                  <DropdownMenuLabel className="font-normal">
                    <p className="font-semibold">{displayName}</p>
                    <p className="text-xs text-muted-foreground">{courseName}</p>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                </>
              )}
              <DropdownMenuItem onClick={logoutSync}>Log out</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          <div className="flex md:hidden">
            <DropdownMenu>
              <DropdownMenuTrigger aria-label="Open menu">
                <HamburgerMenuIcon className="h-6 w-6" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="min-w-[12rem]">
                {navItems.map((item) => (
                  <DropdownMenuItem key={item.href} asChild>
                    <Link
                      href={item.href}
                      className={cn(isActive(item.href) && "font-semibold")}
                    >
                      {item.title}
                    </Link>
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </div>
    </header>
  )
}

export default Navbar
