import type { users } from "../drizzle/schema.js";

const publicUser = (user: typeof users.$inferSelect) => ({
  id: user.id,
  clinicId: user.clinicId,
  name: user.name,
  email: user.email,
  role: user.role,
  isActive: user.isActive,
  createdAt: user.createdAt,
});

export { publicUser };
