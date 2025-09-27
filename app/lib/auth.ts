import { redirect } from "react-router";

const SESSION_COOKIE = "session";
const ADMIN_USER = { username: "admin", password: "admin123" } as const;
const SUPERADMIN_USER = { username: "superadmin", password: "superadmin123" } as const;
const PRACTITIONER_PASSWORD = "admin123";

export function parseCookies(cookieHeader: string | null | undefined): Record<string, string> {
  const cookies: Record<string, string> = {};
  if (!cookieHeader) return cookies;
  cookieHeader.split(";").forEach((part) => {
    const [name, ...rest] = part.trim().split("=");
    cookies[decodeURIComponent(name)] = decodeURIComponent(rest.join("="));
  });
  return cookies;
}

export function parseSessionData(sessionCookie: string): { userId: string; role: string; userName: string; organizationId: string } | null {
  try {
    const data = JSON.parse(decodeURIComponent(sessionCookie));
    return {
      userId: data.userId || "",
      role: data.role || "",
      userName: data.userName || "",
      organizationId: data.organizationId || ""
    };
  } catch {
    return null;
  }
}

export function isAuthenticated(request: Request): boolean {
  const cookies = parseCookies(request.headers.get("cookie"));
  const sessionData = parseSessionData(cookies[SESSION_COOKIE] || "");
  return !!(sessionData?.userId && sessionData?.role);
}

export function getCurrentUser(request: Request): { userId: string; role: string; userName: string; organizationId: string } | null {
  const cookies = parseCookies(request.headers.get("cookie"));
  return parseSessionData(cookies[SESSION_COOKIE] || "");
}

export function requireAuth(request: Request) {
  if (!isAuthenticated(request)) {
    const url = new URL(request.url);
    const redirectTo = url.pathname + url.search;
    throw redirect(`/login?redirectTo=${encodeURIComponent(redirectTo)}`);
  }
}

export function createLoginCookie(userData: { userId: string; role: string; userName: string; organizationId: string }): string {
  const maxAge = 60 * 60 * 8; // 8 hours
  const sessionData = encodeURIComponent(JSON.stringify(userData));
  return `${SESSION_COOKIE}=${sessionData}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}`;
}

export function clearLoginCookie(): string {
  return `${SESSION_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`;
}

export function verifyCredentials(username: string, password: string): boolean {
  return (username === ADMIN_USER.username && password === ADMIN_USER.password) ||
         (username === SUPERADMIN_USER.username && password === SUPERADMIN_USER.password);
}

export function verifyPractitionerCredentials(practitionerId: string, password: string): boolean {
  return !!practitionerId && password === PRACTITIONER_PASSWORD;
}

export function hasRole(request: Request, requiredRole: string): boolean {
  const user = getCurrentUser(request);
  return user?.role === requiredRole;
}

export function requireRole(request: Request, requiredRole: string) {
  if (!hasRole(request, requiredRole)) {
    throw redirect("/unauthorized");
  }
}

export function isSuperAdmin(request: Request): boolean {
  const user = getCurrentUser(request);
  return user?.role === "superadmin";
}

export function isSuperAdminOrAdmin(request: Request): boolean {
  const user = getCurrentUser(request);
  return user?.role === "superadmin" || user?.role === "admin";
}


