import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { jwtVerify } from "jose";

const SECRET = new TextEncoder().encode(process.env.JWT_SECRET ?? "nastar-food-jwt-secret-2026");

export async function middleware(req: NextRequest) {
  const path = req.nextUrl.pathname;

  // Routes protégées admin (sauf /admin/connexion)
  if (path.startsWith("/admin") && path !== "/admin/connexion" && path !== "/admin") {
    const token = req.cookies.get("nastar_admin_token")?.value;
    if (!token) return NextResponse.redirect(new URL("/admin/connexion", req.url));
    try {
      const { payload } = await jwtVerify(token, SECRET);
      if (payload.role !== "admin") {
        return NextResponse.redirect(new URL("/admin/connexion", req.url));
      }
    } catch {
      return NextResponse.redirect(new URL("/admin/connexion", req.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*"],
};
