import type { roleEnum } from "../drizzle/schema.js";

export type UserRole = (typeof roleEnum.enumValues)[number];

export type AuthUser = {
  userId: number;
  clinicId: number;
  role: UserRole;
  tokenVersion: number;
};

export type TokenPayload = AuthUser;

export type RegisterInput = {
  name: string;
  email: string;
  password: string;
  clinicName: string;
  clinicAddress: string;
  clinicPhone: string;
};

export type LoginInput = {
  email: string;
  password: string;
};
