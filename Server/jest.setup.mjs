import "dotenv/config";

process.env.NODE_ENV = "test";
process.env.COOKIE_SAME_SITE = "lax";
process.env.JWT_SECRET ??= "test-jwt-secret-at-least-32-chars-long-for-jest";
process.env.DATABASE_URL ??=
  "postgresql://postgres:postgres@localhost:5432/clinic_queue";
process.env.CLIENT_URL ??= "http://localhost:5173";
