import { z } from "zod";

export const registerSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(80),
  email: z.string().trim().toLowerCase().email("Enter a valid email address"),
  password: z.string().min(8, "Password must be at least 8 characters").max(200),
});

export const credentialsSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(1),
});

export const voteSchema = z.object({
  resourceId: z.string().min(1),
  // 1 = upvote, -1 = downvote, 0 = clear existing vote
  value: z.union([z.literal(1), z.literal(-1), z.literal(0)]),
});

export const generateCardsSchema = z.object({
  text: z.string().trim().min(20, "Give me at least a couple of sentences to work with").max(8000),
});

export const paperStatusSchema = z.object({
  status: z.enum(["NOT_STARTED", "IN_PROGRESS", "COMPLETED"]).optional(),
  // seconds to ADD to the running total (from the study timer)
  addSeconds: z.number().int().min(0).max(86_400).optional(),
});

export const clubMatchSchema = z.object({
  tags: z.array(z.string().min(1)).min(1, "Pick at least one interest").max(30),
});
