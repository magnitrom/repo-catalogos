import type { Actor } from '../../auth/domain/user';
import type { Clock } from '../../common/application/clock.port';
import {
  normalizeDescription,
  type ProductInput,
  type ProductPatch,
  type ProductRecord,
} from '../domain/product';
import { ProductNotFoundError, UpcCodeImmutableError } from '../domain/products.errors';
import type { ProductChanges, ProductRepository } from './product-repository.port';
import { assertValidSubCategory } from './resolve-sub-category';
import type { SubCategoryLookup } from './sub-category-lookup.port';

type Editor = Pick<Actor, 'username'>;

/**
 * Edición de un producto (PUT reemplaza, PATCH cambia lo que viene). El UPC es fijo desde el alta
 * (ADR-021): se acepta solo igual al actual. Orden: 404, UPC distinto, referencias y pertenencia.
 * Gana el último que guarda: no hay control de versiones.
 */
export class UpdateProduct {
  constructor(
    private readonly products: ProductRepository,
    private readonly catalog: SubCategoryLookup,
    private readonly clock: Clock,
  ) {}

  /** PUT: los campos editables que no vienen (`upcDescription`) quedan en `null`. */
  replace(actor: Editor, id: number, input: ProductInput): Promise<ProductRecord> {
    return this.apply(actor, id, { ...input, upcDescription: input.upcDescription ?? null });
  }

  /** PATCH: sin campos editables (`{}` o solo el mismo UPC) devuelve el producto sin tocarlo. */
  patch(actor: Editor, id: number, patch: ProductPatch): Promise<ProductRecord> {
    return this.apply(actor, id, patch);
  }

  private async apply(actor: Editor, id: number, patch: ProductPatch): Promise<ProductRecord> {
    const current = await this.products.findById(id);
    if (!current) throw new ProductNotFoundError();
    if (patch.upcCode !== undefined && patch.upcCode !== current.upcCode) {
      throw new UpcCodeImmutableError();
    }

    const placementChanges =
      patch.categoryCode !== undefined || patch.subCategoryCode !== undefined;
    const descriptionChanges = patch.upcDescription !== undefined;
    if (!placementChanges && !descriptionChanges) return current;

    const changes: ProductChanges = { updatedDate: this.clock.now(), modifiedBy: actor.username };
    if (placementChanges) {
      const subCategoryCode = patch.subCategoryCode ?? current.subCategoryCode;
      await assertValidSubCategory(
        this.catalog,
        patch.categoryCode ?? current.categoryCode,
        subCategoryCode,
      );
      changes.subCategoryCode = subCategoryCode;
    }
    if (descriptionChanges) changes.upcDescription = normalizeDescription(patch.upcDescription);
    return this.products.update(id, changes);
  }
}
