import { z } from 'zod';
import { translate } from '@/common/i18n/translator';

export const loginFormSchema = z.object({
  username: z.string().trim().min(1, translate('validation.usernameRequired')),
  password: z.string().min(1, translate('validation.passwordRequired')),
});

export type LoginFormValues = z.infer<typeof loginFormSchema>;
