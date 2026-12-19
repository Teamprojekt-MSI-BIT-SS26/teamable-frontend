import { redirect } from "next/navigation"
import { type NextRequest } from "next/server"
import { cookies } from "next/headers"
import { ROUTES } from "@/routes"

export const dynamic = "force-dynamic"
export async function GET(request: NextRequest) {
  const authToken = request.nextUrl.searchParams.get("token")
  const redirectPath = request.nextUrl.searchParams.get("path")

  // a route handler must return a Response; show the auth error page instead of crashing
  if (!authToken || !redirectPath) {
    redirect(ROUTES.AUTH_ERROR)
  }

  cookies().set("token", authToken, { path: "/" })
  redirect(redirectPath)
}
