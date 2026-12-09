import type { roleEnum } from "../drizzle/schema.js";

export type AuthUser = {
  userId: number;
  clinicId: number;
  role: (typeof roleEnum.enumValues)[number];
};

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}
