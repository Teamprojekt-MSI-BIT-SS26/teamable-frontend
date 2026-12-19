import Link from "next/link"
import { SignupForm } from "./(components)/SignupForm"
import { AuthPageLayout } from "@/app/(accounts)/accounts/(components)/AuthPageLayout"

export default function SignupPage() {
  return (
    <AuthPageLayout
      title="Create an account"
      description="Enter your email and choose a password."
      footer={
        <>
          Already have an account?{" "}
          <Link href="/accounts/login" className="font-medium text-primary underline">
            Log in
          </Link>
        </>
      }
    >
      <SignupForm />
    </AuthPageLayout>
  )
}
