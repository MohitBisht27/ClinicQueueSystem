import { ApiError } from "./ApiError.js";

const getParamString = (value: string | string[] | undefined): string => {
  if (typeof value !== "string" || value.length === 0) {
    throw new ApiError(400, "Invalid route parameter");
  }
  return value;
};

const parsePositiveIntParam = (value: string | string[] | undefined): number => {
  const raw = getParamString(value);
  const parsed = Number(raw);
  if (!/^[1-9]\d*$/.test(raw) || !Number.isSafeInteger(parsed)) {
    throw new ApiError(400, "Invalid numeric route parameter");
  }
  return parsed;
};

export { getParamString, parsePositiveIntParam };
