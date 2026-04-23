import { z } from "zod";

/**
 * Schema Pydantic para validación de entrada
 */
export const StudentInputSchema = z.object({
  name: z.string().min(1, "El nombre es requerido"),
  age: z.number().int().min(1, "La edad debe ser mayor a 0"),
  grade: z.number().min(0, "La calificación no puede ser negativa").max(100, "La calificación no puede exceder 100"),
});

export const StudentResponseSchema = StudentInputSchema.extend({
  id: z.number(),
});

export type StudentInput = z.infer<typeof StudentInputSchema>;
export type StudentResponse = z.infer<typeof StudentResponseSchema>;
