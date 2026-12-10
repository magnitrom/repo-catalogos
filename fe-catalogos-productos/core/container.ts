import { ApiRoute, Env } from '@/common/constants';
import { DataSource } from '@/common/enums';
import { createSignal } from '@/common/utils';
import { createImportsUseCases } from './imports/application/imports.use-cases';
import { IMPORTS_BACKGROUND_METHODS } from './imports/application/imports.gateway';
import { HttpImportsGateway } from './imports/infrastructure/http-imports.gateway';
import { MockImportsGateway } from './imports/infrastructure/mock/mock-imports.gateway';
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
import { createActivityTracker, trackActivity } from './shared/application/activity';
import { HttpClient } from './shared/infrastructure/http-client';
import { createUsersUseCases } from './users/application/users.use-cases';
import { HttpUsersGateway } from './users/infrastructure/http-users.gateway';

interface ServicesConfig {
  apiUrl: string;
  catalogSource: DataSource;
  importsSource: DataSource;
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
  const activity = createActivityTracker();
  const tracked = <G extends object>(gateway: G, background: readonly PropertyKey[] = []) =>
    trackActivity(gateway, activity, background);

  const catalog = createCatalogUseCases(
    tracked(useApi ? new HttpCatalogGateway(http) : new MockCatalogGateway()),
  );

  return {
    /** Un 401 que el refresh no resolvió: la sesión terminó en la API. */
    sessionExpired,
    /** Trabajo en curso que muestra el spinner central. */
    activity,
    auth: createAuthUseCases(tracked(new HttpAuthGateway(http))),
    users: createUsersUseCases(tracked(new HttpUsersGateway(http))),
    roles: createRolesUseCases(tracked(new HttpRolesGateway(http))),
    catalog,
    products: createProductsUseCases(
      tracked(useApi ? new HttpProductsGateway(http) : new MockProductsGateway()),
      { onWrite: catalog.clearCache },
    ),
    /** Carga masiva contra la API (contrato 1.4) o, con `mock`, simulada en el navegador. */
    imports: createImportsUseCases(
      tracked(
        config.importsSource === DataSource.Api
          ? new HttpImportsGateway(http)
          : new MockImportsGateway(),
        IMPORTS_BACKGROUND_METHODS,
      ),
    ),
  };
}

export type Services = ReturnType<typeof createServices>;
