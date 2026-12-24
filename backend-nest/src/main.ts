import 'reflect-metadata';
import { Module } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { CatalogController } from './catalog.controller';
import { PrismaService } from './prisma.service';

@Module({ controllers: [CatalogController], providers: [PrismaService] })
class AppModule {}

async function main() {
  const app = await NestFactory.create(AppModule);
  app.setGlobalPrefix('api/v1');
  // The production web service fetches the catalog over the private network.
  const allowedOrigins = process.env.CORS_ORIGINS?.split(',').map(s => s.trim()).filter(Boolean);
  if (allowedOrigins?.length || process.env.NODE_ENV !== 'production') {
    app.enableCors({ origin: allowedOrigins?.length ? allowedOrigins : true, methods: ['GET', 'HEAD'] });
  }
  app.enableShutdownHooks();
  await app.listen(Number(process.env.PORT || 3000), '0.0.0.0');
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
