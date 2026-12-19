import Link from "next/link"
import { LogInForm } from "@/app/(accounts)/accounts/login/(components)/LogInForm"
import { AuthPageLayout } from "@/app/(accounts)/accounts/(components)/AuthPageLayout"

export default function LoginPage() {
  return (
    <AuthPageLayout
      title="Log in to Teamable"
      description="Enter your email and password to continue."
      footer={
        <>
          Don&apos;t have an account?{" "}
          <Link href="/accounts/signup" className="font-medium text-primary underline">
            Sign up
          </Link>
        </>
      }
    >
      <LogInForm />
    </AuthPageLayout>
  )
}
