import type { Actor } from '../../auth/domain/user';
import type { Clock } from '../../common/application/clock.port';
import { normalizeDescription, type ProductInput, type ProductRecord } from '../domain/product';
import { DuplicateUpcCodeError } from '../domain/products.errors';
import { UpcCode } from '../domain/upc-code';
import type { ProductRepository } from './product-repository.port';
import { assertValidSubCategory } from './resolve-sub-category';
import type { SubCategoryLookup } from './sub-category-lookup.port';

/**
 * Alta de un producto. Orden de los chequeos: UPC válido, referencias y pertenencia (400), UPC
 * repetido (409). La auditoría la pone el servidor (ADR-014).
 */
export class CreateProduct {
  constructor(
    private readonly products: ProductRepository,
    private readonly catalog: SubCategoryLookup,
    private readonly clock: Clock,
  ) {}

  async execute(actor: Pick<Actor, 'username'>, input: ProductInput): Promise<ProductRecord> {
    const upcCode = UpcCode.parse(input.upcCode).value;
    await assertValidSubCategory(this.catalog, input.categoryCode, input.subCategoryCode);
    if (await this.products.existsByUpcCode(upcCode)) throw new DuplicateUpcCodeError();

    return this.products.create({
      upcDescription: normalizeDescription(input.upcDescription),
      upcCode,
      subCategoryCode: input.subCategoryCode,
      dateAdded: this.clock.now(),
      addedBy: actor.username,
    });
  }
}
