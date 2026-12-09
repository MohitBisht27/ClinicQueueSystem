import bcrypt from "bcrypt";
import { eq, sql } from "drizzle-orm";
import { db } from "../config/db.js";
import { clinics, users } from "../drizzle/schema.js";
import { ApiError } from "../utils/ApiError.js";
import { signToken } from "../utils/jwt.js";
import type {
  LoginInput,
  RegisterInput,
} from "../validators/auth.validator.js";

const SALT_ROUNDS = 12;
const DUMMY_HASH = bcrypt.hashSync("not-a-real-password", SALT_ROUNDS);
const publicUser = (user: typeof users.$inferSelect) => ({
  id: user.id,
  clinicId: user.clinicId,
  name: user.name,
  email: user.email,
  role: user.role,
  createdAt: user.createdAt,
});

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

const isUniqueViolation = (error: unknown): boolean => {
  if (!isRecord(error)) {
    return false;
  }

  const cause = error.cause;
  return error.code === "23505" || (isRecord(cause) && cause.code === "23505");
};

const registerClinicAdmin = async (input: RegisterInput) => {
  const passwordHash = await bcrypt.hash(input.password, SALT_ROUNDS);

  try {
    const user = await db.transaction(async (tx) => {
      const [clinic] = await tx
        .insert(clinics)
        .values({
          name: input.clinicName,
          address: input.clinicAddress,
          phone: input.clinicPhone,
        })
        .returning();

      if (!clinic) {
        throw new Error("Clinic insert returned no row");
      }

      const [adminUser] = await tx
        .insert(users)
        .values({
          clinicId: clinic.id,
          name: input.name,
          email: input.email,
          passwordHash,
          role: "admin",
        })
        .returning();

      if (!adminUser) {
        throw new Error("Admin user insert returned no row");
      }

      return adminUser;
    });

    const token = signToken({
      userId: user.id,
      clinicId: user.clinicId,
      role: user.role,
    });

    return { token, user: publicUser(user) };
  } catch (error) {
    if (isUniqueViolation(error)) {
      throw new ApiError(409, "An account with this email already exists");
    }
    throw error;
  }
};

const login = async (input: LoginInput) => {
  const [user] = await db
    .select()
    .from(users)
    .where(eq(sql`lower(${users.email})`, input.email))
    .limit(1);

  const passwordMatches = await bcrypt.compare(
    input.password,
    user?.passwordHash ?? DUMMY_HASH,
  );

  if (!user || !passwordMatches) {
    throw new ApiError(401, "Invalid email or password");
  }

  const token = signToken({
    userId: user.id,
    clinicId: user.clinicId,
    role: user.role,
  });

  return { token, user: publicUser(user) };
};

const getCurrentUser = async (userId: number) => {
  const [user] = await db
    .select()
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);

  if (!user) {
    throw new ApiError(401, "Account no longer exists");
  }

  return publicUser(user);
};

export { getCurrentUser, login, registerClinicAdmin };
