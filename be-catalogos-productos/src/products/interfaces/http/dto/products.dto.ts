import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  ValidateIf,
} from 'class-validator';
import { Patterns, ProductLimits } from '../../../../common/constants';
import { ProductSortField } from '../../../../common/enums';
import { BlankAsAbsent, Trim, TrimUpper } from '../../../../common/http/dto-transforms';
import { ListQueryDto } from '../../../../common/http/list-query.dto';
import { VALIDATION_MESSAGES as V } from '../../../../common/messages';

/** En PATCH, un campo obligatorio puede faltar pero no venir en `null` (`IsOptional` lo dejaría pasar). */
const UnlessAbsent = () => ValidateIf((_: object, value: unknown) => value !== undefined);

const UPC_DOC = {
  example: '010433218194',
  description: 'Texto de 12 dígitos con los ceros a la izquierda; no se modifica después del alta',
};
/** `string | null` emite `Object` como tipo de diseño: OpenAPI necesita el tipo explícito. */
const DESCRIPTION_DOC = {
  type: String,
  example: 'Agua mineral 600 ml',
  nullable: true,
  description: 'Vacía o solo espacios se guarda como null',
};

/** Cuerpo de POST y PUT. La auditoría la pone el servidor: enviarla es un campo no permitido. */
export class ProductBodyDto {
  @ApiPropertyOptional(DESCRIPTION_DOC)
  @IsOptional()
  @Trim()
  @IsString({ message: V.text })
  @MaxLength(ProductLimits.DescriptionMax, { message: V.maxLength })
  upcDescription?: string | null;

  @ApiProperty(UPC_DOC)
  @Trim()
  @IsString({ message: V.text })
  @Matches(Patterns.UpcCode, { message: V.upcCode })
  upcCode!: string;

  @ApiProperty({ example: 'BEB' })
  @TrimUpper()
  @IsString({ message: V.text })
  @IsNotEmpty({ message: V.required })
  categoryCode!: string;

  @ApiProperty({ example: 'BEB-AGU' })
  @TrimUpper()
  @IsString({ message: V.text })
  @IsNotEmpty({ message: V.required })
  subCategoryCode!: string;
}

/** Cuerpo de PATCH: cualquier subconjunto; `null` solo vale en `upcDescription` (la borra). */
export class ProductPatchDto {
  @ApiPropertyOptional(DESCRIPTION_DOC)
  @IsOptional()
  @Trim()
  @IsString({ message: V.text })
  @MaxLength(ProductLimits.DescriptionMax, { message: V.maxLength })
  upcDescription?: string | null;

  @ApiPropertyOptional(UPC_DOC)
  @UnlessAbsent()
  @Trim()
  @IsString({ message: V.text })
  @Matches(Patterns.UpcCode, { message: V.upcCode })
  upcCode?: string;

  @ApiPropertyOptional({ example: 'BEB' })
  @UnlessAbsent()
  @TrimUpper()
  @IsString({ message: V.text })
  @IsNotEmpty({ message: V.required })
  categoryCode?: string;

  @ApiPropertyOptional({ example: 'BEB-AGU' })
  @UnlessAbsent()
  @TrimUpper()
  @IsString({ message: V.text })
  @IsNotEmpty({ message: V.required })
  subCategoryCode?: string;
}

/** `Product` del contrato: fechas `YYYY-MM-DDTHH:mm:ssZ`. */
export class ProductResponse {
  @ApiProperty({ example: 1 }) id!: number;
  @ApiProperty({ example: 'Agua mineral 600 ml', nullable: true, type: String })
  upcDescription!: string | null;
  @ApiProperty({ example: '010433218194' }) upcCode!: string;
  @ApiProperty({ example: 'BEB' }) categoryCode!: string;
  @ApiProperty({ example: 'BEB-AGU' }) subCategoryCode!: string;
  @ApiProperty({ example: '2026-12-09T12:00:00Z' }) dateAdded!: string;
  @ApiProperty({ example: '2026-12-09T12:00:00Z' }) updatedDate!: string;
  @ApiProperty({ example: 'admin@prueba.local' }) addedBy!: string;
  @ApiProperty({ example: 'admin@prueba.local' }) modifiedBy!: string;
}

/** Query de `GET /products` (diseño 010, 4.3). Un código de filtro inexistente da una página vacía. */
export class ProductListQueryDto extends ListQueryDto {
  @ApiPropertyOptional({ enum: ProductSortField, default: ProductSortField.Id })
  @IsOptional()
  @BlankAsAbsent()
  @IsEnum(ProductSortField, { message: V.oneOf(Object.values(ProductSortField)) })
  sort?: ProductSortField;

  @ApiPropertyOptional({ example: 'BEB' })
  @IsOptional()
  @TrimUpper({ blankAsAbsent: true })
  @IsString({ message: V.text })
  categoryCode?: string;

  @ApiPropertyOptional({ example: 'BEB-AGU' })
  @IsOptional()
  @TrimUpper({ blankAsAbsent: true })
  @IsString({ message: V.text })
  subCategoryCode?: string;
}

/** Sobre de `GET /products`. */
export class ProductPageResponse {
  @ApiProperty({ type: [ProductResponse] }) items!: ProductResponse[];
  @ApiProperty({ example: 111 }) total!: number;
  @ApiProperty({ example: 1 }) page!: number;
  @ApiProperty({ example: 20 }) pageSize!: number;
}
