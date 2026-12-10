import { Controller, Get, Param } from '@nestjs/common';
import { ApiCookieAuth, ApiOkResponse, ApiProperty, ApiTags } from '@nestjs/swagger';
import { RequirePermission } from '../auth/interfaces/http/auth.decorators';
import { ApiSecurity } from '../common/constants';
import { Permission, Route, RouteParam } from '../common/enums';
import { CatalogService, type CategoryView, type SubCategoryView } from './catalog.service';

class CategoryResponse {
  @ApiProperty({ example: 'BEB' }) code!: string;
  @ApiProperty({ example: 'BEB' }) name!: string;
  @ApiProperty({ example: 42, description: 'Productos registrados' }) productCount!: number;
}

class SubCategoryResponse extends CategoryResponse {
  @ApiProperty({ example: 'BEB' }) categoryCode!: string;
}

/** Categorías y subcategorías de solo lectura (diseño HU-02, 5.1). */
@ApiTags(Route.Categories)
@ApiCookieAuth(ApiSecurity.Cookie)
@RequirePermission(Permission.CatalogRead)
@Controller()
export class CatalogController {
  constructor(private readonly catalog: CatalogService) {}

  @Get(Route.Categories)
  @ApiOkResponse({ type: [CategoryResponse] })
  listCategories(): Promise<CategoryView[]> {
    return this.catalog.listCategories();
  }

  @Get(Route.SubCategories)
  @ApiOkResponse({ type: [SubCategoryResponse] })
  listSubCategories(
    @Param(RouteParam.CategoryCode) categoryCode: string,
  ): Promise<SubCategoryView[]> {
    return this.catalog.listSubCategories(categoryCode);
  }
}
