import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
  Res,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import type { Response } from 'express';
import { FilesInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { randomUUID } from 'crypto';
import { DocumentsService } from './documents.service';
import { ClerkGuard } from '../auth/clerk.guard';
import { MembershipGuard } from '../auth/membership.guard';
import { ClerkUser } from '../auth/clerk-user.decorator';

// Documents may be PDFs or images only — never SVG/HTML/scripts. The on-disk
// extension is derived from the (allowlisted) mimetype, not the client name.
const DOC_EXT: Record<string, string> = {
  'application/pdf': '.pdf',
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
  'image/heic': '.heic',
  'image/heif': '.heif',
};

const storage = diskStorage({
  destination: './uploads',
  filename: (_req, file, cb) =>
    cb(null, randomUUID() + (DOC_EXT[file.mimetype] || '.bin')),
});

const fileFilter = (_req: any, file: { mimetype: string }, cb: any) =>
  DOC_EXT[file.mimetype]
    ? cb(null, true)
    : cb(new Error('Tipo de ficheiro não permitido'), false);

const uploadOpts = { storage, fileFilter, limits: { fileSize: 20 * 1024 * 1024 } };

@Controller()
@UseGuards(ClerkGuard, MembershipGuard)
export class DocumentsController {
  constructor(private readonly documentsService: DocumentsService) {}

  @Post('buildings/:buildingId/documents')
  @UseInterceptors(FilesInterceptor('documents', 5, uploadOpts))
  async upload(
    @Param('buildingId') buildingId: string,
    @ClerkUser() userId: string,
    @UploadedFiles() files: Array<{ filename: string; mimetype: string }>,
    @Query('issueId') issueId?: string,
  ) {
    const results: any[] = [];
    for (const file of files) {
      results.push(await this.documentsService.upload(buildingId, userId, file, issueId));
    }
    return results;
  }

  @Get('buildings/:buildingId/documents')
  findByBuilding(@Param('buildingId') buildingId: string) {
    return this.documentsService.findByBuilding(buildingId);
  }

  @Get('issues/:issueId/documents')
  findByIssue(@Param('issueId') issueId: string) {
    return this.documentsService.findByIssue(issueId);
  }

  @Post('documents/compare-quotes')
  @UseInterceptors(FilesInterceptor('quotes', 4, uploadOpts))
  async compareQuotes(@UploadedFiles() files: Array<{ filename: string }>) {
    return this.documentsService.compareQuotes(files.map((f) => f.filename));
  }

  @Get('buildings/:buildingId/assembleia-report')
  async assembleiaReport(@Param('buildingId') buildingId: string, @Res() res: Response) {
    const pdf = await this.documentsService.generateAssembleiaReport(buildingId);
    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="relatorio-assembleia.pdf"`,
    });
    res.send(pdf);
  }

  @Get('issues/:issueId/insurance-claim')
  async insuranceClaim(@Param('issueId') issueId: string, @Res() res: Response) {
    const pdf = await this.documentsService.generateInsuranceClaim(issueId);
    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="participacao-sinistro.pdf"`,
    });
    res.send(pdf);
  }
}
