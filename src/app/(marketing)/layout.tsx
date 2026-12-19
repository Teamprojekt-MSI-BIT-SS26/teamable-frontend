import Footer from "@/components/Footer"
import NavbarPlain from "@/components/NavbarPlain"

export default function PrivacyLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col">
      <NavbarPlain />
      <div className="flex-1">{children}</div>
      <Footer />
    </div>
  )
}
