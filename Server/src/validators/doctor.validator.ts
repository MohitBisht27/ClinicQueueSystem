import { z } from "zod";
import type { UpdateDoctorSchedulesInput } from "../types/index.js";
import { positiveIdParamSchema } from "./queue.validator.js";

const TIME_HH_MM_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

const doctorIdParamsSchema = z.object({
  id: positiveIdParamSchema,
});

const scheduleEntrySchema = z
  .object({
    dayOfWeek: z.number().int().min(0).max(6),
    startTime: z
      .string()
      .trim()
      .regex(TIME_HH_MM_RE, "Start time must be HH:MM (24-hour)"),
    endTime: z
      .string()
      .trim()
      .regex(TIME_HH_MM_RE, "End time must be HH:MM (24-hour)"),
    isActive: z.boolean().default(true),
  })
  .refine((entry) => entry.startTime < entry.endTime, {
    message: "End time must be after start time",
    path: ["endTime"],
  });

const updateDoctorSchedulesSchema = z
  .object({
    schedules: z.array(scheduleEntrySchema).max(7),
  })
  .refine(
    (payload) => {
      const seen = new Set<number>();
      for (const item of payload.schedules) {
        if (seen.has(item.dayOfWeek)) {
          return false;
        }
        seen.add(item.dayOfWeek);
      }
      return true;
    },
    {
      message: "Each day of week may appear at most once",
      path: ["schedules"],
    },
  ) satisfies z.ZodType<UpdateDoctorSchedulesInput, unknown>;

export { doctorIdParamsSchema, updateDoctorSchedulesSchema };
