import type { CookieOptions, Request, Response } from "express";
import { env } from "../config/env.js";

const AUTH_COOKIE_NAME = "clinic_queue_token";

const getAuthCookieOptions = (): CookieOptions => ({
  httpOnly: true,
  secure: env.NODE_ENV === "production",
  sameSite: env.COOKIE_SAME_SITE,
  path: "/",
});

const setAuthCookie = (res: Response, token: string): void => {
  res.cookie(AUTH_COOKIE_NAME, token, {
    ...getAuthCookieOptions(),
    maxAge: env.JWT_EXPIRES_IN * 1000,
  });
};

const clearAuthCookie = (res: Response): void => {
  res.clearCookie(AUTH_COOKIE_NAME, getAuthCookieOptions());
};

const parseCookieHeader = (cookieHeader: string): Record<string, string> => {
  const cookies: Record<string, string> = {};

  for (const part of cookieHeader.split(";")) {
    const separatorIndex = part.indexOf("=");
    if (separatorIndex <= 0) continue;

    const key = part.slice(0, separatorIndex).trim();
    const rawValue = part.slice(separatorIndex + 1).trim();

    if (!key) continue;
    try {
      cookies[key] = decodeURIComponent(rawValue);
    } catch {
      cookies[key] = rawValue;
    }
  }

  return cookies;
};

const extractAuthToken = (req: Request): string | null => {
  const header = req.headers.authorization;
  if (header?.startsWith("Bearer ")) {
    const bearerToken = header.slice(7).trim();
    if (bearerToken) {
      return bearerToken;
    }
  }

  const cookieHeader = req.headers.cookie;
  if (!cookieHeader) {
    return null;
  }

  const cookies = parseCookieHeader(cookieHeader);
  return cookies[AUTH_COOKIE_NAME] || null;
};

export { AUTH_COOKIE_NAME, clearAuthCookie, extractAuthToken, setAuthCookie };
