import { Module } from '@nestjs/common';
import { PrismaModule } from './common/infrastructure/prisma.module';
import { AppConfigModule } from './config/config.module';
import { HealthModule } from './health/health.module';

@Module({
  imports: [AppConfigModule, PrismaModule, HealthModule],
})
export class AppModule {}
