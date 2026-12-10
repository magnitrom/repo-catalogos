import { Role } from '../../auth/domain/rbac';

/**
 * Usuarios de prueba que exige el enunciado (HU-01, criterio 6). Se crean solo si no existen: una
 * contraseña restablecida no se pisa al repetir la carga.
 */
export const SEED_USERS: { username: string; password: string; roleCode: Role }[] = [
  { username: 'admin@prueba.local', password: 'Admin123!', roleCode: Role.Admin },
  { username: 'manager@prueba.local', password: 'Manager123!', roleCode: Role.Manager },
];
