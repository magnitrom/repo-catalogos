import { DomainErrorCode } from '../enums/domain-error-code.enum';

/** Mensajes de la administración de usuarios y roles (diseño HU-03, 5.12). */
export const USERS_ERROR_MESSAGES = {
  [DomainErrorCode.RoleNotFound]: 'El rol no existe',
  [DomainErrorCode.UnknownRole]: 'El rol indicado no existe',
  [DomainErrorCode.RoleAlreadyExists]: 'Ya existe un rol con ese código',
  [DomainErrorCode.RoleProtected]: 'Los roles del sistema no se editan ni se eliminan',
  [DomainErrorCode.RoleInUse]:
    'El rol tiene usuarios asignados; cámbialos de rol antes de eliminarlo',
  [DomainErrorCode.UnknownPermission]:
    'Indica al menos un permiso y solo permisos que existan en el catálogo',
  [DomainErrorCode.AdminOnlyPermission]: 'Ese permiso es exclusivo del rol admin',
  [DomainErrorCode.UserAlreadyExists]: 'Ya existe un usuario con ese correo',
  [DomainErrorCode.SelfModificationNotAllowed]:
    'No puedes cambiar tu propio rol ni desactivar tu propia cuenta',
  [DomainErrorCode.LastActiveAdmin]: 'Debe quedar al menos un administrador activo',
} as const;
