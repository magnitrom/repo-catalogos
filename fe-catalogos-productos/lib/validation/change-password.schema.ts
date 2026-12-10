import { z } from 'zod';
import { Limits, Patterns } from '@/common/constants';
import { translate } from '@/common/i18n/translator';

const utf8Bytes = (value: string) => new TextEncoder().encode(value).length;

/**
 * Política de contraseñas nuevas de la API (diseño HU-03, 5.6): de 8 a 72 bytes, al menos una letra
 * y un dígito, distinta de la actual. La API vuelve a validarla.
 */
export const changePasswordFormSchema = z
  .object({
    currentPassword: z.string().min(1, translate('validation.currentPasswordRequired')),
    newPassword: z
      .string()
      .refine(
        (value) =>
          value.length >= Limits.PasswordMin &&
          utf8Bytes(value) <= Limits.PasswordMaxBytes &&
          Patterns.PasswordLetter.test(value) &&
          Patterns.PasswordDigit.test(value),
        translate('validation.passwordPolicy'),
      ),
    confirmPassword: z.string(),
  })
  .refine((values) => values.newPassword !== values.currentPassword, {
    path: ['newPassword'],
    message: translate('validation.passwordReused'),
  })
  .refine((values) => values.confirmPassword === values.newPassword, {
    path: ['confirmPassword'],
    message: translate('validation.passwordMismatch'),
  });

export type ChangePasswordFormValues = z.infer<typeof changePasswordFormSchema>;

/** Campos que la API puede señalar en `details`. */
export const CHANGE_PASSWORD_FIELDS = ['currentPassword', 'newPassword'] as const;
