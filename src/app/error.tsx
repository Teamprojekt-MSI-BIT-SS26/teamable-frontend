"use client"

import NavbarPlain from "@/components/NavbarPlain"
import { StateMessage } from "@/components/StateMessage"
import { Button, buttonVariants } from "@/components/ui/button"
import Link from "next/link"

// Shown instead of a blank page when a page crashes unexpectedly.
export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <>
      <NavbarPlain />
      <main className="container py-16">
        <div className="rounded-xl border bg-card shadow-sm">
          <StateMessage
            variant="error"
            title="Something went wrong"
            description="This page could not be displayed. Please try again. If the problem persists, open Teamable again from your course or contact the Teamable team."
            actions={
              <>
                <Button onClick={reset}>Try again</Button>
                <Link href="/" className={buttonVariants({ variant: "outline" })}>
                  Go to my course
                </Link>
              </>
            }
          />
        </div>
      </main>
    </>
  )
}
