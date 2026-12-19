import Footer from "@/components/Footer"
import { AuthUserContextProvider } from "@/app/(providers)/auth-user-provider"

export default function CourseLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AuthUserContextProvider>
      <div className="flex min-h-screen flex-col">
        <div className="flex-1">{children}</div>
        <Footer />
      </div>
    </AuthUserContextProvider>
  )
}
