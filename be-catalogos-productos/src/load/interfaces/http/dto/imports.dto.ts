import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsIn, IsOptional, IsString } from 'class-validator';
import {
  ImportField,
  ImportOutcome,
  ImportRowSortField,
  ImportRowsFilter,
  ImportSortField,
  ImportSource,
  ImportStatus,
  PersistenceStatus,
} from '../../../../common/enums';
import { BlankAsAbsent } from '../../../../common/http/dto-transforms';
import { ListQueryDto } from '../../../../common/http/list-query.dto';
import { VALIDATION_MESSAGES as V } from '../../../../common/messages';

const ROW_FILTERS = [...Object.values(ImportRowsFilter), ...Object.values(ImportOutcome)];

/** Partes de texto de `POST /imports`; el archivo llega aparte. */
export class ImportUploadDto {
  @IsOptional()
  @IsString({ message: V.text })
  mapping?: string;
}

/** Esquema OpenAPI del `multipart/form-data` de `POST /imports`. */
export const IMPORT_UPLOAD_SCHEMA = {
  type: 'object',
  required: ['file'],
  properties: {
    file: { type: 'string', format: 'binary', description: 'CSV en UTF-8, `,` o `;`, hasta 5 MB' },
    mapping: {
      type: 'string',
      description:
        'JSON de campo → índice de columna (desde 0) o null. Ausente o vacío: encabezado de referencia.',
      example:
        '{"upcCode":2,"subCategoryCode":4,"dateAdded":5,"updatedDate":6,"addedBy":7,"modifiedBy":8}',
    },
  },
};

export class ImportListQueryDto extends ListQueryDto {
  @ApiPropertyOptional({
    enum: ImportSortField,
    description: 'Sin `sort` ni `order`: de la más reciente a la más vieja',
  })
  @IsOptional()
  @BlankAsAbsent()
  @IsEnum(ImportSortField, { message: V.oneOf(Object.values(ImportSortField)) })
  sort?: ImportSortField;
}

export class ImportRowsQueryDto extends ListQueryDto {
  @ApiPropertyOptional({ enum: ImportRowSortField, default: ImportRowSortField.Line })
  @IsOptional()
  @BlankAsAbsent()
  @IsEnum(ImportRowSortField, { message: V.oneOf(Object.values(ImportRowSortField)) })
  sort?: ImportRowSortField;

  @ApiPropertyOptional({ enum: ROW_FILTERS, default: ImportRowsFilter.Issues })
  @IsOptional()
  @BlankAsAbsent()
  @IsIn(ROW_FILTERS, { message: V.oneOf(ROW_FILTERS) })
  outcome?: ImportRowsFilter | ImportOutcome;
}

class OutcomeCountsResponse {
  @ApiProperty({ example: 104 }) [ImportOutcome.Accepted]!: number;
  @ApiProperty({ example: 3 }) [ImportOutcome.Normalized]!: number;
  @ApiProperty({ example: 4 }) [ImportOutcome.AcceptedWithObservations]!: number;
  @ApiProperty({ example: 9 }) [ImportOutcome.Rejected]!: number;
}

class ProductCountsResponse {
  @ApiProperty({ example: 111 }) valid!: number;
  @ApiProperty({ example: 0 }) inserted!: number;
  @ApiProperty({ example: 111 }) existing!: number;
}

export class ImportResponse {
  @ApiProperty({ example: 12 }) id!: number;
  @ApiProperty({ example: 'productos.csv' }) fileName!: string;
  @ApiProperty({ example: 13542, description: 'Bytes' }) fileSize!: number;
  @ApiProperty({ enum: ImportSource }) source!: ImportSource;
  @ApiProperty({ example: 'admin@prueba.local' }) uploadedBy!: string;
  @ApiProperty({ example: '2026-12-10T02:19:02Z' }) startedAt!: string;
  @ApiProperty({ example: '2026-12-10T02:19:05Z', nullable: true, type: String })
  finishedAt!: string | null;
  @ApiProperty({ enum: ImportStatus }) status!: ImportStatus;
  @ApiProperty({ example: 120 }) totalRows!: number;
  @ApiProperty({ type: OutcomeCountsResponse, description: 'En cero mientras procesa' })
  outcomes!: Record<ImportOutcome, number>;
  @ApiProperty({ type: ProductCountsResponse }) products!: ProductCountsResponse;
  @ApiProperty({ nullable: true, type: String }) failure!: string | null;
}

export class ImportPageResponse {
  @ApiProperty({ type: [ImportResponse] }) items!: ImportResponse[];
  @ApiProperty({ example: 1 }) total!: number;
  @ApiProperty({ example: 1 }) page!: number;
  @ApiProperty({ example: 20 }) pageSize!: number;
}

export class ImportDetailResponse extends ImportResponse {
  @ApiProperty({ example: 5 }) categories!: number;
  @ApiProperty({ example: 17 }) subCategories!: number;
  @ApiProperty({ type: [String], description: 'Usuarios de prueba que la carga creó (ADR-012)' })
  usersInserted!: string[];
  @ApiProperty({ example: { invalid_upc_code: 3 } })
  rejectedByReason!: Record<string, number>;
  @ApiProperty({
    example: { sourceId: 'Id', upcCode: 'UpcCode', categoryCode: null },
    description: `Campo (${Object.values(ImportField).join(', ')}) → columna usada o null`,
  })
  mapping!: Record<ImportField, string | null>;
  @ApiProperty({ type: [String] }) headers!: string[];
}

export class ImportProgressResponse {
  @ApiProperty({ enum: ImportStatus }) status!: ImportStatus;
  @ApiProperty({ example: 64 }) processedRows!: number;
  @ApiProperty({ example: 120 }) totalRows!: number;
}

class FindingResponse {
  @ApiProperty({ example: 'trimmed_spaces' }) code!: string;
  @ApiProperty({ example: 'Se quitaron espacios al borde en: UpcCode' }) message!: string;
}

export class ImportRowResponse {
  @ApiProperty({ example: 54 }) line!: number;
  @ApiProperty({ example: '107' }) sourceId!: string;
  @ApiProperty({ enum: ImportOutcome }) outcome!: ImportOutcome;
  @ApiProperty({ type: [FindingResponse] }) reasons!: FindingResponse[];
  @ApiProperty({ type: [String] }) original!: string[];
  @ApiProperty({ nullable: true, type: Object }) normalized!: Record<
    string,
    string | number | null
  > | null;
  @ApiProperty({ enum: PersistenceStatus, nullable: true }) persistence!: PersistenceStatus | null;
}

export class ImportRowPageResponse {
  @ApiProperty({ type: [ImportRowResponse] }) items!: ImportRowResponse[];
  @ApiProperty({ example: 16 }) total!: number;
  @ApiProperty({ example: 1 }) page!: number;
  @ApiProperty({ example: 20 }) pageSize!: number;
}
