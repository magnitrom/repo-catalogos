import { Injectable } from '@nestjs/common';
import { PrismaErrorCode } from '../../common/enums';
import { isPrismaError } from '../../common/infrastructure/prisma-errors';
import { PrismaService } from '../../common/infrastructure/prisma.service';
import type { Prisma } from '../../generated/prisma/client';
import type {
  NewProduct,
  ProductChanges,
  ProductRepository,
} from '../application/product-repository.port';
import type { ProductRecord } from '../domain/product';
import { DuplicateUpcCodeError, ProductNotFoundError } from '../domain/products.errors';

/** La categoría se deriva de la subcategoría: el producto solo guarda `sub_category_id`. */
const WITH_CATEGORY = {
  subCategory: { include: { category: true } },
} satisfies Prisma.ProductInclude;

type ProductRow = Prisma.ProductGetPayload<{ include: typeof WITH_CATEGORY }>;

function toRecord(row: ProductRow): ProductRecord {
  return {
    id: row.id,
    upcDescription: row.upcDescription,
    upcCode: row.upcCode,
    categoryCode: row.subCategory.category.code,
    subCategoryCode: row.subCategory.code,
    dateAdded: row.dateAdded,
    updatedDate: row.updatedDate,
    addedBy: row.addedBy,
    modifiedBy: row.modifiedBy,
  };
}

@Injectable()
export class PrismaProductRepository implements ProductRepository {
  constructor(private readonly prisma: PrismaService) {}

  async list(): Promise<ProductRecord[]> {
    const rows = await this.prisma.product.findMany({
      include: WITH_CATEGORY,
      orderBy: { id: 'asc' },
    });
    return rows.map(toRecord);
  }

  async findById(id: number): Promise<ProductRecord | null> {
    const row = await this.prisma.product.findUnique({ where: { id }, include: WITH_CATEGORY });
    return row ? toRecord(row) : null;
  }

  async existsByUpcCode(upcCode: string): Promise<boolean> {
    return (await this.prisma.product.count({ where: { upcCode } })) > 0;
  }

  /** Si otra alta guardó el mismo UPC entre la consulta y el insert, `uq_products_upc_code` decide. */
  async create(product: NewProduct): Promise<ProductRecord> {
    try {
      const row = await this.prisma.product.create({
        data: {
          upcDescription: product.upcDescription,
          upcCode: product.upcCode,
          subCategory: { connect: { code: product.subCategoryCode } },
          dateAdded: product.dateAdded,
          updatedDate: product.dateAdded,
          addedBy: product.addedBy,
          modifiedBy: product.addedBy,
        },
        include: WITH_CATEGORY,
      });
      return toRecord(row);
    } catch (error) {
      if (isPrismaError(error, PrismaErrorCode.UniqueViolation)) throw new DuplicateUpcCodeError();
      throw error;
    }
  }

  async update(id: number, changes: ProductChanges): Promise<ProductRecord> {
    try {
      const row = await this.prisma.product.update({
        where: { id },
        data: {
          upcDescription: changes.upcDescription,
          subCategory:
            changes.subCategoryCode === undefined
              ? undefined
              : { connect: { code: changes.subCategoryCode } },
          updatedDate: changes.updatedDate,
          modifiedBy: changes.modifiedBy,
        },
        include: WITH_CATEGORY,
      });
      return toRecord(row);
    } catch (error) {
      if (isPrismaError(error, PrismaErrorCode.RecordNotFound)) throw new ProductNotFoundError();
      throw error;
    }
  }

  async delete(id: number): Promise<boolean> {
    const { count } = await this.prisma.product.deleteMany({ where: { id } });
    return count > 0;
  }
}
