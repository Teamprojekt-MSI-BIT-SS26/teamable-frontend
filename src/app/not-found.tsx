import NavbarPlain from "@/components/NavbarPlain"
import { StateMessage } from "@/components/StateMessage"
import { buttonVariants } from "@/components/ui/button"
import Link from "next/link"

const NotFound = () => {
  return (
    <>
      <NavbarPlain />
      <main className="container py-16">
        <div className="rounded-xl border bg-card shadow-sm">
          <StateMessage
            title="Page not found"
            description="This page doesn't exist or has been moved. Check the link, or go back to your course."
            actions={
              <Link href="/" className={buttonVariants()}>
                Go to my course
              </Link>
            }
          />
        </div>
      </main>
    </>
  )
}

export default NotFound
