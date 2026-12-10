import { z } from 'zod';
import { Limits, Patterns } from '@/common/constants';
import { Permission } from '@/common/enums';
import { translate } from '@/common/i18n/translator';

/** Rol propio. El código no cambia después de crearlo; en la edición se ignora. */
export const roleFormSchema = z.object({
  code: z.string().trim().regex(Patterns.RoleCode, translate('validation.roleCodeFormat')),
  name: z
    .string()
    .trim()
    .min(1, translate('validation.roleNameRequired'))
    .max(Limits.RoleNameMax, translate('validation.roleNameMax', { max: Limits.RoleNameMax })),
  permissions: z.array(z.enum(Permission)).min(1, translate('validation.permissionsRequired')),
});

export type RoleFormValues = z.infer<typeof roleFormSchema>;

export const ROLE_FIELDS = ['code', 'name', 'permissions'] as const;
