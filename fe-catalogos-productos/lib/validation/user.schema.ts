import { z } from 'zod';
import { Limits } from '@/common/constants';
import { translate } from '@/common/i18n/translator';

/** Alta de usuario: correo y rol. La contraseña temporal la genera la API. */
export const createUserFormSchema = z.object({
  username: z
    .string()
    .trim()
    .min(1, translate('validation.usernameRequired'))
    .max(Limits.UsernameMax, translate('validation.emailInvalid'))
    .pipe(z.email(translate('validation.emailInvalid'))),
  role: z.string().min(1, translate('validation.roleRequired')),
});

export type CreateUserFormValues = z.infer<typeof createUserFormSchema>;

export const changeRoleFormSchema = z.object({
  role: z.string().min(1, translate('validation.roleRequired')),
});

export type ChangeRoleFormValues = z.infer<typeof changeRoleFormSchema>;

export const USER_FIELDS = ['username', 'role'] as const;
