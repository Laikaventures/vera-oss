import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import { Throttle } from '@nestjs/throttler';
import { diskStorage } from 'multer';
import { randomUUID } from 'crypto';
import { IssuesService } from './issues.service';
import { CreateIssueDto } from './dto/create-issue.dto';
import { UpdateIssueStatusDto } from './dto/update-issue-status.dto';
import { ClerkGuard } from '../auth/clerk.guard';
import { MembershipGuard } from '../auth/membership.guard';
import { BuildingActiveGuard } from '../billing/building-active.guard';
import { ClerkUser } from '../auth/clerk-user.decorator';
import { WhatsappNotificationsService } from '../whatsapp/whatsapp-notifications.service';

// Raster image types we accept for issue photos → safe on-disk extension.
// SVG is deliberately excluded (can carry script).
const SAFE_IMAGE_EXT: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
  'image/heic': '.heic',
  'image/heif': '.heif',
};

@Controller()
@UseGuards(ClerkGuard, MembershipGuard)
export class IssuesController {
  constructor(
    private readonly issuesService: IssuesService,
    private readonly whatsappNotifications: WhatsappNotificationsService,
  ) {}

  // Blocked when the building's owner plan has lapsed (building-wide blackout).
  // Tight rate limit: each create fires several paid LLM calls.
  @Throttle({ default: { ttl: 60000, limit: 20 } })
  @UseGuards(BuildingActiveGuard)
  @Post('buildings/:buildingId/issues')
  create(
    @Param('buildingId') buildingId: string,
    @Body() dto: CreateIssueDto,
    @ClerkUser() userId: string,
  ) {
    return this.issuesService.create(buildingId, dto, userId);
  }

  @Throttle({ default: { ttl: 60000, limit: 30 } })
  @Post('buildings/:buildingId/issues/check-duplicates')
  checkDuplicates(
    @Param('buildingId') buildingId: string,
    @Body() body: { title: string; description: string },
  ) {
    return this.issuesService.checkDuplicates(buildingId, body.title, body.description);
  }

  @UseGuards(BuildingActiveGuard)
  @Post('issues/:id/empresa-reply')
  registerEmpresaReply(
    @Param('id') id: string,
    @ClerkUser() userId: string,
    @Body() body: { replyText: string; authorName?: string },
  ) {
    return this.issuesService.registerEmpresaReply(
      id,
      userId,
      body.authorName || 'representante',
      body.replyText,
    );
  }

  @Post('issues/:id/join')
  joinIssue(@Param('id') id: string, @ClerkUser() userId: string) {
    return this.issuesService.joinIssue(id, userId);
  }

  @Get('buildings/:buildingId/issues')
  findByBuilding(@Param('buildingId') buildingId: string) {
    return this.issuesService.findByBuilding(buildingId);
  }

  @Get('issues/:id')
  findById(@Param('id') id: string) {
    return this.issuesService.findById(id);
  }

  @Get('buildings/:buildingId/issues/stats')
  getStats(@Param('buildingId') buildingId: string) {
    return this.issuesService.getStats(buildingId);
  }

  @UseGuards(BuildingActiveGuard)
  @Patch('issues/:id/status')
  async updateStatus(
    @Param('id') id: string,
    @Body() dto: UpdateIssueStatusDto,
    @ClerkUser() userId: string,
  ) {
    const issue = await this.issuesService.updateStatus(id, dto.status, userId);
    this.whatsappNotifications
      .notifyStatusChange(issue.buildingId, issue.title, dto.status)
      .catch(() => {});
    return issue;
  }

  @UseGuards(BuildingActiveGuard)
  @Post('issues/:id/photos')
  @UseInterceptors(
    FilesInterceptor('photos', 5, {
      storage: diskStorage({
        destination: './uploads',
        filename: (_req, file, cb) => {
          // Force a safe extension from the validated mimetype; never trust
          // the client-supplied originalname extension.
          const ext = SAFE_IMAGE_EXT[file.mimetype] || '.bin';
          cb(null, randomUUID() + ext);
        },
      }),
      fileFilter: (_req, file, cb) => {
        // Allowlist real raster image types only — no SVG (script-bearing) and
        // no client-chosen extension. (Mimetype is client-declared; the
        // /uploads static route also sends nosniff + attachment.)
        if (SAFE_IMAGE_EXT[file.mimetype]) cb(null, true);
        else cb(new Error('Tipo de imagem não permitido'), false);
      },
      limits: { fileSize: 10 * 1024 * 1024 },
    }),
  )
  async uploadPhotos(
    @Param('id') id: string,
    @UploadedFiles() files: Array<{ filename: string }>,
  ) {
    const urls = files.map((f) => `/uploads/${f.filename}`);
    return this.issuesService.addPhotos(id, urls);
  }

  @Get('issues/:id/comments')
  getComments(@Param('id') id: string) {
    return this.issuesService.getComments(id);
  }

  @UseGuards(BuildingActiveGuard)
  @Post('issues/:id/comments')
  addComment(
    @Param('id') id: string,
    @ClerkUser() userId: string,
    @Body() body: { content: string; authorName?: string },
  ) {
    return this.issuesService.addComment(
      id,
      userId,
      body.authorName || 'Condómino',
      body.content,
    );
  }
}
