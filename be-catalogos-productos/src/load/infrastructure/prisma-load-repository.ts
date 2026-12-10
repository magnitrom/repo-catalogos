import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../common/infrastructure/prisma.service';
import { ImportLimits, LoadSettings, OUTCOME_SEVERITY } from '../../common/constants';
import { ImportStatus } from '../../common/enums';
import { IMPORT_FILE_MESSAGES } from '../../common/messages';
import { Prisma } from '../../generated/prisma/client';
import type {
  ApplyResult,
  ImportRecord,
  LoadData,
  LoadRepository,
} from '../application/load-repository.port';
import type { ReportRow } from '../application/load-report.port';

/**
 * Persistencia de la carga en una sola transacción: si algo falla no queda nada a medias.
 * Inserta solo lo que falta por clave natural y nunca modifica lo existente, de modo que
 * ejecutar la carga dos veces deja la base igual (ADR-016). Única suma sobre lo existente: `admin`
 * recibe los permisos del catálogo que le falten. En la misma transacción se cierra la carga en el
 * histórico con su detalle: o queda todo, o nada.
 */
@Injectable()
export class PrismaLoadRepository implements LoadRepository {
  constructor(private readonly prisma: PrismaService) {}

  apply(data: LoadData, record: ImportRecord): Promise<ApplyResult> {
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

        const result = {
          insertedUpcCodes: insertedProducts.map((p) => p.upcCode),
          insertedUsers: insertedUsers.map((u) => u.username),
        };
        const { finishedAt, summary, rows } = record.complete(result);
        const closed = await tx.importBatch.updateMany({
          where: { id: record.importId, status: ImportStatus.Processing },
          data: {
            status: ImportStatus.Completed,
            finishedAt,
            totalRows: summary.totalRows,
            outcomes: summary.outcomes,
            products: summary.products,
            categories: summary.categories,
            subCategories: summary.subCategories,
            usersInserted: summary.usersInserted,
            rejectedByReason: summary.rejectedByReason,
          },
        });
        // La carga ya no está en proceso (la marcó fallida un reinicio): no se guarda nada.
        if (closed.count === 0) throw new ImportNoLongerOpenError(record.importId);
        for (let i = 0; i < rows.length; i += ImportLimits.RowsInsertBatch) {
          await tx.importBatchRow.createMany({
            data: rows
              .slice(i, i + ImportLimits.RowsInsertBatch)
              .map((row) => toRowData(record.importId, row)),
          });
        }
        return result;
      },
      { timeout: LoadSettings.TransactionTimeoutMs },
    );
  }
}

class ImportNoLongerOpenError extends Error {
  constructor(importId: number) {
    super(IMPORT_FILE_MESSAGES.notOpen(importId));
  }
}

function toRowData(importId: number, row: ReportRow): Prisma.ImportBatchRowCreateManyInput {
  return {
    importId,
    line: row.line,
    sourceId: row.sourceId,
    outcome: row.outcome,
    severity: OUTCOME_SEVERITY[row.outcome],
    reasons: row.reasons as unknown as Prisma.InputJsonValue,
    original: row.original,
    normalized: row.normalized ?? Prisma.DbNull,
    persistence: row.persistence,
  };
}

async function idsByCode(
  query: Promise<{ id: number; code: string }[]>,
): Promise<Map<string, number>> {
  return new Map((await query).map((r) => [r.code, r.id]));
}
