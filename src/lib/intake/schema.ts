import { z } from "zod";

// User's plain-English description
export const intakeRequestSchema = z.object({
  description: z
    .string()
    .trim()
    .min(10, "Please describe your LLM usage in more detail.")
    .max(3000, "Description cannot exceed 3000 characters."),
});

export type IntakeRequest = z.infer<
  typeof intakeRequestSchema
>;