"use client"

import { CourseProvider } from "./(hooks)/useCourse"
import Navbar from "@/components/Navbar"

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <CourseProvider>
      <Navbar />
      {children}
    </CourseProvider>
  )
}
