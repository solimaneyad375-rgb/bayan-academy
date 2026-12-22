import { NextRequest, NextResponse } from "next/server";
import { jwtVerify, SignJWT } from "jose";

const SESSION_COOKIE_NAME = "bayan_session";
const THIRTY_DAYS_SECONDS = 30 * 24 * 60 * 60;
const SLIDING_REFRESH_SECONDS = 24 * 60 * 60;

function getSecretKey(): Uint8Array {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 16) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("JWT_SECRET environment variable must be configured in production.");
    }
    return new TextEncoder().encode("bayan-academy-ephemeral-local-dev-only");
  }
  return new TextEncoder().encode(secret);
}

function isAdminRole(role: string): boolean {
  return role === "SUPER_ADMIN" || role === "EXAMINER" || role === "COORDINATOR";
}

function isRoleAllowedOnPath(role: string, pathname: string): boolean {
  if (isAdminRole(role)) {
    return (
      pathname.startsWith("/admin") ||
      pathname.startsWith("/exam/preview") ||
      pathname.startsWith("/home") ||
      pathname.startsWith("/exams") ||
      pathname.startsWith("/certificates") ||
      pathname.startsWith("/account")
    );
  }
  if (role === "CANDIDATE") {
    return (
      pathname.startsWith("/home") ||
      pathname.startsWith("/exams") ||
      pathname.startsWith("/certificates") ||
      pathname.startsWith("/account") ||
      (pathname.startsWith("/exam/") && !pathname.startsWith("/exam/preview"))
    );
  }
  return false;
}

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  const isProtected =
    pathname.startsWith("/admin") ||
    pathname.startsWith("/home") ||
    pathname.startsWith("/exams") ||
    pathname.startsWith("/certificates") ||
    pathname.startsWith("/account") ||
    pathname.startsWith("/exam");

  if (!isProtected) {
    return NextResponse.next();
  }

  const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  if (!token) {
    const loginUrl = new URL("/login", req.url);
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  try {
    const { payload } = await jwtVerify(token, getSecretKey());
    const role = String(payload.role || "");

    if (!isRoleAllowedOnPath(role, pathname)) {
      const target = isAdminRole(role) ? "/admin" : "/home";
      return NextResponse.redirect(new URL(target, req.url));
    }

    const res = NextResponse.next();

    // Sliding 30-day session refresh when token is older than 24 hours
    const iat = typeof payload.iat === "number" ? payload.iat : 0;
    const nowSec = Math.floor(Date.now() / 1000);
    if (iat > 0 && nowSec - iat >= SLIDING_REFRESH_SECONDS) {
      const refreshed = await new SignJWT({
        sub: payload.sub,
        role: payload.role,
        sv: payload.sv ?? 1,
        jti: payload.jti ?? crypto.randomUUID(),
      })
        .setProtectedHeader({ alg: "HS256" })
        .setIssuedAt()
        .setExpirationTime("30d")
        .sign(getSecretKey());

      res.cookies.set(SESSION_COOKIE_NAME, refreshed, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
        maxAge: THIRTY_DAYS_SECONDS,
      });
    }

    return res;
  } catch {
    const res = NextResponse.redirect(new URL("/login", req.url));
    res.cookies.delete(SESSION_COOKIE_NAME);
    return res;
  }
}

export const config = {
  matcher: [
    "/home/:path*",
    "/exams/:path*",
    "/certificates/:path*",
    "/account/:path*",
    "/exam/:path*",
    "/admin/:path*",
  ],
};
