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
  app.enableCors({ methods: ['GET', 'HEAD'] });
  app.enableShutdownHooks();
  await app.listen(Number(process.env.PORT || 3000), '0.0.0.0');
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
