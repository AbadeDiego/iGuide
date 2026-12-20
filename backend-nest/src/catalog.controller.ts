import {
  Controller, Get, NotFoundException, Param, ServiceUnavailableException,
} from '@nestjs/common';
import { PrismaService } from './prisma.service';

@Controller()
export class CatalogController {
  constructor(private readonly db: PrismaService) {}

  @Get('health')
  async health() {
    try {
      await this.db.$queryRaw`SELECT 1`;
      return { status: 'ok' };
    } catch {
      throw new ServiceUnavailableException('Banco de dados indisponível.');
    }
  }

  @Get('stories')
  list() {
    return this.db.story.findMany({ orderBy: { displayOrder: 'asc' } });
  }

  @Get('stories/:id')
  async detail(@Param('id') id: string) {
    const story = await this.db.story.findUnique({ where: { id } });
    if (!story) throw new NotFoundException('História não encontrada.');
    return story;
  }
}
