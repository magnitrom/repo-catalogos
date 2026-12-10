import { Injectable } from '@nestjs/common';
import { PrismaService } from '../common/infrastructure/prisma.service';
import { CategoryNotFoundError } from './catalog.errors';

export interface CategoryView {
  code: string;
  name: string;
}

export interface SubCategoryView extends CategoryView {
  categoryCode: string;
}

/**
 * Catálogo de solo lectura para los selects del Front. Servicio simple, sin capas: no tiene reglas
 * de negocio (gobernanza, D-02).
 */
@Injectable()
export class CatalogService {
  constructor(private readonly prisma: PrismaService) {}

  listCategories(): Promise<CategoryView[]> {
    return this.prisma.category.findMany({
      select: { code: true, name: true },
      orderBy: { code: 'asc' },
    });
  }

  /** @throws CategoryNotFoundError si la categoría no existe. El código se normaliza como al cargar. */
  async listSubCategories(categoryCode: string): Promise<SubCategoryView[]> {
    const code = categoryCode.trim().toUpperCase();
    const category = await this.prisma.category.findUnique({
      where: { code },
      select: {
        subCategories: { select: { code: true, name: true }, orderBy: { code: 'asc' } },
      },
    });
    if (!category) throw new CategoryNotFoundError();
    return category.subCategories.map((sub) => ({ ...sub, categoryCode: code }));
  }
}
