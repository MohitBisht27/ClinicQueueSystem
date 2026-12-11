import type { roleEnum } from "../drizzle/schema.js";

export type AuthUser = {
  userId: number;
  clinicId: number;
  role: (typeof roleEnum.enumValues)[number];
  tokenVersion: number;
};

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}
