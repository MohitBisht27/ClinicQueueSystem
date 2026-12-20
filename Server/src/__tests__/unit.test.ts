import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import {
  resolveAnalyticsDateWindow,
  toPercentage,
  toRoundedOneDecimal,
} from "../services/analytics.service.js";
import { ApiError } from "../utils/ApiError.js";
import { buildCsvDocument, escapeCsvCell } from "../utils/csv.js";
import { signToken, verifyToken } from "../utils/jwt.js";
import { sendPatientTurnEmail } from "../utils/mailer.js";
import { normalizePhone } from "../utils/phone.js";
import { canTransitionQueueStatus } from "../utils/queueRules.js";
import {
  emailSchema,
  phoneSchema,
  strongPasswordSchema,
} from "../validators/common.validator.js";
import { updateDoctorSchedulesSchema } from "../validators/doctor.validator.js";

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

describe("analytics helpers", () => {
  it("resolves inclusive today, 7d, and 30d date windows across month boundaries", () => {
    const todayWindow = resolveAnalyticsDateWindow("today", "2026-03-02");
    expect(todayWindow.startDate).toBe("2026-03-02");
    expect(todayWindow.endDate).toBe("2026-03-02");
    expect(todayWindow.dates).toEqual(["2026-03-02"]);

    const sevenDayWindow = resolveAnalyticsDateWindow("7d", "2026-03-02");
    expect(sevenDayWindow.startDate).toBe("2026-02-24");
    expect(sevenDayWindow.endDate).toBe("2026-03-02");
    expect(sevenDayWindow.dates).toHaveLength(7);

    const thirtyDayWindow = resolveAnalyticsDateWindow("30d", "2026-03-02");
    expect(thirtyDayWindow.startDate).toBe("2026-02-01");
    expect(thirtyDayWindow.endDate).toBe("2026-03-02");
    expect(thirtyDayWindow.dates).toHaveLength(30);
  });

  it("rounds percentages and durations safely", () => {
    expect(toPercentage(0, 0)).toBe(0);
    expect(toPercentage(1, 3)).toBe(33.3);
    expect(toRoundedOneDecimal(null)).toBeNull();
    expect(toRoundedOneDecimal("12.345")).toBe(12.3);
  });
});

describe("patient email notification helpers", () => {
  it("dispatches or safely falls back when sending patient turn alert email", async () => {
    const result = await sendPatientTurnEmail({
      toEmail: "patient@clinic-test.local",
      clinicName: "Test Clinic",
      doctorName: "Dr. Alpha",
      tokenNumber: 1,
      trackerUrl: "http://localhost:5173/t/abc",
    });

    expect(result.channel).toBe("email");
    expect(typeof result.delivered).toBe("boolean");
  });
});

describe("csv helpers", () => {
  it("neutralizes spreadsheet formula prefixes and quotes special characters", () => {
    expect(escapeCsvCell("=SUM(A1:A2)")).toBe("'=SUM(A1:A2)");
    expect(escapeCsvCell("+cmd")).toBe("'+cmd");
    expect(escapeCsvCell('-2+3')).toBe("'-2+3");
    expect(escapeCsvCell("@hack")).toBe("'@hack");
    expect(escapeCsvCell('Hello, "World"')).toBe('"Hello, ""World"""');

    const csv = buildCsvDocument([
      ["Col A", "Col B"],
      ["plain", "=1+1"],
    ]);
    expect(csv.startsWith("\uFEFFCol A,Col B\r\nplain,'=1+1\r\n")).toBe(true);
  });
});

describe("doctor schedules validator", () => {
  it("validates 24-hour intervals and prevents duplicate weekdays", () => {
    expect(
      updateDoctorSchedulesSchema.safeParse({
        schedules: [
          { dayOfWeek: 1, startTime: "09:00", endTime: "17:00", isActive: true },
        ],
      }).success,
    ).toBe(true);

    expect(
      updateDoctorSchedulesSchema.safeParse({
        schedules: [
          { dayOfWeek: 1, startTime: "17:00", endTime: "09:00", isActive: true },
        ],
      }).success,
    ).toBe(false);

    expect(
      updateDoctorSchedulesSchema.safeParse({
        schedules: [
          { dayOfWeek: 1, startTime: "09:00", endTime: "12:00", isActive: true },
          { dayOfWeek: 1, startTime: "13:00", endTime: "17:00", isActive: true },
        ],
      }).success,
    ).toBe(false);
  });
});
