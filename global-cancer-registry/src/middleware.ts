import { NextRequest, NextResponse } from "next/server";

const PUBLIC_PATHS = ["/", "/api/login", "/privacy", "/terms", "/contact"];

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isPublic = PUBLIC_PATHS.some((p) => pathname === p || pathname.startsWith(`${p}/`));
  if (isPublic || pathname.startsWith("/api/")) return NextResponse.next();

  if (pathname.startsWith("/dashboard")) {
    const token = request.cookies.get("gcr_session")?.value;
    if (!token) {
      const url = request.nextUrl.clone();
      url.pathname = "/";
      url.searchParams.set("from", pathname);
      return NextResponse.redirect(url);
    }
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard/:path*", "/((?!_next/static|_next/image|favicon.ico).*)"],
};