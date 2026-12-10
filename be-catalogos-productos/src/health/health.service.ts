import { Injectable } from '@nestjs/common';
import { HealthStatus } from '../common/enums';
import { PrismaService } from '../common/infrastructure/prisma.service';

export interface Health {
  status: HealthStatus;
  api: HealthStatus.Ok;
  database: HealthStatus;
}

/** Estado de la API y de la base (decisión D-02: servicio simple, sin capas). */
@Injectable()
export class HealthService {
  constructor(private readonly prisma: PrismaService) {}

  async check(): Promise<Health> {
    const database = await this.prisma.$queryRaw`SELECT 1`.then(
      () => HealthStatus.Ok,
      () => HealthStatus.Error,
    );
    return { status: database, api: HealthStatus.Ok, database };
  }
}
