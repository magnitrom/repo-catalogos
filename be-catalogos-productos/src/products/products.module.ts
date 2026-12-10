import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import type { Clock } from '../common/application/clock.port';
import { InjectionToken } from '../common/constants';
import { CreateProduct } from './application/create-product.use-case';
import { DeleteProduct } from './application/delete-product.use-case';
import { GetProduct } from './application/get-product.use-case';
import { ListProducts } from './application/list-products.use-case';
import type { ProductRepository } from './application/product-repository.port';
import type { SubCategoryLookup } from './application/sub-category-lookup.port';
import { UpdateProduct } from './application/update-product.use-case';
import { PrismaProductRepository } from './infrastructure/prisma-product.repository';
import { PrismaSubCategoryLookup } from './infrastructure/prisma-sub-category-lookup';
import { ProductsController } from './interfaces/http/products.controller';

const { ProductRepository: P, SubCategoryLookup: S, Clock: C } = InjectionToken;

/** Casos de uso que solo leen o borran: dependen del repositorio. */
const readUseCases = [ListProducts, GetProduct, DeleteProduct].map((UseCase) => ({
  provide: UseCase,
  inject: [P],
  useFactory: (products: ProductRepository) => new UseCase(products),
}));

/** Casos de uso que escriben con auditoría: repositorio, catálogo y reloj. */
const writeUseCases = [CreateProduct, UpdateProduct].map((UseCase) => ({
  provide: UseCase,
  inject: [P, S, C],
  useFactory: (products: ProductRepository, catalog: SubCategoryLookup, clock: Clock) =>
    new UseCase(products, catalog, clock),
}));

/** Productos (diseño HU-02). Usa la sesión, los permisos y el reloj de `auth`. */
@Module({
  imports: [AuthModule],
  controllers: [ProductsController],
  providers: [
    { provide: P, useClass: PrismaProductRepository },
    { provide: S, useClass: PrismaSubCategoryLookup },
    ...readUseCases,
    ...writeUseCases,
  ],
})
export class ProductsModule {}
