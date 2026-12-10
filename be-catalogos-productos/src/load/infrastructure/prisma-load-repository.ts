import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../common/infrastructure/prisma.service';
import { LoadSettings } from '../../common/constants';
import type { ApplyResult, LoadData, LoadRepository } from '../application/load-repository.port';

/**
 * Persistencia de la carga en una sola transacción: si algo falla no queda nada a medias.
 * Inserta solo lo que falta por clave natural y nunca modifica lo existente, de modo que
 * ejecutar la carga dos veces deja la base igual (ADR-016). Única suma sobre lo existente: `admin`
 * recibe los permisos del catálogo que le falten.
 */
@Injectable()
export class PrismaLoadRepository implements LoadRepository {
  constructor(private readonly prisma: PrismaService) {}

  apply(data: LoadData): Promise<ApplyResult> {
    return this.prisma.$transaction(
      async (tx) => {
        await tx.category.createMany({
          data: data.categories.map((code) => ({ code, name: code })),
          skipDuplicates: true,
        });
        const categoryIds = await idsByCode(
          tx.category.findMany({ where: { code: { in: data.categories } } }),
        );

        await tx.subCategory.createMany({
          data: data.subCategories.map((s) => ({
            code: s.code,
            name: s.code,
            categoryId: categoryIds.get(s.categoryCode)!,
          })),
          skipDuplicates: true,
        });
        const subCategoryIds = await idsByCode(
          tx.subCategory.findMany({
            where: { code: { in: data.subCategories.map((s) => s.code) } },
          }),
        );

        const insertedProducts = await tx.product.createManyAndReturn({
          data: data.products.map((p) => ({
            upcDescription: p.upcDescription,
            upcCode: p.upcCode,
            subCategoryId: subCategoryIds.get(p.subCategoryCode)!,
            sourceId: p.sourceId,
            dateAdded: p.dateAdded,
            updatedDate: p.updatedDate,
            addedBy: p.addedBy,
            modifiedBy: p.modifiedBy,
          })),
          skipDuplicates: true,
          select: { upcCode: true },
        });

        await tx.permission.createMany({ data: data.permissions, skipDuplicates: true });
        const createdRoles = new Set(
          (
            await tx.role.createManyAndReturn({
              data: data.roles.map(({ code, name }) => ({ code, name })),
              skipDuplicates: true,
              select: { code: true },
            })
          ).map((r) => r.code),
        );
        const permissionIds = await idsByCode(tx.permission.findMany());
        const roleIds = await idsByCode(tx.role.findMany());
        await tx.rolePermission.createMany({
          data: data.roles
            .filter((role) => role.grantOnEveryLoad || createdRoles.has(role.code))
            .flatMap((role) =>
              role.permissions.map((permission) => ({
                roleId: roleIds.get(role.code)!,
                permissionId: permissionIds.get(permission)!,
              })),
            ),
          skipDuplicates: true,
        });

        const insertedUsers = await tx.user.createManyAndReturn({
          data: data.users.map((u) => ({
            username: u.username,
            passwordHash: u.passwordHash,
            roleId: roleIds.get(u.roleCode)!,
          })),
          skipDuplicates: true,
          select: { username: true },
        });

        return {
          insertedUpcCodes: insertedProducts.map((p) => p.upcCode),
          insertedUsers: insertedUsers.map((u) => u.username),
        };
      },
      { timeout: LoadSettings.TransactionTimeoutMs },
    );
  }
}

async function idsByCode(
  query: Promise<{ id: number; code: string }[]>,
): Promise<Map<string, number>> {
  return new Map((await query).map((r) => [r.code, r.id]));
}
