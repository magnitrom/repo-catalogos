import { Injectable } from '@nestjs/common';
import { PrismaService } from '../common/infrastructure/prisma.service';

export interface Health {
  status: 'ok' | 'error';
  api: 'ok';
  database: 'ok' | 'error';
}

/** Estado de la API y de la base (decisión D-02: servicio simple, sin capas). */
@Injectable()
export class HealthService {
  constructor(private readonly prisma: PrismaService) {}

  async check(): Promise<Health> {
    const database = await this.prisma.$queryRaw`SELECT 1`.then(
      () => 'ok' as const,
      () => 'error' as const,
    );
    return { status: database === 'ok' ? 'ok' : 'error', api: 'ok', database };
  }
}
