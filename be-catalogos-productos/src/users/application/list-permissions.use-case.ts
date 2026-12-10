import { PERMISSION_DESCRIPTIONS } from '../../common/constants';
import { Permission } from '../../common/enums';
import type { PermissionView } from '../domain/role';

/** Catálogo de permisos: fijo en el código, cada endpoint exige uno concreto. */
export class ListPermissions {
  execute(): PermissionView[] {
    return Object.values(Permission).map((code) => ({
      code,
      description: PERMISSION_DESCRIPTIONS[code],
    }));
  }
}
