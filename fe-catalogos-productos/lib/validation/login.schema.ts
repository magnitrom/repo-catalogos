import { z } from 'zod';

export const loginFormSchema = z.object({
  username: z.string().trim().min(1, 'Escribe tu correo.'),
  password: z.string().min(1, 'Escribe tu contraseña.'),
});

export type LoginFormValues = z.infer<typeof loginFormSchema>;
