import { Injectable } from '@nestjs/common';
import { offsetOf, type Page } from '../../common/domain/page';
import { PrismaErrorCode, ProductSortField, SortOrder } from '../../common/enums';
import { isPrismaError } from '../../common/infrastructure/prisma-errors';
import { PrismaService } from '../../common/infrastructure/prisma.service';
import { escapeLikeSql } from '../../common/infrastructure/sql-like';
import { Prisma } from '../../generated/prisma/client';
import type {
  NewProduct,
  ProductChanges,
  ProductListQuery,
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

/**
 * Columna SQL de cada campo ordenable. Es la única vía por la que el orden llega al SQL: el texto
 * del cliente solo elige una clave de esta tabla. El texto libre se ordena en español.
 */
const SORT_COLUMN: Readonly<Record<ProductSortField, Prisma.Sql>> = {
  [ProductSortField.Id]: Prisma.sql`p.id`,
  [ProductSortField.UpcCode]: Prisma.sql`p.upc_code`,
  [ProductSortField.UpcDescription]: Prisma.sql`p.upc_description COLLATE "es-x-icu"`,
  [ProductSortField.CategoryCode]: Prisma.sql`c.code`,
  [ProductSortField.SubCategoryCode]: Prisma.sql`s.code`,
  [ProductSortField.DateAdded]: Prisma.sql`p.date_added`,
  [ProductSortField.UpdatedDate]: Prisma.sql`p.updated_date`,
  [ProductSortField.AddedBy]: Prisma.sql`p.added_by COLLATE "es-x-icu"`,
  [ProductSortField.ModifiedBy]: Prisma.sql`p.modified_by COLLATE "es-x-icu"`,
};

/** Sentido y lugar de los `null`: al final en `asc`, al principio en `desc`. */
const DIRECTION: Readonly<Record<SortOrder, Prisma.Sql>> = {
  [SortOrder.Asc]: Prisma.sql`ASC NULLS LAST`,
  [SortOrder.Desc]: Prisma.sql`DESC NULLS FIRST`,
};

const FROM_PRODUCTS = Prisma.sql`
  FROM products p
  JOIN sub_categories s ON s.id = p.sub_category_id
  JOIN categories c ON c.id = s.category_id`;

interface ProductListRow {
  id: number;
  upcDescription: string | null;
  upcCode: string;
  categoryCode: string;
  subCategoryCode: string;
  dateAdded: Date;
  updatedDate: Date;
  addedBy: string;
  modifiedBy: string;
}

/** Condiciones de búsqueda y filtros, con todos los valores como parámetros enlazados. */
function whereOf({ search, categoryCode, subCategoryCode }: ProductListQuery): Prisma.Sql {
  const conditions: Prisma.Sql[] = [];
  if (search) {
    const pattern = escapeLikeSql(Prisma.sql`lower(unaccent(${search.text}))`);
    const text = Prisma.sql`lower(unaccent(p.upc_description)) LIKE ('%' || ${pattern} || '%') ESCAPE '\\'`;
    conditions.push(
      search.upcDigits ? Prisma.sql`(${text} OR p.upc_code LIKE ${`%${search.upcDigits}%`})` : text,
    );
  }
  if (categoryCode) conditions.push(Prisma.sql`c.code = ${categoryCode}`);
  if (subCategoryCode) conditions.push(Prisma.sql`s.code = ${subCategoryCode}`);
  return conditions.length ? Prisma.sql`WHERE ${Prisma.join(conditions, ' AND ')}` : Prisma.empty;
}

@Injectable()
export class PrismaProductRepository implements ProductRepository {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * SQL propio porque Prisma no expresa `unaccent` ni la intercalación. El total va en una consulta
   * aparte: una página fuera de rango no trae filas pero sí debe informar el total.
   */
  async list(query: ProductListQuery): Promise<Page<ProductRecord>> {
    const where = whereOf(query);
    const { page, pageSize, sort, order } = query.page;
    const direction = DIRECTION[order];
    const [[counted], items] = await Promise.all([
      this.prisma.$queryRaw<
        [{ total: bigint }]
      >`SELECT count(*) AS total ${FROM_PRODUCTS} ${where}`,
      this.prisma.$queryRaw<ProductListRow[]>`
        SELECT p.id, p.upc_description AS "upcDescription", p.upc_code AS "upcCode",
               c.code AS "categoryCode", s.code AS "subCategoryCode",
               p.date_added AS "dateAdded", p.updated_date AS "updatedDate",
               p.added_by AS "addedBy", p.modified_by AS "modifiedBy"
        ${FROM_PRODUCTS} ${where}
        ORDER BY ${SORT_COLUMN[sort]} ${direction}, p.id ${direction}
        LIMIT ${pageSize} OFFSET ${offsetOf(query.page)}`,
    ]);
    return { items, total: Number(counted.total), page, pageSize };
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
