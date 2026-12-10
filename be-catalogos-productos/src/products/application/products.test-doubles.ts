import type { Page } from '../../common/domain/page';
import type { ProductRecord, SubCategoryRef } from '../domain/product';
import { DuplicateUpcCodeError, ProductNotFoundError } from '../domain/products.errors';
import type {
  NewProduct,
  ProductChanges,
  ProductListQuery,
  ProductRepository,
} from './product-repository.port';
import type { SubCategoryLookup } from './sub-category-lookup.port';

/** Dobles en memoria para los casos de uso de `products`. No se compilan a `dist`. */

export const ADDED_AT = new Date('2026-12-01T08:00:00Z');

/** Catálogo de prueba: `BEB` → `BEB-AGU`, `BEB-JUG`; `LAC` → `LAC-LEC`. */
export class InMemoryCatalog implements SubCategoryLookup {
  readonly subCategories = new Map<string, string>([
    ['BEB-AGU', 'BEB'],
    ['BEB-JUG', 'BEB'],
    ['LAC-LEC', 'LAC'],
  ]);

  findSubCategory(code: string): Promise<SubCategoryRef | null> {
    const categoryCode = this.subCategories.get(code);
    return Promise.resolve(categoryCode ? { code, categoryCode } : null);
  }

  categoryExists(code: string): Promise<boolean> {
    return Promise.resolve([...this.subCategories.values()].includes(code));
  }
}

export class InMemoryProductRepository implements ProductRepository {
  readonly products: ProductRecord[] = [];
  /** Última consulta del listado: el filtrado real lo prueba la e2e contra la base. */
  lastListQuery?: ProductListQuery;
  /** Simula que otra alta ganó la carrera entre la consulta y el insert. */
  failNextCreateAsDuplicate = false;

  constructor(private readonly catalog: InMemoryCatalog) {}

  seed(product: Partial<ProductRecord> & { upcCode: string }): ProductRecord {
    const record: ProductRecord = {
      id: this.products.length + 1,
      upcDescription: 'Producto sembrado',
      categoryCode: 'BEB',
      subCategoryCode: 'BEB-AGU',
      dateAdded: ADDED_AT,
      updatedDate: ADDED_AT,
      addedBy: 'carga@prueba.local',
      modifiedBy: 'carga@prueba.local',
      ...product,
    };
    this.products.push(record);
    return { ...record };
  }

  list(query: ProductListQuery): Promise<Page<ProductRecord>> {
    this.lastListQuery = query;
    const { page, pageSize } = query.page;
    const items = this.products.map((p) => ({ ...p }));
    return Promise.resolve({ items, total: items.length, page, pageSize });
  }

  findById(id: number): Promise<ProductRecord | null> {
    const found = this.products.find((p) => p.id === id);
    return Promise.resolve(found ? { ...found } : null);
  }

  existsByUpcCode(upcCode: string): Promise<boolean> {
    return Promise.resolve(this.products.some((p) => p.upcCode === upcCode));
  }

  create(product: NewProduct): Promise<ProductRecord> {
    if (this.failNextCreateAsDuplicate) {
      this.failNextCreateAsDuplicate = false;
      return Promise.reject(new DuplicateUpcCodeError());
    }
    return Promise.resolve(
      this.seed({
        upcDescription: product.upcDescription,
        upcCode: product.upcCode,
        subCategoryCode: product.subCategoryCode,
        categoryCode: this.catalog.subCategories.get(product.subCategoryCode)!,
        dateAdded: product.dateAdded,
        updatedDate: product.dateAdded,
        addedBy: product.addedBy,
        modifiedBy: product.addedBy,
      }),
    );
  }

  update(id: number, changes: ProductChanges): Promise<ProductRecord> {
    const found = this.products.find((p) => p.id === id);
    if (!found) return Promise.reject(new ProductNotFoundError());
    if (changes.upcDescription !== undefined) found.upcDescription = changes.upcDescription;
    if (changes.subCategoryCode !== undefined) {
      found.subCategoryCode = changes.subCategoryCode;
      found.categoryCode = this.catalog.subCategories.get(changes.subCategoryCode)!;
    }
    found.updatedDate = changes.updatedDate;
    found.modifiedBy = changes.modifiedBy;
    return Promise.resolve({ ...found });
  }

  delete(id: number): Promise<boolean> {
    const index = this.products.findIndex((p) => p.id === id);
    if (index < 0) return Promise.resolve(false);
    this.products.splice(index, 1);
    return Promise.resolve(true);
  }
}
