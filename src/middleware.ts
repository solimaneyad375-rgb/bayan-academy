import { NextRequest, NextResponse } from "next/server";
import { jwtVerify } from "jose";

const SESSION_COOKIE_NAME = "bayan_session";

function getEncodedSecretKey(): Uint8Array {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 16) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("JWT_SECRET environment variable must be configured in production.");
    }
    return new TextEncoder().encode("bayan-academy-ephemeral-local-dev-only");
  }
  return new TextEncoder().encode(secret);
}

function homeForRole(role: string): string {
  switch (role) {
    case "SUPER_ADMIN":
      return "/admin";
    case "EXAMINER":
      return "/examiner";
    case "COORDINATOR":
      return "/coordinator";
    default:
      return "/dashboard";
  }
}

function isRoleAllowedOnPath(role: string, pathname: string): boolean {
  if (role === "SUPER_ADMIN") {
    return (
      pathname.startsWith("/admin") ||
      pathname.startsWith("/examiner") ||
      pathname.startsWith("/coordinator") ||
      pathname.startsWith("/exam/preview") ||
      pathname.startsWith("/results")
    );
  }

  if (role === "EXAMINER") {
    return (
      pathname === "/examiner" ||
      pathname.startsWith("/examiner/") ||
      pathname.startsWith("/admin/exams") ||
      pathname.startsWith("/admin/results") ||
      pathname.startsWith("/admin/certificates") ||
      pathname.startsWith("/exam/preview") ||
      pathname.startsWith("/results")
    );
  }

  if (role === "COORDINATOR") {
    return (
      pathname === "/coordinator" ||
      pathname.startsWith("/coordinator/") ||
      pathname.startsWith("/admin/candidates")
    );
  }

  if (role === "CANDIDATE") {
    return (
      pathname.startsWith("/dashboard") ||
      pathname.startsWith("/results") ||
      (pathname.startsWith("/exam") && !pathname.startsWith("/exam/preview"))
    );
  }

  return false;
}

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  const isProtected =
    pathname.startsWith("/admin") ||
    pathname.startsWith("/examiner") ||
    pathname.startsWith("/coordinator") ||
    pathname.startsWith("/dashboard") ||
    pathname.startsWith("/exam") ||
    pathname.startsWith("/results");

  if (!isProtected) {
    return NextResponse.next();
  }

  const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  if (!token) {
    return NextResponse.redirect(new URL("/login", req.url));
  }

  try {
    const { payload } = await jwtVerify(token, getEncodedSecretKey());
    const role = String(payload.role || "");

    if (!isRoleAllowedOnPath(role, pathname)) {
      const target = new URL(homeForRole(role), req.url);
      target.searchParams.set("unauthorized", "1");
      return NextResponse.redirect(target);
    }

    return NextResponse.next();
  } catch {
    return NextResponse.redirect(new URL("/login", req.url));
  }
}

export const config = {
  matcher: [
    "/admin/:path*",
    "/examiner/:path*",
    "/coordinator/:path*",
    "/dashboard/:path*",
    "/exam/:path*",
    "/results/:path*",
  ],
};
