import { isSystemRole, type RoleView } from '../domain/role';
import type { RoleRecord } from './role-repository.port';

export function toRoleView(role: RoleRecord): RoleView {
  return { ...role, system: isSystemRole(role.code) };
}
