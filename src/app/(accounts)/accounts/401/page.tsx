import NavbarPlain from "@/components/NavbarPlain"
import { StateMessage } from "@/components/StateMessage"
import { buttonVariants } from "@/components/ui/button"
import Link from "next/link"

const AuthenticationErrorPage = () => {
  return (
    <>
      <NavbarPlain />
      <main className="container py-16">
        <div className="rounded-xl border bg-card shadow-sm">
          <StateMessage
            variant="error"
            title="We couldn't sign you in"
            description="Your login has expired, or your account is not linked to a course yet. Please open Teamable again from your course in your learning platform (e.g. Moodle). If this keeps happening, contact the Teamable team."
            actions={
              <Link href="/accounts/login" className={buttonVariants({ variant: "outline" })}>
                Log in with email instead
              </Link>
            }
          />
        </div>
      </main>
    </>
  )
}

export default AuthenticationErrorPage
