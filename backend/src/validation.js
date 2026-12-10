import { z } from 'zod'

export const leadSchema = z.object({
  firstName: z.string().trim().min(2).max(80),
  lastName: z.string().trim().min(2).max(80),
  email: z.string().trim().email().max(160),
  interest: z.string().trim().min(2).max(120),
  message: z.string().trim().max(2000).optional().default(''),
  consent: z.boolean(),
  propertyId: z.string().optional(),
})

export const viewingSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(160),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  message: z.string().trim().max(2000).optional().default(''),
  propertyId: z.string().min(1),
  consent: z.boolean().optional().default(false),
})

export const alertSchema = z.object({
  email: z.string().trim().email().max(160),
  city: z.string().trim().max(100).optional(),
  country: z.string().trim().max(100).optional(),
  minPrice: z.number().int().nonnegative().optional(),
  maxPrice: z.number().int().positive().optional(),
  propertyType: z.string().trim().max(100).optional(),
  consent: z.boolean(),
})
