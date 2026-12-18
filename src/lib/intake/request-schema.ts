import { z } from "zod";

export const intakeRequestSchema = z.object({
  description: z
    .string()
    .trim()
    .min(10, "Please provide at least 10 characters.")
    .max(3000, "Description cannot exceed 3000 characters."),
}).strict();

export type IntakeRequest = z.infer<
  typeof intakeRequestSchema
>;