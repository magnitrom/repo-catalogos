import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../common/infrastructure/prisma.service';
import type { SubCategoryLookup } from '../application/sub-category-lookup.port';
import type { SubCategoryRef } from '../domain/product';

/** Lee las tablas del catálogo para validar la categoría y la subcategoría de un producto. */
@Injectable()
export class PrismaSubCategoryLookup implements SubCategoryLookup {
  constructor(private readonly prisma: PrismaService) {}

  async findSubCategory(code: string): Promise<SubCategoryRef | null> {
    const row = await this.prisma.subCategory.findUnique({
      where: { code },
      select: { code: true, category: { select: { code: true } } },
    });
    return row ? { code: row.code, categoryCode: row.category.code } : null;
  }

  async categoryExists(code: string): Promise<boolean> {
    return (await this.prisma.category.count({ where: { code } })) > 0;
  }
}
