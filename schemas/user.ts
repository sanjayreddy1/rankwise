import { z } from "zod";

export const emailSchema = z.email().trim().min(1).max(254);

export const signupSchema = z.object({
  email: emailSchema,
  name: z.string().trim().min(1).max(120),
  password: z.string().min(8).max(128),
  role: z.enum(["user", "admin"]).default("user"),
});

export const signinSchema = z.object({
  email: emailSchema,
  password: z.string().min(1).max(128),
});

export const signupRegister = signupSchema; // readability alias
