import { ApiRoute, Env } from '@/common/constants';
import { DataSource } from '@/common/enums';
import { createSignal } from '@/common/utils';
import { createAuthUseCases } from './auth/application/auth.use-cases';
import { HttpAuthGateway } from './auth/infrastructure/http-auth.gateway';
import { createCatalogUseCases } from './catalog/application/catalog.use-cases';
import { HttpCatalogGateway } from './catalog/infrastructure/http-catalog.gateway';
import { MockCatalogGateway } from './catalog/infrastructure/mock-catalog.gateway';
import { createProductsUseCases } from './products/application/products.use-cases';
import { HttpProductsGateway } from './products/infrastructure/http-products.gateway';
import { MockProductsGateway } from './products/infrastructure/mock/mock-products.gateway';
import { createRolesUseCases } from './roles/application/roles.use-cases';
import { HttpRolesGateway } from './roles/infrastructure/http-roles.gateway';
import { HttpClient } from './shared/infrastructure/http-client';
import { createUsersUseCases } from './users/application/users.use-cases';
import { HttpUsersGateway } from './users/infrastructure/http-users.gateway';

interface ServicesConfig {
  apiUrl: string;
  catalogSource: DataSource;
}

/**
 * Raíz de composición: el único lugar que conoce los adaptadores. Autenticación, usuarios y roles
 * van contra la API; catálogo y productos, contra la API o la maquetación según
 * `NEXT_PUBLIC_CATALOG_SOURCE`, mientras la API no los publique (D-10).
 */
export function createServices(config: ServicesConfig = Env) {
  const sessionExpired = createSignal();
  const http = new HttpClient({
    baseUrl: config.apiUrl,
    refreshPath: ApiRoute.Refresh,
    onSessionExpired: sessionExpired.emit,
  });
  const useApi = config.catalogSource === DataSource.Api;

  return {
    /** Un 401 que el refresh no resolvió: la sesión terminó en la API. */
    sessionExpired,
    auth: createAuthUseCases(new HttpAuthGateway(http)),
    users: createUsersUseCases(new HttpUsersGateway(http)),
    roles: createRolesUseCases(new HttpRolesGateway(http)),
    catalog: createCatalogUseCases(
      useApi ? new HttpCatalogGateway(http) : new MockCatalogGateway(),
    ),
    products: createProductsUseCases(
      useApi ? new HttpProductsGateway(http) : new MockProductsGateway(),
    ),
  };
}

export type Services = ReturnType<typeof createServices>;
