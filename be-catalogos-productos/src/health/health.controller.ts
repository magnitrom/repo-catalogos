import { Controller, Get, HttpStatus, Res } from '@nestjs/common';
import type { Response } from 'express';
import { HealthService, type Health } from './health.service';

@Controller('health')
export class HealthController {
  constructor(private readonly health: HealthService) {}

  /** 200 si la base responde; 503 con el mismo cuerpo si no, para que un orquestador lo detecte. */
  @Get()
  async check(@Res({ passthrough: true }) res: Response): Promise<Health> {
    const health = await this.health.check();
    if (health.status === 'error') res.status(HttpStatus.SERVICE_UNAVAILABLE);
    return health;
  }
}
