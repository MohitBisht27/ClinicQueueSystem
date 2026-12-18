import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { ApiError } from "../utils/ApiError.js";
import { signToken, verifyToken } from "../utils/jwt.js";
import { normalizePhone } from "../utils/phone.js";
import { canTransitionQueueStatus } from "../utils/queueRules.js";
import {
  emailSchema,
  phoneSchema,
  strongPasswordSchema,
} from "../validators/common.validator.js";

describe("normalizePhone", () => {
  it("normalizes 10-digit Indian numbers and +91/91 numbers identically", () => {
    expect(normalizePhone("9876500001")).toBe("919876500001");
    expect(normalizePhone("+919876500001")).toBe("919876500001");
    expect(normalizePhone("919876500001")).toBe("919876500001");
    expect(normalizePhone("+91 98765-00001")).toBe("919876500001");
  });

  it("preserves non-10-digit country-prefixed numbers", () => {
    expect(normalizePhone("+14155550100")).toBe("14155550100");
  });
});

describe("canTransitionQueueStatus", () => {
  it("allows open/paused transitions and blocks reopening closed queues", () => {
    expect(canTransitionQueueStatus("open", "paused")).toBe(true);
    expect(canTransitionQueueStatus("open", "closed")).toBe(true);
    expect(canTransitionQueueStatus("paused", "open")).toBe(true);
    expect(canTransitionQueueStatus("paused", "closed")).toBe(true);
    expect(canTransitionQueueStatus("closed", "closed")).toBe(true);

    expect(canTransitionQueueStatus("closed", "open")).toBe(false);
    expect(canTransitionQueueStatus("closed", "paused")).toBe(false);
  });
});

describe("JWT signToken / verifyToken", () => {
  it("round-trips a valid HS256 payload", () => {
    const payload = {
      userId: 42,
      clinicId: 7,
      role: "doctor" as const,
      tokenVersion: 3,
    };
    const token = signToken(payload);
    expect(verifyToken(token)).toEqual(payload);
  });

  it("rejects tokens signed with wrong issuer/audience or secret", () => {
    const wrongIssuerToken = jwt.sign(
      { userId: 1, clinicId: 1, role: "admin", tokenVersion: 0 },
      env.JWT_SECRET,
      {
        algorithm: "HS256",
        issuer: "other-issuer",
        audience: "clinic-queue-system-api",
        expiresIn: 60,
      },
    );

    expect(() => verifyToken(wrongIssuerToken)).toThrow(ApiError);

    const wrongSecretToken = jwt.sign(
      { userId: 1, clinicId: 1, role: "admin", tokenVersion: 0 },
      "another-secret-that-is-also-at-least-32-chars-long",
      {
        algorithm: "HS256",
        issuer: "clinic-queue-system",
        audience: "clinic-queue-system-api",
        expiresIn: 60,
      },
    );

    expect(() => verifyToken(wrongSecretToken)).toThrow(ApiError);
  });
});

describe("common validators", () => {
  it("enforces strong password rules", () => {
    expect(strongPasswordSchema.safeParse("short").success).toBe(false);
    expect(strongPasswordSchema.safeParse("alllowercase123!").success).toBe(
      false,
    );
    expect(strongPasswordSchema.safeParse("NoSymbolHere123").success).toBe(
      false,
    );
    expect(strongPasswordSchema.safeParse("ValidPass!2026").success).toBe(true);
  });

  it("normalizes phoneSchema and emailSchema values", () => {
    expect(phoneSchema.parse("+919876500001")).toBe("919876500001");
    expect(phoneSchema.parse("9876500001")).toBe("919876500001");
    expect(emailSchema.parse("  Dr.One@Clinic.COM ")).toBe("dr.one@clinic.com");
  });
});
