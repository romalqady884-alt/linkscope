import { z } from "zod";

const email = z
  .string()
  .trim()
  .min(5, "Email is required")
  .max(200)
  .regex(/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/, "Enter a valid email address");

export const registerSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(80),
  email,
  password: z.string().min(8, "Password must be at least 8 characters").max(72),
});

export const loginSchema = z.object({
  email,
  password: z.string().min(1, "Password is required"),
});

export const forgotSchema = z.object({ email });

export const resetSchema = z.object({
  token: z.string().min(10, "Reset token is missing"),
  password: z.string().min(8, "Password must be at least 8 characters").max(72),
});

export const profileSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(80).optional(),
  currentPassword: z.string().optional(),
  newPassword: z.string().min(8).max(72).optional(),
});

export const linkCreateSchema = z.object({
  url: z.string().trim().min(3, "URL is required").max(2000),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9][a-z0-9-]{1,48}[a-z0-9]$/, "Use 3-50 lowercase letters, numbers or dashes")
    .optional()
    .or(z.literal("")),
  title: z.string().trim().max(200).optional().or(z.literal("")),
  description: z.string().trim().max(500).optional().or(z.literal("")),
  notes: z.string().trim().max(1000).optional().or(z.literal("")),
  collectionId: z.string().trim().optional().or(z.literal("")),
  tags: z.array(z.string().trim().min(1).max(30)).max(10).optional(),
});

export const linkUpdateSchema = linkCreateSchema.partial().extend({
  isActive: z.boolean().optional(),
});

export const collectionSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(60),
  description: z.string().trim().max(300).optional().or(z.literal("")),
  color: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/, "Pick a hex colour like #6366f1")
    .optional(),
});

export const tagSchema = z.object({
  name: z.string().trim().min(1, "Tag name is required").max(30),
  color: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/, "Pick a hex colour like #8b5cf6")
    .optional(),
});

export const reportSchema = z.object({
  linkId: z.string().min(1),
  reason: z.string().trim().min(5, "Tell us what is wrong with this link").max(300),
});

export const reportUpdateSchema = z.object({
  status: z.enum(["OPEN", "REVIEWING", "RESOLVED"]),
});

export const adminUserUpdateSchema = z.object({
  role: z.enum(["USER", "ADMIN"]).optional(),
  isActive: z.boolean().optional(),
});
