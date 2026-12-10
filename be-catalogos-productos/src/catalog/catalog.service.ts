import { Injectable } from '@nestjs/common';
import { PrismaService } from '../common/infrastructure/prisma.service';
import { CategoryNotFoundError } from './catalog.errors';

export interface CategoryView {
  code: string;
  name: string;
  /** Productos registrados en la categoría: suma de sus subcategorías. */
  productCount: number;
}

export interface SubCategoryView extends CategoryView {
  categoryCode: string;
}

const COUNTED_SUBCATEGORIES = {
  select: { code: true, name: true, _count: { select: { products: true } } },
  orderBy: { code: 'asc' },
} as const;

type CountedSubCategory = { code: string; name: string; _count: { products: number } };

const productCountOf = (subs: CountedSubCategory[]) =>
  subs.reduce((sum, sub) => sum + sub._count.products, 0);

/**
 * Catálogo de solo lectura para los selects del Front. Servicio simple, sin capas: no tiene reglas
 * de negocio (gobernanza, D-02). Los conteos se calculan en la base, sin traer productos.
 */
@Injectable()
export class CatalogService {
  constructor(private readonly prisma: PrismaService) {}

  async listCategories(): Promise<CategoryView[]> {
    const categories = await this.prisma.category.findMany({
      select: { code: true, name: true, subCategories: COUNTED_SUBCATEGORIES },
      orderBy: { code: 'asc' },
    });
    return categories.map(({ code, name, subCategories }) => ({
      code,
      name,
      productCount: productCountOf(subCategories),
    }));
  }

  /** @throws CategoryNotFoundError si la categoría no existe. El código se normaliza como al cargar. */
  async listSubCategories(categoryCode: string): Promise<SubCategoryView[]> {
    const code = categoryCode.trim().toUpperCase();
    const category = await this.prisma.category.findUnique({
      where: { code },
      select: { subCategories: COUNTED_SUBCATEGORIES },
    });
    if (!category) throw new CategoryNotFoundError();
    return category.subCategories.map((sub) => ({
      code: sub.code,
      name: sub.name,
      categoryCode: code,
      productCount: sub._count.products,
    }));
  }
}
