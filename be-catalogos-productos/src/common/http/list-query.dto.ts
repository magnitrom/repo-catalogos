import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';
import { PageDefaults } from '../constants';
import type { PageRequest } from '../domain/page';
import { SortOrder } from '../enums';
import { VALIDATION_MESSAGES as V } from '../messages';
import { BlankAsAbsent, ToInt, Trim } from './dto-transforms';

/**
 * Parámetros comunes de los listados (diseño 010, 4.2). Cada recurso agrega `sort` con su enum y sus
 * filtros. Un parámetro no declarado lo rechaza el `ValidationPipe` global.
 */
export abstract class ListQueryDto {
  @ApiPropertyOptional({ minimum: 1, maximum: PageDefaults.PageMax, default: PageDefaults.Page })
  @IsOptional()
  @ToInt()
  @IsInt({ message: V.integerRange(1, PageDefaults.PageMax) })
  @Min(1, { message: V.integerRange(1, PageDefaults.PageMax) })
  @Max(PageDefaults.PageMax, { message: V.integerRange(1, PageDefaults.PageMax) })
  page?: number;

  @ApiPropertyOptional({
    minimum: 1,
    maximum: PageDefaults.PageSizeMax,
    default: PageDefaults.PageSize,
  })
  @IsOptional()
  @ToInt()
  @IsInt({ message: V.integerRange(1, PageDefaults.PageSizeMax) })
  @Min(1, { message: V.integerRange(1, PageDefaults.PageSizeMax) })
  @Max(PageDefaults.PageSizeMax, { message: V.integerRange(1, PageDefaults.PageSizeMax) })
  pageSize?: number;

  @ApiPropertyOptional({
    maxLength: PageDefaults.SearchMax,
    description: 'Vacío o solo espacios no filtra',
  })
  @IsOptional()
  @Trim()
  @IsString({ message: V.text })
  @MaxLength(PageDefaults.SearchMax, { message: V.maxLength })
  q?: string;

  @ApiPropertyOptional({ enum: SortOrder, default: SortOrder.Asc })
  @IsOptional()
  @BlankAsAbsent()
  @IsEnum(SortOrder, { message: V.oneOf(Object.values(SortOrder)) })
  order?: SortOrder;
}

/** Página pedida con los valores por defecto aplicados. */
export function toPageRequest<F extends string>(
  query: ListQueryDto & { sort?: F },
  defaultSort: F,
): PageRequest<F> {
  return {
    page: query.page ?? PageDefaults.Page,
    pageSize: query.pageSize ?? PageDefaults.PageSize,
    sort: query.sort ?? defaultSort,
    order: query.order ?? SortOrder.Asc,
  };
}
