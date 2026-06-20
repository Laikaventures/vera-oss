import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import { CompaniesService } from './companies.service';
import { CreateCompanyDto } from './dto/create-company.dto';
import { ClerkGuard } from '../auth/clerk.guard';
import { AdminTokenGuard } from '../auth/admin-token.guard';
import { parseCompaniesCsv } from './csv';

/**
 * Global reference data (not building-scoped). Read/add routes need only an
 * authenticated user (ClerkGuard); the bulk import is an ops endpoint guarded
 * by a static admin token.
 */
@Controller('companies')
export class CompaniesController {
  constructor(private readonly companies: CompaniesService) {}

  @UseGuards(ClerkGuard)
  @Get()
  search(@Query('q') q?: string) {
    return this.companies.search(q || '');
  }

  @UseGuards(ClerkGuard)
  @Get(':id')
  findById(@Param('id') id: string) {
    return this.companies.findById(id);
  }

  @UseGuards(ClerkGuard)
  @Post()
  add(@Body() dto: CreateCompanyDto) {
    // P4: a representante providing the empresa's email is a real-world
    // confirmation → mark verified (scraped/imported entries stay false).
    // `verified` is server-controlled (not in the DTO), so users can't self-set it.
    return this.companies.upsert({
      ...dto,
      source: 'crowdsource',
      verified: dto.email ? true : undefined,
    });
  }

  // Bulk import a CSV (licensed export / seed). Admin-token protected.
  @UseGuards(AdminTokenGuard)
  @Post('import')
  @UseInterceptors(
    FileInterceptor('file', {
      storage: memoryStorage(),
      limits: { fileSize: 10 * 1024 * 1024 },
    }),
  )
  async import(@UploadedFile() file: { buffer?: Buffer }) {
    if (!file?.buffer) return { imported: 0, total: await this.companies.count() };
    const rows = parseCompaniesCsv(file.buffer.toString('utf8'), 'import');
    const imported = await this.companies.importMany(rows);
    const total = await this.companies.count();
    return { imported, total };
  }
}
