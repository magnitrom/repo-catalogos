import type { Page, PageRequest } from '../../common/domain/page';
import type { UserSortField } from '../../common/enums';
import type { ManagedUserView, UserChange } from '../domain/managed-user';

/** Consulta del listado de cuentas (diseño 010, 4.4). `role` llega en minúsculas. */
export interface UserListQuery {
  q?: string;
  role?: string;
  active?: boolean;
  page: PageRequest<UserSortField>;
}

/** Cuentas vistas por quien las administra. */
export interface UserAdminRepository {
  /** Una página que cumple la búsqueda y los filtros, con el total sin paginar. */
  list(query: UserListQuery): Promise<Page<ManagedUserView>>;
  /** @param username ya normalizado. */
  findByUsername(username: string): Promise<ManagedUserView | null>;
  /**
   * Crea la cuenta con contraseña temporal de cambio obligatorio.
   * @throws UserAlreadyExistsError si el usuario ya existe (también si se creó en paralelo).
   */
  create(user: { username: string; role: string; passwordHash: string }): Promise<ManagedUserView>;
  /**
   * Aplica el cambio de rol o de estado. En la misma transacción comprueba que siga habiendo al
   * menos un admin activo; si no, no aplica nada.
   * @throws LastActiveAdminError
   */
  update(userId: number, change: UserChange): Promise<ManagedUserView>;
}
