import { createHash, randomBytes } from "node:crypto";
import bcrypt from "bcrypt";
import { and, desc, eq, gt, inArray, isNull, sql } from "drizzle-orm";
import { db } from "../config/db.js";
import { env } from "../config/env.js";
import {
  clinics,
  passwordChangeRequests,
  passwordResetTokens,
  users,
} from "../drizzle/schema.js";
import { ApiError } from "../utils/ApiError.js";
import { isUniqueViolation } from "../utils/dbErrors.js";
import { signToken } from "../utils/jwt.js";
import { sendPasswordResetEmail } from "../utils/mailer.js";
import { publicUser } from "../utils/publicUser.js";
import { recordAuditLog } from "./audit.service.js";
import type {
  AuthUser,
  ChangePasswordInput,
  CreatePasswordRequestInput,
  ForgotPasswordInput,
  LoginInput,
  RegisterInput,
  ResetPasswordInput,
} from "../types/index.js";

const SALT_ROUNDS = 12;
const DUMMY_HASH = bcrypt.hashSync("not-a-real-password", SALT_ROUNDS);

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
      tokenVersion: user.tokenVersion,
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

  if (!user || !passwordMatches || !user.isActive) {
    throw new ApiError(401, "Invalid email or password");
  }

  const token = signToken({
    userId: user.id,
    clinicId: user.clinicId,
    role: user.role,
    tokenVersion: user.tokenVersion,
  });

  return { token, user: publicUser(user) };
};

const getCurrentUser = async (userId: number) => {
  const [user] = await db
    .select()
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);

  if (!user || !user.isActive) {
    throw new ApiError(401, "Account no longer exists");
  }

  return publicUser(user);
};

const logout = async (userId: number) => {
  const [user] = await db
    .update(users)
    .set({ tokenVersion: sql`${users.tokenVersion} + 1` })
    .where(eq(users.id, userId))
    .returning({ id: users.id });

  if (!user) {
    throw new ApiError(401, "Account no longer exists");
  }
};

const hashResetToken = (rawToken: string): string =>
  createHash("sha256").update(rawToken.toLowerCase()).digest("hex");

const changePassword = async (userId: number, input: ChangePasswordInput) => {
  const updatedUser = await db.transaction(async (tx) => {
    const [user] = await tx
      .select()
      .from(users)
      .where(eq(users.id, userId))
      .limit(1)
      .for("update");

    if (!user || !user.isActive) {
      throw new ApiError(401, "Account no longer exists");
    }

    let approvedRequestId: number | null = null;

    // Only Admin can change their own password freely; staff must hold an approved request.
    if (user.role !== "admin") {
      const now = new Date();
      const [approvedReq] = await tx
        .select({ id: passwordChangeRequests.id })
        .from(passwordChangeRequests)
        .where(
          and(
            eq(passwordChangeRequests.userId, user.id),
            eq(passwordChangeRequests.requestType, "change_permission"),
            eq(passwordChangeRequests.status, "approved"),
            isNull(passwordChangeRequests.completedAt),
            gt(passwordChangeRequests.approvedExpiresAt, now),
          ),
        )
        .orderBy(desc(passwordChangeRequests.approvedExpiresAt))
        .limit(1)
        .for("update");

      if (!approvedReq) {
        throw new ApiError(
          403,
          "Admin approval is required before changing your password. Submit a password change request first.",
        );
      }
      approvedRequestId = approvedReq.id;
    }

    const currentMatches = await bcrypt.compare(
      input.currentPassword,
      user.passwordHash,
    );
    if (!currentMatches) {
      throw new ApiError(401, "Current password is incorrect");
    }

    if (input.currentPassword === input.newPassword) {
      throw new ApiError(
        400,
        "New password must be different from your current password",
      );
    }

    const passwordHash = await bcrypt.hash(input.newPassword, SALT_ROUNDS);
    const [updated] = await tx
      .update(users)
      .set({
        passwordHash,
        tokenVersion: sql`${users.tokenVersion} + 1`,
      })
      .where(eq(users.id, userId))
      .returning();

    if (!updated) {
      throw new ApiError(401, "Account no longer exists");
    }

    if (approvedRequestId !== null) {
      await tx
        .update(passwordChangeRequests)
        .set({
          status: "completed",
          completedAt: new Date(),
        })
        .where(eq(passwordChangeRequests.id, approvedRequestId));
    }

    await recordAuditLog(tx, {
      clinicId: updated.clinicId,
      actorUserId: updated.id,
      actorName: updated.name,
      actorRole: updated.role,
      category: "password",
      action: "password.changed",
      summary: `${updated.name} updated their account password`,
      entityType: "staff",
      entityId: updated.id,
      metadata: { selfService: true },
    });

    return updated;
  });

  const token = signToken({
    userId: updatedUser.id,
    clinicId: updatedUser.clinicId,
    role: updatedUser.role,
    tokenVersion: updatedUser.tokenVersion,
  });

  return { token, user: publicUser(updatedUser) };
};

const createStaffPasswordRequest = async (
  actor: AuthUser,
  input: CreatePasswordRequestInput,
) => {
  if (actor.role === "admin") {
    throw new ApiError(
      400,
      "Admins can change their password directly without approval",
    );
  }

  return db.transaction(async (tx) => {
    const now = new Date();
    const activeRequests = await tx
      .select({
        id: passwordChangeRequests.id,
        status: passwordChangeRequests.status,
        approvedExpiresAt: passwordChangeRequests.approvedExpiresAt,
      })
      .from(passwordChangeRequests)
      .where(
        and(
          eq(passwordChangeRequests.userId, actor.userId),
          eq(passwordChangeRequests.requestType, "change_permission"),
          inArray(passwordChangeRequests.status, ["pending", "approved"]),
        ),
      )
      .for("update");

    const hasActiveRequest = activeRequests.some(
      (r) =>
        r.status === "pending" ||
        (r.status === "approved" &&
          r.approvedExpiresAt !== null &&
          r.approvedExpiresAt > now),
    );

    if (hasActiveRequest) {
      throw new ApiError(
        409,
        "You already have a pending or approved password change request",
      );
    }

    const [created] = await tx
      .insert(passwordChangeRequests)
      .values({
        clinicId: actor.clinicId,
        userId: actor.userId,
        requestType: "change_permission",
        status: "pending",
        reason: input.reason ?? null,
      })
      .returning();

    if (!created) {
      throw new Error("Password change request insert returned no row");
    }

    await recordAuditLog(tx, {
      clinicId: actor.clinicId,
      actorUserId: actor.userId,
      actorRole: actor.role,
      category: "password",
      action: "password.request_created",
      summary: `Submitted password change permission request #${created.id}`,
      entityType: "password_request",
      entityId: created.id,
      metadata: { requestType: created.requestType },
    });

    return created;
  });
};

const listMyPasswordRequests = async (userId: number) =>
  db
    .select({
      id: passwordChangeRequests.id,
      requestType: passwordChangeRequests.requestType,
      status: passwordChangeRequests.status,
      reason: passwordChangeRequests.reason,
      reviewNote: passwordChangeRequests.reviewNote,
      approvedExpiresAt: passwordChangeRequests.approvedExpiresAt,
      reviewedAt: passwordChangeRequests.reviewedAt,
      completedAt: passwordChangeRequests.completedAt,
      createdAt: passwordChangeRequests.createdAt,
    })
    .from(passwordChangeRequests)
    .where(eq(passwordChangeRequests.userId, userId))
    .orderBy(desc(passwordChangeRequests.createdAt), desc(passwordChangeRequests.id));

const requestPasswordReset = async (input: ForgotPasswordInput) => {
  const [user] = await db
    .select({
      id: users.id,
      clinicId: users.clinicId,
      name: users.name,
      email: users.email,
      role: users.role,
      isActive: users.isActive,
    })
    .from(users)
    .where(eq(sql`lower(${users.email})`, input.email))
    .limit(1);

  // Silent return preserves anti-enumeration when email doesn't exist or is inactive.
  if (!user || !user.isActive) {
    return;
  }

  // Staff cannot self-reset forgotten passwords via email; route request to clinic Admin.
  if (user.role !== "admin") {
    await db.transaction(async (tx) => {
      const [existingPending] = await tx
        .select({ id: passwordChangeRequests.id })
        .from(passwordChangeRequests)
        .where(
          and(
            eq(passwordChangeRequests.userId, user.id),
            eq(passwordChangeRequests.requestType, "forgot_password"),
            eq(passwordChangeRequests.status, "pending"),
          ),
        )
        .limit(1)
        .for("update");

      if (!existingPending) {
        const [created] = await tx
          .insert(passwordChangeRequests)
          .values({
            clinicId: user.clinicId,
            userId: user.id,
            requestType: "forgot_password",
            status: "pending",
            reason: "Forgot password reset requested",
          })
          .returning({ id: passwordChangeRequests.id });

        if (created) {
          await recordAuditLog(tx, {
            clinicId: user.clinicId,
            actorUserId: user.id,
            actorName: user.name,
            actorRole: user.role,
            category: "password",
            action: "password.forgot_requested",
            summary: `${user.name} requested admin help for a forgotten password`,
            entityType: "password_request",
            entityId: created.id,
            metadata: { requestType: "forgot_password" },
          });
        }
      }
    });
    return;
  }

  const rawToken = randomBytes(32).toString("hex");
  const tokenHash = hashResetToken(rawToken);
  const expiresAt = new Date(
    Date.now() + env.RESET_TOKEN_TTL_MINUTES * 60 * 1000,
  );

  await db.transaction(async (tx) => {
    await tx
      .update(passwordResetTokens)
      .set({ usedAt: new Date() })
      .where(
        and(
          eq(passwordResetTokens.userId, user.id),
          isNull(passwordResetTokens.usedAt),
        ),
      );

    await tx.insert(passwordResetTokens).values({
      userId: user.id,
      tokenHash,
      expiresAt,
    });
  });

  const resetUrl = `${env.CLIENT_URL}/reset-password?token=${rawToken}`;
  await sendPasswordResetEmail({
    toEmail: user.email,
    toName: user.name,
    resetUrl,
  });
};

const resetPasswordWithToken = async (input: ResetPasswordInput) => {
  const tokenHash = hashResetToken(input.token);
  const passwordHash = await bcrypt.hash(input.newPassword, SALT_ROUNDS);
  const now = new Date();

  await db.transaction(async (tx) => {
    const [resetRecord] = await tx
      .select()
      .from(passwordResetTokens)
      .where(
        and(
          eq(passwordResetTokens.tokenHash, tokenHash),
          isNull(passwordResetTokens.usedAt),
          gt(passwordResetTokens.expiresAt, now),
        ),
      )
      .limit(1)
      .for("update");

    if (!resetRecord) {
      throw new ApiError(400, "Invalid or expired password reset token");
    }

    const [user] = await tx
      .select({
        id: users.id,
        clinicId: users.clinicId,
        name: users.name,
        role: users.role,
        isActive: users.isActive,
      })
      .from(users)
      .where(eq(users.id, resetRecord.userId))
      .limit(1)
      .for("update");

    if (!user || !user.isActive || user.role !== "admin") {
      throw new ApiError(400, "Invalid or expired password reset token");
    }

    await tx
      .update(users)
      .set({
        passwordHash,
        tokenVersion: sql`${users.tokenVersion} + 1`,
      })
      .where(eq(users.id, user.id));

    await tx
      .update(passwordResetTokens)
      .set({ usedAt: now })
      .where(
        and(
          eq(passwordResetTokens.userId, user.id),
          isNull(passwordResetTokens.usedAt),
        ),
      );

    await recordAuditLog(tx, {
      clinicId: user.clinicId,
      actorUserId: user.id,
      actorName: user.name,
      actorRole: user.role,
      category: "password",
      action: "password.forgot_reset",
      summary: `${user.name} completed password reset via email link`,
      entityType: "staff",
      entityId: user.id,
    });
  });
};

export {
  changePassword,
  createStaffPasswordRequest,
  getCurrentUser,
  listMyPasswordRequests,
  login,
  logout,
  registerClinicAdmin,
  requestPasswordReset,
  resetPasswordWithToken,
};
