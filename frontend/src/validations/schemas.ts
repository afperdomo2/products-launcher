import { z } from 'zod';

export const productSchema = z.object({
  name: z
    .string()
    .min(1, 'El nombre es obligatorio')
    .max(255, 'El nombre no puede exceder 255 caracteres'),
  description: z
    .string()
    .min(1, 'La descripción es obligatoria')
    .max(1000, 'La descripción no puede exceder 1000 caracteres'),
  price: z
    .number({ invalid_type_error: 'El precio debe ser un número válido' })
    .positive('El precio debe ser mayor a 0'),
  stock: z
    .number({ invalid_type_error: 'El stock debe ser un número válido' })
    .min(0, 'El stock no puede ser menor a 0'),
});

export type ProductFormData = z.infer<typeof productSchema>;

export const updateProductSchema = productSchema.partial();

export const userSchema = z.object({
  name: z
    .string()
    .min(1, 'El nombre es obligatorio')
    .max(255, 'El nombre no puede exceder 255 caracteres'),
  email: z
    .string()
    .min(1, 'El correo electrónico es obligatorio')
    .email('Ingresa un correo electrónico válido'),
  password: z
    .string()
    .min(8, 'La contraseña debe tener al menos 8 caracteres'),
});

export type UserFormData = z.infer<typeof userSchema>;

export const updateUserSchema = z.object({
  name: z
    .string()
    .min(1, 'El nombre es obligatorio')
    .max(255, 'El nombre no puede exceder 255 caracteres'),
  email: z
    .string()
    .min(1, 'El correo electrónico es obligatorio')
    .email('Ingresa un correo electrónico válido'),
  password: z
    .string()
    .min(8, 'La contraseña debe tener al menos 8 caracteres')
    .optional()
    .or(z.literal('')),
});

export type UpdateUserFormData = z.infer<typeof updateUserSchema>;
