import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Query,
  Res,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiAcceptedResponse,
  ApiBody,
  ApiConsumes,
  ApiCookieAuth,
  ApiOkResponse,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import type { Response } from 'express';
import type { Actor } from '../../../auth/domain/user';
import { CurrentActor, RequirePermission } from '../../../auth/interfaces/http/auth.decorators';
import { ApiSecurity, ImportLimits, MULTIPART_FORM_DATA } from '../../../common/constants';
import { toIsoUtc } from '../../../common/domain/iso-date';
import {
  HeaderName,
  ImportPart,
  ImportRowSortField,
  ImportRowsFilter,
  ImportSortField,
  Permission,
  Route,
  RouteParam,
  SortOrder,
} from '../../../common/enums';
import { toPageRequest } from '../../../common/http/list-query.dto';
import { RouteId } from '../../../common/http/route-id.param';
import type { ImportCard, ImportDetail } from '../../application/import-registry.port';
import { ImportQueries, type ImportReportView } from '../../application/import-queries';
import { StartImport } from '../../application/start-import.use-case';
import {
  IMPORT_UPLOAD_SCHEMA,
  ImportDetailResponse,
  ImportListQueryDto,
  ImportPageResponse,
  ImportProgressResponse,
  ImportResponse,
  ImportRowPageResponse,
  ImportRowsQueryDto,
  ImportUploadDto,
} from './dto/imports.dto';

const ID_PARAM = { name: RouteParam.Id, type: Number, example: 1 };

function toResponse(card: ImportCard): ImportResponse {
  return {
    ...card,
    startedAt: toIsoUtc(card.startedAt),
    finishedAt: card.finishedAt && toIsoUtc(card.finishedAt),
  };
}

function toDetailResponse(detail: ImportDetail): ImportDetailResponse {
  return { ...detail, ...toResponse(detail) };
}

/** `attachment` con el nombre que pide SOL-002. */
const reportDisposition = (id: number) => `attachment; filename="carga-${id}-reporte.json"`;

/**
 * Carga masiva por la web (diseño 015, ADR-023): la misma política y el mismo reporte que la consola,
 * con sesión y permiso de admin. La carga sigue en segundo plano tras el 202.
 */
@ApiTags(Route.Imports)
@ApiCookieAuth(ApiSecurity.Cookie)
@Controller()
export class ImportsController {
  constructor(
    private readonly startImport: StartImport,
    private readonly queries: ImportQueries,
  ) {}

  @RequirePermission(Permission.ImportsCreate)
  @Post(Route.Imports)
  @HttpCode(HttpStatus.ACCEPTED)
  @UseInterceptors(
    FileInterceptor(ImportPart.File, {
      limits: { fileSize: ImportLimits.MaxFileBytes, files: 1 },
      defParamCharset: 'utf8',
    }),
  )
  @ApiConsumes(MULTIPART_FORM_DATA)
  @ApiBody({ schema: IMPORT_UPLOAD_SCHEMA })
  @ApiAcceptedResponse({ type: ImportResponse })
  async create(
    @CurrentActor() actor: Actor,
    @UploadedFile() file: Express.Multer.File | undefined,
    @Body() body: ImportUploadDto,
  ): Promise<ImportResponse> {
    const { card } = await this.startImport.execute({
      file: file && { name: file.originalname, size: file.size, content: file.buffer },
      mapping: body.mapping,
      uploadedBy: actor.username,
    });
    return toResponse(card);
  }

  @RequirePermission(Permission.ImportsRead)
  @Get(Route.Imports)
  @ApiOkResponse({ type: ImportPageResponse })
  async list(@Query() query: ImportListQueryDto): Promise<ImportPageResponse> {
    const page = toPageRequest(query, ImportSortField.StartedAt);
    // Sin orden pedido, la más reciente primero (SOL-002).
    if (!query.sort && !query.order) page.order = SortOrder.Desc;
    const result = await this.queries.list({ q: query.q, page });
    return { ...result, items: result.items.map(toResponse) };
  }

  @RequirePermission(Permission.ImportsRead)
  @Get(Route.ImportById)
  @ApiParam(ID_PARAM)
  @ApiOkResponse({ type: ImportDetailResponse })
  async get(@RouteId() id: number): Promise<ImportDetailResponse> {
    return toDetailResponse(await this.queries.get(id));
  }

  @RequirePermission(Permission.ImportsRead)
  @Get(Route.ImportProgress)
  @ApiParam(ID_PARAM)
  @ApiOkResponse({ type: ImportProgressResponse })
  progress(@RouteId() id: number): Promise<ImportProgressResponse> {
    return this.queries.progress(id);
  }

  @RequirePermission(Permission.ImportsRead)
  @Get(Route.ImportRows)
  @ApiParam(ID_PARAM)
  @ApiOkResponse({ type: ImportRowPageResponse })
  rows(@RouteId() id: number, @Query() query: ImportRowsQueryDto): Promise<ImportRowPageResponse> {
    return this.queries.rows(id, {
      filter: query.outcome ?? ImportRowsFilter.Issues,
      q: query.q,
      page: toPageRequest(query, ImportRowSortField.Line),
    });
  }

  @RequirePermission(Permission.ImportsRead)
  @Get(Route.ImportReport)
  @ApiParam(ID_PARAM)
  @ApiOkResponse({ description: 'El reporte de la consola más `fileName` y `mapping`' })
  async report(
    @RouteId() id: number,
    @Res({ passthrough: true }) res: Response,
  ): Promise<ImportReportView> {
    const report = await this.queries.report(id);
    res.setHeader(HeaderName.ContentDisposition, reportDisposition(id));
    return report;
  }
}
