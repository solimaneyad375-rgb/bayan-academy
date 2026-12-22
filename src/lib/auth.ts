import crypto from "crypto";
import argon2 from "argon2";
import bcrypt from "bcryptjs";
import { jwtVerify, SignJWT } from "jose";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { UserRole, UserStatus } from "@prisma/client";
import { db } from "./db";

export const SESSION_COOKIE_NAME = "bayan_session";
const THIRTY_DAYS_SECONDS = 30 * 24 * 60 * 60;
const SLIDING_REFRESH_SECONDS = 24 * 60 * 60;

export interface SessionPayload {
  sub: string;
  role: UserRole;
  sv: number;
  jti: string;
  iat?: number;
}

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

export async function hashPassword(password: string): Promise<string> {
  return argon2.hash(password, {
    type: argon2.argon2id,
    memoryCost: 65536,
    timeCost: 3,
    parallelism: 1,
  });
}

export async function verifyPassword(
  password: string,
  storedHash: string
): Promise<{ valid: boolean; needsRehash: boolean }> {
  if (storedHash.startsWith("$argon2")) {
    const valid = await argon2.verify(storedHash, password).catch(() => false);
    return { valid, needsRehash: false };
  }
  // Transparent verification for pre-existing bcrypt hashes, upgraded to argon2id on login
  const valid = await bcrypt.compare(password, storedHash).catch(() => false);
  return { valid, needsRehash: valid };
}

export async function signSessionToken(user: {
  id: string;
  role: UserRole;
  sessionVersion: number;
}): Promise<string> {
  return new SignJWT({
    sub: user.id,
    role: user.role,
    sv: user.sessionVersion,
    jti: crypto.randomUUID(),
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("30d")
    .sign(getSecretKey());
}

export async function verifySessionToken(token: string): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getSecretKey());
    if (!payload.sub || !payload.role) return null;
    return {
      sub: String(payload.sub),
      role: payload.role as UserRole,
      sv: Number(payload.sv ?? 1),
      jti: String(payload.jti ?? ""),
      iat: typeof payload.iat === "number" ? payload.iat : undefined,
    };
  } catch {
    return null;
  }
}

export function attachSessionCookie(res: NextResponse, token: string): NextResponse {
  res.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: THIRTY_DAYS_SECONDS,
  });
  return res;
}

export function clearSessionCookie(res: NextResponse): NextResponse {
  res.cookies.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return res;
}

export function isAdminRole(role: UserRole | string): boolean {
  return role === UserRole.SUPER_ADMIN || role === UserRole.EXAMINER || role === UserRole.COORDINATOR;
}

export function getHomeRouteForRole(role: UserRole | string): string {
  if (isAdminRole(role)) return "/admin";
  return "/home";
}

export async function getSessionUser() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;

  const payload = await verifySessionToken(token);
  if (!payload) return null;

  const user = await db.user.findUnique({
    where: { id: payload.sub },
    include: {
      candidateProfile: true,
    },
  });

  if (!user || !user.isActive || user.status !== UserStatus.ACTIVE) {
    return null;
  }

  // Enforce session revocation on password change or privilege change
  if (user.sessionVersion !== payload.sv) {
    return null;
  }

  return user;
}

export async function requireUser() {
  const user = await getSessionUser();
  if (!user) return null;
  return user;
}

export async function requireAdmin() {
  const user = await getSessionUser();
  if (!user || !isAdminRole(user.role)) return null;
  return user;
}

export async function shouldSlideSession(token: string): Promise<{
  needsRefresh: boolean;
  payload: SessionPayload | null;
}> {
  const payload = await verifySessionToken(token);
  if (!payload?.iat) return { needsRefresh: false, payload };
  const ageSeconds = Math.floor(Date.now() / 1000) - payload.iat;
  return { needsRefresh: ageSeconds >= SLIDING_REFRESH_SECONDS, payload };
}
