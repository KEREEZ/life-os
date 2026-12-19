import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

// Routes that don't require authentication
const PUBLIC_ROUTES = ["/", "/login", "/api/auth", "/api/public-prefs"];

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // Database-free visual review only on Vercel preview deployments.
  if (process.env.VERCEL_ENV === "preview" && pathname === "/design-preview") return NextResponse.next();

  // Allow public routes
  if (PUBLIC_ROUTES.some((route) => pathname === route || pathname.startsWith(route + "/"))) {
    return NextResponse.next();
  }

  // Allow static assets and Next.js internals
  if (pathname.startsWith("/_next") || pathname.startsWith("/favicon") || pathname.includes(".") || pathname.startsWith("/manifest")) {
    return NextResponse.next();
  }

  // Scoped Study import tokens are verified inside the route; no other API is exposed.
  if (pathname === "/api/study" && req.method === "POST" && /^Bearer study_[a-f0-9]{64}$/.test(req.headers.get("authorization") || "")) return NextResponse.next();

  // Scoped Reel import tokens are verified by the dedicated route.
  if (pathname === "/api/reels" && req.method === "POST" && /^Bearer reels_[a-f0-9]{64}$/.test(req.headers.get("authorization") || "")) return NextResponse.next();

  // Check if session cookie exists (full verification happens server-side)
  const cookie = req.headers.get("cookie") || "";
  const hasSession = cookie.includes("lifeos-session=");

  if (!hasSession) {
    if (pathname.startsWith("/api/")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.redirect(new URL("/login", req.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
