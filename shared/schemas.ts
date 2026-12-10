import { z } from 'zod';
import { ITEM_CATEGORIES } from './types.js';

export const itemCategorySchema = z.enum(ITEM_CATEGORIES);

const safeText = (min: number, max: number) =>
  z
    .string()
    .trim()
    .min(min)
    .max(max)
    .transform((s) => s.replace(/[<>]/g, ''));

export const createLostItemSchema = z.object({
  itemName: safeText(2, 120),
  category: itemCategorySchema,
  description: safeText(10, 2000),
  dateOccurred: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD'),
  timeOccurred: z.string().regex(/^\d{2}:\d{2}$/, 'Time must be HH:MM'),
  location: safeText(2, 200),
  identifyingCharacteristics: safeText(3, 1000),
});

export const createFoundItemSchema = z.object({
  itemName: safeText(2, 120),
  category: itemCategorySchema,
  description: safeText(10, 2000),
  dateOccurred: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD'),
  timeOccurred: z.string().regex(/^\d{2}:\d{2}$/, 'Time must be HH:MM'),
  location: safeText(2, 200),
  identifyingCharacteristics: safeText(3, 1000),
  privateVerificationInfo: safeText(5, 1500),
});

export const submitVerificationAnswersSchema = z.object({
  answers: z
    .array(
      z.object({
        questionId: z.string().min(1).max(64),
        answer: safeText(1, 500),
      }),
    )
    .min(2)
    .max(8),
});

export const updateRecoverySchema = z.object({
  nextStatus: z.enum([
    'Reported',
    'Potential Match',
    'Verification Pending',
    'Verification In Progress',
    'Ownership Verified',
    'Recovery Arranged',
    'Successfully Returned',
    'Closed',
  ]),
  suggestedHandoverLocation: safeText(3, 200).optional(),
  scheduledTime: safeText(3, 100).optional(),
  note: safeText(2, 500).optional(),
  confirmHandover: z.boolean().optional(),
});

export const chatRequestSchema = z.object({
  message: safeText(1, 1000),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        content: z.string().max(2000),
      }),
    )
    .max(12)
    .optional(),
});

export const registerProfileSchema = z.object({
  fullName: safeText(2, 100),
  email: z.string().email().max(160),
  phoneNumber: z
    .string()
    .trim()
    .regex(/^[+\d\s()-]{7,20}$/, 'Invalid phone number')
    .optional()
    .or(z.literal('')),
});
