import { z } from "zod";

export const signupSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(80),
  email: z.string().trim().email("Please enter a valid email address").toLowerCase(),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(100, "Password is too long"),
});

export const loginSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address").toLowerCase(),
  password: z.string().min(1, "Password is required"),
});

export const updateProfileSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(80),
  title: z.string().trim().max(80).optional(),
  bio: z.string().trim().max(300).optional(),
});

export const updatePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Current password is required"),
  newPassword: z.string().min(8, "New password must be at least 8 characters").max(100),
});

export const updateSettingsSchema = z.object({
  theme: z.enum(["light", "dark", "system"]),
  ragTopK: z.number().int().min(2).max(15),
  ragMinSimilarity: z.number().min(0.05).max(0.9),
  responseStyle: z.enum(["concise", "balanced", "detailed"]),
});

export const updateDocumentSchema = z.object({
  title: z.string().trim().min(1).max(180).optional(),
  category: z.string().trim().min(1).max(40).optional(),
  tags: z.array(z.string().trim().min(1).max(30)).max(10).optional(),
});

export const createConversationSchema = z.object({
  title: z.string().trim().min(1).max(140).optional(),
  documentIds: z.array(z.string().min(1)).default([]),
});

export const chatRequestSchema = z.object({
  conversationId: z.string().optional(),
  question: z.string().trim().min(1, "Question cannot be empty").max(4000),
  documentIds: z.array(z.string().min(1)).min(1, "Select at least one document"),
});

export const createBookmarkSchema = z.object({
  messageId: z.string().min(1),
  note: z.string().trim().max(300).optional(),
});
