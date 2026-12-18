import { z } from "zod";
import type { UpdateClinicInput } from "../types/index.js";
import { phoneSchema } from "./common.validator.js";

const updateClinicSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Clinic name is required")
    .max(150, "Clinic name must be at most 150 characters"),
  address: z
    .string()
    .trim()
    .min(1, "Clinic address is required")
    .max(300, "Clinic address must be at most 300 characters"),
  phone: phoneSchema,
}) satisfies z.ZodType<UpdateClinicInput>;

export { updateClinicSchema };

