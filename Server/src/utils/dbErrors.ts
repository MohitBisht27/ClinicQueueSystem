const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

const isUniqueViolation = (error: unknown): boolean => {
  if (!isRecord(error)) {
    return false;
  }

  const cause = error.cause;
  return error.code === "23505" || (isRecord(cause) && cause.code === "23505");
};

export { isUniqueViolation };
