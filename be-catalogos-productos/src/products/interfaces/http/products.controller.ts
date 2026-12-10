import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Patch,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import {
  ApiCookieAuth,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import type { Actor } from '../../../auth/domain/user';
import { CurrentActor, RequirePermission } from '../../../auth/interfaces/http/auth.decorators';
import { ApiSecurity } from '../../../common/constants';
import { toIsoUtc } from '../../../common/domain/iso-date';
import { Permission, ProductSortField, Route, RouteParam } from '../../../common/enums';
import { toPageRequest } from '../../../common/http/list-query.dto';
import { CreateProduct } from '../../application/create-product.use-case';
import { DeleteProduct } from '../../application/delete-product.use-case';
import { GetProduct } from '../../application/get-product.use-case';
import { ListProducts } from '../../application/list-products.use-case';
import { UpdateProduct } from '../../application/update-product.use-case';
import type { ProductRecord } from '../../domain/product';
import {
  ProductBodyDto,
  ProductListQueryDto,
  ProductPageResponse,
  ProductPatchDto,
  ProductResponse,
} from './dto/products.dto';
import { ProductId } from './product-id.param';

/** `@ProductId()` no es `@Param`: OpenAPI no ve `:id` por sí solo. */
const ID_PARAM = { name: RouteParam.Id, type: Number, example: 1 };

function toResponse(product: ProductRecord): ProductResponse {
  return {
    ...product,
    dateAdded: toIsoUtc(product.dateAdded),
    updatedDate: toIsoUtc(product.updatedDate),
  };
}

/**
 * CRUD de productos (diseño HU-02). La auditoría la pone el servidor (ADR-014) y el UPC es fijo
 * desde el alta (ADR-021). Gana el último que guarda.
 */
@ApiTags(Route.Products)
@ApiCookieAuth(ApiSecurity.Cookie)
@Controller()
export class ProductsController {
  constructor(
    private readonly listProducts: ListProducts,
    private readonly getProduct: GetProduct,
    private readonly createProduct: CreateProduct,
    private readonly updateProduct: UpdateProduct,
    private readonly deleteProduct: DeleteProduct,
  ) {}

  @RequirePermission(Permission.ProductsRead)
  @Get(Route.Products)
  @ApiOkResponse({ type: ProductPageResponse })
  async list(@Query() query: ProductListQueryDto): Promise<ProductPageResponse> {
    const page = await this.listProducts.execute({
      q: query.q,
      categoryCode: query.categoryCode || undefined,
      subCategoryCode: query.subCategoryCode || undefined,
      page: toPageRequest(query, ProductSortField.Id),
    });
    return { ...page, items: page.items.map(toResponse) };
  }

  @RequirePermission(Permission.ProductsRead)
  @Get(Route.ProductById)
  @ApiParam(ID_PARAM)
  @ApiOkResponse({ type: ProductResponse })
  async get(@ProductId() id: number): Promise<ProductResponse> {
    return toResponse(await this.getProduct.execute(id));
  }

  @RequirePermission(Permission.ProductsCreate)
  @Post(Route.Products)
  @ApiCreatedResponse({ type: ProductResponse })
  async create(
    @CurrentActor() actor: Actor,
    @Body() dto: ProductBodyDto,
  ): Promise<ProductResponse> {
    return toResponse(await this.createProduct.execute(actor, dto));
  }

  @RequirePermission(Permission.ProductsUpdate)
  @Put(Route.ProductById)
  @ApiParam(ID_PARAM)
  @ApiOkResponse({ type: ProductResponse })
  async replace(
    @CurrentActor() actor: Actor,
    @ProductId() id: number,
    @Body() dto: ProductBodyDto,
  ): Promise<ProductResponse> {
    return toResponse(await this.updateProduct.replace(actor, id, dto));
  }

  @RequirePermission(Permission.ProductsUpdate)
  @Patch(Route.ProductById)
  @ApiParam(ID_PARAM)
  @ApiOkResponse({ type: ProductResponse })
  async patch(
    @CurrentActor() actor: Actor,
    @ProductId() id: number,
    @Body() dto: ProductPatchDto,
  ): Promise<ProductResponse> {
    return toResponse(await this.updateProduct.patch(actor, id, dto));
  }

  @RequirePermission(Permission.ProductsDelete)
  @Delete(Route.ProductById)
  @ApiParam(ID_PARAM)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNoContentResponse()
  async remove(@ProductId() id: number): Promise<void> {
    await this.deleteProduct.execute(id);
  }
}
