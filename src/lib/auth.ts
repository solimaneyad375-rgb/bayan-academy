import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";
import bcrypt from "bcryptjs";
import { UserRole } from "@prisma/client";
import { prisma } from "./prisma";

export const SESSION_COOKIE_NAME = "bayan_session";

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

export interface SessionPayload {
  userId: string;
  email: string;
  fullName: string;
  role: UserRole;
  candidateId?: string;
}

export async function hashPassword(password: string) {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(password: string, hash: string) {
  return bcrypt.compare(password, hash);
}

export async function signSessionToken(payload: SessionPayload): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getEncodedSecretKey());
}

export async function verifySessionToken(token: string): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getEncodedSecretKey());
    if (!payload.userId || !payload.role) return null;
    return {
      userId: String(payload.userId),
      email: String(payload.email || ""),
      fullName: String(payload.fullName || ""),
      role: payload.role as UserRole,
      candidateId: payload.candidateId ? String(payload.candidateId) : undefined,
    };
  } catch {
    return null;
  }
}

export async function setSessionCookie(payload: SessionPayload) {
  const token = await signSessionToken(payload);
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function clearSessionCookie() {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
}

export async function getSession(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;
  const parsed = await verifySessionToken(token);
  if (!parsed) return null;

  // Verify user is still active in DB
  const user = await prisma.user.findUnique({
    where: { id: parsed.userId },
    select: {
      id: true,
      email: true,
      fullName: true,
      role: true,
      isActive: true,
      candidateProfile: { select: { id: true } },
    },
  });

  if (!user || !user.isActive) return null;

  return {
    userId: user.id,
    email: user.email,
    fullName: user.fullName,
    role: user.role,
    candidateId: user.candidateProfile?.id,
  };
}

export const STAFF_ROLES: UserRole[] = [
  UserRole.SUPER_ADMIN,
  UserRole.EXAMINER,
  UserRole.COORDINATOR,
];

export function isStaffRole(role: UserRole): boolean {
  return STAFF_ROLES.includes(role);
}

export function getDashboardRouteForRole(role: UserRole): string {
  switch (role) {
    case UserRole.SUPER_ADMIN:
      return "/admin";
    case UserRole.EXAMINER:
      return "/examiner";
    case UserRole.COORDINATOR:
      return "/coordinator";
    case UserRole.CANDIDATE:
    default:
      return "/dashboard";
  }
}

export function canManageExams(role: UserRole): boolean {
  return role === UserRole.SUPER_ADMIN || role === UserRole.EXAMINER;
}

export function canGradeResults(role: UserRole): boolean {
  return role === UserRole.SUPER_ADMIN || role === UserRole.EXAMINER;
}

export function canManageUsersAndSettings(role: UserRole): boolean {
  return role === UserRole.SUPER_ADMIN;
}

export function canManageCandidates(role: UserRole): boolean {
  return role === UserRole.SUPER_ADMIN || role === UserRole.COORDINATOR;
}
